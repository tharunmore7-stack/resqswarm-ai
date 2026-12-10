import React, { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  analyzeExistingRequest,
  fetchDashboard,
  resetDemoData,
  submitEmergencyRequest,
  updateDeliveryStatus,
  updateInventoryQuantity,
} from "./api";
import KpiCards from "./components/KpiCards";
import DisasterMap from "./components/DisasterMap";
import EmergencyRequestForm from "./components/EmergencyRequestForm";
import AgentCollaborationPanel from "./components/AgentCollaborationPanel";
import InventoryPanel from "./components/InventoryPanel";
import RequestsAndDeliveriesPanel from "./components/RequestsAndDeliveriesPanel";
import ActivityLogsPanel from "./components/ActivityLogsPanel";

export default function App() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [activeReport, setActiveReport] = useState(null);
  const [activeRequestId, setActiveRequestId] = useState(null);
  const [analyzingRequestId, setAnalyzingRequestId] = useState(null);
  const [focusedLocation, setFocusedLocation] = useState(null);
  const [isResetting, setIsResetting] = useState(false);

  const loadData = useCallback(async () => {
    setLoadError("");
    try {
      const data = await fetchDashboard();
      setDashboard(data);
    } catch (err) {
      setLoadError(
        err.message || "Unable to connect to ResQSwarm AI backend on port 8000."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitRequest = async (payload) => {
    setIsSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");
    try {
      const res = await submitEmergencyRequest(payload);
      setActiveReport(res.agents);
      setActiveRequestId(res.request.id);
      setFocusedLocation({ lat: payload.lat, lng: payload.lng });
      setSubmitSuccess(
        `Dispatched ${res.delivery?.id || "relief order"} for ${res.request.id} (${res.request.priority} priority) via ${res.agents.route_planning.recommended_route.name}.`
      );
      await loadData();
    } catch (err) {
      setSubmitError(err.message || "Failed to execute swarm pipeline.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInspectRequest = async (req) => {
    setFocusedLocation({ lat: req.lat, lng: req.lng });
    if (req.swarm_report) {
      setActiveReport(req.swarm_report);
      setActiveRequestId(req.id);
      return;
    }
    setAnalyzingRequestId(req.id);
    try {
      const res = await analyzeExistingRequest(req.id);
      setActiveReport(res.agents);
      setActiveRequestId(req.id);
      await loadData();
    } catch (err) {
      setSubmitError(err.message || "Failed to analyze request.");
    } finally {
      setAnalyzingRequestId(null);
    }
  };

  const handleUpdateInventory = async (itemId, quantity) => {
    await updateInventoryQuantity(itemId, quantity);
    await loadData();
  };

  const handleUpdateDeliveryStatus = async (deliveryId, status) => {
    await updateDeliveryStatus(deliveryId, status);
    await loadData();
  };

  const handleReset = async () => {
    setIsResetting(true);
    setSubmitError("");
    setSubmitSuccess("");
    try {
      const fresh = await resetDemoData();
      setDashboard(fresh);
      setActiveReport(null);
      setActiveRequestId(null);
      setSubmitSuccess("Command centre reset to initial sample disaster scenarios.");
    } catch (err) {
      setSubmitError(err.message || "Failed to reset demo data.");
    } finally {
      setIsResetting(false);
    }
  };

  const aiMode = dashboard?.ai_mode || "demo";
  const isOfflineDemo = Boolean(dashboard?.offline_demo);

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      {/* Top Command Header */}
      <header className="sticky top-0 z-30 border-b border-navy-700/80 bg-navy-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  ResQSwarm AI
                </h1>
                <span className="hidden sm:inline-block rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 border border-sky-500/30">
                  5-Agent Swarm
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Autonomous Emergency Response &amp; Supply Chain Logistics Command Centre
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isOfflineDemo
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                  : aiMode === "gemini"
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-200"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-200"
              }`}
            >
              {isOfflineDemo ? (
                <>
                  <Cpu className="h-3.5 w-3.5 text-amber-300" />
                  <span>Offline Demo Mode (Sample Data)</span>
                </>
              ) : aiMode === "gemini" ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-300" />
                  <span>AI Mode: Google Gemini ({dashboard?.gemini_model})</span>
                </>
              ) : (
                <>
                  <Cpu className="h-3.5 w-3.5 text-amber-300" />
                  <span>AI Mode: Demo (Deterministic Fallback)</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 bg-navy-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>

            <button
              type="button"
              disabled={isResetting}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 bg-navy-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-rose-500/50 hover:text-rose-200 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isResetting ? "Resetting..." : "Reset Demo Data"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        {loading && (
          <div className="rounded-xl border border-navy-700 bg-navy-850 p-10 text-center text-sm text-slate-300">
            Initializing ResQSwarm AI telemetry and warehouse state...
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {dashboard && (
          <>
            {isOfflineDemo && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>
                    Backend API is currently unreachable at{" "}
                    <code className="font-mono text-amber-100">http://127.0.0.1:8000</code>.
                    Displaying interactive <strong>Offline Demo Mode</strong> sample data. Start FastAPI to enable live Google Gemini agents.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadData}
                  className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 font-semibold text-amber-100 hover:bg-amber-500/30"
                >
                  Reconnect Live Backend
                </button>
              </div>
            )}
            <KpiCards metrics={dashboard.metrics} />

            {/* Map + Request Form */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <DisasterMap
                  scenarios={dashboard.scenarios}
                  supplyHubs={dashboard.supply_hubs}
                  routes={dashboard.routes}
                  requests={dashboard.requests}
                  focusedLocation={focusedLocation}
                />
              </div>
              <div className="lg:col-span-5">
                <EmergencyRequestForm
                  scenarios={dashboard.scenarios}
                  onSelectScenario={(coords) => setFocusedLocation(coords)}
                  onSubmitRequest={handleSubmitRequest}
                  isSubmitting={isSubmitting}
                  submitError={submitError}
                  submitSuccess={submitSuccess}
                />
              </div>
            </div>

            {/* 5-Agent Collaboration + Inventory */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <AgentCollaborationPanel
                  report={activeReport}
                  activeRequestId={activeRequestId}
                />
              </div>
              <div className="xl:col-span-5">
                <InventoryPanel
                  inventory={dashboard.inventory}
                  onUpdateQuantity={handleUpdateInventory}
                />
              </div>
            </div>

            {/* Requests & Deliveries */}
            <RequestsAndDeliveriesPanel
              requests={dashboard.requests}
              deliveries={dashboard.deliveries}
              activeRequestId={activeRequestId}
              analyzingRequestId={analyzingRequestId}
              onInspectRequest={handleInspectRequest}
              onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
            />

            {/* Activity Logs */}
            <ActivityLogsPanel logs={dashboard.activity_logs} />
          </>
        )}
      </main>
    </div>
  );
}
