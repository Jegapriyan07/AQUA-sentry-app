#pragma once

#define MQTT_ENABLED 1
#define MQTT_HOST "your-hivemq-cluster-host"
// Plaintext MQTT; use port 1883 only with a trusted private broker/network.
#define MQTT_PORT 1883
#define MQTT_USERNAME "your-hivemq-username"
#define MQTT_PASSWORD "your-hivemq-password"
#define MQTT_SUBSCRIBE_TOPIC "aquasentry/+/+/telemetry"
