# AquaSentry Hardware Guide — ESP32 Pond Sensor Node

## 1. Wiring Diagram Table

| Sensor / Module | Signal / Function | ESP32 Pin | Resistors / Conditioning | Power Rail |
| --- | --- | --- | --- | --- |
| **DS18B20 Waterproof Probe** | 1-Wire Digital Data (`DQ`) | `GPIO 4` | `4.7 kΩ` pull-up resistor from `DQ` to `3.3V` | `3.3V` & `GND` |
| **Analog pH Sensor (BNC + Amp)** | Analog Output (`Po`) | `GPIO 34` (`ADC1_CH6`) | Voltage divider if module outputs `0–5V` (`10 kΩ` + `20 kΩ` to clamp max `3.3V`) | `5V` (VIN) & `GND` |
| **Analog TDS Probe** | Analog Output (`AO`) | `GPIO 35` (`ADC1_CH7`) | Direct `0–2.3V` output into ADC1 | `3.3V` & `GND` |
| **Turbidity Sensor (Optional)** | Analog Output (`AO`) | `GPIO 32` (`ADC1_CH4`) | `10 kΩ / 20 kΩ` divider if `5V` logic | `5V` & `GND` |
| **Dissolved Oxygen (Optional)** | Analog Output (`AO`) | `GPIO 33` (`ADC1_CH5`) | Direct `0–3.0V` output | `3.3V` & `GND` |
| **Power Supply** | Solar LiFePO4 + Buck | `VIN` / `USB` | `100 µF` decoupling cap across `3.3V–GND` | `5V` regulated |

> **Important**: Use **ADC1** pins (`GPIO 32–39`) only, because **ADC2** pins conflict with ESP32 Wi-Fi!

## 2. Bill of Materials (BOM)

| Qty | Component | Approx. Cost (INR) | Notes |
| --- | --- | --- | --- |
| 1 | ESP32-WROOM-32 DevKit v1 | ₹420 | Wi-Fi + NVS flash |
| 1 | DS18B20 Waterproof Temp Probe | ₹160 | Stainless steel 1m cable |
| 1 | Industrial/Lab pH Electrode + Amplifier Board | ₹1,650 | BNC connector |
| 1 | Gravity-compatible Analog TDS Sensor | ₹550 | Waterproof 2-pin probe |
| 1 | `4.7 kΩ` + `10 kΩ` + `20 kΩ` Resistor Pack | ₹40 | Pull-up & ADC protection |
| 1 | IP65 Weatherproof Enclosure + Cable Glands | ₹380 | Pond-side mounting |
| 1 | 5V 2A Solar/Battery Power Pack | ₹850 | Outage resilience |
| **Total** | | **~₹4,050** | Per pond telemetry node |

## 3. Two-Point Serial Calibration Routine

Connect USB at `115200 baud` and send newline-terminated commands:
1. Rinse pH probe in distilled water, immerse in **pH 7.00 buffer**, wait 30 s, send `CAL_PH_7`.
2. Rinse, immerse in **pH 4.00 buffer**, wait 30 s, send `CAL_PH_4`.
3. Immerse TDS probe in **1413 µS/cm** standard solution, send `CAL_TDS_1413`.
4. Send `STATUS` to inspect stored NVS calibration constants and buffered offline backlog count.

## 4. Offline Outage Resilience
If Wi-Fi drops, readings are stored in a **120-entry circular ring buffer** (2 hours at 60 s intervals) with NTP-synced UTC timestamps and automatically flushed when Wi-Fi reconnects.

## 5. Optional MQTT Live Feeds
The farmer PWA can subscribe to an MQTT broker over secure WebSockets (`wss://`). Set `VITE_MQTT_WS_URL` and `VITE_MQTT_TOPIC` in the PWA's local environment. The default topic is `aquasentry/pond/+/reading`. Messages must contain JSON fields `temperature`, `ph`, `tds` and `salinity`, or use the existing serial sample line format. The PWA subscribes read-only and closes the connection when the insights screen is left. The device picker can save a node profile in the current browser; it does not provision an ESP32 or create a backend record by itself.

### ESP32 to HiveMQ

The ESP32 can use MQTT instead of its default HTTPS-to-Firebase transport. Set optional default broker credentials in the local `firmware/esp32-node/src/mqtt_secrets.h` file (copied from the example); that local file is ignored by Git. You can also enter or change the broker host and port at runtime from the serial monitor without rebuilding:

```powershell
Copy-Item firmware\esp32-node\src\mqtt_secrets.example.h firmware\esp32-node\src\mqtt_secrets.h
pio run -d firmware\esp32-node -t upload
pio device monitor -d firmware\esp32-node -b 115200
```

At the serial prompt, enter `MQTT broker.hivemq.com 1883` (use the host and port provided by your broker; do not include `mqtt://`), then `MQTT STATUS` to check the connection. Settings are saved in ESP32 NVS and survive reboot. `MQTT OFF` switches telemetry back to HTTPS; `HELP` lists all commands. With MQTT configured, the node publishes QoS 1 JSON readings to `aquasentry/{farmId}/{pondId}/telemetry` and subscribes at QoS 1 to `aquasentry/+/+/telemetry`. The wildcard is a subscription filter only; the publisher uses concrete farm and pond IDs from its firmware configuration. Subscribed messages are logged to serial and are not treated as commands. MQTT credentials, if required, still come from the local secrets header.

Wi-Fi is still configured separately with `WIFI_SSID` and `WIFI_PASS` build flags or definitions in the local secrets header; the firmware cannot reach the broker until Wi-Fi connects.

Port `1883` is unencrypted. Use it only on a trusted private network; anyone able to observe the connection can read traffic and broker credentials. This firmware configuration uses plain MQTT, so it will not connect to a HiveMQ endpoint that requires TLS; add TLS with certificate validation before using such an endpoint or exposing the broker over the internet. Restrict broker ACLs to each node's own telemetry publish topic and only the subscriptions it needs; the requested wildcard subscription grants visibility to all matching farms if permitted. QoS 1 can deliver duplicates, so downstream consumers should deduplicate using the payload timestamp and device/topic identity.

The farmer PWA MQTT feed is separate and remains disabled unless `VITE_MQTT_WS_URL` is configured. Do not put reusable broker credentials in frontend `VITE_` variables because those values are public in the built app. MQTT telemetry is not written to Firestore unless a broker bridge/consumer is configured.
