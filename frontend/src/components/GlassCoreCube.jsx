const TONE_MAP = {
  idle: {
    edge: "border-cyan-300/50 bg-cyan-300/[0.04] shadow-[0_0_14px_rgba(103,232,249,0.2)]",
    orb: "bg-cyan-300 shadow-[0_0_16px_rgba(103,232,249,0.9),0_0_32px_rgba(139,92,246,0.45)]",
  },
  malicious: {
    edge: "border-rose-400/65 bg-rose-500/[0.06] shadow-[0_0_16px_rgba(244,63,94,0.3)]",
    orb: "bg-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.95),0_0_36px_rgba(239,68,68,0.5)]",
  },
  benign: {
    edge: "border-emerald-400/60 bg-emerald-500/[0.05] shadow-[0_0_16px_rgba(52,211,153,0.28)]",
    orb: "bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.95),0_0_34px_rgba(16,185,129,0.5)]",
  },
  insufficient: {
    edge: "border-amber-400/60 bg-amber-400/[0.05] shadow-[0_0_16px_rgba(251,191,36,0.28)]",
    orb: "bg-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.95),0_0_34px_rgba(245,158,11,0.45)]",
  },
};

function resolveTone(verdict) {
  const v = String(verdict || "").toLowerCase();
  if (v.includes("malicious")) return TONE_MAP.malicious;
  if (v.includes("benign")) return TONE_MAP.benign;
  if (v.includes("insufficient")) return TONE_MAP.insufficient;
  return TONE_MAP.idle;
}

export default function GlassCoreCube({ verdict = "", size = "sm" }) {
  const tone = resolveTone(verdict);
  const dim = size === "md" ? 44 : 26;
  const half = dim / 2;

  const faceTransforms = [
    `translateZ(${half}px)`,
    `rotateY(180deg) translateZ(${half}px)`,
    `rotateY(90deg) translateZ(${half}px)`,
    `rotateY(-90deg) translateZ(${half}px)`,
    `rotateX(90deg) translateZ(${half}px)`,
    `rotateX(-90deg) translateZ(${half}px)`,
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex items-center justify-center"
      style={{ perspective: "260px", width: dim + 10, height: dim + 10 }}
    >
      <div
        className="cs-cube relative"
        style={{
          width: dim,
          height: dim,
          transformStyle: "preserve-3d",
        }}
      >
        {faceTransforms.map((transform, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 rounded-[2px] border transition-colors duration-500 ${tone.edge}`}
            style={{ transform }}
          />
        ))}
        <span
          className={`cs-core-orb absolute left-1/2 top-1/2 rounded-full transition-colors duration-500 ${tone.orb}`}
          style={{
            width: Math.max(6, Math.round(dim * 0.24)),
            height: Math.max(6, Math.round(dim * 0.24)),
            marginLeft: -Math.max(3, Math.round(dim * 0.12)),
            marginTop: -Math.max(3, Math.round(dim * 0.12)),
          }}
        />
      </div>
    </div>
  );
}
