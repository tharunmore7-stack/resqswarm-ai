import React, { useState } from "react";
import { Loader2, Send, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";

const DISASTER_TYPES = ["Flood", "Cyclone", "Earthquake", "Landslide"];

export default function EmergencyRequestForm({
  scenarios = [],
  onSelectScenario,
  onSubmitRequest,
  isSubmitting,
  submitError,
  submitSuccess,
}) {
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    scenarios[0]?.id || ""
  );
  const [disasterType, setDisasterType] = useState(
    scenarios[0]?.disaster_type || "Flood"
  );
  const [locationName, setLocationName] = useState(
    scenarios[0]?.location_name || "Kaziranga & Jorhat River Basin, Assam"
  );
  const [lat, setLat] = useState(scenarios[0]?.lat ?? 26.6528);
  const [lng, setLng] = useState(scenarios[0]?.lng ?? 93.3619);
  const [affectedPeople, setAffectedPeople] = useState(1250);
  const [food, setFood] = useState(scenarios[0]?.default_supplies?.food ?? 350);
  const [water, setWater] = useState(scenarios[0]?.default_supplies?.water ?? 600);
  const [medicine, setMedicine] = useState(
    scenarios[0]?.default_supplies?.medicine ?? 120
  );
  const [emergencyKits, setEmergencyKits] = useState(
    scenarios[0]?.default_supplies?.emergency_kits ?? 180
  );
  const [notes, setNotes] = useState(
    scenarios[0]?.situation_report || ""
  );

  const handleLoadScenario = (scn) => {
    setSelectedScenarioId(scn.id);
    setDisasterType(scn.disaster_type);
    setLocationName(scn.location_name);
    setLat(scn.lat);
    setLng(scn.lng);
    setAffectedPeople(Math.min(scn.affected_population, 2500));
    setFood(scn.default_supplies?.food ?? 200);
    setWater(scn.default_supplies?.water ?? 300);
    setMedicine(scn.default_supplies?.medicine ?? 80);
    setEmergencyKits(scn.default_supplies?.emergency_kits ?? 120);
    setNotes(scn.situation_report);
    if (onSelectScenario) {
      onSelectScenario({ lat: scn.lat, lng: scn.lng });
    }
  };

  const handleCustomSwitch = () => {
    setSelectedScenarioId("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitRequest({
      scenario_id: selectedScenarioId || null,
      disaster_type: disasterType,
      location_name: locationName.trim(),
      lat: Number(lat),
      lng: Number(lng),
      affected_people: Number(affectedPeople),
      notes: notes.trim(),
      requested_supplies: {
        food: Number(food),
        water: Number(water),
        medicine: Number(medicine),
        emergency_kits: Number(emergencyKits),
      },
    });
  };

  return (
    <div className="rounded-xl border border-navy-700/80 bg-navy-850/90 p-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700/80 pb-3.5">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            New Emergency Dispatch Request
          </h2>
          <p className="text-xs text-slate-400">
            Load a sample disaster scenario or enter custom coordinates to trigger all 5 AI agents.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCustomSwitch}
          className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            selectedScenarioId === ""
              ? "border-sky-400 bg-sky-500/20 text-sky-300"
              : "border-navy-700 bg-navy-900 text-slate-300 hover:border-slate-500"
          }`}
        >
          Custom Location Mode
        </button>
      </div>

      {/* Sample Disaster Scenario Presets */}
      <div className="mt-3.5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Sample Disaster Scenarios
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {scenarios.map((scn) => {
            const active = selectedScenarioId === scn.id;
            return (
              <button
                key={scn.id}
                type="button"
                onClick={() => handleLoadScenario(scn)}
                className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition ${
                  active
                    ? "border-sky-500 bg-sky-500/15"
                    : "border-navy-700 bg-navy-900/70 hover:border-slate-600"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {scn.title}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      scn.reported_severity === "Critical"
                        ? "bg-rose-500/20 text-rose-300"
                        : scn.reported_severity === "High"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-sky-500/20 text-sky-300"
                    }`}
                  >
                    {scn.disaster_type}
                  </span>
                </div>
                <span className="mt-1 text-[11px] text-slate-400 truncate w-full">
                  {scn.location_name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Disaster Type
            </label>
            <select
              value={disasterType}
              onChange={(e) => setDisasterType(e.target.value)}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              {DISASTER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Affected People
            </label>
            <input
              type="number"
              min="1"
              max="1000000"
              required
              value={affectedPeople}
              onChange={(e) => setAffectedPeople(e.target.value)}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            Location / Sector Name
          </label>
          <input
            type="text"
            required
            value={locationName}
            onChange={(e) => {
              setLocationName(e.target.value);
              if (selectedScenarioId) {
                setSelectedScenarioId("");
              }
            }}
            placeholder="e.g., Coastal Ward 7, Nagapattinam"
            className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Latitude
            </label>
            <input
              type="number"
              step="0.0001"
              required
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Longitude
            </label>
            <input
              type="number"
              step="0.0001"
              required
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-300">
            Requested Relief Supplies (Units)
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] text-slate-400">Food Packs</label>
              <input
                type="number"
                min="0"
                value={food}
                onChange={(e) => setFood(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400">Water Cans</label>
              <input
                type="number"
                min="0"
                value={water}
                onChange={(e) => setWater(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400">Medical Kits</label>
              <input
                type="number"
                min="0"
                value={medicine}
                onChange={(e) => setMedicine(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400">Emergency Kits</label>
              <input
                type="number"
                min="0"
                value={emergencyKits}
                onChange={(e) => setEmergencyKits(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-navy-700 bg-navy-900 px-2.5 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            Field Situation Report / Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe road blocks, trauma needs, or shelter conditions..."
            className="w-full rounded-lg border border-navy-700 bg-navy-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        {submitError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {submitSuccess && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{submitSuccess}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-md transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Swarm Agents Collaborating (1 → 5)...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Run 5-Agent Swarm & Dispatch Relief</span>
              <Send className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
