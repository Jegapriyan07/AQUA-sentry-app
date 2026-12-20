# AquaSentry — AI-Powered Aquaculture Outbreak Intelligence

Farmer reporting PWA, ESP32 water-quality node, spatio-temporal outbreak detection, and a role-protected fisheries investigator workflow.

## Phase-2 requirement map

| Requirement | Implementation |
| --- | --- |
| R1 — Farmer reporting + water-quality node | React PWA supports mortality, feeding drop, signs, photo/voice notes, Telugu input, offline queue, farm readings and trends. ESP32 firmware samples pH, DS18B20 temperature, TDS, optional turbidity/DO every 60 seconds and posts through authenticated Firebase Functions. |
| R2 — Outbreak detection + evaluation | Python ST-DBSCAN with scikit-learn and GeoPandas/pandas GeoDataFrames, haversine space, time adjacency, per-farm reporting baselines and late-report watermarks; Kulldorff-style comparison; held-out evaluation in [docs/evaluation.md](./docs/evaluation.md). |
| R3 — Investigator workflow | React + Leaflet officer console supports visit assignment, lab results, case closure, Telugu advisories to registered farms within 5 km, priority clusters/map and CSV case-history export. |
| R4 — Roles + privacy | Firebase Auth custom claims (`farmer`, `officer`, `admin`), server-verified ID tokens, role-checked Functions, Firestore/Storage rules, validated inputs, Firestore-backed rate limiting, Firebase-managed password hashing, and admin-only audit table/view. |
| R5 — Languages + accessibility | English, Telugu and Hindi translations, language switch, Web Speech API voice, responsive farmer PWA and replayable onboarding. |
| NFR — Performance + tests + setup | Analytics service token, automated frontend/Python/Functions tests, 500-event performance check, Docker Compose quickstart and this setup guide. |

The PWA defaults to seeded simulation so the screens and R2 flow work without personal data. In simulation mode the role chooser uses demo-only credentials and does not provide real authentication; use Firebase Auth and role custom claims for protected data and production access.

## One-command local start

Requires Docker Desktop with Compose. From the repository root:

```powershell
Copy-Item .env.example .env
# Replace ANALYTICS_API_TOKEN in .env with a new local-only value.
docker compose up --build
```

Open the PWA at <http://localhost:5173> and analytics health at <http://localhost:8000/health>. `docker compose down` stops both services. The one-command quickstart uses simulated data; do not use its example token outside local development.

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
   Set-Location firebase/functions
   npm install
   Set-Location ..
   firebase emulators:start --project aquasentry-demo --only auth,firestore,functions,storage
   ```

4. In a third terminal, seed the emulator. The demo accounts use emulator-only credentials (`demo-password`):

   ```powershell
   Set-Location firebase
   $env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
   $env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
   node seed.mjs
   ```

   Seeded users: `farmer@aquasentry.demo` (`farmer`), `officer@aquasentry.demo` (`officer`) and `admin@aquasentry.demo` (`admin`). Passwords are only for the local Auth emulator.

5. Copy `.env.example` to `apps/farmer-pwa/.env.local`, set `VITE_DATA_MODE=firebase`, `VITE_USE_EMULATOR=true`, and run `npm install` then `npm run dev` from `apps/farmer-pwa`. The app opens on a role chooser; farmer, officer, and admin accounts sign in separately. The route and data access are restricted by verified Firebase custom-role claims.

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

## Hardware

See [docs/hardware.md](./docs/hardware.md) for wiring and calibration. Build `firmware/esp32-node` with PlatformIO. Configure Wi-Fi, device token, farm/pond IDs, and the deployed `ingestReading` URL locally as build flags; the shipped strings are placeholders. Device tokens are verified against `devices/{farmId}` and the firmware's offline ring buffer retains up to 120 readings.

## Tests and evaluation

Run the full automated suite from the repository root. Install the PWA and Functions npm
dependencies and analytics Python requirements first; the script also starts Firebase Auth,
Firestore, and Functions emulators for the integration checks, then starts the PWA for its
360 px Lighthouse accessibility audit. Java and Chrome are required by the checks.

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

## One-page architecture

```mermaid
flowchart LR
  ESP[ESP32: pH, DS18B20, TDS, optional DO/turbidity] -->|Device token, 60s HTTPS| ING[Firebase ingestReading]
  ING --> READ[(Firestore farm readings)]
  PWA[React farmer PWA: English, Telugu, Hindi] -->|Firebase ID token, farmer role| API[Role-checked Firebase Functions]
  PWA -->|Farm-scoped image/audio| STORE[(Firebase Storage)]
  API -->|Validate, rate-limit, bind farm from claims| REPORTS[(Firestore reports)]
  REPORTS --> TRIGGER[onReportCreated]
  TRIGGER -->|Server-only API key| ANALYTICS[FastAPI: ST-DBSCAN + gap handling]
  ANALYTICS --> CLUSTERS[(Private clusters and alerts)]
  OFFICER[Officer console + Leaflet map] -->|Officer/admin ID token| API
  API --> CASES[(Cases + audit log)]
  API -->|Telugu advisory, <=5 km| FARMS[(Per-farm advisory inbox + FCM)]
  API -->|Anonymized nearby summary| PWA
```

## Architecture and demo evidence

- One-page system view and security boundaries: [docs/architecture.md](./docs/architecture.md)
- Held-out R2 metrics, gap scenarios, plots: [docs/evaluation.md](./docs/evaluation.md)
- Existing demo walkthrough: [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)
- Firestore schema: [docs/schema.md](./docs/schema.md)

For final submission, record a three-minute video using a real/USB sensor or the clearly labelled simulator, show the officer workflow and test output, and tag the reviewed commit `phase2-final`. The repository does not fabricate physical sensor evidence or a recording.
