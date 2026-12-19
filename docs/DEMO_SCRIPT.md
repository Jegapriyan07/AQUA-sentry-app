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
   - Use the **English / हिन्दी / తెలుగు** picker at the bottom to switch language. Every screen and tab you open is read aloud in that language (Web Speech `en-IN` / `hi-IN` / `te-IN`).
   - Open the **Accessibility** button (top-left) to show text size, background colour, high contrast and the voice-announcement switch.
2. **Live Pond Sensors (`0:30–1:15`)**:
   - Tap the **LIVE · Pond A1** chip to pick a sensor device (AquaNode B2 / C3, or *Connect USB sensor* for a real ESP32 over Web Serial). Readings keep streaming every ~3 s.
   - Open **Pond Status**: values and `"Last updated"` tick live. Tap **Temperature** to open the 24 h / 7 d trend sheet with the safe-range band.
   - Press **Test Alert** in the top strip: the banner flips to red/amber as the live feed drifts out of the safe range.
3. **Check Shrimp & Health Result (`1:15–1:45`)**:
   - Open **Check Shrimp**. The shutter uses the live camera preview when permission is granted, otherwise it opens the phone camera app directly; the gallery button picks an existing photo. **Demo Sample** is the no-camera fallback.
   - Inspect **Health Result**: shows *"Possible: White Spot Syndrome (WSSV)"*, Risk Level `High`, the *"Why?"* evidence icons, and *"Please confirm with an expert or lab test."*
4. **Voice/Photo Report + Offline Queue (`1:45–2:30`)**:
   - Open **Report Issue**: tap **Speak to Fill the Form** (or select Mortality `Many`, Feeding `Much Less`, Signs `White Spots`), attach a photo, record a voice note, and submit.
   - Submitting opens **Farm View** automatically: confirm the new report (stored with its GPS farm location) appears in the timeline and as a highlighted pin on the Leaflet **Farm Map**, alongside live water-quality charts.
   - Tap **Run evaluation** under the map: the ST-DBSCAN evaluation runs and the flagged outbreak cluster (`CLU-AP-2026-01`) is drawn on the map with its affected farms in red.
5. **Voice-over nudge**: leave any farmer screen untouched for 10 s — the screen fades out and a **Listen** button pops out; tap it to hear that screen read aloud.

---

## Part 2 — R2 Regional Outbreak Detection (2.5 minutes)
1. **Nearby Farmer Context (`2:30–3:00`)**:
   - Open **Nearby Alerts** to view the 10 km red risk ring (`3 High Risk / 5 Under Watch / 12 No Risk`) and tap **View Details**.
2. **Officer Console — Map & Alert Detail (`3:00–3:45`)**:
   - Switch to **Officer Console** (`/officer`), a full-width desktop console with sidebar navigation, KPI cards, a large map and alert panel.
   - On **Outbreaks**, scrub the timeline slider from `D1` to `D14` (or press **Play**) to watch the flagged cluster appear on the map around day `D10–D11`.
   - Open **Alerts** to inspect the cluster: contributing farms with their individual signals, per-signal farm counts, window, confidence and recommended action.
3. **Real ST-DBSCAN Evaluation & Gap Test (`3:45–5:00`)**:
   - Open **Evaluation** and click **Run Evaluation**. The ST-DBSCAN replay runs in the browser (or against FastAPI `POST /evaluate` when `VITE_ANALYTICS_URL` is set) on held-out simulated outbreaks and clean controls, then shows detection rate (`>= 85%`), false-alarm rate (`<= 10%`), median detection delay, the confusion matrix and the Detected vs Injected chart.
   - Open **Gap Test**, toggle **"Simulate missing/late reports"** to see the map and reporting KPIs react, then click **Run gap evaluation**: 30% of farms silent for 48 h and every report 12 h late still produce `0` false outbreak alerts.
