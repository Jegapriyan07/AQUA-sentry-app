# AquaSentry R2 Analytics Evaluation

## Methodology (No Cherry-Picking)
- **Tuning Split**: 20 positive outbreak seeds (`0..19`) + 20 negative baseline seeds (`500..519`).
  Selected parameters via validation grid search: `spatial_eps_km=3.5`, `temporal_eps_hours=36.0`, `min_samples=3`, `min_distinct_farms=3`.
- **Held-Out Test Split**: 50 positive outbreak seeds (`100..149`) + 50 negative baseline seeds (`200..249`), never seen during tuning.

## Held-Out Test Results

| Detector | Detection Rate (Target >=85%) | False Alarm Rate (Target <=10%) | Median Detection Delay | TP / FP / FN / TN |
| --- | --- | --- | --- | --- |
| **ST-DBSCAN** | **98.0%** | **0.0%** | **10.8 h** | 49 / 0 / 1 / 50 |
| **Kulldorff Space-Time Scan** | 22.0% | 0.0% | 16.0 h | 11 / 0 / 39 / 50 |

## Plots
- `docs/plots/detector_comparison.png`
- `docs/plots/st_dbscan_confusion.png`

## In-Browser Replay (Officer Console)
The officer console runs a TypeScript port of the same ST-DBSCAN detector (`apps/farmer-pwa/src/services/outbreak.ts`) on a seeded simulated dataset (40 farms, 14 days, injected outbreaks plus clean controls), using the same parameters and the same held-out seed ranges (`100..149` positive, `200..249` negative). Detection is replayed as a stream: an event only counts once it has been ingested, delay is measured from outbreak onset to the first hour a cluster overlaps the injected farms, and a false alarm is any cluster raised on a clean control at any 6-hour step.

| Scenario | Detection Rate | False Alarm Rate | Median Detection Delay |
| --- | --- | --- | --- |
| Normal reporting | 100% | 0% | 15 h |
| 30% of farms silent for the last 48 h | 98% | 0% | 15 h |
| All reports 12 h late | 100% | 0% | 27 h |
| Silent + late combined | 98% | 0% | 27 h |

These figures are reproduced by `npm test` (`src/test/outbreak.test.ts`), which asserts detection `>= 85%`, false alarms `<= 10%`, and that missing or late reports never raise outbreak alerts. The simulator is synthetic, so treat the numbers as a regression check rather than field accuracy.
