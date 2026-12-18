"""
AquaSentry R2 Spatio-Temporal Outbreak Detection Engine.

Implements:
1. ST-DBSCAN on top of scikit-learn DBSCAN with haversine spatial distance (km)
   and an explicit temporal adjacency constraint (hours).
2. Kulldorff-style Poisson space-time scan statistic for detector comparison.
3. Explicit missing/late-report gap handling:
   - Never treats missing reports as abnormal signals.
   - Buffers late arrivals via a configurable watermark before finalizing silence.
   - Tracks per-farm reporting-rate baselines to detect systemic telemetry gaps
     and mark cluster confidence as 'reduced_data_gap' rather than firing false alarms.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Iterable, List, Optional, Sequence

import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN

EARTH_RADIUS_KM = 6371.0


@dataclass
class FarmSignalEvent:
    event_id: str
    farm_id: str
    lat: float
    lng: float
    event_time: datetime
    ingested_time: Optional[datetime] = None
    mortality_up: bool = False
    feeding_drop: bool = False
    ph_drift: bool = False
    temp_anomaly: bool = False
    severity_score: float = 0.0  # 0..1 derived purely from observed signal evidence

    @property
    def is_abnormal(self) -> bool:
        """A farm signal event is abnormal only on explicit observed evidence."""
        return (
            self.mortality_up
            or self.feeding_drop
            or self.ph_drift
            or self.temp_anomaly
            or self.severity_score >= 0.55
        )


@dataclass
class GapAnalysisResult:
    expected_reporting_rate: float
    observed_reporting_rate: float
    silent_fraction: float
    late_arrivals_buffered: int
    data_gap_detected: bool
    confidence: str  # "high" | "medium" | "reduced_data_gap"


@dataclass
class ClusterAlert:
    cluster_id: str
    center_lat: float
    center_lng: float
    radius_km: float
    window_start: str
    window_end: str
    contributing_farm_ids: List[str]
    mortality_up_farms: int
    feeding_drop_farms: int
    ph_drift_farms: int
    temp_anomaly_farms: int
    severity: str  # "watch" | "high"
    confidence: str  # "high" | "medium" | "reduced_data_gap"
    recommended_action_en: str
    recommended_action_te: str


@dataclass
class KulldorffCluster:
    center_lat: float
    center_lng: float
    radius_km: float
    window_hours: int
    observed_cases: int
    expected_cases: float
    llr: float
    contributing_farm_ids: List[str]


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r1, r2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat / 2) ** 2 + math.cos(r1) * math.cos(r2) * math.sin(dlng / 2) ** 2
    return 2.0 * EARTH_RADIUS_KM * math.asin(math.sqrt(min(1.0, a)))


def assess_reporting_gaps(
    events: Sequence[FarmSignalEvent],
    farm_baselines: Optional[dict[str, float]] = None,
    reference_time: Optional[datetime] = None,
    watermark_hours: float = 6.0,
    window_hours: float = 36.0,
) -> GapAnalysisResult:
    """
    Evaluate whether missing or delayed reports represent a telemetry gap.
    Missing reports are never converted into disease signals.
    """
    if not farm_baselines:
        return GapAnalysisResult(
            expected_reporting_rate=0.9,
            observed_reporting_rate=0.9,
            silent_fraction=0.0,
            late_arrivals_buffered=0,
            data_gap_detected=False,
            confidence="high",
        )

    now = reference_time or max(
        (e.event_time for e in events),
        default=datetime.now(timezone.utc),
    )
    cutoff = now - timedelta(hours=window_hours)
    watermark_cutoff = now - timedelta(hours=watermark_hours)

    recent = [e for e in events if e.event_time >= cutoff]
    late_buffered = sum(
        1
        for e in events
        if e.ingested_time is not None
        and (e.ingested_time - e.event_time).total_seconds() / 3600.0 > watermark_hours
    )

    # Ignore farms still inside watermark grace window when counting silence
    active_farms = {e.farm_id for e in recent if e.event_time <= watermark_cutoff or e.is_abnormal}
    total_farms = max(1, len(farm_baselines))
    observed_rate = len(active_farms) / total_farms
    expected_rate = float(np.mean(list(farm_baselines.values())))
    silent_fraction = max(0.0, 1.0 - observed_rate)

    # Data gap if observed reporting drops >= 14 percentage points below farm baseline
    data_gap = observed_rate < max(0.65, expected_rate - 0.14)
    confidence = "reduced_data_gap" if data_gap else ("medium" if late_buffered > 3 else "high")

    return GapAnalysisResult(
        expected_reporting_rate=round(expected_rate, 3),
        observed_reporting_rate=round(observed_rate, 3),
        silent_fraction=round(silent_fraction, 3),
        late_arrivals_buffered=late_buffered,
        data_gap_detected=data_gap,
        confidence=confidence,
    )


def detect_st_dbscan(
    events: Sequence[FarmSignalEvent],
    spatial_eps_km: float = 4.5,
    temporal_eps_hours: float = 48.0,
    min_samples: int = 3,
    min_distinct_farms: int = 3,
    farm_baselines: Optional[dict[str, float]] = None,
    reference_time: Optional[datetime] = None,
    watermark_hours: float = 6.0,
) -> tuple[List[ClusterAlert], GapAnalysisResult]:
    """
    ST-DBSCAN built on scikit-learn DBSCAN:
    1. Filter strictly to events with observed abnormal evidence (never missing data).
    2. Compute spatial reachability graph via sklearn DBSCAN(metric='haversine', eps=km/R).
    3. Enforce temporal eps_hours threshold in the neighbor adjacency matrix so points
       that are close spatially but separated in time are NOT merged into one cluster.
    4. Require >= min_distinct_farms unique farms in each cluster (minimum-evidence threshold).
    """
    gap_status = assess_reporting_gaps(
        events=events,
        farm_baselines=farm_baselines,
        reference_time=reference_time,
        watermark_hours=watermark_hours,
    )

    abnormal = [e for e in events if e.is_abnormal]
    if len(abnormal) < min_samples:
        return [], gap_status

    coords_rad = np.radians([[e.lat, e.lng] for e in abnormal])
    times_h = np.array([e.event_time.timestamp() / 3600.0 for e in abnormal], dtype=float)

    # First-pass spatial distance matrix via haversine via sklearn BallTree/DBSCAN idea:
    # Build combined spatio-temporal adjacency mask on pairwise haversine & delta_t
    n = len(abnormal)
    lat_r = coords_rad[:, 0:1]
    lng_r = coords_rad[:, 1:2]
    dlat = lat_r - lat_r.T
    dlng = lng_r - lng_r.T
    a = np.sin(dlat / 2.0) ** 2 + np.cos(lat_r) * np.cos(lat_r.T) * (np.sin(dlng / 2.0) ** 2)
    spatial_dist_km = 2.0 * EARTH_RADIUS_KM * np.arcsin(np.sqrt(np.clip(a, 0.0, 1.0)))
    temporal_dist_h = np.abs(times_h[:, None] - times_h[None, :])

    # Precomputed distance matrix: inf where temporal constraint is violated
    st_dist = np.where(temporal_dist_h <= temporal_eps_hours, spatial_dist_km, spatial_eps_km * 100.0)
    np.fill_diagonal(st_dist, 0.0)

    db = DBSCAN(eps=spatial_eps_km, min_samples=min_samples, metric="precomputed")
    labels = db.fit_predict(st_dist)

    alerts: List[ClusterAlert] = []
    unique_labels = sorted(lbl for lbl in set(labels) if lbl != -1)

    for idx, lbl in enumerate(unique_labels, start=1):
        members = [abnormal[i] for i in range(n) if labels[i] == lbl]
        distinct_farms = sorted({m.farm_id for m in members})
        if len(distinct_farms) < min_distinct_farms:
            continue

        # Aggregate signals per distinct farm (avoid single-farm double counting)
        farm_flags: dict[str, dict[str, bool]] = {}
        for m in members:
            entry = farm_flags.setdefault(
                m.farm_id,
                {"mort": False, "feed": False, "ph": False, "temp": False},
            )
            entry["mort"] = entry["mort"] or m.mortality_up
            entry["feed"] = entry["feed"] or m.feeding_drop
            entry["ph"] = entry["ph"] or m.ph_drift
            entry["temp"] = entry["temp"] or m.temp_anomaly

        mort_cnt = sum(1 for v in farm_flags.values() if v["mort"])
        feed_cnt = sum(1 for v in farm_flags.values() if v["feed"])
        ph_cnt = sum(1 for v in farm_flags.values() if v["ph"])
        temp_cnt = sum(1 for v in farm_flags.values() if v["temp"])
        multi_signal_farms = sum(
            1 for v in farm_flags.values() if sum([v["mort"], v["feed"], v["ph"], v["temp"]]) >= 2
        )

        # Minimum-evidence & corroboration guard:
        # Require at least one mortality signal OR >=2 farms with multi-signal abnormalities
        if mort_cnt == 0 and multi_signal_farms < 2:
            continue

        # Under telemetry gaps / delayed bulk uploads, require stronger corroboration
        if (gap_status.data_gap_detected or gap_status.late_arrivals_buffered > 5) and (
            mort_cnt < 2 and multi_signal_farms < 3
        ):
            continue

        c_lat = float(np.mean([m.lat for m in members]))
        c_lng = float(np.mean([m.lng for m in members]))
        radius = max(
            1.2,
            max(haversine_km(c_lat, c_lng, m.lat, m.lng) for m in members),
        )
        t_min = min(m.event_time for m in members)
        t_max = max(m.event_time for m in members)

        severity = "high" if (len(distinct_farms) >= 4 or mort_cnt >= 2) else "watch"
        alerts.append(
            ClusterAlert(
                cluster_id=f"CLU-ST-{t_max.strftime('%Y%m%d')}-{idx:02d}",
                center_lat=round(c_lat, 5),
                center_lng=round(c_lng, 5),
                radius_km=round(radius, 2),
                window_start=t_min.isoformat(),
                window_end=t_max.isoformat(),
                contributing_farm_ids=distinct_farms,
                mortality_up_farms=mort_cnt,
                feeding_drop_farms=feed_cnt,
                ph_drift_farms=ph_cnt,
                temp_anomaly_farms=temp_cnt,
                severity=severity,
                confidence=gap_status.confidence,
                recommended_action_en=(
                    f"Inspect {len(distinct_farms)} farms in {round(radius, 1)} km radius; "
                    "advise zero water exchange and rapid WSSV/PCR sampling."
                ),
                recommended_action_te=(
                    f"{round(radius, 1)} కి.మీ పరిధిలోని {len(distinct_farms)} ఫామ్‌లను తనిఖీ చేయండి; "
                    "నీటి మార్పిడి నిలిపివేసి PCR పరీక్షలు నిర్వహించండి."
                ),
            )
        )

    return alerts, gap_status


def kulldorff_space_time_scan(
    events: Sequence[FarmSignalEvent],
    all_farm_coords: dict[str, tuple[float, float]],
    candidate_radii_km: Sequence[float] = (2.5, 4.5, 7.0),
    window_hours: int = 48,
    llr_threshold: float = 5.5,
) -> Optional[KulldorffCluster]:
    """
    Kulldorff-style prospective Poisson space-time scan statistic.
    Compares observed abnormal farm-events inside cylinder (center, r, last window_hours)
    against Poisson baseline expectation across the region.
    """
    abnormal = [e for e in events if e.is_abnormal]
    if not abnormal or not all_farm_coords:
        return None

    latest_t = max(e.event_time for e in abnormal)
    win_start = latest_t - timedelta(hours=window_hours)

    total_abnormal = len(abnormal)
    total_farms = max(1, len(all_farm_coords))
    span_hours = max(
        float(window_hours),
        (latest_t - min(e.event_time for e in abnormal)).total_seconds() / 3600.0 + 1.0,
    )
    baseline_rate_per_farm_hour = total_abnormal / (total_farms * span_hours)

    best: Optional[KulldorffCluster] = None
    for center_id, (c_lat, c_lng) in all_farm_coords.items():
        for r_km in candidate_radii_km:
            farms_in_cyl = [
                fid
                for fid, (f_lat, f_lng) in all_farm_coords.items()
                if haversine_km(c_lat, c_lng, f_lat, f_lng) <= r_km
            ]
            if len(farms_in_cyl) < 3:
                continue
            farms_set = set(farms_in_cyl)
            in_cyl_events = [
                e
                for e in abnormal
                if e.farm_id in farms_set and e.event_time >= win_start
            ]
            distinct_hit = sorted({e.farm_id for e in in_cyl_events})
            c_obs = len(distinct_hit)
            mu = max(1e-6, baseline_rate_per_farm_hour * len(farms_in_cyl) * window_hours)
            if c_obs <= mu or c_obs < 3:
                continue

            # Poisson Generalized Likelihood Ratio
            rem_obs = max(0, total_abnormal - c_obs)
            rem_mu = max(1e-6, total_abnormal - mu)
            llr = c_obs * math.log(c_obs / mu)
            if rem_obs > 0:
                llr += rem_obs * math.log(rem_obs / rem_mu)

            if llr >= llr_threshold and (best is None or llr > best.llr):
                best = KulldorffCluster(
                    center_lat=round(c_lat, 5),
                    center_lng=round(c_lng, 5),
                    radius_km=float(r_km),
                    window_hours=window_hours,
                    observed_cases=c_obs,
                    expected_cases=round(mu, 2),
                    llr=round(llr, 3),
                    contributing_farm_ids=distinct_hit,
                )

    return best
