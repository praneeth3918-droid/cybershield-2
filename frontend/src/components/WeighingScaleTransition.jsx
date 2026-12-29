import GlassCoreCube from "./GlassCoreCube.jsx";

export default function WeighingScaleTransition({ verdict = "Insufficient Evidence" }) {
  const v = String(verdict || "").toLowerCase();
  const isMalicious = v.includes("malicious");
  const isBenign = v.includes("benign");

  const beamClass = isMalicious
    ? "cs-scale-beam-malicious"
    : isBenign
      ? "cs-scale-beam-benign"
      : "cs-scale-beam-insufficient";

  const accentGlow = isMalicious
    ? "from-rose-500/20 via-transparent to-emerald-500/10"
    : isBenign
      ? "from-rose-500/10 via-transparent to-emerald-500/20"
      : "from-amber-400/15 via-transparent to-amber-400/15";

  return (
    <section
      aria-live="polite"
      className={`cs-tab-enter flex flex-col items-center justify-center gap-5 rounded-2xl border border-white/10 bg-gradient-to-r ${accentGlow} bg-white/[0.04] px-6 py-14 text-center backdrop-blur-xl`}
    >
      <GlassCoreCube verdict={verdict} size="md" />
      <svg
        viewBox="0 0 240 120"
        className="h-32 w-64 overflow-visible"
        aria-hidden="true"
      >
        {/* Base pillar */}
        <line
          x1="120"
          y1="44"
          x2="120"
          y2="104"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1="84"
          y1="104"
          x2="156"
          y2="104"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="120" cy="44" r="5" fill="#e2e8f0" />

        {/* Animated Balance Beam */}
        <g className={beamClass}>
          <line
            x1="36"
            y1="44"
            x2="204"
            y2="44"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Left pan: Threat Investigator (Red) */}
          <line x1="36" y1="44" x2="22" y2="74" stroke="rgba(248,113,113,0.7)" strokeWidth="1.5" />
          <line x1="36" y1="44" x2="50" y2="74" stroke="rgba(248,113,113,0.7)" strokeWidth="1.5" />
          <path
            d="M 16 74 Q 36 86 56 74 Z"
            fill="rgba(239,68,68,0.28)"
            stroke="#f87171"
            strokeWidth="1.8"
          />
          <text
            x="36"
            y="34"
            textAnchor="middle"
            fill="#fca5a5"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="0.08em"
          >
            THREAT
          </text>

          {/* Right pan: Counter Investigator (Emerald) */}
          <line x1="204" y1="44" x2="190" y2="74" stroke="rgba(52,211,153,0.7)" strokeWidth="1.5" />
          <line x1="204" y1="44" x2="218" y2="74" stroke="rgba(52,211,153,0.7)" strokeWidth="1.5" />
          <path
            d="M 184 74 Q 204 86 224 74 Z"
            fill="rgba(16,185,129,0.28)"
            stroke="#34d399"
            strokeWidth="1.8"
          />
          <text
            x="204"
            y="34"
            textAnchor="middle"
            fill="#6ee7b7"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            letterSpacing="0.08em"
          >
            COUNTER
          </text>
        </g>
      </svg>

      <div className="space-y-1">
        <p className="font-display text-lg font-semibold text-white">
          Weighing Threat vs. Counter Evidence…
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">
          Cross-checking verified citations before final verdict
        </p>
      </div>
    </section>
  );
}
