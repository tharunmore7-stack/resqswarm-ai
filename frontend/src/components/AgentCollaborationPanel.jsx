import React from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Navigation,
  Package,
  ShieldAlert,
  Siren,
} from "lucide-react";

function ModeBadge({ mode }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        mode === "gemini"
          ? "bg-violet-500/20 text-violet-300 border border-violet-500/30"
          : "bg-slate-700/70 text-slate-300 border border-slate-600/50"
      }`}
    >
      {mode === "gemini" ? "Gemini AI" : "Demo Mode"}
    </span>
  );
}

export default function AgentCollaborationPanel({ report, activeRequestId }) {
  if (!report) {
    return (
      <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-6 shadow-lg">
        <div className="flex items-center gap-2.5 border-b border-navy-700/80 pb-3.5">
          <Bot className="h-5 w-5 text-sky-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            5-Agent AI Collaboration Panel
          </h2>
        </div>
        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-navy-700 bg-navy-900/50 p-8 text-center">
          <Bot className="h-10 w-10 text-slate-500 mb-3" />
          <p className="text-sm font-medium text-slate-200">
            No Swarm Analysis Selected Yet
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Submit a new emergency request on the left or click{" "}
            <span className="text-sky-400 font-medium">Inspect / Run Swarm</span>{" "}
            on any existing request below to watch all five specialized agents collaborate.
          </p>
        </div>
      </div>
    );
  }

  const dm = report.disaster_monitoring || {};
  const sm = report.supply_management || {};
  const ep = report.emergency_priority || {};
  const rp = report.route_planning || {};
  const lc = report.logistics_coordinator || {};

  const priorityStyle =
    ep.priority === "HIGH"
      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
      : ep.priority === "MEDIUM"
      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
      : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";

  return (
    <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <Bot className="h-5 w-5 text-sky-400" />
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              5-Agent AI Collaboration Output
            </h2>
            <p className="text-xs text-slate-400">
              Swarm trace for{" "}
              <span className="font-mono text-sky-300">
                {activeRequestId || "Active Dispatch"}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${priorityStyle}`}>
            {ep.priority || "MEDIUM"} PRIORITY
          </span>
          <ModeBadge mode={lc.mode || dm.mode || "demo"} />
        </div>
      </div>

      {/* 4 Specialist Agents Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {/* Agent 1: Disaster Monitoring */}
        <div className="rounded-lg border border-navy-700 bg-navy-900/80 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-rose-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                1. Disaster Monitoring
              </h3>
            </div>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
              {dm.severity || "HIGH"}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{dm.summary}</p>
          {Array.isArray(dm.key_hazards) && dm.key_hazards.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {dm.key_hazards.slice(0, 4).map((hazard, idx) => (
                <span
                  key={idx}
                  className="rounded bg-navy-800 px-2 py-0.5 text-[10px] text-slate-300 border border-navy-700"
                >
                  {hazard}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Agent 2: Supply Management */}
        <div className="rounded-lg border border-navy-700 bg-navy-900/80 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-emerald-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                2. Supply Management
              </h3>
            </div>
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {sm.fulfillment_rate_pct ?? 100}% Match
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{sm.summary}</p>
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
            {["food", "water", "medicine", "emergency_kits"].map((cat) => (
              <div
                key={cat}
                className="rounded bg-navy-800/90 px-1.5 py-1 border border-navy-700"
              >
                <div className="text-[9px] uppercase text-slate-400">
                  {cat.replace("_", " ")}
                </div>
                <div className="text-xs font-bold text-white">
                  {sm.allocated_supplies?.[cat] ?? 0}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Agent 3: Emergency Priority */}
        <div className="rounded-lg border border-navy-700 bg-navy-900/80 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Siren className="h-4 w-4 text-amber-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                3. Emergency Priority
              </h3>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              Score: {ep.score ?? "-"}/100
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{ep.reason}</p>
          <p className="mt-2 text-[11px] text-slate-400">
            Target SLA: <span className="text-slate-200 font-semibold">{ep.recommended_sla_minutes} min</span>
          </p>
        </div>

        {/* Agent 4: Route Planning */}
        <div className="rounded-lg border border-navy-700 bg-navy-900/80 p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-sky-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                4. Route Planning
              </h3>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                rp.is_simulated
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
              }`}
            >
              {rp.safety_status}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{rp.summary}</p>
          {rp.is_simulated && (
            <div className="mt-2.5 flex items-start gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>{rp.safety_disclaimer}</span>
            </div>
          )}
        </div>
      </div>

      {/* Agent 5: Logistics Coordinator Final Recommendation */}
      <div className="rounded-xl border border-sky-500/40 bg-gradient-to-br from-sky-950/50 to-navy-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-sky-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky-200">
              5. Logistics Coordinator — Final Relief Recommendation
            </h3>
          </div>
          <span className="rounded-full bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
            Delivery: {lc.delivery_status}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-slate-200">
          {lc.executive_summary}
        </p>

        {Array.isArray(lc.action_plan) && lc.action_plan.length > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-sky-500/20 pt-2.5">
            {lc.action_plan.map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs text-slate-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400 mt-0.5" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
