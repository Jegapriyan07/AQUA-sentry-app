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
