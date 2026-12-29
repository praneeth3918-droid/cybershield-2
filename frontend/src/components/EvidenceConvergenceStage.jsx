import GlassCoreCube from "./GlassCoreCube.jsx";

const FINAL_GLOW = {
  Malicious: "239,68,68",
  "Likely Benign": "16,185,129",
  "Insufficient Evidence": "245,158,11",
};

function confidenceWeight(confidence) {
  if (confidence === "High") return 3;
  if (confidence === "Medium") return 2;
  return 1;
}

function getThreatShare(threatConfidence, counterConfidence) {
  const threatWeight = confidenceWeight(threatConfidence);
  const counterWeight = confidenceWeight(counterConfidence);
  return Math.round((threatWeight / (threatWeight + counterWeight)) * 100);
}

export default function EvidenceConvergenceStage({ investigation }) {
  const verdict =
    investigation?.evidenceAuditor?.verdict || "Insufficient Evidence";
  const finalGlow = FINAL_GLOW[verdict] || FINAL_GLOW["Insufficient Evidence"];
  const threatShare = getThreatShare(
    investigation?.threatInvestigator?.confidence,
    investigation?.counterInvestigator?.confidence
  );
  const counterShare = 100 - threatShare;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-md">
      <section
        aria-label="Adversarial evidence convergence"
        aria-live="polite"
        className="relative z-50 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-black/60 p-5 shadow-[0_30px_90px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-8"
        style={{ "--convergence-final-rgb": finalGlow }}
      >
        <div className="mb-1 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-200/75">
          CyberShield · Evidence Resolution
        </div>
        <h2 className="text-center font-display text-xl font-semibold text-white sm:text-2xl">
          Adversarial Evidence Convergence
        </h2>
        <p className="mt-2 text-center text-xs text-zinc-400">
          Independent findings are converging on the verified record.
        </p>

        <div className="relative mx-auto mt-5 flex h-56 w-full max-w-[640px] items-center justify-between overflow-hidden sm:h-64">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 640 256"
            preserveAspectRatio="none"
          >
            <path
              d="M 28 128 C 145 128, 200 128, 302 128"
              fill="none"
              stroke="#fb7185"
              strokeWidth="1.5"
              className="cs-convergence-threat-line"
            />
            <path
              d="M 612 128 C 495 128, 440 128, 338 128"
              fill="none"
              stroke="#34d399"
              strokeWidth="1.5"
              className="cs-convergence-counter-line"
            />
          </svg>

          <div className="relative z-10 flex w-14 flex-col items-center gap-3 text-center sm:w-32">
            <div className="flex items-center gap-1.5">
              <span className="cs-convergence-threat-dot h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span className="cs-convergence-threat-dot h-2 w-2 rounded-full bg-red-400 [animation-delay:120ms]" />
              <span className="cs-convergence-threat-dot h-1.5 w-1.5 rounded-full bg-rose-300 [animation-delay:240ms]" />
            </div>
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-rose-300">
              THREAT
            </span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
              {investigation?.threatInvestigator?.confidence || "Low"} signal
            </span>
          </div>

          <div className="cs-convergence-core relative z-20 flex h-28 w-28 shrink-0 items-center justify-center rounded-full sm:h-40 sm:w-40">
            <svg
              aria-hidden="true"
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 192 192"
            >
              <circle
                cx="96"
                cy="96"
                r="78"
                fill="none"
                stroke="rgba(103,232,249,0.34)"
                strokeWidth="0.8"
                strokeDasharray="2 6"
                className="cs-convergence-radar-a"
              />
              <circle
                cx="96"
                cy="96"
                r="66"
                fill="none"
                stroke="rgba(167,139,250,0.3)"
                strokeWidth="0.8"
                strokeDasharray="12 7"
                className="cs-convergence-radar-b"
              />
              <circle
                cx="96"
                cy="96"
                r="48"
                fill="none"
                stroke={`rgb(${finalGlow})`}
                strokeWidth="1.5"
                className="cs-convergence-verdict-ring"
              />
            </svg>
            <div className="relative z-10">
              <GlassCoreCube verdict={verdict} size="md" />
            </div>
          </div>

          <div className="relative z-10 flex w-14 flex-col items-center gap-3 text-center sm:w-32">
            <div className="flex items-center gap-1.5">
              <span className="cs-convergence-counter-dot h-1.5 w-1.5 rounded-full bg-emerald-300 [animation-delay:240ms]" />
              <span className="cs-convergence-counter-dot h-2 w-2 rounded-full bg-emerald-400 [animation-delay:120ms]" />
              <span className="cs-convergence-counter-dot h-1.5 w-1.5 rounded-full bg-teal-300" />
            </div>
            <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-emerald-300">
              COUNTER
            </span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">
              {investigation?.counterInvestigator?.confidence || "Low"} signal
            </span>
          </div>
        </div>

        <div className="mx-auto mt-1 max-w-xl">
          <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.15em] text-zinc-400">
            <span>CONVERGING THREAT VS. COUNTER EVIDENCE</span>
            <span className="text-zinc-500">
              {threatShare}% / {counterShare}%
            </span>
          </div>
          <div
            className="flex h-1 overflow-hidden rounded-full bg-white/10"
            role="img"
            aria-label={`Confidence split: threat ${threatShare} percent, counter ${counterShare} percent`}
          >
            <span
              className="cs-convergence-threat-meter h-full bg-gradient-to-r from-red-600 to-rose-400"
              style={{ "--convergence-threat-share": `${threatShare}%` }}
            />
            <span
              className="cs-convergence-counter-meter h-full bg-gradient-to-r from-teal-300 to-emerald-500"
              style={{ "--convergence-counter-share": `${counterShare}%` }}
            />
          </div>
          <p className="mt-3 text-center font-display text-sm font-medium text-zinc-200">
            Reconciling verified citations before final verdict
          </p>
        </div>
      </section>
    </div>
  );
}
