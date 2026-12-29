import { useState } from "react";
import {
  Scale,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  AlertOctagon,
  GitCompareArrows,
  SearchX,
  MessageSquareText,
  Code2,
} from "lucide-react";

const VERDICT_STYLES = {
  Malicious: {
    icon: ShieldAlert,
    iconShell:
      "border-red-500/40 bg-red-500/10 text-red-400 shadow-[0_0_24px_rgba(239,68,68,0.28)]",
    panel: "border-red-500/30 shadow-[0_0_34px_rgba(239,68,68,0.1)]",
    badge: "border-red-500/60 bg-red-500/15 text-red-100",
    aura: "bg-red-500/35",
    summaryBorder: "border-red-500/30 bg-red-500/[0.06]",
  },
  "Likely Benign": {
    icon: ShieldCheck,
    iconShell:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.28)]",
    panel: "border-emerald-500/30 shadow-[0_0_34px_rgba(16,185,129,0.1)]",
    badge: "border-emerald-500/60 bg-emerald-500/15 text-emerald-100",
    aura: "bg-emerald-500/35",
    summaryBorder: "border-emerald-500/30 bg-emerald-500/[0.06]",
  },
  "Insufficient Evidence": {
    icon: Scale,
    iconShell:
      "border-amber-500/40 bg-amber-500/10 text-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.25)]",
    panel: "border-amber-500/30 shadow-[0_0_34px_rgba(245,158,11,0.1)]",
    badge: "border-amber-500/60 bg-amber-500/15 text-amber-100",
    aura: "bg-amber-500/35",
    summaryBorder: "border-amber-500/30 bg-amber-500/[0.06]",
  },
};

export default function AuditorPanel({ investigation }) {
  const [viewMode, setViewMode] = useState("verdict");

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
    <section
      className={`cs-tab-enter overflow-hidden rounded-2xl border bg-white/[0.04] backdrop-blur-xl shadow-2xl shadow-black/40 ${verdictStyle.panel}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${verdictStyle.iconShell}`}
          >
            <VerdictIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold tracking-tight text-white">
              Evidence Auditor Verdict
            </h2>
            <p className="text-xs text-zinc-400">
              Final adjudication verified deterministically against raw logs
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {auditor && (
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${
                hasGeminiAndGroq
                  ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200 shadow-[0_0_16px_rgba(34,197,94,0.3)]"
                  : hasSingleLive
                    ? "border-cyan-300/60 bg-cyan-300/15 text-cyan-200"
                    : "border-white/15 bg-white/[0.04] text-zinc-300"
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  hasGeminiAndGroq
                    ? "animate-pulse bg-emerald-400"
                    : hasSingleLive
                      ? "bg-cyan-300"
                      : "bg-zinc-500"
                }`}
              />
              {hasGeminiAndGroq
                ? "LIVE · MULTI-MODEL (GEMINI + GROQ)"
                : hasSingleLive
                  ? `LIVE · ${activeLiveProviders[0]}`
                  : "MOCK MODE (BACKUP)"}
            </span>
          )}

          {auditor && (
            <div
              role="tablist"
              aria-label="Evidence Auditor view"
              className="inline-flex rounded-full border border-white/10 bg-black/50 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "verdict"}
                onClick={() => setViewMode("verdict")}
                className={`glass-btn inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-display text-[11px] font-semibold ${
                  viewMode === "verdict"
                    ? "border-white/30 bg-white text-black"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                Verdict
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "technical"}
                onClick={() => setViewMode("technical")}
                className={`glass-btn inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-display text-[11px] font-semibold ${
                  viewMode === "technical"
                    ? "border-white/30 bg-white text-black"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Technical
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-6">
        {auditor ? (
          viewMode === "verdict" ? (
            <div className="space-y-5">
              {/* Verdict Badge with Glowing Aura Pulse + Summary */}
              <div className="cs-stagger-1 flex flex-wrap items-center justify-between gap-4">
                <div className="relative inline-flex items-center">
                  <span
                    aria-hidden="true"
                    className={`cs-verdict-aura pointer-events-none absolute -inset-2 rounded-full blur-xl ${verdictStyle.aura}`}
                  />
                  <span
                    className={`relative inline-flex items-center gap-2.5 rounded-full border px-5 py-2 font-display text-base font-bold tracking-tight ${verdictStyle.badge}`}
                  >
                    <VerdictIcon className="h-5 w-5" />
                    Verdict: {auditor.verdict}
                  </span>
                </div>

                {/* Citation Count Pill */}
                <div className="cs-stagger-2 flex flex-wrap items-center gap-2">
                  {validation && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium ${
                        validation.allValid
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                          : "border-rose-500/60 bg-rose-500/20 text-rose-200"
                      }`}
                    >
                      {validation.allValid ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertOctagon className="h-3.5 w-3.5" />
                      )}
                      {validation.allValid
                        ? "All Citations Valid"
                        : `${invalidIds.length} Invalid ID${
                            invalidIds.length === 1 ? "" : "s"
                          }`}
                    </span>
                  )}

                  <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[11px] text-zinc-200">
                    Threat{" "}
                    <span
                      className={
                        validation?.threat?.invalidCount > 0
                          ? "text-rose-300"
                          : "text-emerald-300"
                      }
                    >
                      {validation?.threat?.verifiedCount ?? 0}/
                      {validation?.threat?.totalCited ?? 0}
                    </span>{" "}
                    valid
                  </span>
                  <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-[11px] text-zinc-200">
                    Counter{" "}
                    <span
                      className={
                        validation?.counter?.invalidCount > 0
                          ? "text-rose-300"
                          : "text-emerald-300"
                      }
                    >
                      {validation?.counter?.verifiedCount ?? 0}/
                      {validation?.counter?.totalCited ?? 0}
                    </span>{" "}
                    valid
                  </span>
                </div>
              </div>

              {hasInvalidCitations && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 font-mono text-xs text-rose-200">
                  Flagged Invalid / Hallucinated IDs: {invalidIds.join(", ")}
                </div>
              )}

              {/* Plain-English Verdict Summary */}
              <div
                className={`cs-stagger-1 rounded-2xl border p-5 ${verdictStyle.summaryBorder}`}
              >
                <p className="font-sans text-base font-medium leading-relaxed text-white sm:text-lg">
                  {auditor.plain_english_summary || auditor.reasoning}
                </p>
              </div>

              {/* Contradictions & Missing Evidence Mini-Cards (ALWAYS visible in normal Verdict view) */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="cs-stagger-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.04] p-5 backdrop-blur-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-rose-200">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/15 text-rose-300">
                        <GitCompareArrows className="h-3.5 w-3.5" />
                      </span>
                      Contradictions
                    </h3>
                    <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-200">
                      {contradictions.length}
                    </span>
                  </div>
                  {contradictions.length === 0 ? (
                    <p className="text-sm text-zinc-400">
                      No material contradictions flagged between the verified claims and raw logs.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-200">
                      {contradictions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="cs-stagger-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] p-5 backdrop-blur-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-amber-200">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-300">
                        <SearchX className="h-3.5 w-3.5" />
                      </span>
                      Missing Evidence
                    </h3>
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                      {missingEvidence.length}
                    </span>
                  </div>
                  {missingEvidence.length === 0 ? (
                    <p className="text-sm text-zinc-400">
                      No major missing telemetry or unverified gaps reported.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-sm leading-relaxed text-zinc-200">
                      {missingEvidence.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="cs-tab-enter space-y-4">
              <div>
                <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Technical Reasoning
                </h3>
                <p className="rounded-2xl border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-zinc-200">
                  {auditor.reasoning}
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Deterministic Validator Trace &amp; Raw JSON
                </h3>
                <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/10 bg-black/60 p-4 font-mono text-xs leading-relaxed text-cyan-100/90">
                  {JSON.stringify(
                    {
                      citationValidation: validation,
                      evidenceAuditor: auditor,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/15 bg-black/30 px-6 py-16 text-center">
            <Scale className="h-8 w-8 text-zinc-600" />
            <p className="font-display text-base font-semibold text-zinc-200">
              Verdict pending investigation
            </p>
            <p className="max-w-md text-sm text-zinc-500">
              Click <span className="font-semibold text-white">Investigate</span>{" "}
              in the top bar (or hover a Storyboard node / Raw Log row) to run the isolated dual-agent pipeline and deterministic validator.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
