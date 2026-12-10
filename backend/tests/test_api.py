"""End-to-end API and multi-agent swarm tests for ResQSwarm AI."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.storage import store


@pytest.fixture(autouse=True)
def reset_state(monkeypatch):
    # Keep automated pytest deterministic and quota-free (Demo Mode)
    monkeypatch.setenv("GEMINI_API_KEY", "")
    store.reload_from_seed()
    yield
    store.reload_from_seed()


client = TestClient(app)


def test_health_and_dashboard():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["ai_mode"] in {"demo", "gemini"}

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert len(data["scenarios"]) >= 3
    assert len(data["inventory"]) == 4
    assert "metrics" in data
    assert data["metrics"]["total_active_emergencies"] >= 1


def test_swarm_workflow_avoids_blocked_and_labels_simulated_route():
    # SCN-01 has RTE-ASSAM-1 (blocked) and RTE-ASSAM-2 (unverified / SIMULATED - NOT CONFIRMED SAFE)
    payload = {
        "scenario_id": "SCN-01",
        "disaster_type": "Flood",
        "location_name": "Kaziranga & Jorhat River Basin, Assam",
        "lat": 26.6528,
        "lng": 93.3619,
        "affected_people": 1600,
        "notes": "Families trapped on embankments, urgent clean water and trauma medical kits needed.",
        "requested_supplies": {
            "food": 100,
            "water": 200,
            "medicine": 50,
            "emergency_kits": 60,
        },
    }
    res = client.post("/api/requests", json=payload)
    assert res.status_code == 200
    data = res.json()

    agents = data["agents"]
    assert set(agents.keys()) == {
        "disaster_monitoring",
        "supply_management",
        "emergency_priority",
        "route_planning",
        "logistics_coordinator",
    }

    # Priority should be HIGH for 1600 people + trapped + medical
    assert agents["emergency_priority"]["priority"] == "HIGH"

    # Route planning MUST NOT pick the blocked route
    route_out = agents["route_planning"]
    assert route_out["recommended_route"]["status"] != "blocked"
    assert route_out["is_simulated"] is True
    assert route_out["safety_status"] == "SIMULATED - NOT CONFIRMED SAFE"
    assert len(route_out["blocked_routes"]) >= 1

    # Inventory must be deducted accurately
    food_item = next(i for i in data["inventory"] if i["category"] == "food")
    assert food_item["quantity"] == 1850 - 100

    # Delivery created
    assert data["delivery"] is not None
    assert data["delivery"]["route_safety_label"] == "SIMULATED - NOT CONFIRMED SAFE"


def test_swarm_workflow_open_route_for_cyclone_scenario():
    # SCN-02 has RTE-TN-1 (blocked) and RTE-TN-2 (open)
    payload = {
        "scenario_id": "SCN-02",
        "disaster_type": "Cyclone",
        "location_name": "Nagapattinam Coastal Belt, Tamil Nadu",
        "lat": 10.7672,
        "lng": 79.8449,
        "affected_people": 900,
        "notes": "Coastal shelter requires water and tarps.",
        "requested_supplies": {
            "food": 150,
            "water": 300,
            "medicine": 40,
            "emergency_kits": 100,
        },
    }
    res = client.post("/api/requests", json=payload)
    assert res.status_code == 200
    route_out = res.json()["agents"]["route_planning"]
    assert route_out["recommended_route"]["id"] == "RTE-TN-2"
    assert route_out["is_simulated"] is False
    assert route_out["safety_status"] == "CONFIRMED_OPEN"


def test_inventory_and_delivery_updates_and_reset():
    inv_res = client.patch("/api/inventory/INV-MED", json={"quantity": 650})
    assert inv_res.status_code == 200
    assert inv_res.json()["item"]["quantity"] == 650

    del_res = client.patch("/api/deliveries/DEL-5001", json={"status": "Delivered"})
    assert del_res.status_code == 200
    assert del_res.json()["delivery"]["status"] == "Delivered"

    reset_res = client.post("/api/reset")
    assert reset_res.status_code == 200
    med = next(i for i in reset_res.json()["inventory"] if i["id"] == "INV-MED")
    assert med["quantity"] == 420


def test_custom_location_generates_simulated_route_and_existing_analysis():
    custom_payload = {
        "scenario_id": None,
        "disaster_type": "Landslide",
        "location_name": "Munnar Hill Sector, Kerala",
        "lat": 10.0889,
        "lng": 77.0595,
        "affected_people": 350,
        "notes": "Access road blocked by mudslide; medical supplies requested.",
        "requested_supplies": {
            "food": 80,
            "water": 120,
            "medicine": 30,
            "emergency_kits": 50,
        },
    }
    res = client.post("/api/requests", json=custom_payload)
    assert res.status_code == 200
    route_out = res.json()["agents"]["route_planning"]
    assert route_out["is_simulated"] is True
    assert route_out["safety_status"] == "SIMULATED - NOT CONFIRMED SAFE"

    analyze_res = client.post("/api/requests/REQ-1002/analyze")
    assert analyze_res.status_code == 200
    assert analyze_res.json()["agents"]["emergency_priority"]["priority"] == "HIGH"

