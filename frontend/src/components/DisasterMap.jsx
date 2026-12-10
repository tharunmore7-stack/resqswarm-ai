import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, ShieldAlert } from "lucide-react";

export default function DisasterMap({
  scenarios = [],
  supplyHubs = [],
  routes = [],
  requests = [],
  focusedLocation = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.5, 83.5],
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layerGroup = layerGroupRef.current;
    const map = mapRef.current;
    if (!layerGroup || !map) return;

    layerGroup.clearLayers();

    // 1. Render supply routes
    routes.forEach((route) => {
      if (!Array.isArray(route.waypoints) || route.waypoints.length < 2) return;

      let color = "#10b981"; // green: open
      let dashArray = null;
      let weight = 4;

      if (route.status === "blocked") {
        color = "#ef4444";
        dashArray = "6, 8";
        weight = 3;
      } else if (route.is_simulated || route.status === "unverified") {
        color = "#f59e0b";
        dashArray = "8, 6";
        weight = 4;
      }

      const line = L.polyline(route.waypoints, {
        color,
        weight,
        opacity: 0.88,
        dashArray,
      });

      line.bindPopup(`
        <div style="min-width:210px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;color:#fff;margin-bottom:4px;">${route.name}</div>
          <div><b>Status:</b> ${route.safety_status || route.status}</div>
          <div><b>Distance:</b> ${route.distance_km} km &bull; <b>ETA:</b> ~${route.eta_minutes} min</div>
          <div style="margin-top:4px;color:#cbd5e1;">${route.hazard_note || ""}</div>
        </div>
      `);
      line.addTo(layerGroup);
    });

    // 2. Render operational supply hubs
    supplyHubs.forEach((hub) => {
      const marker = L.circleMarker([hub.lat, hub.lng], {
        radius: 8,
        color: "#38bdf8",
        fillColor: "#0284c7",
        fillOpacity: 0.95,
        weight: 2,
      });
      marker.bindPopup(`
        <div style="font-size:12px;">
          <div style="font-weight:700;color:#38bdf8;">${hub.name}</div>
          <div>Hub ID: ${hub.id}</div>
          <div>Status: ${hub.status} (${hub.capacity_pct}% capacity)</div>
        </div>
      `);
      marker.addTo(layerGroup);
    });

    // 3. Render sample disaster zones
    scenarios.forEach((scn) => {
      const isCrit = scn.reported_severity === "Critical";
      const circle = L.circleMarker([scn.lat, scn.lng], {
        radius: isCrit ? 12 : 9,
        color: isCrit ? "#fb7185" : "#fb923c",
        fillColor: isCrit ? "#e11d48" : "#ea580c",
        fillOpacity: 0.72,
        weight: 2,
      });
      circle.bindPopup(`
        <div style="min-width:210px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;color:#fda4af;">${scn.title}</div>
          <div><b>Type:</b> ${scn.disaster_type} &bull; <b>Severity:</b> ${scn.reported_severity}</div>
          <div><b>Affected Pop:</b> ${Number(scn.affected_population || 0).toLocaleString()}</div>
          <div style="margin-top:4px;color:#cbd5e1;">${scn.situation_report}</div>
        </div>
      `);
      circle.addTo(layerGroup);
    });

    // 4. Render active emergency requests (pins)
    requests.forEach((req) => {
      const color =
        req.priority === "HIGH"
          ? "#f43f5e"
          : req.priority === "MEDIUM"
          ? "#f59e0b"
          : "#34d399";
      const reqPin = L.circleMarker([req.lat, req.lng], {
        radius: 6,
        color: "#ffffff",
        fillColor: color,
        fillOpacity: 1,
        weight: 2,
      });
      reqPin.bindPopup(`
        <div style="font-size:12px;line-height:1.45;">
          <div style="font-weight:700;color:#fff;">${req.id}: ${req.location_name}</div>
          <div><b>Type:</b> ${req.disaster_type} &bull; <b>Priority:</b> ${req.priority}</div>
          <div><b>People:</b> ${Number(req.affected_people || 0).toLocaleString()} &bull; <b>Status:</b> ${req.status}</div>
        </div>
      `);
      reqPin.addTo(layerGroup);
    });
  }, [scenarios, supplyHubs, routes, requests]);

  useEffect(() => {
    if (
      focusedLocation &&
      typeof focusedLocation.lat === "number" &&
      typeof focusedLocation.lng === "number" &&
      mapRef.current
    ) {
      mapRef.current.flyTo([focusedLocation.lat, focusedLocation.lng], 7, {
        duration: 0.8,
      });
    }
  }, [focusedLocation]);

  return (
    <div className="flex flex-col rounded-xl border border-navy-700/80 bg-navy-850/90 shadow-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700/80 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            Disaster & Logistics Telemetry Map
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Disaster Zone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Supply Hub
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-emerald-500" /> Open Route
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-b-2 border-dashed border-amber-400" /> Simulated (Unverified)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-b-2 border-dashed border-rose-500" /> Blocked
          </span>
        </div>
      </div>

      <div ref={containerRef} className="h-[380px] w-full z-0" />

      <div className="flex items-center gap-2 border-t border-navy-700/80 bg-navy-900/70 px-4 py-2 text-[11px] text-amber-300/90">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span>
          Routes marked dashed amber are <strong>SIMULATED — NOT CONFIRMED SAFE</strong> and require field verification before convoy entry.
        </span>
      </div>
    </div>
  );
}
