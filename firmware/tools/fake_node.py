"""
AquaSentry Demo Telemetry Fallback (Simulated Node).

Posts realistic simulated pond readings (explicitly flagged simulated=True)
through the exact same HTTPS ingest endpoint used by the ESP32 firmware when
physical pond sensors are not connected.
"""

from __future__ import annotations

import argparse
import math
import os
import random
import time
from datetime import datetime, timezone

import requests


def generate_reading(farm_id: str, pond_id: str, anomaly: bool = False) -> dict:
    now = datetime.now(timezone.utc)
    hour = now.hour + now.minute / 60.0
    diurnal = math.sin(((hour - 6.0) / 24.0) * 2.0 * math.pi)

    if anomaly:
        temp = round(33.4 + random.uniform(-0.3, 0.3), 1)
        ph = round(6.95 + random.uniform(-0.08, 0.08), 2)
        tds = round(2180 + random.uniform(-40, 40))
        sal = round(27.0 + random.uniform(-0.4, 0.4), 1)
    else:
        temp = round(28.5 + diurnal * 0.9 + random.uniform(-0.2, 0.2), 1)
        ph = round(7.8 + diurnal * 0.14 + random.uniform(-0.05, 0.05), 2)
        tds = round(1240 + random.uniform(-25, 25))
        sal = round(18.5 + random.uniform(-0.3, 0.3), 1)

    return {
        "farmId": farm_id,
        "pondId": pond_id,
        "timestamp": now.isoformat(),
        "temperature": temp,
        "ph": ph,
        "tds": tds,
        "salinity": sal,
        "simulated": True,  # Explicitly marked as simulated fallback
    }


def main():
    parser = argparse.ArgumentParser(description="Simulated ESP32 Pond Node")
    parser.add_argument(
        "--endpoint",
        default=os.environ.get(
            "AQUASENTRY_INGEST_URL",
            "http://127.0.0.1:5001/aquasentry-demo/us-central1/ingestReading",
        ),
    )
    parser.add_argument("--token", default=os.environ.get("AQUASENTRY_DEVICE_TOKEN", "demo-device-token"))
    parser.add_argument("--farm-id", default="farm-01")
    parser.add_argument("--pond-id", default="pond-A1")
    parser.add_argument("--interval", type=int, default=60)
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--anomaly", action="store_true")
    args = parser.parse_args()

    while True:
        payload = generate_reading(args.farm_id, args.pond_id, anomaly=args.anomaly)
        try:
            resp = requests.post(
                args.endpoint,
                json=payload,
                headers={"X-Device-Token": args.token},
                timeout=8,
            )
            print(f"[SIMULATED NODE] POST {resp.status_code}: {payload}")
        except Exception as exc:
            print(f"[SIMULATED NODE] Error posting to {args.endpoint}: {exc}")
        if args.once:
            break
        time.sleep(args.interval)


if __name__ == "__main__":
    main()
