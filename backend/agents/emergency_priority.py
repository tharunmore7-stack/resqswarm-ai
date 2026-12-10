"""Agent 3: Emergency Priority Agent.

Analyses incoming emergency requests, assigns HIGH, MEDIUM, or LOW priority,
and explains the rationale clearly.
"""

from __future__ import annotations

import json
from typing import Any

from backend.agents.gemini_client import run_with_gemini_or_demo

SYSTEM_INSTRUCTION = (
    "You are the Emergency Priority Agent inside ResQSwarm AI. "
    "Given the disaster assessment, affected population, and supply status, assign or justify priority "
    "(HIGH, MEDIUM, or LOW). Return valid JSON with keys: priority (HIGH|MEDIUM|LOW), "
    "reason (clear 2-sentence explanation), summary (1-2 sentence triage decision)."
)


class EmergencyPriorityAgent:
    """Assigns HIGH, MEDIUM, or LOW priority to emergency requests with rationale."""

    name = "Emergency Priority Agent"

    def analyze(
        self,
        request_data: dict[str, Any],
        disaster_analysis: dict[str, Any],
        supply_analysis: dict[str, Any],
    ) -> dict[str, Any]:
        affected_people = int(request_data.get("affected_people", 0))
        notes = str(request_data.get("notes", "")).lower()
        requested = request_data.get("requested_supplies", {})
        medicine_qty = int(requested.get("medicine", 0))
        water_qty = int(requested.get("water", 0))
        severity = str(disaster_analysis.get("severity", "MODERATE")).upper()
        shortages = supply_analysis.get("shortages", {})

        def deterministic_fallback() -> dict[str, Any]:
            score = 0
            factors: list[str] = []

            if severity == "CRITICAL":
                score += 40
                factors.append("Critical disaster severity (+40)")
            elif severity == "HIGH":
                score += 30
                factors.append("High disaster severity (+30)")
            elif severity == "MODERATE":
                score += 18
                factors.append("Moderate disaster severity (+18)")
            else:
                score += 8
                factors.append("Low disaster severity (+8)")

            if affected_people >= 1000:
                score += 30
                factors.append(f"Large exposed population of {affected_people:,} (+30)")
            elif affected_people >= 400:
                score += 20
                factors.append(f"Significant exposed population of {affected_people:,} (+20)")
            else:
                score += 10
                factors.append(f"Localized group of {affected_people:,} people (+10)")

            if medicine_qty >= 80 or any(k in notes for k in ["trauma", "medical", "clinic", "injured", "medicine"]):
                score += 20
                factors.append("Urgent medical/trauma demand (+20)")
            elif water_qty >= 300 or "water" in notes:
                score += 12
                factors.append("High clean-water dependency (+12)")

            if shortages:
                score += 10
                factors.append("Supply constraint requires immediate triage (+10)")

            score = min(100, score)

            if score >= 65 or severity == "CRITICAL":
                priority = "HIGH"
                sla = 30
            elif score >= 40:
                priority = "MEDIUM"
                sla = 90
            else:
                priority = "LOW"
                sla = 240

            reason = (
                f"Assigned {priority} priority (triage score {score}/100) because: "
                + "; ".join(factors)
                + "."
            )
            summary = f"Priority classified as {priority} with a {sla}-minute dispatch target. {reason}"

            return {
                "agent_name": self.name,
                "priority": priority,
                "score": score,
                "factors": factors,
                "recommended_sla_minutes": sla,
                "reason": reason,
                "summary": summary,
            }

        prompt = (
            "Evaluate priority for this emergency request and return JSON:\n"
            f"Request: {json.dumps(request_data)}\n"
            f"Disaster Assessment: {json.dumps(disaster_analysis)}\n"
            f"Supply Assessment: {json.dumps({'shortages': shortages, 'fulfillment_rate_pct': supply_analysis.get('fulfillment_rate_pct')})}\n"
        )
        result, mode = run_with_gemini_or_demo(
            system_instruction=SYSTEM_INSTRUCTION,
            prompt=prompt,
            fallback_fn=deterministic_fallback,
            required_keys=["priority", "reason", "summary"],
        )
        if result.get("priority") not in {"HIGH", "MEDIUM", "LOW"}:
            result["priority"] = deterministic_fallback()["priority"]
        result["agent_name"] = self.name
        result["mode"] = mode
        return result
