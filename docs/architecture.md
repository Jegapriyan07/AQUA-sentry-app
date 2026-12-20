# AquaSentry Architecture

## System Overview
AquaSentry connects pond-side IoT telemetry, voice-first farmer reporting (English, Hindi + Telugu), and spatio-temporal outbreak clustering into one unified architecture:

```text
[ESP32 Sensor Node] ──HTTPS (default)──▶ [Firebase ingestReading] ──▶ [Firestore farms/{id}/readings]
        └─ optional MQTT QoS 1─────────▶ [HiveMQ] (separate consumer needed for Firestore)
                                                            │
[Farmer PWA] ──Firebase Auth ID token──▶ [Firebase Function: /reports]
    │                                            │
    ├─ Photo/voice ──farm-scoped upload──▶ [Firebase Storage]
    └─ Offline IndexedDB Queue                    ▼
                                          [Firestore reports/{id}]
                                                  │
                                                  ▼
                                       [onReportCreated Trigger]
                                                  │ service API token
                                                  ▼
                                       [Python FastAPI Analytics]
                                        ├─ ST-DBSCAN (Haversine × time)
                                        ├─ Kulldorff space-time scan
                                        └─ gap handler + evaluation
                                                  │
                                                  ▼
                                    [Private clusters + alerts in Firestore]
                                                  │ officer/admin ID token
                                                  ▼
                                   [Officer Console + Workflow Function]
                                    ├─ visits, lab results, case closure
                                    ├─ Telugu advisory fan-out (≤5 km)
                                    ├─ case-history CSV export
                                    └─ admin-only audit view
```

## Key Design Decisions
1. **Repository Boundary**: All UI screens depend strictly on `PondRepository`, `ReportRepository`, `AlertRepository`, `ClusterRepository`, and `HealthClassifier` (`src/repositories/types.ts`). Phase A uses `MockRepository`; Phase B swaps to `FirebaseRepository` with zero UI rewrites.
2. **Offline-First Field Reliability**: Farmer reports submitted without connectivity persist in IndexedDB (`aquasentry-offline-db`) and flush automatically on `window.online`. ESP32 nodes maintain a 120-entry circular ring buffer for Wi-Fi outages.
3. **Honest Disease Risk Framing**: `RuleBasedHealthClassifier` fuses water-quality deviations, reported clinical signs, and 10 km cluster context. Output is always phrased as *"Possible"* and paired with *"Please confirm with an expert or lab test."*
4. **Gap-Safe Regional Clustering**: Missing reports are never converted into disease signals. `assess_reporting_gaps()` checks per-farm reporting baselines and watermarks late arrivals (`6 h` grace window), lowering cluster confidence to `reduced_data_gap` instead of firing false outbreak alerts.
5. **Least-Privilege Access**: Firebase ID tokens carry server-assigned `farmer`, `officer`, or `admin` custom claims. Report creation and all investigator mutations go through Functions; Firestore rules deny client writes for sensitive reports, readings, cases, audit logs, and device tokens. Farmers receive nearby risk counts and an anonymized alert summary rather than other farms' exact coordinates or report details.
6. **Server-Only Analytics Credential**: Firebase Functions call the Python service with `X-API-Key`; the credential is not sent to the browser. Main Function endpoints verify the Firebase role, validate payloads, apply Firestore-backed rate limits, and write critical actions to the admin-readable audit log.
7. **Optional MQTT Telemetry**: ESP32 nodes can publish to a concrete farm/pond telemetry topic and subscribe to the configured MQTT filter. MQTT replaces the node's HTTPS transport when enabled; it requires a separate broker consumer to persist readings to Firestore.
