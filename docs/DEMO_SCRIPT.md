# AquaSentry Three-Minute Demo Script

## Preparation

- Start the analytics service and Firebase Auth/Firestore/Functions/Storage emulators.
- Seed with `firebase/seed.mjs`; use only the demo accounts and test data described in the README.
- Open the PWA on a desktop and a 360 px mobile viewport. Pair an ESP32 if available; otherwise label the sensor feed as simulated.

## 0:00–0:35 — Farmer reporting and accessibility (R1, R5)

Open the farmer PWA and switch to Telugu. Show the mobile layout, accessibility controls and replayable onboarding. Open **Report Issue**, record a voice note or attach a photo, enter mortality, feeding drop and shrimp signs, and submit. Show the saved report and its farm-scoped location in Farm View.

## 0:35–1:05 — Water-quality node and outbreak evidence (R1, R2)

Open Pond Status and show pH, temperature and TDS (plus optional turbidity/DO) with the latest timestamp. Clearly identify a simulator feed if hardware is not connected. Open the officer console, show the prioritized outbreak cluster/map, contributing signals and the ST-DBSCAN evaluation; report detection rate, false alarm rate and median delay from `docs/evaluation.md`. Toggle the missing/late-report scenario and show that missing data is not treated as an outbreak signal.

## 1:05–2:10 — Investigator workflow and advisory (R3)

Sign in at the workflow panel as `officer@aquasentry.demo`. Select the seeded cluster, assign a visit and time, record a lab result, then close the case. Send the Telugu advisory; show the recipient count and its appearance in the farmer's Nearby Alerts screen. Export case history as CSV.

## 2:10–2:45 — Roles and audit trail (R4)

Sign out and sign in as `admin@aquasentry.demo`. Load the audit log and point out the visit, lab, case-close and advisory events. Sign in as the farmer and show that the admin audit endpoint is denied. Demonstrate the 429 response by making six `/evaluate` calls in one minute as the officer (the endpoint permits five per minute); do not expose the ID token in the recording.

## 2:45–3:00 — Test and setup evidence (NFR)

Show successful `npm test`, `npm run build`, `python -m pytest -q`, and `npm test` from `firebase/functions`; show the 500-farm runtime check and `docker compose up --build`. State that hardware, evaluation data and Firebase credentials are test/emulator-only.
