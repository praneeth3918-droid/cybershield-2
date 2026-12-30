import { useState } from "react";
import { motion } from "framer-motion";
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
  Copy,
  Check,
} from "lucide-react";

const VERDICT_STYLES = {
  Malicious: {
    icon: ShieldAlert,
    iconShell:
      "border-red-300 bg-red-50 text-red-600 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-400 dark:shadow-[0_0_24px_rgba(239,68,68,0.28)]",
    panel:
      "border-2 border-rose-400/80 border-t-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.18)] dark:border-rose-500/45 dark:border-t-rose-500 dark:shadow-[0_0_34px_rgba(244,63,94,0.22)]",
    badge:
      "border-red-300 bg-red-100 text-red-800 dark:border-red-500/60 dark:bg-red-500/15 dark:text-red-100",
    aura: "bg-red-400/25 dark:bg-red-500/35",
    summaryBorder:
      "border-red-200 bg-red-50/70 dark:border-red-500/30 dark:bg-red-500/[0.06]",
  },
  "Likely Benign": {
    icon: ShieldCheck,
    iconShell:
      "border-emerald-300 bg-emerald-50 text-emerald-600 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400 dark:shadow-[0_0_24px_rgba(16,185,129,0.28)]",
    panel:
      "border-2 border-emerald-400/80 border-t-emerald-500 shadow-[0_0_24px_rgba(16,185,129,0.18)] dark:border-emerald-500/45 dark:border-t-emerald-500 dark:shadow-[0_0_34px_rgba(16,185,129,0.22)]",
    badge:
      "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-emerald-100",
    aura: "bg-emerald-400/25 dark:bg-emerald-500/35",
    summaryBorder:
      "border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]",
  },
  "Insufficient Evidence": {
    icon: Scale,
    iconShell:
      "border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-400 dark:shadow-[0_0_24px_rgba(245,158,11,0.25)]",
    panel:
      "border-2 border-amber-400/80 border-t-amber-500 shadow-[0_0_24px_rgba(245,158,11,0.18)] dark:border-amber-500/45 dark:border-t-amber-500 dark:shadow-[0_0_34px_rgba(245,158,11,0.18)]",
    badge:
      "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/60 dark:bg-amber-500/15 dark:text-amber-100",
    aura: "bg-amber-400/25 dark:bg-amber-500/35",
    summaryBorder:
      "border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/[0.06]",
  },
};

export default function AuditorPanel({ investigation }) {
  const [viewMode, setViewMode] = useState("verdict");
  const [copiedTarget, setCopiedTarget] = useState(null);

  function handleCopy(key, text) {
    navigator.clipboard?.writeText(String(text ?? "")).catch(() => {});
    setCopiedTarget(key);
    window.setTimeout(() => {
      setCopiedTarget((prev) => (prev === key ? null : prev));
    }, 1500);
  }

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
      className={`cs-tab-enter overflow-hidden rounded-2xl bg-white/65 backdrop-blur-xl transition-all duration-300 dark:bg-[#0D0E12]/65 dark:backdrop-blur-xl ${verdictStyle.panel}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-white/45 px-6 py-4 text-slate-900 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.03] dark:text-white">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${verdictStyle.iconShell}`}
          >
            <VerdictIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Evidence Auditor Verdict
            </h2>
            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Verdict checked against the original logs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {auditor && (
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${
                hasGeminiAndGroq
                  ? "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-400/70 dark:bg-emerald-500/15 dark:text-emerald-200 dark:shadow-[0_0_16px_rgba(34,197,94,0.3)]"
                  : hasSingleLive
                    ? "border-sky-300 bg-sky-100 text-sky-800 dark:border-cyan-300/60 dark:bg-cyan-300/15 dark:text-cyan-200"
                    : "border-slate-200 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-300"
              }`}
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  hasGeminiAndGroq
                    ? "animate-pulse bg-emerald-500 dark:bg-emerald-400"
                    : hasSingleLive
                      ? "bg-sky-500 dark:bg-cyan-300"
                      : "bg-slate-400 dark:bg-zinc-500"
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
              className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-black/50"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "verdict"}
                onClick={() => setViewMode("verdict")}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[11px] font-semibold transition-colors ${
                  viewMode === "verdict"
                    ? "text-slate-900 dark:text-slate-950"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {viewMode === "verdict" && (
                  <motion.span
                    layoutId="cs-auditor-view-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm dark:shadow-none"
                  />
                )}
                <MessageSquareText className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Verdict</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "technical"}
                onClick={() => setViewMode("technical")}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[11px] font-semibold transition-colors ${
                  viewMode === "technical"
                    ? "text-slate-900 dark:text-slate-950"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {viewMode === "technical" && (
                  <motion.span
                    layoutId="cs-auditor-view-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm dark:shadow-none"
                  />
                )}
                <Code2 className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Technical</span>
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
                          ? "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
                          : "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/60 dark:bg-rose-500/20 dark:text-rose-200"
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

                  <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-[11px] text-slate-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-200">
                    Threat{" "}
                    <span
                      className={
                        validation?.threat?.invalidCount > 0
                          ? "text-rose-700 dark:text-rose-300"
                          : "text-emerald-700 dark:text-emerald-300"
                      }
                    >
                      {validation?.threat?.verifiedCount ?? 0}/
                      {validation?.threat?.totalCited ?? 0}
                    </span>{" "}
                    valid
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-[11px] text-slate-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-200">
                    Counter{" "}
                    <span
                      className={
                        validation?.counter?.invalidCount > 0
                          ? "text-rose-700 dark:text-rose-300"
                          : "text-emerald-700 dark:text-emerald-300"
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
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 font-mono text-xs text-rose-800 dark:border-rose-500/50 dark:bg-rose-500/15 dark:text-rose-200">
                  Flagged Invalid / Hallucinated IDs: {invalidIds.join(", ")}
                </div>
              )}

              {/* Plain-English Verdict Summary with Copy */}
              <div
                className={`cs-stagger-1 flex items-start justify-between gap-4 rounded-2xl border p-5 ${verdictStyle.summaryBorder}`}
              >
                <p className="font-sans text-base font-medium leading-relaxed text-slate-900 dark:text-white sm:text-lg">
                  {auditor.plain_english_summary || auditor.reasoning}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      "summary",
                      auditor.plain_english_summary || auditor.reasoning
                    )
                  }
                  aria-label="Copy verdict summary"
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                    copiedTarget === "summary"
                      ? "border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-white/15 dark:bg-[#08090A]/80 dark:text-zinc-300 dark:hover:border-white/35 dark:hover:text-white"
                  }`}
                >
                  {copiedTarget === "summary" ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedTarget === "summary" ? "Copied" : "Copy"}
                </button>
              </div>

              {/* Contradictions & Missing Evidence Mini-Cards (ALWAYS visible in normal Verdict view) */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="cs-stagger-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-500/25 dark:bg-rose-500/[0.04] dark:backdrop-blur-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-rose-800 dark:text-rose-200">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
                        <GitCompareArrows className="h-3.5 w-3.5" />
                      </span>
                      Contradictions
                    </h3>
                    <span className="rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 font-mono text-[10px] text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                      {contradictions.length}
                    </span>
                  </div>
                  {contradictions.length === 0 ? (
                    <p className="text-sm text-slate-600 dark:text-zinc-400">
                      No material contradictions flagged between the verified claims and raw logs.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-zinc-200">
                      {contradictions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500 dark:bg-rose-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="cs-stagger-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-500/25 dark:bg-amber-500/[0.04] dark:backdrop-blur-xl">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-amber-800 dark:text-amber-200">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-amber-100 text-amber-700 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                        <SearchX className="h-3.5 w-3.5" />
                      </span>
                      Missing Evidence
                    </h3>
                    <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 font-mono text-[10px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      {missingEvidence.length}
                    </span>
                  </div>
                  {missingEvidence.length === 0 ? (
                    <p className="text-sm text-slate-600 dark:text-zinc-400">
                      No major missing telemetry or unverified gaps reported.
                    </p>
                  ) : (
                    <ul className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-zinc-200">
                      {missingEvidence.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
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
                <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-zinc-400">
                  Technical Reasoning
                </h3>
                <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:border-white/10 dark:bg-black/40 dark:text-zinc-200">
                  {auditor.reasoning}
                </p>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-zinc-400">
                    Deterministic Validator Trace &amp; Raw JSON
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        "json",
                        JSON.stringify(
                          {
                            citationValidation: validation,
                            evidenceAuditor: auditor,
                          },
                          null,
                          2
                        )
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] transition ${
                      copiedTarget === "json"
                        ? "border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-white/15 dark:bg-[#08090A] dark:text-zinc-300 dark:hover:border-white/35 dark:hover:text-white"
                    }`}
                  >
                    {copiedTarget === "json" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedTarget === "json" ? "Copied JSON" : "Copy JSON"}
                  </button>
                </div>
                <pre className="max-h-[420px] overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-white/[0.08] dark:bg-[#08090A] dark:text-zinc-200">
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
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300/80 bg-white/45 px-6 py-16 text-center backdrop-blur-md dark:border-white/15 dark:bg-white/[0.03]">
            <Scale className="h-8 w-8 text-slate-400 dark:text-zinc-600" />
            <p className="font-display text-base font-semibold text-slate-900 dark:text-zinc-200">
              Verdict pending investigation
            </p>
            <p className="max-w-md text-sm text-slate-600 dark:text-zinc-500">
              Click <span className="font-semibold text-slate-900 dark:text-white">Investigate</span>{" "}
              in the top bar (or hover a Storyboard node / Raw Log row) to run the isolated dual-agent pipeline and deterministic validator.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
