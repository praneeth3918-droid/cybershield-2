export default function AtmosphericBackdrop({ verdict = "", hasFault = false, isDark = true }) {
  const v = String(verdict || "").toLowerCase();

  if (!isDark) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -left-[10%] -top-[10%] h-[46vw] w-[46vw] max-h-[560px] max-w-[560px] rounded-full blur-[120px]"
          style={{ background: "radial-gradient(circle, rgba(2,132,199,0.08) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-[12%] -right-[8%] h-[44vw] w-[44vw] max-h-[520px] max-w-[520px] rounded-full blur-[120px]"
          style={{ background: "radial-gradient(circle, rgba(124,58,237,0.07) 0%, transparent 70%)" }}
        />
      </div>
    );
  }

  let glowA = "rgba(103, 232, 249, 0.07)";
  let glowB = "rgba(139, 60, 255, 0.07)";

  if (hasFault || v.includes("malicious")) {
    glowA = "rgba(239, 68, 68, 0.13)";
    glowB = "rgba(190, 18, 60, 0.09)";
  } else if (v.includes("benign")) {
    glowA = "rgba(16, 185, 129, 0.12)";
    glowB = "rgba(6, 182, 212, 0.07)";
  } else if (v.includes("insufficient")) {
    glowA = "rgba(245, 158, 11, 0.11)";
    glowB = "rgba(217, 119, 6, 0.06)";
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle receding perspective grid */}
      <div className="cs-perspective-grid absolute inset-x-0 bottom-0 h-[58vh] opacity-35" />

      {/* Slow ambient state-reactive radial glow drift */}
      <div
        className="cs-ambient-drift-a absolute -left-[12%] -top-[10%] h-[52vw] w-[52vw] max-h-[680px] max-w-[680px] rounded-full blur-[120px] transition-colors duration-700"
        style={{ background: `radial-gradient(circle, ${glowA} 0%, transparent 70%)` }}
      />
      <div
        className="cs-ambient-drift-b absolute -bottom-[14%] -right-[10%] h-[48vw] w-[48vw] max-h-[620px] max-w-[620px] rounded-full blur-[120px] transition-colors duration-700"
        style={{ background: `radial-gradient(circle, ${glowB} 0%, transparent 70%)` }}
      />

      {/* Faint film / noise grain overlay */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.032]">
        <filter id="cs-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#cs-film-grain)" />
      </svg>
    </div>
  );
}
