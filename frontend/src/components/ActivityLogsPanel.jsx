import React from "react";
import { ScrollText } from "lucide-react";

export default function ActivityLogsPanel({ logs = [] }) {
  return (
    <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg">
      <div className="flex items-center justify-between border-b border-navy-700/80 pb-3.5">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-sky-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            Command Centre Activity Logs
          </h2>
        </div>
        <span className="text-xs text-slate-400">Recent {logs.length} events</span>
      </div>

      <div className="mt-3.5 space-y-2 max-h-[260px] overflow-y-auto pr-1">
        {logs.map((log) => {
          const dotColor =
            log.severity === "success"
              ? "bg-emerald-400"
              : log.severity === "warning"
              ? "bg-amber-400"
              : "bg-sky-400";
          return (
            <div
              key={log.id}
              className="flex items-start gap-3 rounded-lg border border-navy-700/60 bg-navy-900/60 px-3.5 py-2.5 text-xs"
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">{log.actor}</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {log.timestamp}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-300">{log.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
