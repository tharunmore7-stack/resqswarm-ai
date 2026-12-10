"""Agent 1: Disaster Monitoring Agent.

Analyses incoming disaster reports, identifies affected areas, and assesses severity
using available sample scenario data and report metadata.
"""

from __future__ import annotations

import json
from typing import Any

from backend.agents.gemini_client import run_with_gemini_or_demo

SYSTEM_INSTRUCTION = (
    "You are the Disaster Monitoring Agent inside ResQSwarm AI. "
    "Analyze the provided disaster report strictly based on the submitted facts and reference scenario. "
    "Do NOT invent real-time sensor readings or external events not present in the input. "
    "Return valid JSON with keys: severity (one of CRITICAL, HIGH, MODERATE, LOW), "
    "affected_areas (list of short zone strings), key_hazards (list of concise hazard strings), "
    "summary (2-3 sentence operational assessment)."
)


class DisasterMonitoringAgent:
    """Analyses disaster reports, identifies affected areas, and assesses severity."""

    name = "Disaster Monitoring Agent"

    def analyze(
        self,
        request_data: dict[str, Any],
        scenarios: list[dict[str, Any]],
    ) -> dict[str, Any]:
        disaster_type = str(request_data.get("disaster_type", "Unknown")).strip()
        location_name = str(request_data.get("location_name", "Unspecified Zone")).strip()
        affected_people = int(request_data.get("affected_people", 0))
        notes = str(request_data.get("notes", "")).strip()
        scenario_id = request_data.get("scenario_id")

        matched_scenario = next(
            (s for s in scenarios if s.get("id") == scenario_id),
            None,
        )

        def deterministic_fallback() -> dict[str, Any]:
            notes_lower = notes.lower()
            urgent_terms = [
                "trapped",
                "submerged",
                "collapse",
                "critical",
                "cut off",
                "trauma",
                "running out",
                "medical",
                "stranded",
            ]
            hazard_hits = [term for term in urgent_terms if term in notes_lower]

            if affected_people >= 1500 or (matched_scenario and matched_scenario.get("reported_severity") == "Critical") or len(hazard_hits) >= 2:
                severity = "CRITICAL"
            elif affected_people >= 600 or (matched_scenario and matched_scenario.get("reported_severity") == "High") or len(hazard_hits) == 1:
                severity = "HIGH"
            elif affected_people >= 200:
                severity = "MODERATE"
            else:
                severity = "LOW"

            affected_areas = [location_name]
            if matched_scenario and matched_scenario.get("location_name") not in affected_areas:
                affected_areas.append(matched_scenario["location_name"])

            hazards_by_type = {
                "Flood": ["Road inundation", "Contaminated water sources", "Stranded low-lying shelters"],
                "Cyclone": ["High-velocity wind damage", "Power & comms disruption", "Coastal surge flooding"],
                "Earthquake": ["Structural instability", "Aftershock rockfall risk", "Medical trauma surge"],
                "Landslide": ["Blocked mountain corridors", "Slope instability", "Isolated settlements"],
            }
            key_hazards = list(hazards_by_type.get(disaster_type, ["Localized infrastructure disruption", "Access constraints"]))
            if hazard_hits:
                key_hazards.append(f"Report flags: {', '.join(hazard_hits)}")

            scenario_label = matched_scenario["title"] if matched_scenario else "Field Incident Report"
            summary = (
                f"[{scenario_label}] {disaster_type} impact reported at {location_name} affecting "
                f"approximately {affected_people:,} people. Assessed severity is {severity} based on "
                f"population exposure and reported conditions ({notes or 'standard field report'})."
            )

            return {
                "agent_name": self.name,
                "disaster_type": disaster_type,
                "location_name": location_name,
                "coordinates": {"lat": request_data.get("lat"), "lng": request_data.get("lng")},
                "affected_areas": affected_areas,
                "affected_people": affected_people,
                "severity": severity,
                "key_hazards": key_hazards,
                "matched_scenario_id": matched_scenario["id"] if matched_scenario else None,
                "summary": summary,
            }

        prompt = (
            "Analyze this disaster report and return JSON:\n"
            f"Request: {json.dumps(request_data)}\n"
            f"Matched Sample Scenario: {json.dumps(matched_scenario)}\n"
        )
        result, mode = run_with_gemini_or_demo(
            system_instruction=SYSTEM_INSTRUCTION,
            prompt=prompt,
            fallback_fn=deterministic_fallback,
            required_keys=["severity", "affected_areas", "key_hazards", "summary"],
        )
        result["agent_name"] = self.name
        result["mode"] = mode
        return result
