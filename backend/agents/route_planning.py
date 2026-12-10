"""Agent 4: Route Planning Agent.

Evaluates delivery corridors, strictly avoids blocked routes in sample data,
recommends available alternatives, and clearly labels unverified/simulated routes
as SIMULATED - NOT CONFIRMED SAFE.
"""

from __future__ import annotations

import json
import math
from typing import Any

from backend.agents.gemini_client import run_with_gemini_or_demo

SYSTEM_INSTRUCTION = (
    "You are the Route Planning Agent inside ResQSwarm AI. "
    "Evaluate the provided route options. NEVER recommend a route marked 'blocked'. "
    "If the recommended route is marked unverified or simulated, explicitly state that it is "
    "SIMULATED and NOT CONFIRMED SAFE. Return valid JSON with key: summary (2-3 sentence route briefing)."
)


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate approximate great-circle distance in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


class RoutePlanningAgent:
    """Evaluates delivery routes, avoids blocked corridors, and flags simulated routes."""

    name = "Route Planning Agent"

    def analyze(
        self,
        request_data: dict[str, Any],
        routes: list[dict[str, Any]],
        supply_hubs: list[dict[str, Any]],
    ) -> dict[str, Any]:
        scenario_id = request_data.get("scenario_id")
        dest_lat = float(request_data.get("lat", 20.5937))
        dest_lng = float(request_data.get("lng", 78.9629))
        location_name = str(request_data.get("location_name", "Target Zone"))

        candidate_routes = [r for r in routes if scenario_id and r.get("scenario_id") == scenario_id]
        blocked_routes = [r for r in candidate_routes if r.get("status") == "blocked"]
        open_routes = [r for r in candidate_routes if r.get("status") == "open"]
        unverified_routes = [r for r in candidate_routes if r.get("status") == "unverified"]

        if open_routes:
            recommended = min(open_routes, key=lambda r: r.get("eta_minutes", 9999))
        elif unverified_routes:
            recommended = min(unverified_routes, key=lambda r: r.get("eta_minutes", 9999))
        else:
            # Custom location without pre-surveyed route: compute nearest hub and generate a SIMULATED route
            nearest_hub = min(
                supply_hubs,
                key=lambda h: _haversine_km(h["lat"], h["lng"], dest_lat, dest_lng),
            )
            dist_km = max(12.0, round(_haversine_km(nearest_hub["lat"], nearest_hub["lng"], dest_lat, dest_lng) * 1.25, 1))
            eta_min = max(25, int(dist_km * 1.4))
            recommended = {
                "id": f"RTE-SIM-{nearest_hub['id'].split('-')[-1]}",
                "scenario_id": scenario_id or "CUSTOM",
                "hub_id": nearest_hub["id"],
                "destination_name": location_name,
                "name": f"Simulated Corridor from {nearest_hub['name']}",
                "status": "unverified",
                "safety_status": "SIMULATED - NOT CONFIRMED SAFE",
                "is_simulated": True,
                "distance_km": dist_km,
                "eta_minutes": eta_min,
                "hazard_note": "No pre-verified field route exists for custom coordinates; requires ground reconnaissance before convoy entry.",
                "waypoints": [
                    [nearest_hub["lat"], nearest_hub["lng"]],
                    [(nearest_hub["lat"] + dest_lat) / 2, (nearest_hub["lng"] + dest_lng) / 2],
                    [dest_lat, dest_lng],
                ],
            }

        is_simulated = bool(recommended.get("is_simulated") or recommended.get("status") == "unverified")
        safety_status = (
            "SIMULATED - NOT CONFIRMED SAFE"
            if is_simulated
            else "CONFIRMED_OPEN"
        )
        safety_disclaimer = (
            "WARNING: Recommended route is SIMULATED and NOT CONFIRMED SAFE. Field verification or aerial recon is required prior to convoy entry."
            if is_simulated
            else "Route verified open in current sample operational data; standard convoy safety protocols still apply."
        )

        def deterministic_fallback() -> dict[str, Any]:
            blocked_desc = (
                f"Avoided {len(blocked_routes)} blocked corridor(s): "
                + ", ".join(f"{b['name']} ({b['hazard_note']})" for b in blocked_routes)
                if blocked_routes
                else "No blocked corridors recorded for this sector."
            )
            summary = (
                f"Selected '{recommended['name']}' from {recommended['hub_id']} "
                f"({recommended['distance_km']} km, ETA ~{recommended['eta_minutes']} min). "
                f"Status: {safety_status}. {blocked_desc}"
            )
            return {
                "agent_name": self.name,
                "recommended_route": recommended,
                "blocked_routes": blocked_routes,
                "alternative_routes": open_routes + unverified_routes,
                "is_simulated": is_simulated,
                "safety_status": safety_status,
                "safety_disclaimer": safety_disclaimer,
                "summary": summary,
            }

        prompt = (
            "Provide a concise route planning summary strictly following these facts:\n"
            f"Recommended Route: {json.dumps(recommended)}\n"
            f"Blocked Routes Avoided: {json.dumps(blocked_routes)}\n"
            f"Safety Status: {safety_status}\n"
        )
        result, mode = run_with_gemini_or_demo(
            system_instruction=SYSTEM_INSTRUCTION,
            prompt=prompt,
            fallback_fn=deterministic_fallback,
            required_keys=["summary"],
        )
        det = deterministic_fallback()
        det["summary"] = result.get("summary", det["summary"])
        det["mode"] = mode
        return det
