"""
Synthetic Shrimp Outbreak & Farm Telemetry Simulator.

Uses geopandas + shapely to construct realistic Coastal Andhra Pradesh farm
geographies (~40 farms around Bhimavaram / Akividu), baseline reporting rates,
seasonal water-quality noise, injected space-time outbreaks with known ground
truth, and realistic missing/late-report gap scenarios.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

import geopandas as gpd
import numpy as np
from shapely.geometry import Point

from aquasentry_analytics.clustering import FarmSignalEvent

BASE_LAT = 16.5449
BASE_LNG = 81.5212


@dataclass
class OutbreakGroundTruth:
    injected: bool
    epicenter_lat: Optional[float]
    epicenter_lng: Optional[float]
    onset_time: Optional[datetime]
    affected_farm_ids: List[str]


@dataclass
class SimulatedScenario:
    farms_gdf: gpd.GeoDataFrame
    farm_coords: Dict[str, Tuple[float, float]]
    farm_baselines: Dict[str, float]
    events: List[FarmSignalEvent]
    ground_truth: OutbreakGroundTruth
    reference_time: datetime


def generate_farms_gdf(seed: int, num_farms: int = 40) -> gpd.GeoDataFrame:
    rng = np.random.default_rng(seed)
    rows = []
    for i in range(num_farms):
        angle = rng.uniform(0, 2 * math.pi)
        dist_km = rng.uniform(0.5, 16.0)
        d_lat = (dist_km * math.cos(angle)) / 111.0
        d_lng = (dist_km * math.sin(angle)) / (111.0 * math.cos(math.radians(BASE_LAT)))
        lat = round(BASE_LAT + d_lat, 5)
        lng = round(BASE_LNG + d_lng, 5)
        rows.append(
            {
                "farm_id": f"farm-{i+1:02d}",
                "lat": lat,
                "lng": lng,
                "baseline_rate": float(round(rng.uniform(0.78, 0.96), 2)),
                "geometry": Point(lng, lat),
            }
        )
    return gpd.GeoDataFrame(rows, geometry="geometry", crs="EPSG:4326")


def simulate_scenario(
    seed: int,
    inject_outbreak: bool = True,
    days: int = 14,
    silent_fraction: float = 0.0,
    delay_bulk_hours: float = 0.0,
    baseline_noise_prob: float = 0.008,
) -> SimulatedScenario:
    rng = np.random.default_rng(seed)
    farms_gdf = generate_farms_gdf(seed=seed, num_farms=40)
    farm_coords = {
        row["farm_id"]: (float(row["lat"]), float(row["lng"]))
        for _, row in farms_gdf.iterrows()
    }
    farm_baselines = {
        row["farm_id"]: float(row["baseline_rate"])
        for _, row in farms_gdf.iterrows()
    }

    start = datetime(2026, 12, 1, 0, 0, tzinfo=timezone.utc)
    end = start + timedelta(days=days)

    # Decide which farms are silenced for the last 48h if gap test requested
    all_ids = list(farm_coords.keys())
    silent_set = set()
    if silent_fraction > 0:
        n_silent = int(round(len(all_ids) * silent_fraction))
        silent_set = set(rng.choice(all_ids, size=n_silent, replace=False).tolist())

    events: List[FarmSignalEvent] = []
    # Baseline daily reports + sporadic independent noise
    for day in range(days):
        for fid, (lat, lng) in farm_coords.items():
            if fid in silent_set and day >= days - 2:
                continue  # Silent outage window
            if rng.random() > farm_baselines[fid]:
                continue
            ev_t = start + timedelta(days=day, hours=float(rng.uniform(6, 18)))
            ing_t = ev_t + timedelta(hours=delay_bulk_hours if (fid in silent_set or delay_bulk_hours > 0) else 0.1)

            # Sporadic isolated false signal
            noisy = rng.random() < baseline_noise_prob
            events.append(
                FarmSignalEvent(
                    event_id=f"ev-b-{fid}-{day}",
                    farm_id=fid,
                    lat=lat,
                    lng=lng,
                    event_time=ev_t,
                    ingested_time=ing_t,
                    mortality_up=bool(noisy and rng.random() < 0.35),
                    feeding_drop=bool(noisy and rng.random() < 0.45),
                    ph_drift=bool(noisy and rng.random() < 0.55),
                    temp_anomaly=False,
                    severity_score=0.62 if noisy else 0.1,
                )
            )

    ground_truth = OutbreakGroundTruth(
        injected=inject_outbreak,
        epicenter_lat=None,
        epicenter_lng=None,
        onset_time=None,
        affected_farm_ids=[],
    )

    if inject_outbreak:
        # Pick an epicenter farm that has >= 4 neighbors within 4.2 km
        best_center = all_ids[0]
        best_neighbors: List[str] = []
        for cid in all_ids:
            clat, clng = farm_coords[cid]
            nbrs = []
            for fid, (flat, flng) in farm_coords.items():
                d_km = math.hypot((flat - clat) * 111.0, (flng - clng) * 111.0 * math.cos(math.radians(clat)))
                if d_km <= 4.2 and fid not in silent_set:
                    nbrs.append(fid)
            if len(nbrs) > len(best_neighbors):
                best_neighbors = nbrs
                best_center = cid

        clat, clng = farm_coords[best_center]
        onset = start + timedelta(days=max(4, days - 5), hours=6)
        chosen = best_neighbors[: min(6, len(best_neighbors))]
        ground_truth = OutbreakGroundTruth(
            injected=True,
            epicenter_lat=clat,
            epicenter_lng=clng,
            onset_time=onset,
            affected_farm_ids=chosen,
        )

        # Inject escalating multi-signal events across 48 hours
        for idx, fid in enumerate(chosen):
            flat, flng = farm_coords[fid]
            for step in range(2):
                ev_t = onset + timedelta(hours=idx * 4.5 + step * 14.0 + float(rng.uniform(0, 3)))
                if ev_t > end:
                    continue
                events.append(
                    FarmSignalEvent(
                        event_id=f"ev-ob-{fid}-{step}",
                        farm_id=fid,
                        lat=flat,
                        lng=flng,
                        event_time=ev_t,
                        ingested_time=ev_t + timedelta(hours=delay_bulk_hours if delay_bulk_hours > 0 else 0.05),
                        mortality_up=(step == 1 or idx % 2 == 0),
                        feeding_drop=True,
                        ph_drift=(idx % 2 == 1),
                        temp_anomaly=(step == 1 and idx < 3),
                        severity_score=0.84,
                    )
                )

    events.sort(key=lambda e: e.event_time)
    return SimulatedScenario(
        farms_gdf=farms_gdf,
        farm_coords=farm_coords,
        farm_baselines=farm_baselines,
        events=events,
        ground_truth=ground_truth,
        reference_time=end,
    )
