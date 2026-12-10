"""Agent 5: Logistics Coordinator Agent.

Receives outputs from all four specialized agents, coordinates relief orders,
assigns available supplies, updates delivery status, and produces a combined response report.
"""

from __future__ import annotations

import json
from typing import Any

from backend.agents.gemini_client import run_with_gemini_or_demo

SYSTEM_INSTRUCTION = (
    "You are the Logistics Coordinator Agent inside ResQSwarm AI. "
    "Synthesize the outputs of the Disaster Monitoring, Supply Management, Emergency Priority, "
    "and Route Planning agents into a clear, actionable combined relief coordination report. "
    "Respect all route safety warnings (never claim a simulated route is safe). "
    "Return valid JSON with keys: executive_summary (3-4 sentence command brief), "
    "action_plan (list of 3-5 concrete action steps)."
)


class LogisticsCoordinatorAgent:
    """Synthesizes all agent outputs into an executable relief dispatch plan."""

    name = "Logistics Coordinator Agent"

    def coordinate(
        self,
        request_data: dict[str, Any],
        disaster_analysis: dict[str, Any],
        supply_analysis: dict[str, Any],
        priority_analysis: dict[str, Any],
        route_analysis: dict[str, Any],
    ) -> dict[str, Any]:
        assigned_supplies = supply_analysis.get("allocated_supplies", {})
        total_assigned = sum(int(v) for v in assigned_supplies.values())
        shortages = supply_analysis.get("shortages", {})
        priority = priority_analysis.get("priority", "MEDIUM")
        recommended_route = route_analysis.get("recommended_route", {})
        is_simulated = bool(route_analysis.get("is_simulated", False))
        safety_status = route_analysis.get("safety_status", "SIMULATED - NOT CONFIRMED SAFE")

        if total_assigned <= 0:
            delivery_status = "Queued"
            request_status = "Awaiting Stock"
        elif is_simulated:
            delivery_status = "Dispatched"
            request_status = "Dispatched (Recon Advisory)"
        else:
            delivery_status = "Dispatched"
            request_status = "Dispatched"

        safety_notices: list[str] = []
        if is_simulated:
            safety_notices.append(
                f"ROUTE CAUTION: '{recommended_route.get('name')}' is {safety_status}. "
                "Convoy must hold for field scout clearance before entering unverified segments."
            )
        if shortages:
            shortage_str = ", ".join(f"{k}: -{v}" for k, v in shortages.items())
            safety_notices.append(
                f"INVENTORY SHORTAGE: Unmet demand ({shortage_str}). Trigger mutual-aid transfer from neighboring hub."
            )
        if not safety_notices:
            safety_notices.append("All route and stock checks cleared under standard operating procedures.")

        def deterministic_fallback() -> dict[str, Any]:
            supply_parts = [f"{k.replace('_', ' ')}: {v}" for k, v in assigned_supplies.items() if v > 0]
            supply_summary = ", ".join(supply_parts) if supply_parts else "No stock available for immediate dispatch"

            executive_summary = (
                f"Relief order coordinated for {request_data.get('location_name')} ({request_data.get('disaster_type')}) "
                f"at {priority} priority. Allocated {total_assigned:,} total units ({supply_summary}) "
                f"from {recommended_route.get('hub_id', 'HUB')} via '{recommended_route.get('name', 'Corridor')}' "
                f"[{safety_status}, ETA ~{recommended_route.get('eta_minutes', 0)} min]. "
                f"Delivery status set to {delivery_status}."
            )

            action_plan = [
                f"1. Lock {priority} triage SLA ({priority_analysis.get('recommended_sla_minutes', 60)} min) for {request_data.get('affected_people', 0):,} affected residents.",
                f"2. Load & dispatch {supply_summary} from {recommended_route.get('hub_id', 'staging hub')}.",
                f"3. Route convoy along '{recommended_route.get('name')}' avoiding {len(route_analysis.get('blocked_routes', []))} blocked road(s).",
            ]
            if is_simulated:
                action_plan.append(
                    "4. Mandatory Safety Gate: Route is SIMULATED - NOT CONFIRMED SAFE; deploy advance scout/drone verification."
                )
            if shortages:
                action_plan.append(
                    "5. Issue emergency procurement/mutual-aid request to cover remaining supply shortages."
                )

            return {
                "agent_name": self.name,
                "priority": priority,
                "request_status": request_status,
                "delivery_status": delivery_status,
                "assigned_supplies": assigned_supplies,
                "shortages": shortages,
                "selected_route_id": recommended_route.get("id"),
                "selected_route_name": recommended_route.get("name"),
                "route_safety_status": safety_status,
                "safety_notices": safety_notices,
                "executive_summary": executive_summary,
                "action_plan": action_plan,
                "summary": executive_summary,
            }

        prompt = (
            "Produce the Logistics Coordinator combined relief report as JSON:\n"
            f"Disaster Monitoring: {json.dumps(disaster_analysis.get('summary'))}\n"
            f"Supply Management: {json.dumps(supply_analysis.get('summary'))}\n"
            f"Priority: {priority} — {priority_analysis.get('reason')}\n"
            f"Route Planning: {json.dumps(route_analysis.get('summary'))} | Safety: {safety_status}\n"
            f"Assigned Supplies: {json.dumps(assigned_supplies)} | Shortages: {json.dumps(shortages)}\n"
        )
        result, mode = run_with_gemini_or_demo(
            system_instruction=SYSTEM_INSTRUCTION,
            prompt=prompt,
            fallback_fn=deterministic_fallback,
            required_keys=["executive_summary", "action_plan"],
        )
        det = deterministic_fallback()
        det["executive_summary"] = result.get("executive_summary", det["executive_summary"])
        det["summary"] = det["executive_summary"]
        if isinstance(result.get("action_plan"), list) and result["action_plan"]:
            det["action_plan"] = result["action_plan"]
        det["mode"] = mode
        return det
