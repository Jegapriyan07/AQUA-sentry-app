import { connect, type MqttClient } from 'mqtt';
import { DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { parseSensorLine } from './serialDevice';
import type { PondReading } from '../types/domain';

export type MqttSensorState =
  | { status: 'waiting' | 'connecting' | 'connected' | 'reconnecting' }
  | { status: 'error'; message: string };

export function subscribeMqttSensor(
  onState: (state: MqttSensorState) => void,
  onReading: (reading: PondReading) => void,
  selectedPondId = DEFAULT_POND_ID
): () => void {
  const url = import.meta.env.VITE_MQTT_WS_URL?.trim();
  if (!url) {
    onState({ status: 'waiting' });
    return () => undefined;
  }
  if (!url.startsWith('wss://')) {
    onState({ status: 'error', message: 'MQTT broker must use a secure wss:// address.' });
    return () => undefined;
  }

  const topic = import.meta.env.VITE_MQTT_TOPIC?.trim() || 'aquasentry/pond/+/reading';
  onState({ status: 'connecting' });

  let closed = false;
  let client: MqttClient;
  try {
    client = connect(url, { reconnectPeriod: 3000, connectTimeout: 10000, clean: true });
  } catch {
    onState({ status: 'error', message: 'Could not start the MQTT connection. Check the broker URL.' });
    return () => undefined;
  }

  client.on('connect', () => {
    if (closed) return;
    client.subscribe(topic, { qos: 0 }, (error) => {
      if (closed) return;
      if (error) {
        onState({ status: 'error', message: 'MQTT connected, but the sensor topic could not be subscribed.' });
        return;
      }
      onState({ status: 'connected' });
    });
  });
  client.on('reconnect', () => {
    if (!closed) onState({ status: 'reconnecting' });
  });
  client.on('error', () => {
    if (!closed) onState({ status: 'error', message: 'MQTT connection failed. Check broker access and topic settings.' });
  });
  client.on('message', (receivedTopic, payload) => {
    if (closed) return;
    const raw = payload.toString();
    const sample = parseSensorLine(raw);
    if (!sample) {
      onState({ status: 'error', message: 'MQTT message was not a supported sensor reading.' });
      return;
    }
    let pondId = selectedPondId;
    let payloadPondId: unknown;
    try {
      payloadPondId = (JSON.parse(raw) as { pondId?: unknown }).pondId;
    } catch {
      payloadPondId = undefined;
    }
    if (typeof payloadPondId === 'string' && payloadPondId.trim()) {
      pondId = payloadPondId.trim();
    } else {
      const topicPondId = receivedTopic.split('/')[2];
      if (topicPondId && topicPondId !== '+') pondId = topicPondId;
    }
    onReading({
      id: `mqtt-${Date.now()}`,
      farmId: DEFAULT_FARM_ID,
      pondId,
      timestamp: new Date().toISOString(),
      ...sample,
      simulated: false,
    });
  });

  return () => {
    closed = true;
    client.end(true);
  };
}
