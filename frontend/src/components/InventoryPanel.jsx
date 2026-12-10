import React, { useState } from "react";
import { AlertTriangle, Boxes, Plus, Save } from "lucide-react";

const CATEGORY_COLORS = {
  food: "bg-amber-400",
  water: "bg-sky-400",
  medicine: "bg-rose-400",
  emergency_kits: "bg-emerald-400",
};

export default function InventoryPanel({ inventory = [], onUpdateQuantity }) {
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const maxCap = Math.max(
    2500,
    ...inventory.map((i) => Number(i.quantity || 0))
  );

  const handleSave = async (itemId, qty) => {
    setSavingId(itemId);
    try {
      await onUpdateQuantity(itemId, Math.max(0, Number(qty)));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg">
      <div className="flex items-center justify-between border-b border-navy-700/80 pb-3.5">
        <div className="flex items-center gap-2">
          <Boxes className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            Relief Supply Inventory & Stock Chart
          </h2>
        </div>
        <span className="text-xs text-slate-400">Live Warehouse Totals</span>
      </div>

      <div className="mt-4 space-y-4">
        {inventory.map((item) => {
          const qty = Number(item.quantity || 0);
          const threshold = Number(item.min_threshold || 0);
          const isLow = qty <= threshold;
          const pct = Math.min(100, Math.round((qty / maxCap) * 100));
          const thresholdPct = Math.min(100, Math.round((threshold / maxCap) * 100));
          const barColor = CATEGORY_COLORS[item.category] || "bg-sky-400";
          const currentDraft =
            drafts[item.id] !== undefined ? drafts[item.id] : qty;

          return (
            <div
              key={item.id}
              className="rounded-lg border border-navy-700/80 bg-navy-900/70 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">
                      {item.name}
                    </span>
                    {isLow && (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                        <AlertTriangle className="h-3 w-3" /> Low Stock
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Min Safety Threshold: {threshold.toLocaleString()} {item.unit}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-base font-bold text-white">
                    {qty.toLocaleString()}
                  </span>{" "}
                  <span className="text-xs text-slate-400">{item.unit}</span>
                </div>
              </div>

              {/* Clean Chart Bar with threshold marker */}
              <div className="relative mt-2.5 h-2.5 w-full rounded-full bg-navy-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isLow ? "bg-rose-500" : barColor
                  }`}
                  style={{ width: `${pct}%` }}
                />
                <div
                  title={`Safety Threshold: ${threshold}`}
                  className="absolute top-0 bottom-0 w-0.5 bg-white/70"
                  style={{ left: `${thresholdPct}%` }}
                />
              </div>

              {/* Quick Restock / Edit Controls */}
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingId === item.id}
                  onClick={() => {
                    const nextVal = qty + 200;
                    setDrafts((prev) => ({ ...prev, [item.id]: nextVal }));
                    handleSave(item.id, nextVal);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-navy-700 bg-navy-800 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:border-emerald-500/50"
                >
                  <Plus className="h-3 w-3" /> 200 Restock
                </button>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={currentDraft}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="w-24 rounded border border-navy-700 bg-navy-950 px-2 py-1 text-xs text-white focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={() => handleSave(item.id, currentDraft)}
                    className="inline-flex items-center gap-1 rounded bg-sky-500/20 border border-sky-500/40 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/30"
                  >
                    <Save className="h-3 w-3" />
                    {savingId === item.id ? "Saving..." : "Set"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
