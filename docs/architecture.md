# AquaSentry Architecture

## System Overview
AquaSentry connects pond-side IoT telemetry, voice-first farmer reporting (English, Hindi + Telugu), and spatio-temporal outbreak clustering into one unified architecture:

```text
[ESP32 Sensor Node] ──HTTPS POST (60s)──▶ [Firebase Function: ingestReading] ──▶ [Firestore farms/{id}/readings]
                                                                                          │
[Farmer PWA (Vite/TS)] ──Media + GPS──▶ [Firebase Storage & Firestore reports] ───────────┼──▶ [R2 Officer Console]
        │                                          │                                      │
        └─ Offline IndexedDB Queue                 ▼                                      ▲
                                    [onReportCreated Trigger]                             │
                                                   │                                      │
                                                   ▼                                      │
                                    [Python FastAPI Analytics (/detect, /evaluate)] ──────┘
                                       ├─ ST-DBSCAN (Haversine km × Temporal h)
                                       ├─ Kulldorff Space-Time Scan
                                       └─ Gap Handler (Watermark + Baseline Rate)
```

## Key Design Decisions
1. **Repository Boundary**: All UI screens depend strictly on `PondRepository`, `ReportRepository`, `AlertRepository`, `ClusterRepository`, and `HealthClassifier` (`src/repositories/types.ts`). Phase A uses `MockRepository`; Phase B swaps to `FirebaseRepository` with zero UI rewrites.
2. **Offline-First Field Reliability**: Farmer reports submitted without connectivity persist in IndexedDB (`aquasentry-offline-db`) and flush automatically on `window.online`. ESP32 nodes maintain a 120-entry circular ring buffer for Wi-Fi outages.
3. **Honest Disease Risk Framing**: `RuleBasedHealthClassifier` fuses water-quality deviations, reported clinical signs, and 10 km cluster context. Output is always phrased as *"Possible"* and paired with *"Please confirm with an expert or lab test."*
4. **Gap-Safe Regional Clustering**: Missing reports are never converted into disease signals. `assess_reporting_gaps()` checks per-farm reporting baselines and watermarks late arrivals (`6 h` grace window), lowering cluster confidence to `reduced_data_gap` instead of firing false outbreak alerts.
