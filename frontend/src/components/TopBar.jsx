import { useEffect, useRef, useState } from "react";
import {
  ShieldAlert,
  Play,
  ChevronDown,
  Loader2,
  FileJson2,
} from "lucide-react";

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
    if (pickerOpen) {
      window.addEventListener("mousedown", handleOutsideClick);
    }
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [pickerOpen]);

  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) ?? null;
  const statusPill = getGlobalStatusPill(investigation);

  return (
    <header className="halftone-banner relative z-30 shrink-0 border-b border-[#262626]">
      <div className="relative z-10 mx-auto flex min-h-[56px] max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 xl:h-[58px] xl:flex-nowrap">
        {/* Brand Logo */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-cyan-300/45 bg-black/85 text-cyan-300">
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
                className="inline-flex max-w-[260px] items-center justify-between gap-2 rounded-sm border border-[#27272A] bg-black/90 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white transition hover:border-cyan-300/60 focus:border-cyan-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="truncate">
                  {activeScenario?.label ||
                    activeScenario?.name ||
                    "Select Scenario"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform ${
                    pickerOpen ? "rotate-180 text-cyan-300" : ""
                  }`}
                />
              </button>

              {/* Inline hover-revealed INVESTIGATE pill next to picker */}
              {activeScenario && !isInvestigating && (
                <button
                  type="button"
                  onClick={onInvestigate}
                  className="cs-investigate-hover-btn hidden items-center gap-1 rounded-sm border border-cyan-300/60 bg-cyan-300/15 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-100 opacity-0 group-hover:opacity-100 sm:inline-flex"
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Investigate
                </button>
              )}
            </div>

            {pickerOpen && (
              <div
                role="listbox"
                className="absolute right-0 top-full z-50 mt-1.5 w-[330px] overflow-hidden rounded-sm border border-[#27272A] bg-[#0A0A0A] shadow-2xl shadow-black"
              >
                <div className="border-b border-[#262626] bg-black px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                  Hover any scenario to quick-investigate
                </div>
                <ul className="divide-y divide-[#1A1A1A]">
                  {scenarios.map((scenario) => {
                    const isSelected = scenario.id === selectedScenarioId;
                    return (
                      <li
                        key={scenario.id}
                        className={`group/item flex items-center justify-between gap-2 px-3 py-2.5 transition ${
                          isSelected ? "bg-cyan-300/10" : "hover:bg-[#121212]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectScenario(scenario.id);
                            setPickerOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p
                            className={`truncate text-xs font-semibold ${
                              isSelected ? "text-cyan-200" : "text-white"
                            }`}
                          >
                            {scenario.label || scenario.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-zinc-500">
                            {scenario.logs?.length ?? 0} logs
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPickerOpen(false);
                            onInvestigateScenario(scenario);
                          }}
                          disabled={isInvestigating}
                          className="cs-investigate-hover-btn inline-flex shrink-0 items-center gap-1 rounded-sm border border-cyan-300/70 bg-cyan-300/15 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-cyan-100 opacity-0 group-hover/item:opacity-100 focus:opacity-100 disabled:opacity-40"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Investigate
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
            disabled={isInvestigating}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isCustomActive
                ? "border-cyan-300 bg-cyan-300/15 text-cyan-200 hover:bg-cyan-300/25"
                : "border-[#27272A] bg-black/90 text-zinc-200 hover:border-cyan-300/60 hover:text-cyan-200"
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

          {/* Main Backup Sticky INVESTIGATE Trigger */}
          <button
            type="button"
            onClick={onInvestigate}
            disabled={disabled || isInvestigating || !selectedScenarioId}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border border-white bg-white px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-black transition hover:border-cyan-200 hover:bg-cyan-200 focus:outline-none focus:ring-2 focus:ring-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-50"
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
