import React from "react";
import { AlertTriangle, Flame, PackageCheck, Truck } from "lucide-react";

export default function KpiCards({ metrics }) {
  const cards = [
    {
      label: "Active Emergencies",
      value: metrics?.total_active_emergencies ?? 0,
      subtext: "Unresolved incident zones",
      icon: AlertTriangle,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
    {
      label: "High-Priority Requests",
      value: metrics?.high_priority_requests ?? 0,
      subtext: "Immediate triage SLA",
      icon: Flame,
      accent: "text-rose-400 bg-rose-500/10 border-rose-500/20",
    },
    {
      label: "Available Relief Supplies",
      value: (metrics?.total_available_supplies ?? 0).toLocaleString(),
      subtext:
        metrics?.low_stock_items > 0
          ? `${metrics.low_stock_items} category near threshold`
          : "All hubs stocked above threshold",
      icon: PackageCheck,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "Active Deliveries",
      value: metrics?.active_deliveries ?? 0,
      subtext: "Convoys en route / queued",
      icon: Truck,
      accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg transition hover:border-slate-600/80"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-white">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-400">{card.subtext}</p>
              </div>
              <div className={`rounded-lg border p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
