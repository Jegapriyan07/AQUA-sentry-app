#pragma once

#define MQTT_ENABLED 1

#define MQTT_HOST "broker.hivemq.com"
#define MQTT_PORT 1883

// Public HiveMQ broker: no username or password required.
#define MQTT_USERNAME ""
#define MQTT_PASSWORD ""

#define MQTT_SUBSCRIBE_TOPIC "aquasentry/+/+/telemetry"