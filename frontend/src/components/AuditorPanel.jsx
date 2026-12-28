import { useState } from "react";
import {
  Scale,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  AlertOctagon,
  GitCompareArrows,
  SearchX,
  MessageSquareText,
  Code2,
} from "lucide-react";

const VERDICT_STYLES = {
  Malicious: {
    icon: ShieldAlert,
    badge: "border-rose-500/60 bg-rose-500/15 text-rose-200",
    summaryBorder: "border-rose-500/35 bg-rose-500/[0.06]",
  },
  "Likely Benign": {
    icon: ShieldCheck,
    badge: "border-emerald-500/60 bg-emerald-500/15 text-emerald-200",
    summaryBorder: "border-emerald-500/35 bg-emerald-500/[0.06]",
  },
  "Insufficient Evidence": {
    icon: HelpCircle,
    badge: "border-amber-500/60 bg-amber-500/15 text-amber-200",
    summaryBorder: "border-amber-500/35 bg-amber-500/[0.06]",
  },
};

export default function AuditorPanel({ investigation }) {
  const [viewMode, setViewMode] = useState("simple");

  const auditor = investigation?.evidenceAuditor;
  const validation = investigation?.citationValidation;
  const providers = investigation?.providers;

  const activeLiveProviders = Array.from(
    new Set(
      [
        providers?.threat,
        providers?.counter,
        providers?.auditor,
        auditor?.provider,
      ]
        .filter((p) => p && String(p).toLowerCase() !== "mock")
        .map((p) => String(p).trim().toUpperCase())
    )
  );
  const hasGeminiAndGroq =
    activeLiveProviders.includes("GEMINI") &&
    activeLiveProviders.includes("GROQ");
  const hasSingleLive = activeLiveProviders.length === 1;

  const verdictStyle =
    VERDICT_STYLES[auditor?.verdict] || VERDICT_STYLES["Insufficient Evidence"];
  const VerdictIcon = verdictStyle.icon;

  const invalidIds = Array.from(
    new Set([
      ...(validation?.threat?.invalidIds ?? []),
      ...(validation?.counter?.invalidIds ?? []),
    ])
  );
  const hasInvalidCitations = invalidIds.length > 0;

  const contradictions = Array.isArray(auditor?.contradictions)
    ? auditor.contradictions
    : [];
  const missingEvidence = Array.isArray(auditor?.missing_evidence)
    ? auditor.missing_evidence
    : [];

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-sm border border-[#262626] bg-[#0A0A0A]">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[#262626] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-cyan-300/35 bg-cyan-300/10 text-cyan-300">
            <Scale className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-serif text-lg font-normal leading-tight tracking-tight text-white">
              Evidence Auditor
            </h2>
            <p className="truncate text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              Final Adjudication
            </p>
          </div>
        </div>

        {auditor && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] ${
              hasGeminiAndGroq
                ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200 shadow-[0_0_12px_rgba(34,197,94,0.3)]"
                : hasSingleLive
                  ? "border-cyan-300/60 bg-cyan-300/15 text-cyan-200"
                  : "border-slate-700 bg-slate-900 text-slate-400"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                hasGeminiAndGroq
                  ? "animate-pulse bg-emerald-400"
                  : hasSingleLive
                    ? "bg-cyan-300"
                    : "bg-slate-500"
              }`}
            />
            {hasGeminiAndGroq
              ? "LIVE · MULTI-MODEL"
              : hasSingleLive
                ? `LIVE · ${activeLiveProviders[0]}`
                : "MOCK (BACKUP)"}
          </span>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
        {auditor ? (
          <>
            {/* Verdict Badge + Validation Chip */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-bold uppercase tracking-[0.12em] ${verdictStyle.badge}`}
              >
                <VerdictIcon className="h-3.5 w-3.5" />
                {auditor.verdict}
              </span>

              {validation && (
                <span
                  className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    validation.allValid
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-rose-500/60 bg-rose-500/20 text-rose-200"
                  }`}
                >
                  {validation.allValid ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <AlertOctagon className="h-3 w-3" />
                  )}
                  {validation.allValid
                    ? "Valid"
                    : `${invalidIds.length} Invalid`}
                </span>
              )}
            </div>

            {hasInvalidCitations && (
              <div className="rounded-sm border border-rose-500/60 bg-rose-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-rose-200">
                Flagged IDs: {invalidIds.join(", ")}
              </div>
            )}

            {/* Citation Counts X/Y Valid */}
            <div className="grid grid-cols-2 gap-2.5 rounded-sm border border-[#262626] bg-[#050505] p-2.5 font-mono text-xs">
              <div>
                <p className="font-sans text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                  Threat Citations
                </p>
                <p
                  className={`mt-0.5 font-semibold ${
                    validation.threat.invalidCount > 0
                      ? "text-rose-300"
                      : "text-emerald-300"
                  }`}
                >
                  {validation.threat.verifiedCount}/
                  {validation.threat.totalCited} valid
                </p>
              </div>
              <div>
                <p className="font-sans text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                  Counter Citations
                </p>
                <p
                  className={`mt-0.5 font-semibold ${
                    validation.counter.invalidCount > 0
                      ? "text-rose-300"
                      : "text-emerald-300"
                  }`}
                >
                  {validation.counter.verifiedCount}/
                  {validation.counter.totalCited} valid
                </p>
              </div>
            </div>

            {/* Simple View / Technical Toggle */}
            <div
              role="tablist"
              aria-label="Evidence Auditor detail level"
              className="inline-flex w-fit rounded-sm border border-[#27272A] bg-black p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "simple"}
                onClick={() => setViewMode("simple")}
                className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${
                  viewMode === "simple"
                    ? "bg-white text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <MessageSquareText className="h-3 w-3" />
                Simple
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "technical"}
                onClick={() => setViewMode("technical")}
                className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] transition ${
                  viewMode === "technical"
                    ? "bg-white text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Code2 className="h-3 w-3" />
                Technical
              </button>
            </div>

            {viewMode === "simple" ? (
              <div className="space-y-3">
                <div
                  className={`rounded-sm border p-3.5 ${verdictStyle.summaryBorder}`}
                >
                  <p className="text-sm font-medium leading-relaxed text-white sm:text-[15px]">
                    {auditor.plain_english_summary || auditor.reasoning}
                  </p>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  {contradictions.length} contradiction
                  {contradictions.length === 1 ? "" : "s"} ·{" "}
                  {missingEvidence.length} missing evidence item
                  {missingEvidence.length === 1 ? "" : "s"}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="rounded-sm border border-[#262626] bg-[#050505] p-3 text-xs leading-relaxed text-zinc-200">
                  {auditor.reasoning}
                </p>

                <div className="rounded-sm border border-[#262626] bg-[#050505] p-3">
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-300">
                    <GitCompareArrows className="h-3 w-3" />
                    Contradictions ({contradictions.length})
                  </h3>
                  {contradictions.length === 0 ? (
                    <p className="text-[11px] text-zinc-500">None flagged.</p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] leading-snug text-zinc-200">
                      {contradictions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 bg-rose-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-sm border border-[#262626] bg-[#050505] p-3">
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                    <SearchX className="h-3 w-3" />
                    Missing Evidence ({missingEvidence.length})
                  </h3>
                  {missingEvidence.length === 0 ? (
                    <p className="text-[11px] text-zinc-500">None reported.</p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] leading-snug text-zinc-200">
                      {missingEvidence.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 bg-amber-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col justify-between gap-3 rounded-sm border border-dashed border-[#27272A] bg-[#050505] p-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-zinc-200">
                Verdict pending investigation
              </p>
              <p className="text-xs leading-relaxed text-zinc-500">
                Every cited log ID is deterministically verified in{" "}
                <span className="font-mono text-zinc-400">/backend/validator.js</span>{" "}
                before adjudication runs.
              </p>
            </div>
            <span className="w-fit rounded-sm border border-[#27272A] bg-black px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Status: Idle
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
