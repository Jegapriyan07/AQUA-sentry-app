# AquaSentry 5-Minute Live Demo Script

## Preparation (1 terminal each)
1. Start Python Analytics API:
   ```bash
   cd analytics && uvicorn app:app --port 8000
   ```
2. Start Farmer PWA:
   ```bash
   cd apps/farmer-pwa && npm run dev
   ```
3. *(Optional hardware / emulator)*: Start Firebase emulators + `python firmware/tools/fake_node.py --once`.

---

## Part 1 — R1 Farmer Experience (2.5 minutes)
1. **Home & Language Switch (`0:00–0:30`)**:
   - Open the Farmer PWA. Point out the centered phone frame, AquaSentry logo, `"Tap & Speak"` card, and 2×2 action grid.
   - Tap **"English ⌄"** at the bottom → switch to **"తెలుగు"**; tap the header speaker icon to hear Web Speech Telugu TTS (`te-IN`).
2. **Live Pond Sensors & Anomaly Injection (`0:30–1:15`)**:
   - Open **Pond Status**: show `28.5 °C`, `pH 7.8`, `TDS 1,240 ppm`, `Salinity 18.5 ppt` with green checks and `"Last updated: Just now"`.
   - Tap **Temperature** to open the 24 h / 7 d trend sheet with the safe-range band.
   - Toggle **"Demo 2s"** + **"Inject Anomaly"** in the top bar: watch the banner flip to red/amber and values drift outside safe range.
3. **Check Shrimp & Health Result (`1:15–1:45`)**:
   - Open **Check Shrimp**, tap **Demo Sample** (or capture camera photo).
   - Inspect **Health Result**: shows *"Possible: White Spot Syndrome (WSSV)"*, Risk Level `High`, the *"Why?"* evidence icons, and *"Please confirm with an expert or lab test."*
4. **Voice/Photo Report + Offline Queue (`1:45–2:30`)**:
   - Open **Report Issue**: tap **Speak in Telugu / English to Fill** (or select Mortality `Many`, Feeding `Much Less`, Signs `White Spots`), attach a photo, record a voice note, and submit.
   - View **Farm View** to confirm the report appears in the timeline alongside live water-quality charts.

---

## Part 2 — R2 Regional Outbreak Detection (2.5 minutes)
1. **Nearby Farmer Context (`2:30–3:00`)**:
   - Open **Nearby Alerts** to view the 10 km red risk ring (`3 High Risk / 5 Under Watch / 12 No Risk`) and tap **View Details**.
2. **Officer Console — Map & Alert Detail (`3:00–3:45`)**:
   - Switch to **Officer Console** (`/officer`).
   - On **Outbreaks**, scrub the timeline slider from `D1` to `D14` (or press **Play**) to watch the cluster emerge around Bhimavaram NE.
   - Open **Alerts** to inspect cluster `CLU-AP-2026-01` and multi-farm signals (`mortality ↑ 4 farms, feeding ↓ 5 farms, pH drift 3 farms`).
3. **Real ST-DBSCAN Evaluation & Gap Test (`3:45–5:00`)**:
   - Open **Evaluation** and click **Run Evaluation** (hits FastAPI `POST /evaluate` when running on port 8000): displays `98%` detection rate (`>= 85%` Target Met), `0%` false alarm rate (`<= 10%` Target Met), `10.8h` median delay, and the Detected vs Injected bar chart.
   - Open **Gap Test** and toggle **"Simulate missing/late reports (30% silent 48h)"**: confirm `0` false outbreak alerts fire and status reads *"Data gap, confidence reduced"*.
