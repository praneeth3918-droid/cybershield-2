import { useEffect, useRef, useState } from "react";
import {
  ShieldAlert,
  Play,
  ChevronDown,
  Loader2,
  FileJson2,
} from "lucide-react";
import WireframeWaveCanvas from "./WireframeWaveCanvas.jsx";
import GlassCoreCube from "./GlassCoreCube.jsx";

const CRITICALITY_STYLES = {
  critical: {
    investigateHover:
      "border-red-500/45 transition-all duration-200 ease-out hover:border-red-500/70 hover:bg-red-500/20 hover:text-red-100 hover:shadow-[0_0_20px_rgba(239,68,68,0.45)]",
    optionHover: "border-transparent text-zinc-200 hover:bg-red-500/15 hover:border-l-red-500 hover:text-red-100",
    activeOption: "bg-red-500/15 border-l-red-500 text-red-100",
  },
  high: {
    investigateHover:
      "border-orange-500/45 transition-all duration-200 ease-out hover:border-orange-500/70 hover:bg-orange-500/20 hover:text-orange-100 hover:shadow-[0_0_20px_rgba(249,115,22,0.45)]",
    optionHover: "border-transparent text-zinc-200 hover:bg-orange-500/15 hover:border-l-orange-400 hover:text-orange-100",
    activeOption: "bg-orange-500/15 border-l-orange-400 text-orange-100",
  },
  medium: {
    investigateHover:
      "border-amber-400/45 transition-all duration-200 ease-out hover:border-amber-400/70 hover:bg-amber-400/20 hover:text-amber-100 hover:shadow-[0_0_18px_rgba(251,191,36,0.4)]",
    optionHover: "border-transparent text-zinc-200 hover:bg-amber-400/15 hover:border-l-amber-400 hover:text-amber-100",
    activeOption: "bg-amber-400/15 border-l-amber-400 text-amber-100",
  },
  low: {
    investigateHover:
      "border-emerald-400/40 transition-all duration-200 ease-out hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-emerald-100 hover:shadow-[0_0_18px_rgba(16,185,129,0.3)]",
    optionHover: "border-transparent text-zinc-200 hover:bg-emerald-500/15 hover:border-l-emerald-400 hover:text-emerald-100",
    activeOption: "bg-emerald-500/15 border-l-emerald-400 text-emerald-100",
  },
};

function getCriticalityStyle(scenario, investigation = null) {
  const verdict = String(
    investigation?.evidenceAuditor?.verdict ?? ""
  ).toLowerCase();

  if (verdict) {
    if (verdict.includes("malicious")) return CRITICALITY_STYLES.critical;
    if (verdict.includes("insufficient")) return CRITICALITY_STYLES.medium;
    if (verdict.includes("benign")) return CRITICALITY_STYLES.low;
  }

  // Check explicit classification / label / id FIRST so names like "High-Volume Backup" aren't misclassified
  const primaryMeta = String(
    `${scenario?.expectedClassification ?? ""} ${scenario?.label ?? ""} ${scenario?.id ?? ""}`
  ).toLowerCase();

  if (primaryMeta.includes("malicious") || primaryMeta.includes("scenario-1") || primaryMeta.includes("scenario 1")) {
    return CRITICALITY_STYLES.critical;
  }
  if (primaryMeta.includes("benign") || primaryMeta.includes("scenario-2") || primaryMeta.includes("scenario 2")) {
    return CRITICALITY_STYLES.low;
  }
  if (primaryMeta.includes("insufficient") || primaryMeta.includes("scenario-3") || primaryMeta.includes("scenario 3")) {
    return CRITICALITY_STYLES.medium;
  }

  const logs = Array.isArray(scenario?.logs) ? scenario.logs : [];
  if (logs.some((log) => String(log.severity ?? "").toUpperCase() === "CRITICAL")) {
    return CRITICALITY_STYLES.critical;
  }
  if (logs.some((log) => String(log.severity ?? "").toUpperCase() === "HIGH")) {
    return CRITICALITY_STYLES.high;
  }
  if (logs.some((log) => String(log.severity ?? "").toUpperCase() === "MEDIUM")) {
    return CRITICALITY_STYLES.medium;
  }

  return CRITICALITY_STYLES.low;
}

function getGlobalStatusPill(investigation) {
  if (!investigation) {
    return {
      label: "READY · MULTI-MODEL",
      classes: "border-zinc-700 bg-black/90 text-zinc-400",
      dot: "bg-cyan-300",
    };
  }
  const providers = investigation.providers;
  const activeLive = Array.from(
    new Set(
      [
        providers?.threat,
        providers?.counter,
        providers?.auditor,
        investigation.evidenceAuditor?.provider,
      ]
        .filter((p) => p && String(p).toLowerCase() !== "mock")
        .map((p) => String(p).trim().toUpperCase())
    )
  );
  if (activeLive.includes("GEMINI") && activeLive.includes("GROQ")) {
    return {
      label: "LIVE · MULTI-MODEL",
      classes:
        "border-emerald-400/70 bg-emerald-500/15 text-emerald-200 shadow-[0_0_16px_rgba(34,197,94,0.3)]",
      dot: "animate-pulse bg-emerald-400 shadow-[0_0_8px_rgba(74,222,128,0.9)]",
    };
  }
  if (activeLive.length === 1) {
    return {
      label: `LIVE · ${activeLive[0]}`,
      classes: "border-cyan-300/60 bg-cyan-300/15 text-cyan-200",
      dot: "bg-cyan-300",
    };
  }
  return {
    label: "MOCK MODE (BACKUP)",
    classes: "border-slate-700 bg-slate-900 text-slate-400",
    dot: "bg-slate-500",
  };
}

export default function TopBar({
  scenarios,
  selectedScenarioId,
  onSelectScenario,
  onOpenCustomLogs,
  isCustomActive,
  onInvestigate,
  onInvestigateScenario,
  isInvestigating,
  investigation,
  disabled,
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setPickerOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setPickerOpen(false);
      }
    }
    if (pickerOpen) {
      window.addEventListener("mousedown", handleOutsideClick);
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen]);

  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) ?? null;
  const activeCriticality = getCriticalityStyle(activeScenario, investigation);
  const statusPill = getGlobalStatusPill(investigation);

  return (
    <header className="halftone-banner relative z-30 shrink-0 border-b border-[#262626]">
      <WireframeWaveCanvas />
      <div className="relative z-10 mx-auto flex min-h-[56px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 xl:h-[58px] xl:flex-nowrap">
        {/* Brand Logo + 3D Wireframe Glass Core */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="hidden sm:flex">
            <GlassCoreCube
              verdict={investigation?.evidenceAuditor?.verdict}
              size="sm"
            />
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-cyan-300/45 bg-black/85 text-cyan-300 sm:hidden">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="truncate font-serif text-2xl font-normal leading-none tracking-tight text-white">
              CyberShield 2.0
            </h1>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-200/80 lg:inline">
              Command Center
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          {/* Compact Scenario Selector with Hover-to-Investigate Popover */}
          <div ref={pickerRef} className="group relative">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((prev) => !prev)}
                disabled={disabled || scenarios.length === 0}
                className="inline-flex max-w-[260px] items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white backdrop-blur-md transition-all duration-300 ease-out hover:border-white/25 hover:bg-white/10 hover:shadow-[0_8px_30px_rgba(0,0,0,0.35)] focus:border-white/30 focus:bg-white/10 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="truncate">
                  {activeScenario?.label ||
                    activeScenario?.name ||
                    "Select Scenario"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-200 ${
                    pickerOpen ? "rotate-180 text-white" : ""
                  }`}
                />
              </button>
            </div>

            {pickerOpen && (
              <div
                role="listbox"
                aria-label="Security scenarios"
                className="absolute right-0 top-full z-50 mt-2 w-[310px] overflow-hidden rounded-2xl border border-white/15 bg-black/45 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
              >
                <div className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Select Scenario
                </div>
                <ul className="space-y-1">
                  {scenarios.map((scenario) => {
                    const isSelected = scenario.id === selectedScenarioId;
                    const optionStyle = getCriticalityStyle(scenario);
                    return (
                      <li key={scenario.id} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectScenario(scenario.id);
                            setPickerOpen(false);
                          }}
                          className={`w-full rounded-xl border-l-2 px-3.5 py-2.5 text-left transition-all duration-200 hover:translate-x-0.5 ${
                            isSelected
                              ? optionStyle.activeOption
                              : optionStyle.optionHover
                          }`}
                        >
                          <p className="truncate text-xs font-semibold">
                            {scenario.label || scenario.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-zinc-400">
                            {scenario.logs?.length ?? 0} logs
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCustomLogs}
            disabled={disabled || isInvestigating}
            className={`glass-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-50 ${
              isCustomActive
                ? "border-cyan-300 bg-cyan-300/15 text-cyan-200"
                : "border-[#27272A] bg-black/90 text-zinc-200"
            }`}
          >
            <FileJson2 className="h-3.5 w-3.5" />
            Custom Logs
          </button>

          {/* Dynamic LIVE MULTI-MODEL / MOCK Status Pill */}
          <span
            className={`hidden items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] md:inline-flex ${statusPill.classes}`}
          >
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusPill.dot}`} />
            {statusPill.label}
          </span>

          {/* Main Backup Sticky INVESTIGATE Trigger with Dynamic Criticality Hover */}
          <button
            type="button"
            onClick={onInvestigate}
            disabled={disabled || isInvestigating || !selectedScenarioId}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border bg-white px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-black backdrop-blur-md hover:-translate-y-0.5 hover:scale-[1.03] active:translate-y-0 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white/40 disabled:cursor-not-allowed disabled:opacity-50 ${activeCriticality.investigateHover}`}
          >
            {isInvestigating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Running…
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" />
                Investigate
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
