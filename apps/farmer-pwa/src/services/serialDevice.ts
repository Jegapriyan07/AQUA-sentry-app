export interface SensorSample {
  temperature: number;
  ph: number;
  tds: number;
  salinity: number;
}

interface SerialPortLike {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
}

interface SerialLike {
  requestPort(): Promise<SerialPortLike>;
}

export function isSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

const SAMPLE_RE =
  /\[SAMPLE\]\s*T=(-?[\d.]+)C\s*pH=(-?[\d.]+)\s*TDS=(-?[\d.]+)ppm\s*Sal=(-?[\d.]+)ppt/i;

/** Parses the ESP32 firmware line "[SAMPLE] T=28.5C pH=7.80 TDS=1240ppm Sal=18.5ppt" or a JSON line. */
export function parseSensorLine(line: string): SensorSample | null {
  const text = line.trim();
  const m = SAMPLE_RE.exec(text);
  if (m) {
    return {
      temperature: Number(m[1]),
      ph: Number(m[2]),
      tds: Number(m[3]),
      salinity: Number(m[4]),
    };
  }
  if (text.startsWith('{')) {
    try {
      const j = JSON.parse(text) as Record<string, unknown>;
      const temperature = Number(j.temperature ?? j.temp);
      const ph = Number(j.ph);
      const tds = Number(j.tds);
      const salinity = Number(j.salinity ?? j.sal);
      if ([temperature, ph, tds, salinity].every(Number.isFinite)) {
        return { temperature, ph, tds, salinity };
      }
    } catch {
      return null;
    }
  }
  return null;
}

export interface SerialSensorHandle {
  close: () => Promise<void>;
}

/** Opens a USB/serial sensor node (Web Serial) and streams parsed samples. */
export async function openSerialSensor(
  onSample: (sample: SensorSample) => void,
  onClose: () => void
): Promise<SerialSensorHandle> {
  const serial = (navigator as unknown as { serial: SerialLike }).serial;
  const port = await serial.requestPort();
  await port.open({ baudRate: 115200 });
  const reader = port.readable?.getReader();
  if (!reader) throw new Error('Serial port is not readable');

  let closed = false;
  const decoder = new TextDecoder();
  let buffer = '';

  void (async () => {
    try {
      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const sample = parseSensorLine(line);
          if (sample) onSample(sample);
        }
      }
    } catch {
      // device unplugged or read cancelled
    } finally {
      if (!closed) {
        closed = true;
        onClose();
      }
    }
  })();

  return {
    close: async () => {
      closed = true;
      try {
        await reader.cancel();
        reader.releaseLock();
        await port.close();
      } catch {
        // ignore close races
      }
    },
  };
}
