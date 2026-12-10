import React, { useState } from "react";
import { Eye, Loader2, ShieldAlert, Truck, ClipboardList } from "lucide-react";

const DELIVERY_STATUSES = [
  "Queued",
  "Dispatched",
  "In Transit",
  "Delivered",
  "Delayed",
];

function PriorityBadge({ priority }) {
  const cls =
    priority === "HIGH"
      ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
      : priority === "MEDIUM"
      ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
      : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
  return (
    <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${cls}`}>
      {priority}
    </span>
  );
}

export default function RequestsAndDeliveriesPanel({
  requests = [],
  deliveries = [],
  activeRequestId,
  analyzingRequestId,
  onInspectRequest,
  onUpdateDeliveryStatus,
}) {
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const filteredRequests =
    priorityFilter === "ALL"
      ? requests
      : requests.filter((r) => r.priority === priorityFilter);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* Emergency Request Management */}
      <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700/80 pb-3.5">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-rose-400" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              Emergency Request Management
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {["ALL", "HIGH", "MEDIUM", "LOW"].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setPriorityFilter(lvl)}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                  priorityFilter === lvl
                    ? "bg-sky-500 text-slate-950 font-semibold"
                    : "bg-navy-900 text-slate-400 hover:text-white"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          {filteredRequests.map((req) => {
            const isSelected = activeRequestId === req.id;
            const isLoading = analyzingRequestId === req.id;
            return (
              <div
                key={req.id}
                className={`rounded-lg border p-3.5 transition ${
                  isSelected
                    ? "border-sky-500/70 bg-sky-500/10"
                    : "border-navy-700 bg-navy-900/70 hover:border-slate-600"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-300">
                        {req.id}
                      </span>
                      <PriorityBadge priority={req.priority} />
                      <span className="rounded bg-navy-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {req.disaster_type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">
                      {req.location_name}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onInspectRequest(req)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" /> Running...
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />{" "}
                        {req.swarm_report ? "View Swarm" : "Run Swarm"}
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-1.5 text-[11px] text-slate-400 line-clamp-2">
                  {req.notes || "Standard emergency relief request"}
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    Affected:{" "}
                    <strong className="text-slate-200">
                      {Number(req.affected_people || 0).toLocaleString()}
                    </strong>
                  </span>
                  <span>
                    Status:{" "}
                    <strong className="text-emerald-300">{req.status}</strong>
                  </span>
                </div>
              </div>
            );
          })}
          {filteredRequests.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              No requests match the selected priority filter.
            </p>
          )}
        </div>
      </div>

      {/* Delivery Tracking */}
      <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg">
        <div className="flex items-center justify-between border-b border-navy-700/80 pb-3.5">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              Delivery & Convoy Tracking
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            {deliveries.length} Total Convoys
          </span>
        </div>

        <div className="mt-3.5 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          {deliveries.map((del) => {
            const isSimulated = del.route_safety_label?.includes("SIMULATED");
            return (
              <div
                key={del.id}
                className="rounded-lg border border-navy-700 bg-navy-900/70 p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-300">
                        {del.id}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        ({del.request_id})
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          del.status === "Delivered"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : del.status === "Delayed"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-sky-500/20 text-sky-300"
                        }`}
                      >
                        {del.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">
                      {del.destination}
                    </p>
                  </div>

                  <select
                    value={del.status}
                    onChange={(e) =>
                      onUpdateDeliveryStatus(del.id, e.target.value)
                    }
                    className="rounded border border-navy-700 bg-navy-950 px-2 py-1 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
                  >
                    {DELIVERY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                  <span>
                    Route: <strong>{del.route_name}</strong>
                  </span>
                  {isSimulated && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      <ShieldAlert className="h-3 w-3" />{" "}
                      {del.route_safety_label}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    Supplies: Food {del.assigned_supplies?.food ?? 0} &bull; Water{" "}
                    {del.assigned_supplies?.water ?? 0} &bull; Med{" "}
                    {del.assigned_supplies?.medicine ?? 0} &bull; Kits{" "}
                    {del.assigned_supplies?.emergency_kits ?? 0}
                  </span>
                  <span>
                    {del.status === "Delivered"
                      ? "Completed"
                      : `ETA ~${del.eta_minutes} min`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
