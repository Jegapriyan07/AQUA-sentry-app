# AquaSentry — AI-Powered Shrimp Health Assistant

Voice-first, bilingual (English + Telugu) shrimp aquaculture assistant, IoT pond monitoring node, and ST-DBSCAN regional outbreak early-warning system.

## Repository Layout
- `apps/farmer-pwa/` — React + Vite + TypeScript + Tailwind PWA (6 reference screens, R1 reporting/trends, and `/officer` R2 console)
- `apps/officer-console/` — Officer console module documentation (served at `/officer` inside the unified PWA)
- `analytics/` — Python 3.11+ FastAPI service (ST-DBSCAN, Kulldorff space-time scan, geopandas simulator, 50-seed evaluation, pytest)
- `firmware/esp32-node/` — PlatformIO Arduino firmware for ESP32 (pH, DS18B20, TDS, ring buffer, serial calibration)
- `firmware/tools/fake_node.py` — Simulated node fallback (`simulated=True`)
- `firebase/` — Firestore & Storage security rules, composite indexes, Cloud Functions, emulator seed script
- `docs/` — Architecture, schema, hardware wiring/BOM, evaluation report + plots, 5-minute demo script

## Quickstart (One-Command Local Run)

### 1. Run Frontend PWA (Phase A Simulated Mode — Zero Backend Needed)
```bash
cd aquasentry/apps/farmer-pwa
npm install
npm run dev
```

### 2. Run Python Analytics API (Phase B R2 Engine)
```bash
cd aquasentry/analytics
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```
To connect the PWA's Officer Console to the live FastAPI `/evaluate` endpoint, set `VITE_ANALYTICS_URL=http://127.0.0.1:8000` in `apps/farmer-pwa/.env.local`.

### 3. Run All Tests
```bash
# Frontend + Security Rules structural tests
cd aquasentry/apps/farmer-pwa && npm test

# Python Analytics + Gap-Handling tests
cd aquasentry/analytics && python -m pytest -v
```
