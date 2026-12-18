from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient

from aquasentry_analytics.clustering import FarmSignalEvent, detect_st_dbscan, kulldorff_space_time_scan
from app import app
from simulate import simulate_scenario


def test_st_dbscan_detects_spatial_temporal_cluster():
    t0 = datetime(2026, 12, 10, 8, 0, tzinfo=timezone.utc)
    events = [
        FarmSignalEvent("e1", "f1", 16.550, 81.530, t0, mortality_up=True, feeding_drop=True),
        FarmSignalEvent("e2", "f2", 16.558, 81.535, t0 + timedelta(hours=6), feeding_drop=True, ph_drift=True),
        FarmSignalEvent("e3", "f3", 16.554, 81.540, t0 + timedelta(hours=12), mortality_up=True),
    ]
    alerts, gap = detect_st_dbscan(events, spatial_eps_km=4.5, temporal_eps_hours=48.0, min_samples=3)
    assert len(alerts) == 1
    assert set(alerts[0].contributing_farm_ids) == {"f1", "f2", "f3"}
    assert gap.confidence == "high"


def test_st_dbscan_rejects_temporally_distant_events():
    t0 = datetime(2026, 12, 1, 8, 0, tzinfo=timezone.utc)
    events = [
        FarmSignalEvent("e1", "f1", 16.550, 81.530, t0, mortality_up=True),
        FarmSignalEvent("e2", "f2", 16.552, 81.532, t0 + timedelta(hours=100), mortality_up=True),
        FarmSignalEvent("e3", "f3", 16.554, 81.534, t0 + timedelta(hours=200), mortality_up=True),
    ]
    alerts, _ = detect_st_dbscan(events, spatial_eps_km=4.5, temporal_eps_hours=48.0, min_samples=3)
    assert len(alerts) == 0


def test_gap_scenario_30_percent_silent_produces_zero_false_alerts():
    for seed in range(300, 315):
        scen = simulate_scenario(seed=seed, inject_outbreak=False, silent_fraction=0.30)
        alerts, gap = detect_st_dbscan(
            scen.events,
            farm_baselines=scen.farm_baselines,
            reference_time=scen.reference_time,
        )
        assert len(alerts) == 0, f"False outbreak alert fired during 30% silent gap on seed {seed}"
        assert gap.data_gap_detected is True
        assert gap.confidence == "reduced_data_gap"


def test_delayed_bulk_upload_zero_false_alerts():
    scen = simulate_scenario(seed=350, inject_outbreak=False, silent_fraction=0.25, delay_bulk_hours=24.0)
    alerts, gap = detect_st_dbscan(
        scen.events,
        farm_baselines=scen.farm_baselines,
        reference_time=scen.reference_time,
    )
    assert len(alerts) == 0
    assert gap.late_arrivals_buffered > 0


def test_kulldorff_scan_detects_outbreak_scenario():
    scen = simulate_scenario(seed=105, inject_outbreak=True)
    res = kulldorff_space_time_scan(scen.events, scen.farm_coords, window_hours=60, llr_threshold=5.5)
    assert res is not None
    assert res.observed_cases >= 3


def test_fastapi_endpoints():
    client = TestClient(app)
    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"

    r_sim = client.post("/simulate", json={"seed": 101, "inject_outbreak": True})
    assert r_sim.status_code == 200
    assert r_sim.json()["farmCount"] == 40
