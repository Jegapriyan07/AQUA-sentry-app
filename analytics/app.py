"""
FastAPI Service for AquaSentry R2 Analytics.

Endpoints:
- GET  /health
- POST /detect
- POST /evaluate
- POST /simulate
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from aquasentry_analytics.clustering import (
    FarmSignalEvent,
    detect_st_dbscan,
    kulldorff_space_time_scan,
)
from evaluate import run_heldout_evaluation
from simulate import simulate_scenario

app = FastAPI(title="AquaSentry R2 Analytics API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SignalEventIn(BaseModel):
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
    severity_score: float = 0.0


class DetectRequest(BaseModel):
    events: List[SignalEventIn]
    spatial_eps_km: float = 4.5
    temporal_eps_hours: float = 48.0
    min_samples: int = 3
    farm_baselines: Optional[dict[str, float]] = None


class EvaluateRequest(BaseModel):
    simulate_gap: bool = False


class SimulateRequest(BaseModel):
    seed: int = 101
    inject_outbreak: bool = True
    silent_fraction: float = 0.0
    delay_bulk_hours: float = 0.0


@app.get("/health")
def health():
    return {"status": "ok", "service": "aquasentry-analytics"}


@app.post("/detect")
def detect(req: DetectRequest):
    events = [
        FarmSignalEvent(
            event_id=e.event_id,
            farm_id=e.farm_id,
            lat=e.lat,
            lng=e.lng,
            event_time=e.event_time if e.event_time.tzinfo else e.event_time.replace(tzinfo=timezone.utc),
            ingested_time=e.ingested_time,
            mortality_up=e.mortality_up,
            feeding_drop=e.feeding_drop,
            ph_drift=e.ph_drift,
            temp_anomaly=e.temp_anomaly,
            severity_score=e.severity_score,
        )
        for e in req.events
    ]
    alerts, gap = detect_st_dbscan(
        events,
        spatial_eps_km=req.spatial_eps_km,
        temporal_eps_hours=req.temporal_eps_hours,
        min_samples=req.min_samples,
        farm_baselines=req.farm_baselines,
    )
    farm_coords = {e.farm_id: (e.lat, e.lng) for e in events}
    kull = kulldorff_space_time_scan(events, farm_coords)
    return {
        "clusters": [
            {
                "id": a.cluster_id,
                "windowStart": a.window_start,
                "windowEnd": a.window_end,
                "center": {"lat": a.center_lat, "lng": a.center_lng},
                "radiusKm": a.radius_km,
                "severity": a.severity,
                "contributingFarmIds": a.contributing_farm_ids,
                "signals": {
                    "mortalityUpFarms": a.mortality_up_farms,
                    "feedingDropFarms": a.feeding_drop_farms,
                    "phDriftFarms": a.ph_drift_farms,
                    "tempAnomalyFarms": a.temp_anomaly_farms,
                },
                "recommendedActionEn": a.recommended_action_en,
                "recommendedActionTe": a.recommended_action_te,
                "confidence": a.confidence,
            }
            for a in alerts
        ],
        "gapStatus": {
            "expectedReportingRate": gap.expected_reporting_rate,
            "observedReportingRate": gap.observed_reporting_rate,
            "silentFraction": gap.silent_fraction,
            "lateArrivalsBuffered": gap.late_arrivals_buffered,
            "dataGapDetected": gap.data_gap_detected,
            "confidence": gap.confidence,
        },
        "kulldorffTopCluster": kull.__dict__ if kull else None,
    }


@app.post("/evaluate")
def evaluate(req: EvaluateRequest):
    return run_heldout_evaluation(simulate_gap=req.simulate_gap, save_artifacts=False)


@app.post("/simulate")
def simulate(req: SimulateRequest):
    scen = simulate_scenario(
        seed=req.seed,
        inject_outbreak=req.inject_outbreak,
        silent_fraction=req.silent_fraction,
        delay_bulk_hours=req.delay_bulk_hours,
    )
    return {
        "farmCount": len(scen.farm_coords),
        "eventCount": len(scen.events),
        "groundTruth": {
            "injected": scen.ground_truth.injected,
            "epicenterLat": scen.ground_truth.epicenter_lat,
            "epicenterLng": scen.ground_truth.epicenter_lng,
            "affectedFarmIds": scen.ground_truth.affected_farm_ids,
        },
    }
