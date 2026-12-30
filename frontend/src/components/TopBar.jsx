import { useEffect, useRef, useState } from "react";
import {
  Play,
  ChevronDown,
  Loader2,
  FileJson2,
  Sun,
  Moon,
  RotateCcw,
} from "lucide-react";
import WireframeWaveCanvas from "./WireframeWaveCanvas.jsx";
import CyberShieldLogo from "./CyberShieldLogo.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

const CRITICALITY_STYLES = {
  critical: {
    investigateHover:
      "border-red-500/45 transition-all duration-200 ease-out hover:border-red-500/70 hover:bg-red-600 hover:text-white hover:shadow-[0_0_20px_rgba(239,68,68,0.45)] dark:hover:bg-red-500/20 dark:hover:text-red-100",
    optionHover:
      "border-transparent text-slate-700 hover:bg-red-50 hover:border-l-red-500 hover:text-red-900 dark:text-zinc-200 dark:hover:bg-red-500/15 dark:hover:text-red-100",
    activeOption:
      "bg-red-50 border-l-red-500 text-red-900 dark:bg-red-500/15 dark:text-red-100",
  },
  high: {
    investigateHover:
      "border-orange-500/45 transition-all duration-200 ease-out hover:border-orange-500/70 hover:bg-orange-600 hover:text-white hover:shadow-[0_0_20px_rgba(249,115,22,0.45)] dark:hover:bg-orange-500/20 dark:hover:text-orange-100",
    optionHover:
      "border-transparent text-slate-700 hover:bg-orange-50 hover:border-l-orange-500 hover:text-orange-900 dark:text-zinc-200 dark:hover:bg-orange-500/15 dark:hover:border-l-orange-400 dark:hover:text-orange-100",
    activeOption:
      "bg-orange-50 border-l-orange-500 text-orange-900 dark:bg-orange-500/15 dark:border-l-orange-400 dark:text-orange-100",
  },
  medium: {
    investigateHover:
      "border-amber-400/50 transition-all duration-200 ease-out hover:border-amber-500 hover:bg-amber-500 hover:text-white hover:shadow-[0_0_18px_rgba(251,191,36,0.4)] dark:hover:bg-amber-400/20 dark:hover:text-amber-100",
    optionHover:
      "border-transparent text-slate-700 hover:bg-amber-50 hover:border-l-amber-500 hover:text-amber-900 dark:text-zinc-200 dark:hover:bg-amber-400/15 dark:hover:border-l-amber-400 dark:hover:text-amber-100",
    activeOption:
      "bg-amber-50 border-l-amber-500 text-amber-900 dark:bg-amber-400/15 dark:border-l-amber-400 dark:text-amber-100",
  },
  low: {
    investigateHover:
      "border-emerald-500/45 transition-all duration-200 ease-out hover:border-emerald-600 hover:bg-emerald-600 hover:text-white hover:shadow-[0_0_18px_rgba(16,185,129,0.3)] dark:border-emerald-400/40 dark:hover:border-emerald-400/60 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-100",
    optionHover:
      "border-transparent text-slate-700 hover:bg-emerald-50 hover:border-l-emerald-500 hover:text-emerald-900 dark:text-zinc-200 dark:hover:bg-emerald-500/15 dark:hover:border-l-emerald-400 dark:hover:text-emerald-100",
    activeOption:
      "bg-emerald-50 border-l-emerald-500 text-emerald-900 dark:bg-emerald-500/15 dark:border-l-emerald-400 dark:text-emerald-100",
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
      label: "Ready",
      classes:
        "border border-emerald-400/80 bg-emerald-50/90 text-emerald-700 shadow-[0_0_16px_rgba(16,185,129,0.32)] dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300 dark:shadow-[0_0_18px_rgba(16,185,129,0.35)]",
      dot: "h-2 w-2 animate-pulse bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]",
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
      label: "Live · Gemini + Groq",
      classes:
        "border-emerald-400/80 bg-emerald-50/90 text-emerald-700 shadow-[0_0_16px_rgba(16,185,129,0.32)] dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300 dark:shadow-[0_0_18px_rgba(16,185,129,0.35)]",
      dot: "h-2 w-2 animate-pulse bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]",
    };
  }
  if (activeLive.length === 1) {
    return {
      label: `LIVE · ${activeLive[0]}`,
      classes:
        "border-sky-300 bg-sky-50 text-sky-800 shadow-[0_0_14px_rgba(2,132,199,0.22)] dark:border-accent/60 dark:bg-accent/15 dark:text-accent",
      dot: "h-2 w-2 animate-pulse bg-sky-500 dark:bg-accent",
    };
  }
  return {
    label: "Demo mode",
    classes:
      "border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400",
    dot: "h-1.5 w-1.5 bg-slate-400 dark:bg-zinc-500",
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
  onGoHome,
  onReplayIntro,
  showControls = true,
  isInvestigating,
  investigation,
  disabled,
}) {
  const { isDark, toggleTheme } = useTheme();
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
    <header className="halftone-banner cs-topbar relative z-30 shrink-0 border-b border-slate-200 bg-white/85 text-slate-900 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#08090A]/80 dark:text-white">
      <WireframeWaveCanvas />
      <div className="relative z-10 mx-auto flex min-h-[56px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 xl:h-[58px] xl:flex-nowrap">
        {/* Brand Logo with Layered Glowing Shield */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 items-center gap-2.5 rounded-lg text-left transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          title="Back to Home"
        >
          <CyberShieldLogo className="h-8 w-8 shrink-0" isDark={isDark} idPrefix="cs-nav-shield" />
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="truncate font-display text-2xl font-medium leading-none tracking-[0.04em] text-slate-900 dark:text-white">
              CyberShield 2.0
            </h1>
            <span className="hidden text-xs font-medium text-slate-500 dark:text-slate-400 lg:inline">
              {showControls ? "Investigation" : "Log review"}
            </span>
          </div>
        </button>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              title="Replay intro animation"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[10px] font-medium text-slate-600 shadow-sm transition-colors duration-200 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:bg-surface dark:text-muted dark:shadow-none dark:hover:border-accent/50 dark:hover:text-text"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Replay intro</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors duration-200 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-surface dark:text-text dark:shadow-none dark:hover:border-accent/55 dark:hover:bg-surface-raised"
          >
            {isDark ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-violet" />}
          </button>

          {showControls && (
          <>
          {/* Compact Scenario Selector with Hover-to-Investigate Popover */}
          <div ref={pickerRef} className="group relative">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((prev) => !prev)}
                disabled={disabled || scenarios.length === 0}
                className="inline-flex max-w-[260px] items-center justify-between gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-800 shadow-sm backdrop-blur-md transition-all duration-200 ease-out hover:border-slate-300 hover:bg-slate-50 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-surface dark:text-text dark:shadow-none dark:hover:border-accent/55 dark:hover:bg-surface-raised dark:hover:shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
              >
                <span className="truncate">
                  {activeScenario?.label ||
                    activeScenario?.name ||
                    "Select Scenario"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-muted ${
                    pickerOpen ? "rotate-180 text-accent" : ""
                  }`}
                />
              </button>
            </div>

            {pickerOpen && (
              <div
                role="listbox"
                aria-label="Security scenarios"
                className="absolute right-0 top-full z-50 mt-2 w-[310px] overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-2xl dark:border-white/10 dark:bg-surface/95 dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
              >
                <div className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-muted">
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
                          <p className="truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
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
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-none ${
              isCustomActive
                ? "border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-accent/60 dark:bg-accent/15 dark:text-accent"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-surface dark:text-text dark:hover:border-accent/50 dark:hover:bg-surface-raised"
            }`}
          >
            <FileJson2 className="h-3.5 w-3.5" />
            Custom Logs
          </button>

          {/* Dynamic LIVE MULTI-MODEL / MOCK Status Pill */}
          <span
            className={`hidden items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-all duration-300 md:inline-flex ${statusPill.classes}`}
          >
            <span className={`inline-block shrink-0 rounded-full ${statusPill.dot}`} />
            {statusPill.label}
          </span>

          {/* Main Backup Sticky INVESTIGATE Trigger with Dynamic Criticality Hover */}
          <button
            type="button"
            onClick={onInvestigate}
            disabled={disabled || isInvestigating || !selectedScenarioId}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border bg-indigo-600 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white shadow-sm backdrop-blur-md hover:-translate-y-0.5 hover:scale-[1.03] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-accent dark:text-text ${activeCriticality.investigateHover}`}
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
          </>
          )}
        </div>
      </div>
    </header>
  );
}
