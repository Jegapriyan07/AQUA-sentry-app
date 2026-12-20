# AquaSentry — AI-Powered Aquaculture Outbreak Intelligence

Farmer reporting PWA, ESP32 water-quality node, spatio-temporal outbreak detection, and a role-protected fisheries investigator workflow.

**HackWithAditya 2026 Phase 2** · **Team KairosX** (`HWA26-JKN4`) · Team 104 · Hall 4.1 · 6 members

## Architecture at a glance

```mermaid
flowchart LR
  subgraph Field["Farm and farmer"]
    ESP["ESP32 node<br/>pH, temperature, TDS<br/>60-second readings"]
    FARMER["Farmer PWA<br/>English / Telugu / Hindi<br/>report, photo, voice"]
    OFFLINE["IndexedDB offline report queue"]
    MQTT["Optional MQTT broker<br/>separate bridge required"]
  end

  subgraph Firebase["Firebase trust boundary"]
    AUTH["Firebase Auth<br/>role custom claims"]
    FN["Cloud Functions<br/>verify role, validate,<br/>rate-limit, audit"]
    STORAGE[("Firebase Storage<br/>farm-scoped media")]
    REPORTS[("Firestore<br/>reports and readings")]
    WORKFLOW[("Firestore<br/>clusters, cases,<br/>advisories, audit")]
  end

  subgraph Analytics["Private analytics service"]
    TRIGGER["Report-created trigger"]
    API["FastAPI<br/>token-protected"]
    DETECTOR["ST-DBSCAN<br/>gap handling"]
  end

  ESP -->|"device token / HTTPS"| FN
  ESP -.->|optional MQTT; requires bridge to persist| MQTT
  FARMER -->|"sign in"| AUTH
  AUTH -->|"role-claimed ID token"| FARMER
  FARMER -->|"role-checked requests"| FN
  FARMER -->|"offline when disconnected"| OFFLINE
  OFFLINE -->|"flush when online"| FN
  FARMER -->|"farm-scoped photo / voice"| STORAGE
  FN --> REPORTS
  FN --> WORKFLOW
  REPORTS --> TRIGGER
  TRIGGER -->|"server-only API token"| API
  API --> DETECTOR
  DETECTOR -->|"cluster and contributing signals"| WORKFLOW
  OFFICER["Officer console<br/>priority map and case workflow"] -->|"officer/admin ID token"| FN
  FN -->|"nearby Telugu advisory<br/>within 5 km"| FARMER
```

## Phase-2 requirement map

| Requirement | Points | Checkpoint | Implementation |
| --- | ---: | --- | --- |
| R1 — Farmer reporting and water-quality node | 10 | MC-2 | Farmers report mortality, feeding drop and signs with photo/voice in Telugu; ESP32 sends pH, temperature and TDS (optional turbidity/DO) every minute. Reports/readings are farm-scoped; the farm view shows recent reports and trends. |
| R2 — Spatio-temporal detection and evaluation | 9 | MC-2 | ST-DBSCAN flags abnormal farms in a shared time window. Synthetic held-out detection is 98% with 0% false alarms; median delay is reported below. Alerts include contributing farms/signals, and missing/late reports are tested for false alerts. |
| R3 — Investigator workflow and advisory | 7 | MC-3 | Officer dashboard lists prioritized clusters with a map; officers assign visits, record lab results, close cases, send Telugu advisories to farms within 5 km, and export case history as CSV. |
| R4 — Role access and privacy | 7 | MC-3 | Farmer/officer/admin roles are checked server-side; wrong-role actions return 403. Inputs are validated, main endpoints rate-limited (429), passwords handled by Firebase Auth, secrets kept server-side, sensitive details excluded from responses/logs, and critical actions audited for admins. |
| R5 — Telugu/Hindi and accessibility | 5 | MC-4 | English/Telugu/Hindi screens and language switch, selected-language speech for key alerts, no horizontal overflow at 360 px, accessibility audit target >=90, and replayable onboarding of at most five steps. |
| NFR — Performance, tests and one-command setup | 4 | MC-4 | Detection over 500 farms under 5 seconds; sensor latency under 10 seconds; tests cover >=60% of main analytics logic and include an integration flow; Docker Compose start and one-command test script. |
| **Total** | **42** |  |  |

The PWA defaults to seeded simulation so the screens and R2 flow work without personal data. In simulation mode the role chooser uses demo-only credentials and does not provide real authentication; use Firebase Auth and role custom claims for protected data and production access.

## One-command local start

Requires Docker Desktop with Docker Compose. The first-time `.env` copy is local configuration; after that, `docker compose up --build` is the one-command start. From the repository root:

```powershell
Copy-Item .env.example .env
# Optional: replace ANALYTICS_API_TOKEN with a new local-only value.
docker compose up --build
```

Open the PWA at <http://localhost:5173> and analytics health at <http://localhost:8000/health>. `docker compose down` stops both services. The one-command quickstart uses simulated data; do not use its example token outside local development.

### Prerequisites and environment

| Tool | Required for |
| --- | --- |
| Docker Desktop with Compose | One-command simulated quickstart |
| Node.js 20 and npm | PWA, Firebase Functions, and emulator workflows |
| Python 3.11+ and pip | Analytics service and Python tests |
| Java runtime and Chrome | Firebase emulator integration and Lighthouse checks in the full test suite |
| PlatformIO CLI and an ESP32 | Optional: build, flash, and verify physical sensor hardware |

`.env.example` is a local-development template, not a production configuration. Copy it to the location used by the workflow and set only the variables needed there:

| Variable | Used by | Purpose |
| --- | --- | --- |
| `ANALYTICS_API_TOKEN` | Analytics / Firebase Functions | Shared local server-to-server token; keep it out of browser variables and logs |
| `ANALYTICS_API_URL` | Firebase Functions | Analytics API URL; use `http://127.0.0.1:8000` for local emulators |
| `VITE_DATA_MODE` | Farmer PWA | `mock` for the Docker quickstart; `firebase` for emulator-backed reports and roles |
| `VITE_USE_EMULATOR` | Farmer PWA | Enables Firebase Emulator connections for local testing |
| `VITE_FUNCTIONS_URL` | Farmer PWA | Local Firebase Functions workflow endpoint |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Farmer PWA | Firebase project/emulator client configuration; the example values are demo-only |
| `VITE_MQTT_WS_URL`, `VITE_MQTT_TOPIC` | Farmer PWA (optional) | Read-only MQTT-over-WebSocket feed; not part of Firebase persistence |
| `WIFI_SSID`, `WIFI_PASS`, device token, farm/pond IDs | ESP32 firmware (local configuration) | Device network and identity; do not commit real credentials |

For the Firebase workflow, copy `.env.example` to `firebase/functions/.env.aquasentry-demo` and to `apps/farmer-pwa/.env.local`; set the variables above as shown in the template and keep the analytics token identical in both processes. Vite `VITE_` values are public in the built client and must never contain server credentials.

## Firebase emulator: real reports, roles, and investigator actions

1. Copy `.env.example` to `firebase/functions/.env.aquasentry-demo`. Set `ANALYTICS_API_URL=http://127.0.0.1:8000` and `ANALYTICS_API_TOKEN` to the same value configured in the analytics service.
2. Start the analytics service (if not already running via Compose):

   ```powershell
   Set-Location analytics
   $env:ANALYTICS_API_TOKEN = "your-local-token"
   python -m pip install -r requirements.txt
   python -m uvicorn app:app --reload --port 8000
   ```

3. In a second terminal, install Firebase Function dependencies and start the emulators:

   ```powershell
   Set-Location firebase\functions
   npm install
   npx firebase emulators:start --config ..\firebase.json --project aquasentry-demo --only auth,firestore,functions,storage
   ```

4. In a third terminal, seed the emulator. The demo accounts use emulator-only credentials (`demo-password`):

   ```powershell
   Set-Location firebase
   $env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
   $env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
   node seed.mjs
   ```

   Seeded users: `farmer@aquasentry.demo` (`farmer`), `officer@aquasentry.demo` (`officer`) and `admin@aquasentry.demo` (`admin`). Passwords are only for the local Auth emulator.

5. Copy `.env.example` to `apps\farmer-pwa\.env.local`, set `VITE_DATA_MODE=firebase`, `VITE_USE_EMULATOR=true`, and run these commands:

   ```powershell
   Set-Location apps\farmer-pwa
   npm install
   npm run dev
   ```

   The app opens on a role chooser; farmer, officer, and admin accounts sign in separately. The route and data access are restricted by verified Firebase custom-role claims.

   The role sign-in form provides a one-click demo login in mock mode and when the Firebase Auth Emulator is enabled. These credentials are not real Gmail accounts; password for each is `demo-password`. Mock mode is only for simulated data; the emulator verifies Firebase ID tokens and role claims:

   | Role | Email |
   | --- | --- |
   | Farmer | `farmer@aquasentry.demo` |
   | Fisheries officer | `officer@aquasentry.demo` |
   | Admin | `admin@aquasentry.demo` |

6. To stream continuously changing demo water readings, open another terminal at `firebase`, set the Firestore emulator host, and run `node simulate-readings.mjs`:

   ```powershell
   Set-Location firebase
   $env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
   node .\simulate-readings.mjs
   ```

   In the farmer app, open the device selector and choose one of the Firebase demo nodes: Pond A1 (healthy), Pond B2 (watch), or Pond C3 (high risk). Readings update every 15 seconds. Stop the simulator with Ctrl+C. It refuses to run unless Firestore is a local emulator.

Cloud deployments must provision custom claims and per-device tokens securely. Never commit `.env` files, put service tokens in `VITE_` variables, or use real personal/farm data for the hackathon demo.

## Hardware reference

The ESP32 node samples every 60 seconds and sends telemetry to the Firebase `ingestReading` Function over HTTPS. Readings are timestamped in UTC; a 120-entry ring buffer retains up to two hours of readings during Wi-Fi outages and flushes them after reconnecting.

| Sensor / component | ESP32 connection | Power / notes |
| --- | --- | --- |
| DS18B20 temperature probe | GPIO 4 (1-Wire) | 4.7 kOhm pull-up from data to 3.3 V |
| Analog pH module | GPIO 34 (ADC1) | Use a voltage divider if output can exceed 3.3 V |
| Analog TDS probe | GPIO 35 (ADC1) | Keep ADC input within 0–3.3 V |
| Optional turbidity sensor | GPIO 32 (ADC1) | Divider required for a 5 V output |
| Optional dissolved-oxygen sensor | GPIO 33 (ADC1) | Keep ADC input within 0–3.3 V |
| ESP32 power | VIN / USB | Regulated 5 V; common ground |

Typical prototype hardware is an ESP32-WROOM-32, waterproof DS18B20 probe, analog pH module, TDS probe, a 4.7 kOhm pull-up, suitable voltage dividers, enclosure, and regulated 5 V supply. Turbidity and dissolved oxygen sensors are optional. Confirm each module's output voltage before connecting it to an ESP32 ADC pin.

Use ADC1 pins for analog sensors because ESP32 ADC2 conflicts with Wi-Fi. Calibrate using serial monitor at 115200 baud: `CAL_PH_7` in pH 7.00 buffer, `CAL_PH_4` in pH 4.00 buffer, and `CAL_TDS_1413` in 1413 uS/cm solution. `STATUS` reports calibration and buffered readings.

Build and flash from the repository root with PlatformIO:

```powershell
pio run -d firmware\esp32-node
pio run -d firmware\esp32-node -t upload
pio device monitor -d firmware\esp32-node -b 115200
```

Configure Wi-Fi credentials, device token, farm/pond IDs, and the deployed `ingestReading` URL only in local build configuration; shipped values are placeholders. Device tokens are checked against the device record. Never commit real credentials.

MQTT is an optional alternative transport. The firmware can publish QoS 1 readings to `aquasentry/{farmId}/{pondId}/telemetry`; the MQTT path does not write to Firestore without a separate broker bridge/consumer. Plain MQTT on port 1883 is unencrypted and must not be used over untrusted networks or with reusable credentials. The farmer PWA's optional MQTT-over-WebSocket display is separate from the Firebase ingestion pipeline.

## Tests and evaluation

Install dependencies once before running the full suite. In PowerShell from the repository root:

```powershell
Push-Location apps\farmer-pwa
npm install
Pop-Location

Push-Location firebase\functions
npm install
Pop-Location

python -m pip install -r analytics\requirements.txt
```

The test script runs PWA tests/build, analytics tests with a 60% minimum coverage threshold, Firebase Functions unit and emulator integration tests, then a 360 px Lighthouse accessibility audit. It starts the required local services itself; Java and Chrome must be installed.

```powershell
.\run-tests.ps1
```

The suite includes a 500-farm detection assertion (<5 seconds), authenticated analytics API
integration, and Firebase Emulator checks for role denial, visit/lab/closure actions, Telugu
advisory delivery within 5 km, CSV export, admin-only audit access, rate limiting, and sensor
ingest round-trip latency (<10 seconds). Lighthouse must score at least 90 for accessibility.
The telemetry latency check uses local emulators; verify real-device/network latency separately
before production acceptance. Analytics `/detect`,
`/evaluate`, and `/simulate` require `X-API-Key`; the token is server-side only. Firebase officer
evaluations proxy through the role-checked Function, not a browser-exposed key.

## Architecture and security notes

- The farmer UI uses repository interfaces, with a mock implementation for simulation and a Firebase-backed implementation for emulator or deployed use.
- Farmer reports can be queued in IndexedDB while offline. ESP32 telemetry uses a 120-entry circular buffer and retries after Wi-Fi reconnects.
- Firebase Auth assigns `farmer`, `officer`, and `admin` custom claims. Cloud Functions verify ID tokens and roles before sensitive actions; Firestore and Storage rules deny direct client writes to protected records.
- Farm identity is bound from verified claims rather than trusted from submitted payloads. Farmers see their own farm data and anonymized nearby risk summaries, not other farms' exact coordinates or report details.
- The analytics API credential is server-side only. Functions validate requests, apply Firestore-backed rate limits, and write critical actions to the admin-readable audit log.
- Risk output is an early-warning indicator, not a diagnosis. Alerts are framed as possible risk and should be confirmed by an expert or laboratory.

## Data model

| Collection / path | Important fields and purpose |
| --- | --- |
| `farms/{farmId}` | Owner UID, localized farm name, GeoPoint and geohash, risk level, historical reporting rate, latest reading |
| `farms/{farmId}/readings/{readingId}` | Pond ID, UTC timestamp, temperature, pH, TDS, salinity estimate, and simulated/live marker |
| `reports/{reportId}` | Owner UID, farm/pond IDs, mortality, feeding change, signs, media URLs, location, and report language |
| `clusters/{clusterId}` and `alerts/{alertId}` | Center, geohash, radius, time window, contributing farms, signals, severity, and confidence |
| `cases/{caseId}` | Assigned visit, laboratory result, status, timestamps, and linked cluster |
| `auditLogs/{eventId}` | Actor UID and role, action, resource ID, and server timestamp; admin-readable |

Photos and voice notes are stored under farm-scoped paths such as `reports/{farmId}/{reportId}-photo.jpg` and `reports/{farmId}/{reportId}-voice.webm`, with a 5 MB upload limit. Location and disease-related data are sensitive and must use test/emulator data for the hackathon.

## Outbreak detection and evaluation

The Python detector uses spatio-temporal DBSCAN with haversine distance and time adjacency. It groups abnormal farm signals within a common time window, reports contributing farms/signals, compares against a Kulldorff-style space-time scan, and accounts for per-farm reporting baselines and late-report watermarks. Missing data is not treated as a disease signal; gaps reduce confidence rather than create an outbreak alert.

Parameters were selected on a tuning split of 20 positive and 20 negative seeds, then evaluated on held-out seeds not used for tuning. The configuration is `spatial_eps_km=3.5`, `temporal_eps_hours=36`, `min_samples=3`, and `min_distinct_farms=3`. The held-out test contains 50 injected-outbreak seeds and 50 negative baseline seeds.

| Detector | Detection rate (target >=85%) | False alarm rate (target <=10%) | Median detection delay | TP / FP / FN / TN |
| --- | ---: | ---: | ---: | --- |
| ST-DBSCAN | 98.0% | 0.0% | 10.8 h | 49 / 0 / 1 / 50 |
| Kulldorff space-time scan | 22.0% | 0.0% | 16.0 h | 11 / 0 / 39 / 50 |

The officer-console TypeScript replay evaluates a separate streamed simulation (40 farms, 14 days) and checks gap handling:

| Stream scenario | Detection rate | False alarm rate | Median detection delay |
| --- | ---: | ---: | ---: |
| Normal reporting | 100% | 0% | 15 h |
| 30% of farms silent for the last 48 h | 98% | 0% | 15 h |
| All reports 12 h late | 100% | 0% | 27 h |
| Silent and late reports combined | 98% | 0% | 27 h |

These are synthetic regression results, not evidence of field accuracy. The test suite checks the detection and false-alarm thresholds and verifies that missing/late reports do not create alerts. Performance targets are detection over 500 farms in under 5 seconds and sensor ingest latency under 10 seconds; the latency assertion uses local emulators, so real network latency must be measured separately.

## Six-minute demo walkthrough

Plan for approximately six minutes total. Keep the emulator, seeded demo users, farm view, and officer dashboard ready before recording.

| Time | Demo actions |
| --- | --- |
| 0:00–0:30 | Introduce AquaSentry and point out the architecture diagram above: farmer/device inputs, Firebase security boundary, analytics, and officer workflow. |
| 0:30–1:35 | R1/R5: switch the farmer PWA to Telugu; replay onboarding; submit a mortality/feeding/signs report with a photo or voice note; show the farm-scoped report and recent trend. |
| 1:35–2:15 | R1: show pH, temperature, and TDS with timestamps. State clearly whether readings come from the physical ESP32 or simulator; mention the 60-second sampling interval. |
| 2:15–3:10 | R2: show the prioritized outbreak cluster/map, contributing farms and signals, held-out detection/false-alarm/delay results, and a missing/late-report scenario. |
| 3:10–4:20 | R3: as officer, assign a visit, record a lab result, close the case, send a Telugu advisory to farms within 5 km, and export case history to CSV. |
| 4:20–5:10 | R4: show the admin audit entry, demonstrate farmer denial for an admin-only action (403), and trigger the rate limit (429). Do not expose tokens or sensitive farm locations. |
| 5:10–5:45 | R5: show the 360 px layout, selected-language alert speech, and replayable onboarding; briefly demonstrate the language switch if not shown earlier. |
| 5:45–6:00 | NFR: show the saved test output and 500-farm runtime result; state that `docker compose up --build` starts the simulated demo and that emulator/test data is used. |

## Submission checklist

- [ ] Run `.\run-tests.ps1` on a clean environment and retain the output as test evidence.
- [ ] Demonstrate the ESP32 with pH, temperature, and TDS sensors sending every minute, or label simulator data clearly.
- [ ] Record and submit the six-minute end-to-end demo walkthrough above.
- [ ] Push Phase-2 commits from each team member and tag the reviewed submission commit `phase2-final`.
- [ ] Submit this README as the single documentation file; its architecture diagram, setup, environment variables, tests, evaluation, hardware reference, data model, and demo walkthrough are included above.
- [ ] Use free/open-source or sandbox tools only and no real personal or farm data.
