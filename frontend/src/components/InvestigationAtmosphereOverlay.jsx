const STEP_META = {
  1: {
    label: "Reviewing logs independently…",
    progress: "33%",
    vignette:
      "radial-gradient(ellipse 46% 85% at 0% 50%, rgba(239,68,68,0.18) 0%, transparent 72%), radial-gradient(ellipse 46% 85% at 100% 50%, rgba(16,185,129,0.18) 0%, transparent 72%)",
    rail: "from-rose-500 via-white to-emerald-400",
    pill: "border-white/15 bg-black/70 text-zinc-100",
    dot: "bg-emerald-400",
  },
  2: {
    label: "Checking cited log IDs…",
    progress: "66%",
    vignette:
      "radial-gradient(ellipse 75% 55% at 50% 0%, rgba(103,232,249,0.18) 0%, transparent 70%), radial-gradient(ellipse 75% 55% at 50% 100%, rgba(16,185,129,0.15) 0%, transparent 70%)",
    rail: "from-cyan-400 via-emerald-400 to-cyan-300",
    pill: "border-cyan-300/30 bg-black/75 text-cyan-100",
    dot: "bg-cyan-300",
  },
  3: {
    label: "Weighing both sides…",
    progress: "94%",
    vignette:
      "radial-gradient(ellipse 80% 80% at 50% 50%, transparent 38%, rgba(16,185,129,0.2) 84%, rgba(52,211,153,0.34) 100%)",
    rail: "from-emerald-500 via-emerald-300 to-teal-300",
    pill: "border-emerald-400/35 bg-black/75 text-emerald-100",
    dot: "bg-emerald-400",
  },
};

export default function InvestigationAtmosphereOverlay({
  isRunning,
  activeStep = 0,
  hasFault = false,
}) {
  if (!isRunning || hasFault || activeStep <= 0) return null;

  const stepKey = Math.min(Math.max(activeStep, 1), 3);
  const meta = STEP_META[stepKey];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 h-[2px] bg-white/5">
        <div
          className={`h-full bg-gradient-to-r transition-[width] duration-700 ease-out ${meta.rail}`}
          style={{ width: meta.progress }}
        />
      </div>

      <div
        className="cs-screen-aura absolute inset-0 transition-all duration-700"
        style={{ background: meta.vignette }}
      />

      <div
        className={`cs-full-scanline absolute inset-x-0 h-px ${
          stepKey === 2
            ? "bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent"
            : stepKey === 3
              ? "bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
              : "bg-gradient-to-r from-rose-500/45 via-white/30 to-emerald-400/45"
        }`}
      />

      <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-md transition-colors duration-500 ${meta.pill}`}
        >
          <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${meta.dot}`} />
          <span>{meta.label}</span>
        </div>
      </div>
    </div>
  );
}
