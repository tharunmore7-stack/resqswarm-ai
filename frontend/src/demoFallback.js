// Client-side Offline Demo Mode store & deterministic 5-agent fallback
// Used automatically only when the FastAPI backend is unreachable.

const INITIAL_STATE = {
  ai_mode: "demo",
  offline_demo: true,
  gemini_model: null,
  supply_hubs: [
    { id: "HUB-CHE", name: "Chennai Regional Relief Hub", lat: 13.0827, lng: 80.2707, status: "Operational", capacity_pct: 82 },
    { id: "HUB-GUW", name: "Guwahati Forward Depot", lat: 26.1445, lng: 91.7362, status: "Operational", capacity_pct: 74 },
    { id: "HUB-DDN", name: "Dehradun Mountain Staging Base", lat: 30.3165, lng: 78.0322, status: "Operational", capacity_pct: 68 },
    { id: "HUB-BBI", name: "Bhubaneswar Coastal Logistics Hub", lat: 20.2961, lng: 85.8245, status: "Operational", capacity_pct: 79 },
  ],
  scenarios: [
    {
      id: "SCN-01",
      title: "Brahmaputra Monsoon Flash Flood",
      disaster_type: "Flood",
      location_name: "Kaziranga & Jorhat River Basin, Assam",
      lat: 26.6528,
      lng: 93.3619,
      hub_id: "HUB-GUW",
      reported_severity: "Critical",
      affected_population: 14500,
      situation_report: "Rapid river swell has submerged low-lying villages and cut off NH-715 near Bokakhat. 420 families stranded on elevated embankments requiring clean water, food packs, and waterborne-illness medicine.",
      default_supplies: { food: 350, water: 600, medicine: 120, emergency_kits: 180 },
    },
    {
      id: "SCN-02",
      title: "Cyclone Vardha Coastal Storm Surge",
      disaster_type: "Cyclone",
      location_name: "Nagapattinam Coastal Belt, Tamil Nadu",
      lat: 10.7672,
      lng: 79.8449,
      hub_id: "HUB-CHE",
      reported_severity: "High",
      affected_population: 9200,
      situation_report: "115 km/h gusting winds damaged power lines and coastal shelters. Saltwater intrusion contaminated local wells; emergency shelter tarps, clean drinking water, and trauma kits requested.",
      default_supplies: { food: 280, water: 500, medicine: 95, emergency_kits: 220 },
    },
    {
      id: "SCN-03",
      title: "Garhwal Seismic Tremor (M5.9)",
      disaster_type: "Earthquake",
      location_name: "Chamoli & Joshimath Sector, Uttarakhand",
      lat: 30.5506,
      lng: 79.566,
      hub_id: "HUB-DDN",
      reported_severity: "Critical",
      affected_population: 6800,
      situation_report: "Shallow 5.9 magnitude tremor triggered rockfalls along mountain passes. Clinic walls cracked; urgent demand for orthopedic trauma kits, thermal emergency blankets, and ready-to-eat rations.",
      default_supplies: { food: 200, water: 300, medicine: 160, emergency_kits: 240 },
    },
    {
      id: "SCN-04",
      title: "Puri Tidal Flooding & Power Outage",
      disaster_type: "Cyclone",
      location_name: "Puri & Konark Delta, Odisha",
      lat: 19.8135,
      lng: 85.8312,
      hub_id: "HUB-BBI",
      reported_severity: "Moderate",
      affected_population: 4100,
      situation_report: "Moderate coastal flooding in fisherfolk settlements. Community shelters operational with backup generators; preventive ORS, water purification tablets, and dry rations needed.",
      default_supplies: { food: 150, water: 250, medicine: 60, emergency_kits: 90 },
    },
  ],
  inventory: [
    { id: "INV-FOOD", category: "food", name: "Ready-to-Eat Family Ration Packs", unit: "packs", quantity: 1850, min_threshold: 500 },
    { id: "INV-WATER", category: "water", name: "Purified Drinking Water (10L Jerrycans)", unit: "cans", quantity: 2400, min_threshold: 800 },
    { id: "INV-MED", category: "medicine", name: "Emergency Trauma & Waterborne Medical Kits", unit: "kits", quantity: 420, min_threshold: 200 },
    { id: "INV-KIT", category: "emergency_kits", name: "Shelter, Solar Lantern & Thermal Blankets", unit: "kits", quantity: 910, min_threshold: 300 },
  ],
  routes: [
    {
      id: "RTE-ASSAM-1", scenario_id: "SCN-01", hub_id: "HUB-GUW",
      name: "NH-715 Direct River Corridor", status: "blocked", safety_status: "BLOCKED", is_simulated: false,
      distance_km: 215, eta_minutes: 260, hazard_note: "Bridge abutment submerged near Bokakhat; impassable.",
      waypoints: [[26.1445, 91.7362], [26.351, 92.42], [26.645, 93.12], [26.6528, 93.3619]],
    },
    {
      id: "RTE-ASSAM-2", scenario_id: "SCN-01", hub_id: "HUB-GUW",
      name: "South Foothill Bypass via Golaghat", status: "unverified", safety_status: "SIMULATED - NOT CONFIRMED SAFE", is_simulated: true,
      distance_km: 278, eta_minutes: 345, hazard_note: "Simulated upland detour bypassing flood plain; recon not confirmed.",
      waypoints: [[26.1445, 91.7362], [26.01, 92.65], [26.42, 93.45], [26.6528, 93.3619]],
    },
    {
      id: "RTE-TN-1", scenario_id: "SCN-02", hub_id: "HUB-CHE",
      name: "East Coast Road (ECR) Direct", status: "blocked", safety_status: "BLOCKED", is_simulated: false,
      distance_km: 305, eta_minutes: 330, hazard_note: "Downed 33kV lines and tidal debris blocking coastal highway.",
      waypoints: [[13.0827, 80.2707], [11.9416, 79.8083], [11.35, 79.82], [10.7672, 79.8449]],
    },
    {
      id: "RTE-TN-2", scenario_id: "SCN-02", hub_id: "HUB-CHE",
      name: "NH-32 & Tiruchirappalli Inland Corridor", status: "open", safety_status: "CONFIRMED_OPEN", is_simulated: false,
      distance_km: 362, eta_minutes: 390, hazard_note: "Cleared by highway patrol.",
      waypoints: [[13.0827, 80.2707], [12.2253, 79.0747], [10.7905, 79.1378], [10.7672, 79.8449]],
    },
    {
      id: "RTE-UK-1", scenario_id: "SCN-03", hub_id: "HUB-DDN",
      name: "NH-7 Rishikesh-Joshimath Gorge Road", status: "blocked", safety_status: "BLOCKED", is_simulated: false,
      distance_km: 255, eta_minutes: 420, hazard_note: "Seismic landslide blocking carriageway.",
      waypoints: [[30.3165, 78.0322], [30.145, 78.6], [30.4, 79.32], [30.5506, 79.566]],
    },
    {
      id: "RTE-UK-2", scenario_id: "SCN-03", hub_id: "HUB-DDN",
      name: "Tehri Ridge Simulated Convoy & Heli-Drop Link", status: "unverified", safety_status: "SIMULATED - NOT CONFIRMED SAFE", is_simulated: true,
      distance_km: 312, eta_minutes: 510, hazard_note: "Simulated mountain ridge route; aftershock slope stability unverified.",
      waypoints: [[30.3165, 78.0322], [30.375, 78.435], [30.51, 79.1], [30.5506, 79.566]],
    },
    {
      id: "RTE-OD-1", scenario_id: "SCN-04", hub_id: "HUB-BBI",
      name: "NH-316 Bhubaneswar-Puri Express", status: "open", safety_status: "CONFIRMED_OPEN", is_simulated: false,
      distance_km: 64, eta_minutes: 85, hazard_note: "Waterlogging cleared; convoy escort active.",
      waypoints: [[20.2961, 85.8245], [20.11, 85.83], [19.8135, 85.8312]],
    },
  ],
  requests: [
    {
      id: "REQ-1001", scenario_id: "SCN-01", disaster_type: "Flood",
      location_name: "Kaziranga & Jorhat River Basin, Assam", lat: 26.6528, lng: 93.3619,
      affected_people: 1680, priority: "HIGH", status: "Dispatched",
      notes: "Embankment shelter #4 running out of clean drinking water and ORS packets.",
      requested_supplies: { food: 300, water: 500, medicine: 90, emergency_kits: 120 },
      created_at: "2026-12-10T03:15:00Z", swarm_report: null,
    },
    {
      id: "REQ-1002", scenario_id: "SCN-03", disaster_type: "Earthquake",
      location_name: "Chamoli & Joshimath Sector, Uttarakhand", lat: 30.5506, lng: 79.566,
      affected_people: 940, priority: "HIGH", status: "In Review",
      notes: "District clinic reports structural cracks; trauma supplies and thermal blankets needed urgently.",
      requested_supplies: { food: 180, water: 250, medicine: 130, emergency_kits: 200 },
      created_at: "2026-12-10T03:42:00Z", swarm_report: null,
    },
    {
      id: "REQ-1003", scenario_id: "SCN-04", disaster_type: "Cyclone",
      location_name: "Puri & Konark Delta, Odisha", lat: 19.8135, lng: 85.8312,
      affected_people: 450, priority: "MEDIUM", status: "Delivered",
      notes: "Preventive replenishment for coastal cyclone shelter #2.",
      requested_supplies: { food: 120, water: 200, medicine: 40, emergency_kits: 60 },
      created_at: "2026-12-10T02:10:00Z", swarm_report: null,
    },
  ],
  deliveries: [
    {
      id: "DEL-5001", request_id: "REQ-1001", destination: "Kaziranga & Jorhat River Basin, Assam",
      hub_id: "HUB-GUW", route_id: "RTE-ASSAM-2", route_name: "South Foothill Bypass via Golaghat",
      route_safety_label: "SIMULATED - NOT CONFIRMED SAFE",
      assigned_supplies: { food: 300, water: 500, medicine: 90, emergency_kits: 120 },
      status: "In Transit", eta_minutes: 345, updated_at: "2026-12-10T04:10:00Z",
    },
    {
      id: "DEL-5002", request_id: "REQ-1003", destination: "Puri & Konark Delta, Odisha",
      hub_id: "HUB-BBI", route_id: "RTE-OD-1", route_name: "NH-316 Bhubaneswar-Puri Express",
      route_safety_label: "CONFIRMED_OPEN",
      assigned_supplies: { food: 120, water: 200, medicine: 40, emergency_kits: 60 },
      status: "Delivered", eta_minutes: 0, updated_at: "2026-12-10T03:55:00Z",
    },
  ],
  activity_logs: [
    {
      id: "LOG-01", timestamp: "2026-12-10T04:10:00Z", actor: "Logistics Coordinator Agent",
      severity: "info", message: "[DEMO] Dispatched DEL-5001 to Kaziranga & Jorhat River Basin via South Foothill Bypass (SIMULATED - NOT CONFIRMED SAFE).",
    },
    {
      id: "LOG-02", timestamp: "2026-12-10T03:55:00Z", actor: "Delivery Tracking",
      severity: "success", message: "Convoy DEL-5002 completed delivery to Puri & Konark Delta shelter #2.",
    },
    {
      id: "LOG-03", timestamp: "2026-12-10T03:42:00Z", actor: "Emergency Priority Agent",
      severity: "warning", message: "[DEMO] Flagged REQ-1002 (Chamoli Earthquake) as HIGH priority due to medical trauma kit urgency.",
    },
  ],
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

let state = clone(INITIAL_STATE);

function computeMetrics() {
  const total_available_supplies = state.inventory.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  const low_stock_items = state.inventory.filter((i) => Number(i.quantity) <= Number(i.min_threshold)).length;
  const active_deliveries = state.deliveries.filter((d) => d.status !== "Delivered").length;
  const high_priority_requests = state.requests.filter((r) => r.priority === "HIGH" && r.status !== "Delivered").length;
  const total_active_emergencies = state.requests.filter((r) => r.status !== "Delivered").length;
  return {
    total_active_emergencies,
    high_priority_requests,
    total_available_supplies,
    low_stock_items,
    active_deliveries,
  };
}

function addLog(actor, message, severity = "info") {
  state.activity_logs.unshift({
    id: `LOG-${String(state.activity_logs.length + 1).padStart(2, "0")}`,
    timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    actor,
    severity,
    message,
  });
  state.activity_logs = state.activity_logs.slice(0, 50);
}

function runOfflineSwarm(payload) {
  const affected = Number(payload.affected_people || 0);
  const notes = (payload.notes || "").toLowerCase();
  const severity = affected >= 1500 || notes.includes("trapped") || notes.includes("critical") ? "CRITICAL" : affected >= 600 ? "HIGH" : "MODERATE";

  const disaster_monitoring = {
    agent_name: "Disaster Monitoring Agent",
    mode: "demo",
    severity,
    affected_areas: [payload.location_name],
    key_hazards: [
      `${payload.disaster_type} impact zone`,
      ...(notes ? ["Field report verified in offline sample data"] : []),
    ],
    summary: `[Offline Demo] ${payload.disaster_type} reported at ${payload.location_name} affecting ~${affected.toLocaleString()} people. Assessed severity: ${severity}.`,
  };

  const allocated = {};
  const shortages = {};
  let reqTotal = 0;
  let allocTotal = 0;
  for (const cat of ["food", "water", "medicine", "emergency_kits"]) {
    const reqQty = Math.max(0, Number(payload.requested_supplies?.[cat] || 0));
    const item = state.inventory.find((i) => i.category === cat) || { quantity: 0 };
    const alloc = Math.min(reqQty, Number(item.quantity));
    allocated[cat] = alloc;
    if (reqQty > alloc) shortages[cat] = reqQty - alloc;
    reqTotal += reqQty;
    allocTotal += alloc;
  }
  const fulfillment = reqTotal > 0 ? Math.round((allocTotal / reqTotal) * 1000) / 10 : 100;

  const supply_management = {
    agent_name: "Supply Management Agent",
    mode: "demo",
    allocated_supplies: allocated,
    shortages,
    fulfillment_rate_pct: fulfillment,
    summary: `[Offline Demo] Matched ${allocTotal.toLocaleString()} of ${reqTotal.toLocaleString()} units (${fulfillment}% fulfillment).`,
  };

  const score = Math.min(100, (severity === "CRITICAL" ? 45 : 30) + (affected >= 1000 ? 30 : 20) + (Number(payload.requested_supplies?.medicine || 0) >= 50 ? 15 : 5));
  const priority = score >= 65 || severity === "CRITICAL" ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";

  const emergency_priority = {
    agent_name: "Emergency Priority Agent",
    mode: "demo",
    priority,
    score,
    recommended_sla_minutes: priority === "HIGH" ? 30 : priority === "MEDIUM" ? 90 : 240,
    reason: `Assigned ${priority} priority (score ${score}/100) based on ${severity} severity and ${affected.toLocaleString()} affected people.`,
    summary: `[Offline Demo] Priority classified as ${priority}.`,
  };

  const candidates = state.routes.filter((r) => payload.scenario_id && r.scenario_id === payload.scenario_id);
  const blocked = candidates.filter((r) => r.status === "blocked");
  const open = candidates.filter((r) => r.status === "open");
  const unverified = candidates.filter((r) => r.status === "unverified");
  const recommended_route = open[0] || unverified[0] || {
    id: `RTE-SIM-${Date.now().toString().slice(-3)}`,
    hub_id: state.supply_hubs[0].id,
    name: `Simulated Corridor from ${state.supply_hubs[0].name}`,
    status: "unverified",
    safety_status: "SIMULATED - NOT CONFIRMED SAFE",
    is_simulated: true,
    distance_km: 145,
    eta_minutes: 195,
    hazard_note: "Simulated fallback corridor; field verification required.",
    waypoints: [[state.supply_hubs[0].lat, state.supply_hubs[0].lng], [Number(payload.lat), Number(payload.lng)]],
  };

  const is_simulated = Boolean(recommended_route.is_simulated || recommended_route.status === "unverified");
  const safety_status = is_simulated ? "SIMULATED - NOT CONFIRMED SAFE" : "CONFIRMED_OPEN";

  const route_planning = {
    agent_name: "Route Planning Agent",
    mode: "demo",
    recommended_route,
    blocked_routes: blocked,
    is_simulated,
    safety_status,
    safety_disclaimer: is_simulated
      ? "WARNING: Recommended route is SIMULATED and NOT CONFIRMED SAFE. Field verification required."
      : "Route verified open in sample operational data.",
    summary: `[Offline Demo] Selected '${recommended_route.name}' (${safety_status}), avoiding ${blocked.length} blocked corridor(s).`,
  };

  const delivery_status = allocTotal > 0 ? "Dispatched" : "Queued";
  const logistics_coordinator = {
    agent_name: "Logistics Coordinator Agent",
    mode: "demo",
    priority,
    request_status: delivery_status,
    delivery_status,
    assigned_supplies: allocated,
    shortages,
    executive_summary: `[Offline Demo] Coordinated ${priority} relief order for ${payload.location_name}. Allocated ${allocTotal.toLocaleString()} units via '${recommended_route.name}' [${safety_status}].`,
    action_plan: [
      `1. Lock ${priority} priority SLA (${emergency_priority.recommended_sla_minutes} min).`,
      `2. Dispatch ${allocTotal.toLocaleString()} relief units from ${recommended_route.hub_id}.`,
      `3. Follow '${recommended_route.name}' [${safety_status}].`,
    ],
  };

  return { disaster_monitoring, supply_management, emergency_priority, route_planning, logistics_coordinator };
}

export const offlineDemoStore = {
  getDashboard() {
    return {
      ...clone(state),
      metrics: computeMetrics(),
    };
  },

  submitRequest(payload) {
    const agents = runOfflineSwarm(payload);
    const reqId = `REQ-${1001 + state.requests.length}`;
    const recRoute = agents.route_planning.recommended_route;
    const newReq = {
      id: reqId,
      ...clone(payload),
      priority: agents.emergency_priority.priority,
      status: agents.logistics_coordinator.request_status,
      created_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      swarm_report: agents,
    };
    state.requests.unshift(newReq);

    for (const item of state.inventory) {
      const used = Number(agents.logistics_coordinator.assigned_supplies[item.category] || 0);
      item.quantity = Math.max(0, Number(item.quantity) - used);
    }
    if (!state.routes.some((r) => r.id === recRoute.id)) {
      state.routes.push(clone(recRoute));
    }

    const delId = `DEL-${5001 + state.deliveries.length}`;
    const newDel = {
      id: delId,
      request_id: reqId,
      destination: payload.location_name,
      hub_id: recRoute.hub_id,
      route_id: recRoute.id,
      route_name: recRoute.name,
      route_safety_label: agents.route_planning.safety_status,
      assigned_supplies: clone(agents.logistics_coordinator.assigned_supplies),
      status: agents.logistics_coordinator.delivery_status,
      eta_minutes: recRoute.eta_minutes,
      updated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    };
    state.deliveries.unshift(newDel);

    addLog("Disaster Monitoring Agent", `[OFFLINE DEMO] Assessed ${reqId} (${payload.disaster_type}) as ${agents.disaster_monitoring.severity} severity.`, "warning");
    addLog("Supply Management Agent", `[OFFLINE DEMO] Matched ${agents.supply_management.fulfillment_rate_pct}% of supplies for ${reqId}.`, "info");
    addLog("Emergency Priority Agent", `[OFFLINE DEMO] Classified ${reqId} as ${newReq.priority} priority.`, "warning");
    addLog("Route Planning Agent", `[OFFLINE DEMO] Selected '${recRoute.name}' (${agents.route_planning.safety_status}).`, agents.route_planning.is_simulated ? "warning" : "info");
    addLog("Logistics Coordinator Agent", `[OFFLINE DEMO] Created ${delId} — Status: ${newDel.status}.`, "success");

    return {
      request: clone(newReq),
      delivery: clone(newDel),
      agents,
      inventory: clone(state.inventory),
      ai_mode: "demo",
      offline_demo: true,
    };
  },

  analyzeExisting(requestId) {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req) throw new Error(`Request '${requestId}' not found.`);
    const agents = runOfflineSwarm(req);
    req.swarm_report = agents;
    addLog("Swarm Command", `[OFFLINE DEMO] Generated 5-agent analysis for ${requestId}.`, "info");
    return { request_id: requestId, agents, ai_mode: "demo", offline_demo: true };
  },

  updateInventory(itemId, quantity) {
    const item = state.inventory.find((i) => i.id === itemId);
    if (!item) throw new Error(`Inventory item '${itemId}' not found.`);
    const prev = item.quantity;
    item.quantity = Math.max(0, Number(quantity));
    addLog("Inventory Manager", `[OFFLINE DEMO] Updated ${item.name} from ${prev} to ${item.quantity} ${item.unit}.`, "info");
    return { item: clone(item), inventory: clone(state.inventory) };
  },

  updateDelivery(deliveryId, status) {
    const del = state.deliveries.find((d) => d.id === deliveryId);
    if (!del) throw new Error(`Delivery '${deliveryId}' not found.`);
    del.status = status;
    if (status === "Delivered") del.eta_minutes = 0;
    const req = state.requests.find((r) => r.id === del.request_id);
    if (req) req.status = status;
    addLog("Delivery Tracking", `[OFFLINE DEMO] Convoy ${deliveryId} updated to '${status}'.`, status === "Delivered" ? "success" : "info");
    return {
      delivery: clone(del),
      deliveries: clone(state.deliveries),
      requests: clone(state.requests),
      metrics: computeMetrics(),
      activity_logs: clone(state.activity_logs),
    };
  },

  reset() {
    state = clone(INITIAL_STATE);
    addLog("System", "[OFFLINE DEMO] Reset command centre to initial sample disaster scenarios.", "info");
    return this.getDashboard();
  },
};
