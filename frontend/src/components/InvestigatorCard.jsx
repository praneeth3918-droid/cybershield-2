import { useState } from "react";
import {
  Lock,
  Shield,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertOctagon,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const VARIANT_CONFIG = {
  threat: {
    icon: AlertTriangle,
    accentText: "text-rose-400",
    accentBorder: "border-rose-500/35",
    accentBg: "bg-rose-500/10",
    badgeBorder: "border-rose-500/30",
    badgeBg: "bg-rose-500/10",
    badgeText: "text-rose-300",
    isolationLabel: "Isolated Context · Blind to Counter Investigator",
    roleTag: "Adversarial Hypothesis",
    placeholderText:
      "Builds the strongest evidence-backed case for malicious activity solely from the raw logs. Does not receive any output from the Counter Investigator.",
  },
  counter: {
    icon: Shield,
    accentText: "text-emerald-400",
    accentBorder: "border-emerald-500/35",
    accentBg: "bg-emerald-500/10",
    badgeBorder: "border-emerald-500/30",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-300",
    isolationLabel: "Isolated Context · Blind to Threat Investigator",
    roleTag: "Benign / Alternative Hypothesis",
    placeholderText:
      "Challenges the threat hypothesis by identifying authorized activity, operational explanations, or missing telemetry solely from the raw logs. Does not receive any output from the Threat Investigator.",
  },
};

const CONFIDENCE_STYLES = {
  High: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  Medium: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  Low: "border-[#27272A] bg-black text-zinc-300",
};

function formatModelBadge(provider, model) {
  if (!provider || provider.toLowerCase() === "mock") {
    return "MOCK";
  }
  const cleanProvider = String(provider).trim().toUpperCase();
  const rawModel = String(model ?? "")
    .trim()
    .split("/")
    .pop()
    .toUpperCase();
  const formattedModel = rawModel.startsWith(`${cleanProvider}-`)
    ? rawModel.replace(/-/g, " ")
    : rawModel;

  if (!formattedModel) return cleanProvider;
  if (formattedModel.startsWith(cleanProvider)) return formattedModel;
  return `${cleanProvider} ${formattedModel}`;
}

export default function InvestigatorCard({
  title,
  variant = "threat",
  result,
  validation,
  isAnalyzing = false,
  isComplete = false,
  highlightedLogId,
  onSelectLog,
}) {
  const [showTechnical, setShowTechnical] = useState(false);

  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.threat;
  const Icon = cfg.icon;
  const invalidSet = new Set(validation?.invalidIds ?? []);
  const confidenceStyle =
    CONFIDENCE_STYLES[result?.confidence] || CONFIDENCE_STYLES.Low;
  const claims = Array.isArray(result?.claims) ? result.claims.slice(0, 2) : [];
  const headline = result?.headline || result?.summary || "";
  const technicalAnalysis = result?.technical_analysis || "";

  return (
    <article className="flex h-full min-h-0 flex-col overflow-hidden rounded-sm border border-[#262626] bg-[#0A0A0A]">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[#262626] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border ${cfg.accentBorder} ${cfg.accentBg} ${cfg.accentText}`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-serif text-lg font-normal leading-tight tracking-tight text-white">
              {title}
            </h2>
            <p className="truncate text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              {cfg.roleTag}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <span
            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] ${
              isAnalyzing
                ? "animate-pulse border-cyan-300/60 bg-cyan-300/15 text-cyan-200"
                : result?.provider && result.provider !== "Mock"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : result
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-[#27272A] bg-black text-zinc-400"
            }`}
          >
            <Lock className="h-2.5 w-2.5 text-cyan-300" />
            {isAnalyzing
              ? "ANALYZING…"
              : isComplete
                ? "COMPLETE"
                : "IDLE"}
          </span>
          {isComplete && result?.provider && (
            <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-zinc-500">
              {formatModelBadge(result.provider, result.model)}
            </span>
          )}
          {result?.confidence && (
            <span
              className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] ${confidenceStyle}`}
            >
              {result.confidence} Conf.
            </span>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
        <div
          className={`inline-flex w-fit items-center gap-1.5 rounded-sm border ${cfg.badgeBorder} ${cfg.badgeBg} px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] ${cfg.badgeText}`}
        >
          <Lock className="h-3 w-3" />
          {cfg.isolationLabel}
        </div>

        {result ? (
          <div className="flex flex-1 flex-col justify-between gap-4">
            <div className="space-y-4">
              {/* Punchy 1-sentence headline */}
              <p className="rounded-sm border border-[#262626] bg-[#050505] p-3.5 text-base font-medium leading-snug text-white">
                {headline}
              </p>

              {/* At most 2 concise supporting bullets */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                    Key Evidence ({claims.length})
                  </h3>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                    Click ID to highlight
                  </span>
                </div>

                {claims.length === 0 ? (
                  <p className="rounded-sm border border-dashed border-[#27272A] bg-[#050505] p-3 text-xs text-zinc-500">
                    No claims returned by this investigator.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {claims.map((claim, idx) => {
                      const citedIds = Array.isArray(claim.cited_log_ids)
                        ? claim.cited_log_ids
                        : [];
                      return (
                        <li
                          key={`${idx}-${citedIds.join("-")}`}
                          className="rounded-sm border border-[#262626] bg-[#050505] p-3"
                        >
                          <p className="text-[13px] leading-snug text-zinc-200">
                            {claim.statement}
                          </p>
                          {citedIds.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {citedIds.map((rawId) => {
                                const id = String(rawId).trim().toUpperCase();
                                const isInvalid = invalidSet.has(id);
                                const isActive = highlightedLogId === id;
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() =>
                                      onSelectLog(isActive ? null : id)
                                    }
                                    title={
                                      isInvalid
                                        ? `${id} was NOT found in scenario logs`
                                        : `Highlight ${id} in Raw Security Logs`
                                    }
                                    className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium transition ${
                                      isInvalid
                                        ? "border-rose-500/60 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                                        : isActive
                                          ? "border-cyan-300 bg-cyan-300/20 text-cyan-100"
                                          : "border-[#27272A] bg-black text-zinc-200 hover:border-cyan-300/60 hover:text-cyan-200"
                                    }`}
                                  >
                                    {isInvalid ? (
                                      <AlertOctagon className="h-3 w-3" />
                                    ) : (
                                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                    )}
                                    {id}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Technical Details toggle kept off the main card */}
            {technicalAnalysis && (
              <div className="border-t border-[#262626] pt-3">
                <button
                  type="button"
                  onClick={() => setShowTechnical((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 transition hover:text-white"
                >
                  {showTechnical ? (
                    <ChevronUp className="h-3.5 w-3.5 text-cyan-300" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-cyan-300" />
                  )}
                  Technical Details
                </button>
                {showTechnical && (
                  <p className="mt-2.5 rounded-sm border border-[#262626] bg-[#050505] p-3 text-xs leading-relaxed text-zinc-300">
                    {technicalAnalysis}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-between gap-4 rounded-sm border border-dashed border-[#27272A] bg-[#050505] p-4">
            <p className="text-sm leading-relaxed text-zinc-400">
              {cfg.placeholderText}
            </p>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-zinc-500">
              <Clock className="h-3.5 w-3.5" />
              Press{" "}
              <span className="font-semibold text-white">Investigate</span>{" "}
              to run both isolated agents
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
