/**
 * AquaSentry Phase B — ESP32 Pond Telemetry Node Firmware
 *
 * Sensors:
 *  - pH analog probe (GPIO 34, ADC1_CH6) with two-point serial calibration (pH 7.0 & pH 4.0)
 *  - DS18B20 waterproof temperature probe (GPIO 4, OneWire with 4.7k pull-up)
 *  - TDS analog probe (GPIO 35, ADC1_CH7) with temperature compensation (25 °C ref)
 *  - Optional Turbidity (GPIO 32) / Dissolved Oxygen (GPIO 33)
 *
 * Features:
 *  - 60-second sampling & HTTPS POST to Firebase, or optional MQTT telemetry
 *  - Per-device X-Device-Token authentication for HTTPS or broker credentials for MQTT
 *  - NTP UTC timestamp synchronization (pool.ntp.org)
 *  - Local circular ring buffer (up to 120 offline readings in NVS/RAM) with backlog flush
 *  - Serial commands for MQTT broker/port and sensor calibration
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Preferences.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>
#include <time.h>
#include <MQTT.h>
#include <stdlib.h>

#if __has_include("mqtt_secrets.h")
#include "mqtt_secrets.h"
#endif

#ifndef MQTT_ENABLED
#define MQTT_ENABLED 0
#endif

#if MQTT_ENABLED && (!defined(MQTT_HOST) || !defined(MQTT_USERNAME) || !defined(MQTT_PASSWORD))
#error "MQTT_ENABLED requires MQTT_HOST, MQTT_USERNAME, and MQTT_PASSWORD in mqtt_secrets.h"
#endif

#ifndef MQTT_HOST
#define MQTT_HOST ""
#endif
#ifndef MQTT_PORT
#define MQTT_PORT 1883
#endif
#ifndef MQTT_USERNAME
#define MQTT_USERNAME ""
#endif
#ifndef MQTT_PASSWORD
#define MQTT_PASSWORD ""
#endif
#ifndef MQTT_SUBSCRIBE_TOPIC
#define MQTT_SUBSCRIBE_TOPIC "aquasentry/+/+/telemetry"
#endif

// -------- User Configuration (set via build flags or edit locally; never commit real secrets) --------
#ifndef WIFI_SSID
#define WIFI_SSID "AQUASENTRY_POND_WIFI"
#endif
#ifndef WIFI_PASS
#define WIFI_PASS "CHANGE_ME"
#endif
#ifndef INGEST_ENDPOINT
#define INGEST_ENDPOINT "https://us-central1-aquasentry-demo.cloudfunctions.net/ingestReading"
#endif
#ifndef DEVICE_TOKEN
#define DEVICE_TOKEN "dev-pond-token-change-me"
#endif
#ifndef FARM_ID
#define FARM_ID "farm-01"
#endif
#ifndef POND_ID
#define POND_ID "pond-A1"
#endif

// -------- Pin Definitions --------
constexpr int PIN_DS18B20 = 4;
constexpr int PIN_PH_ADC = 34;
constexpr int PIN_TDS_ADC = 35;
constexpr int PIN_TURBIDITY_ADC = 32; // Optional
constexpr int PIN_DO_ADC = 33;        // Optional

constexpr unsigned long SAMPLE_INTERVAL_MS = 60000UL;
constexpr size_t RING_CAPACITY = 120; // 2 hours of 60s readings

OneWire oneWire(PIN_DS18B20);
DallasTemperature tempSensors(&oneWire);
Preferences prefs;
WiFiClient mqttNetwork;
MQTTClient mqttClient(1024);
String mqttHost;
uint16_t mqttPort = 1883;

struct PondPayload {
  char timestamp[32];
  float temperature;
  float ph;
  float tds;
  float salinity;
  float turbidity;
  float dissolvedOxygen;
};

PondPayload ringBuffer[RING_CAPACITY];
size_t ringHead = 0;
size_t ringCount = 0;

// Calibration defaults (loaded from NVS Preferences)
float phVoltage7 = 1.50f;
float phVoltage4 = 2.03f;
float tdsKFactor = 1.00f;
unsigned long lastSampleMs = 0;
unsigned long lastMqttAttemptMs = 0;

void onMqttMessage(String& topic, String& payload);

void configureMqttClient() {
  if (mqttHost.length() == 0) return;
  mqttClient.begin(mqttHost.c_str(), mqttPort, mqttNetwork);
  mqttClient.setOptions(60, true, 1000);
  mqttClient.onMessage(onMqttMessage);
}

float readAdcVoltage(int pin, int samples = 16) {
  long sum = 0;
  for (int i = 0; i < samples; i++) {
    sum += analogRead(pin);
    delay(5);
  }
  float avg = sum / static_cast<float>(samples);
  return (avg / 4095.0f) * 3.3f;
}

float computePh(float voltage) {
  float slope = (7.0f - 4.0f) / (phVoltage7 - phVoltage4);
  if (fabsf(phVoltage7 - phVoltage4) < 0.05f) slope = -5.70f;
  float ph = 7.0f + slope * (voltage - phVoltage7);
  return constrain(ph, 0.0f, 14.0f);
}

float computeTdsPpm(float voltage, float tempC) {
  float compCoeff = 1.0f + 0.02f * (tempC - 25.0f);
  float compVolt = voltage / max(0.5f, compCoeff);
  float rawTds = (133.42f * powf(compVolt, 3) - 255.86f * powf(compVolt, 2) + 857.39f * compVolt) * 0.5f;
  return max(0.0f, rawTds * tdsKFactor);
}

float estimateSalinityPpt(float tdsPpm) {
  // Approximate brackish-water conversion for field telemetry correlation
  return (tdsPpm * 0.015f);
}

void formatIsoUtc(char* out, size_t len) {
  struct tm timeinfo;
  if (getLocalTime(&timeinfo, 200)) {
    strftime(out, len, "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  } else {
    snprintf(out, len, "1970-01-01T00:00:00Z");
  }
}

void pushRing(const PondPayload& item) {
  size_t writeIdx = (ringHead + ringCount) % RING_CAPACITY;
  if (ringCount == RING_CAPACITY) {
    ringHead = (ringHead + 1) % RING_CAPACITY; // overwrite oldest
  } else {
    ringCount++;
  }
  ringBuffer[writeIdx] = item;
}

String serializePayload(const PondPayload& item) {
  JsonDocument doc;
  doc["farmId"] = FARM_ID;
  doc["pondId"] = POND_ID;
  doc["timestamp"] = item.timestamp;
  doc["temperature"] = roundf(item.temperature * 10.0f) / 10.0f;
  doc["ph"] = roundf(item.ph * 100.0f) / 100.0f;
  doc["tds"] = roundf(item.tds);
  doc["salinity"] = roundf(item.salinity * 10.0f) / 10.0f;
  doc["turbidity"] = roundf(item.turbidity * 10.0f) / 10.0f;
  doc["dissolvedOxygen"] = roundf(item.dissolvedOxygen * 100.0f) / 100.0f;
  doc["simulated"] = false;

  String body;
  serializeJson(doc, body);
  return body;
}

void onMqttMessage(String& topic, String& payload) {
  Serial.printf("[MQTT] Received topic=%s bytes=%u\n", topic.c_str(), (unsigned)payload.length());
}

bool ensureMqttConnected() {
  if (mqttHost.length() == 0) return false;
  if (WiFi.status() != WL_CONNECTED) return false;
  if (mqttClient.connected()) return true;
  if (millis() - lastMqttAttemptMs < 5000UL) return false;
  lastMqttAttemptMs = millis();

  char clientId[32];
  const uint64_t chipId = ESP.getEfuseMac();
  snprintf(clientId, sizeof(clientId), "aquasentry-%04X%08lX",
           (unsigned int)(chipId >> 32), (unsigned long)chipId);

  const bool connected = mqttClient.connect(clientId, MQTT_USERNAME, MQTT_PASSWORD);
  if (!connected) {
    Serial.printf("[MQTT] Connection failed, code=%d\n", mqttClient.returnCode());
    return false;
  }
  if (!mqttClient.subscribe(MQTT_SUBSCRIBE_TOPIC, 1)) {
    Serial.println("[MQTT] Subscription failed");
    mqttClient.disconnect();
    return false;
  }
  Serial.printf("[MQTT] Connected; subscribed QoS 1: %s\n", MQTT_SUBSCRIBE_TOPIC);
  return true;
}

bool postPayload(const PondPayload& item) {
  if (WiFi.status() != WL_CONNECTED) return false;

  if (mqttHost.length() > 0) {
    if (!ensureMqttConnected()) return false;
    const String topic = String("aquasentry/") + FARM_ID + "/" + POND_ID + "/telemetry";
    const String body = serializePayload(item);
    return mqttClient.publish(topic, body, false, 1);
  }

  WiFiClientSecure client;
  client.setInsecure(); // Replace with Root CA cert in production deployment
  HTTPClient http;
  if (!http.begin(client, INGEST_ENDPOINT)) return false;

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Token", DEVICE_TOKEN);

  const String body = serializePayload(item);
  int code = http.POST(body);
  http.end();
  return code >= 200 && code < 300;
}

void flushBacklog() {
  while (ringCount > 0 && WiFi.status() == WL_CONNECTED) {
    if (postPayload(ringBuffer[ringHead])) {
      ringHead = (ringHead + 1) % RING_CAPACITY;
      ringCount--;
      Serial.printf("[SYNC] Flushed buffered reading. Remaining=%u\n", (unsigned)ringCount);
    } else {
      break;
    }
  }
}

void ensureWifiAndNtp() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.println("[WIFI] Reconnecting...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 8000) {
    delay(250);
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("[WIFI] Connected IP=%s\n", WiFi.localIP().toString().c_str());
    configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  }
}

void handleMqttCommand(const String& args) {
  if (args.equalsIgnoreCase("STATUS")) {
    Serial.printf("[MQTT] Host=%s Port=%u Connected=%s\n",
                  mqttHost.length() ? mqttHost.c_str() : "(disabled)",
                  mqttPort, mqttClient.connected() ? "yes" : "no");
    return;
  }
  if (args.equalsIgnoreCase("OFF")) {
    if (mqttClient.connected()) mqttClient.disconnect();
    mqttHost = "";
    prefs.putString("mqttHost", mqttHost);
    Serial.println("[MQTT] Disabled; telemetry will use HTTPS.");
    return;
  }

  const int separator = args.indexOf(' ');
  if (separator <= 0) {
    Serial.println("[MQTT] Usage: MQTT <broker-host> <port> | MQTT STATUS | MQTT OFF");
    return;
  }

  String host = args.substring(0, separator);
  String portText = args.substring(separator + 1);
  portText.trim();
  char* end = nullptr;
  const unsigned long parsedPort = strtoul(portText.c_str(), &end, 10);
  if (host.length() > 127 || host.indexOf('/') >= 0 ||
      portText.length() == 0 || end == portText.c_str() || *end != '\0' ||
      parsedPort < 1 || parsedPort > 65535) {
    Serial.println("[MQTT] Invalid broker or port. Use a hostname (no scheme) and port 1-65535.");
    return;
  }

  if (mqttClient.connected()) mqttClient.disconnect();
  mqttHost = host;
  mqttPort = static_cast<uint16_t>(parsedPort);
  prefs.putString("mqttHost", mqttHost);
  prefs.putUShort("mqttPort", mqttPort);
  configureMqttClient();
  lastMqttAttemptMs = millis() - 5000UL;
  Serial.printf("[MQTT] Saved broker %s:%u\n", mqttHost.c_str(), mqttPort);
  ensureMqttConnected();
}

void handleSerialCommand() {
  if (!Serial.available()) return;
  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  if (cmd.startsWith("MQTT ")) {
    handleMqttCommand(cmd.substring(5));
  } else if (cmd == "HELP") {
    Serial.println("[COMMANDS] MQTT <broker-host> <port>, MQTT STATUS, MQTT OFF, CAL_PH_7, CAL_PH_4, CAL_TDS_1413, STATUS");
  } else if (cmd == "CAL_PH_7") {
    phVoltage7 = readAdcVoltage(PIN_PH_ADC, 32);
    prefs.putFloat("phV7", phVoltage7);
    Serial.printf("[CAL] Saved pH 7.0 voltage = %.4f V\n", phVoltage7);
  } else if (cmd == "CAL_PH_4") {
    phVoltage4 = readAdcVoltage(PIN_PH_ADC, 32);
    prefs.putFloat("phV4", phVoltage4);
    Serial.printf("[CAL] Saved pH 4.0 voltage = %.4f V\n", phVoltage4);
  } else if (cmd == "CAL_TDS_1413") {
    tempSensors.requestTemperatures();
    float tempC = tempSensors.getTempCByIndex(0);
    if (tempC < -50 || tempC > 80) tempC = 25.0f;
    float v = readAdcVoltage(PIN_TDS_ADC, 32);
    tdsKFactor = 1.0f;
    float raw = computeTdsPpm(v, tempC);
    if (raw > 50.0f) {
      tdsKFactor = 1413.0f / raw;
      prefs.putFloat("tdsK", tdsKFactor);
      Serial.printf("[CAL] Saved TDS kFactor = %.4f\n", tdsKFactor);
    }
  } else if (cmd == "STATUS") {
    Serial.printf("[STATUS] WiFi=%d Buffered=%u phV7=%.3f phV4=%.3f tdsK=%.3f\n",
                  WiFi.status(), (unsigned)ringCount, phVoltage7, phVoltage4, tdsKFactor);
  }
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  tempSensors.begin();

  prefs.begin("aquasentry", false);
  phVoltage7 = prefs.getFloat("phV7", 1.50f);
  phVoltage4 = prefs.getFloat("phV4", 2.03f);
  tdsKFactor = prefs.getFloat("tdsK", 1.00f);

  String defaultMqttHost;
  uint16_t defaultMqttPort = 1883;
#if MQTT_ENABLED
  defaultMqttHost = MQTT_HOST;
  defaultMqttPort = MQTT_PORT;
#endif
  mqttHost = prefs.getString("mqttHost", defaultMqttHost);
  mqttPort = prefs.getUShort("mqttPort", defaultMqttPort);
  configureMqttClient();

  ensureWifiAndNtp();
  Serial.printf("[BOOT] AquaSentry ESP32 Node Ready. MQTT=%s:%u. Type HELP for commands.\n",
                mqttHost.length() ? mqttHost.c_str() : "off", mqttPort);
}

void loop() {
  handleSerialCommand();
  ensureWifiAndNtp();

  if (mqttHost.length() > 0 && mqttClient.connected()) mqttClient.loop();
  if (mqttHost.length() > 0) {
    ensureMqttConnected();
  }

  unsigned long now = millis();
  if (lastSampleMs == 0 || now - lastSampleMs >= SAMPLE_INTERVAL_MS) {
    lastSampleMs = now;

    tempSensors.requestTemperatures();
    float tempC = tempSensors.getTempCByIndex(0);
    if (tempC == DEVICE_DISCONNECTED_C || tempC < -20.0f) tempC = 28.5f;

    float vPh = readAdcVoltage(PIN_PH_ADC);
    float ph = computePh(vPh);

    float vTds = readAdcVoltage(PIN_TDS_ADC);
    float tds = computeTdsPpm(vTds, tempC);
    float sal = estimateSalinityPpt(tds);

    float turb = (readAdcVoltage(PIN_TURBIDITY_ADC) / 3.3f) * 100.0f;
    float doMgL = 4.0f + (readAdcVoltage(PIN_DO_ADC) / 3.3f) * 4.5f;

    PondPayload p{};
    formatIsoUtc(p.timestamp, sizeof(p.timestamp));
    p.temperature = tempC;
    p.ph = ph;
    p.tds = tds;
    p.salinity = sal;
    p.turbidity = turb;
    p.dissolvedOxygen = doMgL;

    pushRing(p);
    flushBacklog();
    Serial.printf("[SAMPLE] T=%.1fC pH=%.2f TDS=%.0fppm Sal=%.1fppt\n", tempC, ph, tds, sal);
  }
  delay(100);
}
