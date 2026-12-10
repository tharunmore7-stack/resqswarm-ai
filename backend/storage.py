"""Thread-safe JSON-backed state store for ResQSwarm AI."""

from __future__ import annotations

import copy
import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from backend.config import DATA_DIR


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _read_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


class EmergencyStateStore:
    """In-memory operational state initialized from sample JSON files in /data."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self._data_dir = data_dir
        self._lock = threading.RLock()
        self.disasters_data: dict[str, Any] = {}
        self.inventory: list[dict[str, Any]] = []
        self.routes: list[dict[str, Any]] = []
        self.requests: list[dict[str, Any]] = []
        self.deliveries: list[dict[str, Any]] = []
        self.activity_logs: list[dict[str, Any]] = []
        self.reload_from_seed()

    def reload_from_seed(self) -> None:
        """Reset all operational state back to the initial JSON sample datasets."""
        with self._lock:
            self.disasters_data = _read_json(self._data_dir / "disasters.json")
            self.inventory = _read_json(self._data_dir / "inventory.json")
            self.routes = _read_json(self._data_dir / "routes.json")
            self.requests = _read_json(self._data_dir / "requests.json")
            self.deliveries = _read_json(self._data_dir / "deliveries.json")
            self.activity_logs = _read_json(self._data_dir / "activity_logs.json")

    def add_log(self, actor: str, message: str, severity: str = "info") -> dict[str, Any]:
        with self._lock:
            entry = {
                "id": f"LOG-{len(self.activity_logs) + 1:02d}",
                "timestamp": _utc_now_iso(),
                "actor": actor,
                "severity": severity,
                "message": message,
            }
            self.activity_logs.insert(0, entry)
            self.activity_logs = self.activity_logs[:50]
            return copy.deepcopy(entry)

    def get_snapshot(self) -> dict[str, Any]:
        with self._lock:
            total_supplies = sum(int(i.get("quantity", 0)) for i in self.inventory)
            low_stock_count = sum(
                1 for i in self.inventory if int(i.get("quantity", 0)) <= int(i.get("min_threshold", 0))
            )
            active_deliveries = sum(1 for d in self.deliveries if d.get("status") != "Delivered")
            high_priority_requests = sum(
                1 for r in self.requests if r.get("priority") == "HIGH" and r.get("status") != "Delivered"
            )
            active_emergencies = sum(
                1 for r in self.requests if r.get("status") != "Delivered"
            )

            return {
                "metrics": {
                    "total_active_emergencies": active_emergencies,
                    "high_priority_requests": high_priority_requests,
                    "total_available_supplies": total_supplies,
                    "low_stock_items": low_stock_count,
                    "active_deliveries": active_deliveries,
                },
                "scenarios": copy.deepcopy(self.disasters_data.get("scenarios", [])),
                "supply_hubs": copy.deepcopy(self.disasters_data.get("supply_hubs", [])),
                "inventory": copy.deepcopy(self.inventory),
                "routes": copy.deepcopy(self.routes),
                "requests": copy.deepcopy(self.requests),
                "deliveries": copy.deepcopy(self.deliveries),
                "activity_logs": copy.deepcopy(self.activity_logs),
            }

    def update_inventory_item(self, item_id: str, quantity: int) -> dict[str, Any] | None:
        with self._lock:
            for item in self.inventory:
                if item["id"] == item_id:
                    old_qty = item["quantity"]
                    item["quantity"] = max(0, int(quantity))
                    item["last_updated"] = _utc_now_iso()
                    self.add_log(
                        actor="Inventory Manager",
                        message=f"Updated {item['name']} stock from {old_qty:,} to {item['quantity']:,} {item['unit']}.",
                        severity="info",
                    )
                    return copy.deepcopy(item)
            return None

    def deduct_supplies(self, allocated: dict[str, int]) -> None:
        with self._lock:
            now = _utc_now_iso()
            for item in self.inventory:
                cat = item.get("category")
                used = max(0, int(allocated.get(cat, 0)))
                if used > 0:
                    item["quantity"] = max(0, int(item["quantity"]) - used)
                    item["last_updated"] = now

    def register_request_and_delivery(
        self,
        request_payload: dict[str, Any],
        swarm_agents_output: dict[str, Any],
    ) -> tuple[dict[str, Any], dict[str, Any] | None]:
        with self._lock:
            now = _utc_now_iso()
            req_num = 1001 + len(self.requests)
            coord = swarm_agents_output["logistics_coordinator"]
            route_agent = swarm_agents_output["route_planning"]
            priority = swarm_agents_output["emergency_priority"]["priority"]
            rec_route = route_agent["recommended_route"]

            new_request = {
                "id": f"REQ-{req_num}",
                "scenario_id": request_payload.get("scenario_id"),
                "disaster_type": request_payload["disaster_type"],
                "location_name": request_payload["location_name"],
                "lat": request_payload["lat"],
                "lng": request_payload["lng"],
                "affected_people": request_payload["affected_people"],
                "priority": priority,
                "status": coord["request_status"],
                "notes": request_payload.get("notes", ""),
                "requested_supplies": request_payload["requested_supplies"],
                "created_at": now,
                "swarm_report": swarm_agents_output,
            }
            self.requests.insert(0, new_request)

            assigned = coord.get("assigned_supplies", {})
            self.deduct_supplies(assigned)

            # Register simulated route on map if it was generated for a custom location
            if not any(r["id"] == rec_route["id"] for r in self.routes):
                self.routes.append(copy.deepcopy(rec_route))

            del_num = 5001 + len(self.deliveries)
            new_delivery = {
                "id": f"DEL-{del_num}",
                "request_id": new_request["id"],
                "destination": new_request["location_name"],
                "hub_id": rec_route.get("hub_id", "HUB-CHE"),
                "route_id": rec_route.get("id"),
                "route_name": rec_route.get("name"),
                "route_safety_label": route_agent["safety_status"],
                "assigned_supplies": assigned,
                "status": coord["delivery_status"],
                "eta_minutes": rec_route.get("eta_minutes", 120),
                "updated_at": now,
            }
            self.deliveries.insert(0, new_delivery)

            dm_out = swarm_agents_output["disaster_monitoring"]
            sm_out = swarm_agents_output["supply_management"]
            mode_tag = swarm_agents_output["logistics_coordinator"].get("mode", "demo").upper()

            self.add_log(
                actor="Disaster Monitoring Agent",
                message=f"[{mode_tag}] Assessed {new_request['id']} ({new_request['disaster_type']}) as {dm_out.get('severity', 'HIGH')} severity at {new_request['location_name']}.",
                severity="warning" if dm_out.get("severity") in {"CRITICAL", "HIGH"} else "info",
            )
            self.add_log(
                actor="Supply Management Agent",
                message=f"[{mode_tag}] Matched {sm_out.get('fulfillment_rate_pct', 100)}% of requested supplies for {new_request['id']}.",
                severity="warning" if sm_out.get("shortages") else "info",
            )
            self.add_log(
                actor="Emergency Priority Agent",
                message=f"[{mode_tag}] Classified {new_request['id']} ({new_request['location_name']}) as {priority} priority.",
                severity="warning" if priority == "HIGH" else "info",
            )
            self.add_log(
                actor="Route Planning Agent",
                message=f"[{mode_tag}] Selected '{rec_route.get('name')}' ({route_agent['safety_status']}) avoiding {len(route_agent.get('blocked_routes', []))} blocked corridor(s).",
                severity="warning" if route_agent.get("is_simulated") else "info",
            )
            self.add_log(
                actor="Logistics Coordinator Agent",
                message=(
                    f"[{mode_tag}] Dispatched {new_delivery['id']} for {new_request['id']} — Status: {new_delivery['status']}."
                ),
                severity="warning" if route_agent.get("is_simulated") else "success",
            )
            return copy.deepcopy(new_request), copy.deepcopy(new_delivery)

    def update_delivery_status(self, delivery_id: str, new_status: str) -> dict[str, Any] | None:
        with self._lock:
            now = _utc_now_iso()
            for delivery in self.deliveries:
                if delivery["id"] == delivery_id:
                    delivery["status"] = new_status
                    delivery["updated_at"] = now
                    if new_status == "Delivered":
                        delivery["eta_minutes"] = 0

                    # Sync linked request status
                    for req in self.requests:
                        if req["id"] == delivery.get("request_id"):
                            req["status"] = "Delivered" if new_status == "Delivered" else new_status

                    self.add_log(
                        actor="Delivery Tracking",
                        message=f"Convoy {delivery_id} to {delivery['destination']} updated to '{new_status}'.",
                        severity="success" if new_status == "Delivered" else "info",
                    )
                    return copy.deepcopy(delivery)
            return None


store = EmergencyStateStore()
