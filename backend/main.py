"""FastAPI entry point for ResQSwarm AI emergency command centre backend."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.agents import (
    DisasterMonitoringAgent,
    EmergencyPriorityAgent,
    LogisticsCoordinatorAgent,
    RoutePlanningAgent,
    SupplyManagementAgent,
)
from backend.config import settings
from backend.models import (
    DeliveryStatusUpdate,
    EmergencyRequestCreate,
    InventoryUpdate,
    SwarmExecutionResponse,
)
from backend.storage import store

app = FastAPI(
    title="ResQSwarm AI API",
    description="Autonomous Emergency Response & Supply Chain Logistics Swarm Backend",
    version=settings.APP_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

disaster_agent = DisasterMonitoringAgent()
supply_agent = SupplyManagementAgent()
priority_agent = EmergencyPriorityAgent()
route_agent = RoutePlanningAgent()
coordinator_agent = LogisticsCoordinatorAgent()


def _execute_swarm_pipeline(request_dict: dict) -> tuple[dict, str]:
    """Run independent specialist agents concurrently, then priority & coordinator."""
    snapshot = store.get_snapshot()

    with ThreadPoolExecutor(max_workers=3) as executor:
        disaster_future = executor.submit(
            disaster_agent.analyze,
            request_data=request_dict,
            scenarios=snapshot["scenarios"],
        )
        supply_future = executor.submit(
            supply_agent.analyze,
            requested_supplies=request_dict["requested_supplies"],
            inventory=snapshot["inventory"],
            affected_people=request_dict["affected_people"],
        )
        route_future = executor.submit(
            route_agent.analyze,
            request_data=request_dict,
            routes=snapshot["routes"],
            supply_hubs=snapshot["supply_hubs"],
        )

        disaster_out = disaster_future.result()
        supply_out = supply_future.result()
        route_out = route_future.result()

    priority_out = priority_agent.analyze(
        request_data=request_dict,
        disaster_analysis=disaster_out,
        supply_analysis=supply_out,
    )
    coordinator_out = coordinator_agent.coordinate(
        request_data=request_dict,
        disaster_analysis=disaster_out,
        supply_analysis=supply_out,
        priority_analysis=priority_out,
        route_analysis=route_out,
    )

    agents_output = {
        "disaster_monitoring": disaster_out,
        "supply_management": supply_out,
        "emergency_priority": priority_out,
        "route_planning": route_out,
        "logistics_coordinator": coordinator_out,
    }
    modes = {
        disaster_out.get("mode", "demo"),
        supply_out.get("mode", "demo"),
        priority_out.get("mode", "demo"),
        route_out.get("mode", "demo"),
        coordinator_out.get("mode", "demo"),
    }
    overall_mode = "gemini" if "gemini" in modes else "demo"
    return agents_output, overall_mode


@app.get("/")
def root() -> dict:
    """Root landing endpoint for ResQSwarm AI backend."""
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "health": "/api/health",
        "dashboard": "/api/dashboard",
    }


@app.get("/api/health")
def health_check() -> dict:
    """Return service health and whether Gemini API or Demo Mode is active."""
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "ai_mode": "gemini" if settings.is_gemini_configured else "demo",
        "gemini_model": settings.GEMINI_MODEL if settings.is_gemini_configured else None,
    }


@app.get("/api/dashboard")
def get_dashboard() -> dict:
    """Return complete command centre state for the React dashboard."""
    snapshot = store.get_snapshot()
    snapshot["ai_mode"] = "gemini" if settings.is_gemini_configured else "demo"
    snapshot["gemini_model"] = settings.GEMINI_MODEL if settings.is_gemini_configured else None
    return snapshot


@app.post("/api/requests", response_model=SwarmExecutionResponse)
def submit_emergency_request(payload: EmergencyRequestCreate) -> dict:
    """Process a new emergency request through all five AI agents and dispatch relief."""
    request_dict = payload.model_dump()
    agents_output, overall_mode = _execute_swarm_pipeline(request_dict)
    created_request, created_delivery = store.register_request_and_delivery(
        request_payload=request_dict,
        swarm_agents_output=agents_output,
    )
    updated_snapshot = store.get_snapshot()
    return {
        "request": created_request,
        "delivery": created_delivery,
        "agents": agents_output,
        "inventory": updated_snapshot["inventory"],
        "ai_mode": overall_mode,
    }


@app.post("/api/requests/{request_id}/analyze")
def analyze_existing_request(request_id: str) -> dict:
    """Run the 5-agent swarm analysis on an existing sample request without duplicating stock deductions."""
    snapshot = store.get_snapshot()
    target = next((r for r in snapshot["requests"] if r["id"] == request_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Request '{request_id}' not found.")

    request_dict = {
        "scenario_id": target.get("scenario_id"),
        "disaster_type": target["disaster_type"],
        "location_name": target["location_name"],
        "lat": target["lat"],
        "lng": target["lng"],
        "affected_people": target["affected_people"],
        "notes": target.get("notes", ""),
        "requested_supplies": target["requested_supplies"],
    }
    agents_output, overall_mode = _execute_swarm_pipeline(request_dict)

    # Persist report onto the existing request object
    for req in store.requests:
        if req["id"] == request_id:
            req["swarm_report"] = agents_output
            break

    store.add_log(
        actor="Swarm Command",
        message=f"Generated 5-agent analysis report for {request_id} ({target['location_name']}).",
        severity="info",
    )
    return {
        "request_id": request_id,
        "agents": agents_output,
        "ai_mode": overall_mode,
    }


@app.patch("/api/inventory/{item_id}")
def update_inventory(item_id: str, payload: InventoryUpdate) -> dict:
    """Update available quantity for an inventory item."""
    updated = store.update_inventory_item(item_id=item_id, quantity=payload.quantity)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Inventory item '{item_id}' not found.")
    return {"item": updated, "inventory": store.get_snapshot()["inventory"]}


@app.patch("/api/deliveries/{delivery_id}")
def update_delivery(delivery_id: str, payload: DeliveryStatusUpdate) -> dict:
    """Update delivery convoy status (Queued, Dispatched, In Transit, Delivered, Delayed)."""
    updated = store.update_delivery_status(delivery_id=delivery_id, new_status=payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Delivery '{delivery_id}' not found.")
    snapshot = store.get_snapshot()
    return {
        "delivery": updated,
        "deliveries": snapshot["deliveries"],
        "requests": snapshot["requests"],
        "metrics": snapshot["metrics"],
        "activity_logs": snapshot["activity_logs"],
    }


@app.post("/api/reset")
def reset_demo_data() -> dict:
    """Reset operational state back to the initial sample JSON datasets."""
    store.reload_from_seed()
    store.add_log(
        actor="System",
        message="Reset command centre state to initial sample disaster scenarios.",
        severity="info",
    )
    snapshot = store.get_snapshot()
    snapshot["ai_mode"] = "gemini" if settings.is_gemini_configured else "demo"
    return snapshot
