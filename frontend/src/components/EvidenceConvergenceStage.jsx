import GlassCoreCube from "./GlassCoreCube.jsx";
import WebGLConvergenceField from "./WebGLConvergenceField.jsx";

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
    <section
      aria-label="Weighing both sides of the evidence"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#050608]/95 px-6 py-10 backdrop-blur-xl sm:px-12 sm:py-12"
      style={{ "--convergence-final-rgb": finalGlow }}
    >
      <WebGLConvergenceField verdict={verdict} />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 42% 90% at 0% 50%, rgba(239,68,68,0.18) 0%, transparent 72%), radial-gradient(ellipse 42% 90% at 100% 50%, rgba(16,185,129,0.18) 0%, transparent 72%), radial-gradient(circle at 50% 50%, rgba(${finalGlow},0.14) 0%, transparent 52%)`,
        }}
      />

      <div className="relative z-10 text-center">
        <h2 className="font-display text-3xl font-medium tracking-tight text-white sm:text-5xl">
          Weighing the evidence
        </h2>
        <p className="mt-2.5 text-sm text-zinc-400">
          Comparing both reports against the original logs.
        </p>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center justify-between gap-4 py-6">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 1200 320"
          preserveAspectRatio="none"
        >
          <path
            d="M 0 160 C 220 160, 380 160, 560 160"
            fill="none"
            stroke="#fb7185"
            strokeWidth="2"
            className="cs-convergence-threat-line"
          />
          <path
            d="M 1200 160 C 980 160, 820 160, 640 160"
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            className="cs-convergence-counter-line"
          />
        </svg>

        <div className="relative z-10 flex w-24 flex-col items-center gap-2 text-center sm:w-44">
          <div className="flex items-center gap-2">
            <span className="cs-convergence-threat-dot h-2 w-2 rounded-full bg-rose-400" />
            <span className="cs-convergence-threat-dot h-2.5 w-2.5 rounded-full bg-red-400 [animation-delay:120ms]" />
            <span className="cs-convergence-threat-dot h-2 w-2 rounded-full bg-rose-300 [animation-delay:240ms]" />
          </div>
          <span className="font-display text-sm font-semibold text-rose-200">
            Threat case
          </span>
          <span className="font-mono text-[11px] text-zinc-400">
            {investigation?.threatInvestigator?.confidence || "Low"} confidence
          </span>
        </div>

        <div className="cs-convergence-core relative z-20 flex h-40 w-40 shrink-0 items-center justify-center rounded-full sm:h-56 sm:w-56">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 224 224"
          >
            <circle
              cx="112"
              cy="112"
              r="98"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="0.9"
              strokeDasharray="3 7"
              className="cs-convergence-radar-a"
            />
            <circle
              cx="112"
              cy="112"
              r="80"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="0.9"
              strokeDasharray="14 8"
              className="cs-convergence-radar-b"
            />
            <circle
              cx="112"
              cy="112"
              r="58"
              fill="none"
              stroke={`rgb(${finalGlow})`}
              strokeWidth="2"
              className="cs-convergence-verdict-ring"
            />
          </svg>
          <div className="relative z-10 scale-125">
            <GlassCoreCube verdict={verdict} size="md" />
          </div>
        </div>

        <div className="relative z-10 flex w-24 flex-col items-center gap-2 text-center sm:w-44">
          <div className="flex items-center gap-2">
            <span className="cs-convergence-counter-dot h-2 w-2 rounded-full bg-emerald-300 [animation-delay:240ms]" />
            <span className="cs-convergence-counter-dot h-2.5 w-2.5 rounded-full bg-emerald-400 [animation-delay:120ms]" />
            <span className="cs-convergence-counter-dot h-2 w-2 rounded-full bg-teal-300" />
          </div>
          <span className="font-display text-sm font-semibold text-emerald-200">
            Benign case
          </span>
          <span className="font-mono text-[11px] text-zinc-400">
            {investigation?.counterInvestigator?.confidence || "Low"} confidence
          </span>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-2xl">
        <div className="mb-2 flex items-center justify-between font-mono text-xs text-zinc-400">
          <span>Threat vs. benign balance</span>
          <span>
            {threatShare}% / {counterShare}%
          </span>
        </div>
        <div
          className="flex h-1.5 overflow-hidden rounded-full bg-white/10"
          role="img"
          aria-label={`Confidence split: threat ${threatShare} percent, benign ${counterShare} percent`}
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
        <p className="mt-3 text-center text-sm text-zinc-300">
          Preparing verdict…
        </p>
      </div>
    </section>
  );
}
