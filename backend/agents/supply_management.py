"""Agent 2: Supply Management Agent.

Tracks food, water, medicine, and emergency kits, identifies shortages,
and matches available warehouse inventory against incoming emergency requests.
"""

from __future__ import annotations

import json
from typing import Any

from backend.agents.gemini_client import run_with_gemini_or_demo

SYSTEM_INSTRUCTION = (
    "You are the Supply Management Agent inside ResQSwarm AI. "
    "Review the exact requested quantities and current inventory counts provided. "
    "Do NOT alter numerical allocations or invent stock that does not exist. "
    "Return valid JSON with key: summary (concise 2-3 sentence inventory & shortage assessment)."
)

CATEGORIES = ("food", "water", "medicine", "emergency_kits")


class SupplyManagementAgent:
    """Tracks relief supplies, identifies shortages, and matches stock to requests."""

    name = "Supply Management Agent"

    def analyze(
        self,
        requested_supplies: dict[str, int],
        inventory: list[dict[str, Any]],
        affected_people: int,
    ) -> dict[str, Any]:
        inv_by_cat = {item["category"]: item for item in inventory}

        allocated: dict[str, int] = {}
        shortages: dict[str, int] = {}
        low_stock_alerts: list[str] = []
        snapshot: dict[str, dict[str, Any]] = {}

        total_requested = 0
        total_allocated = 0

        for cat in CATEGORIES:
            req_qty = max(0, int(requested_supplies.get(cat, 0)))
            item = inv_by_cat.get(cat, {"quantity": 0, "min_threshold": 0, "unit": "units", "name": cat})
            avail_qty = max(0, int(item.get("quantity", 0)))
            threshold = int(item.get("min_threshold", 0))

            alloc_qty = min(req_qty, avail_qty)
            short_qty = max(0, req_qty - avail_qty)
            remaining_after = avail_qty - alloc_qty

            allocated[cat] = alloc_qty
            if short_qty > 0:
                shortages[cat] = short_qty
            if remaining_after <= threshold:
                low_stock_alerts.append(
                    f"{item.get('name', cat)} projected at {remaining_after} {item.get('unit', 'units')} (threshold: {threshold})"
                )

            snapshot[cat] = {
                "name": item.get("name", cat),
                "unit": item.get("unit", "units"),
                "available_before": avail_qty,
                "requested": req_qty,
                "allocated": alloc_qty,
                "shortage": short_qty,
                "projected_remaining": remaining_after,
            }
            total_requested += req_qty
            total_allocated += alloc_qty

        fulfillment_pct = round((total_allocated / total_requested) * 100, 1) if total_requested > 0 else 100.0

        def deterministic_fallback() -> dict[str, Any]:
            if shortages:
                shortage_text = ", ".join(f"{k}: short by {v}" for k, v in shortages.items())
                summary = (
                    f"Matched {total_allocated:,} of {total_requested:,} requested relief units "
                    f"({fulfillment_pct}% fulfillment) for {affected_people:,} affected people. "
                    f"Shortages detected ({shortage_text}); immediate warehouse restock advised."
                )
            else:
                summary = (
                    f"Full inventory match achieved: {total_allocated:,} relief units allocated "
                    f"(100% fulfillment) across food, water, medicine, and emergency kits. "
                    + (
                        f"Low-stock warnings triggered for {len(low_stock_alerts)} item(s)."
                        if low_stock_alerts
                        else "All remaining stock levels remain above safety thresholds."
                    )
                )

            return {
                "agent_name": self.name,
                "requested_supplies": {cat: int(requested_supplies.get(cat, 0)) for cat in CATEGORIES},
                "allocated_supplies": allocated,
                "shortages": shortages,
                "low_stock_alerts": low_stock_alerts,
                "fulfillment_rate_pct": fulfillment_pct,
                "inventory_snapshot": snapshot,
                "summary": summary,
            }

        prompt = (
            "Summarize this supply allocation result strictly using the given numbers:\n"
            f"Snapshot: {json.dumps(snapshot)}\n"
            f"Shortages: {json.dumps(shortages)}\n"
            f"Low Stock Alerts: {json.dumps(low_stock_alerts)}\n"
        )
        result, mode = run_with_gemini_or_demo(
            system_instruction=SYSTEM_INSTRUCTION,
            prompt=prompt,
            fallback_fn=deterministic_fallback,
            required_keys=["summary"],
        )
        # Preserve exact deterministic allocations & counts even when Gemini generates summary
        det = deterministic_fallback()
        det["summary"] = result.get("summary", det["summary"])
        det["mode"] = mode
        return det
