# AquaSentry — AI-Powered Shrimp Health Assistant

Voice-first, trilingual (English, Hindi, Telugu) shrimp aquaculture assistant, IoT pond monitoring node, and ST-DBSCAN regional outbreak early-warning system.

## Repository Layout
- `apps/farmer-pwa/` — React + Vite + TypeScript + Tailwind PWA (farmer pond, health, market/weather insights, accessibility, sensor connections, and `/officer` console)
- `apps/officer-console/` — Officer console module documentation (served at `/officer` inside the unified PWA)
- `analytics/` — Python 3.11+ FastAPI service (ST-DBSCAN, Kulldorff space-time scan, geopandas simulator, 50-seed evaluation, pytest)
- `firmware/esp32-node/` — PlatformIO Arduino firmware for ESP32 (pH, DS18B20, TDS, ring buffer, serial calibration)
- `firmware/tools/fake_node.py` — Simulated node fallback (`simulated=True`)
- `firebase/` — Firestore & Storage security rules, composite indexes, Cloud Functions, emulator seed script
- `docs/` — Architecture, schema, hardware wiring/BOM, evaluation report + plots, 5-minute demo script

## Quickstart (One-Command Local Run)

### 1. Run Frontend PWA (No Backend Needed)
```bash
cd aquasentry/apps/farmer-pwa
npm install
npm run dev
```
The pond feed is always live: pick a sensor node from the **LIVE** chip and readings stream every ~3 s. Without paired hardware the node streams simulated values; choose **Connect USB sensor** (Chrome/Edge, Web Serial) to read an ESP32 running `firmware/esp32-node` (`[SAMPLE] T=.. pH=.. TDS=.. Sal=..` lines or JSON lines). If the hardware goes quiet for 30 s the feed falls back to the node simulation.

The officer console (`/officer`) runs the R2 ST-DBSCAN detector and evaluation in the browser on a seeded simulated dataset (40 farms, 14 days, injected outbreaks, missing/late-report scenarios), so it needs no server.

The Home screen shows location-based current weather from Open-Meteo and opens a five-day forecast and climate guidance at `/weather`. The default area is Bhimavaram until the farmer grants location access; the app background changes subtly with sunny, cloudy, rainy or storm conditions. **Farm investments & market prices** at `/insights` contains editable shrimp, seed and fertilizer planning quotes saved on the device; these are illustrative, not live market data, so farmers should enter current supplier and buyer rates. Optional MQTT-over-WebSocket sensor readings can be enabled with `VITE_MQTT_WS_URL=wss://...` and `VITE_MQTT_TOPIC=aquasentry/pond/+/reading`. The subscribed topic must provide JSON readings with `temperature`, `ph`, `tds` and `salinity` (or the existing serial sample format). Configure broker-side read-only access; never put reusable broker secrets in `VITE_` variables. Farmers can register a pond node from the device picker; registration is stored in this browser and does not provision firmware or a cloud node. The walkthrough opens after a connected node provides its first reading and can be replayed from the device picker; optional videos use `VITE_FARMER_TUTORIAL_VIDEO_EN`, `VITE_FARMER_TUTORIAL_VIDEO_HI` and `VITE_FARMER_TUTORIAL_VIDEO_TE`.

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
