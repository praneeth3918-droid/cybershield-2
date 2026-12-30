import { useEffect, useState } from "react";
import { RotateCcw, AlertOctagon } from "lucide-react";

const PIPELINE_STEPS = [
  {
    step: 1,
    title: "Parallel Isolated Agents",
    subtitle: "Threat & Counter",
  },
  {
    step: 2,
    title: "Citation Validator",
    subtitle: "/backend/validator.js",
  },
  {
    step: 3,
    title: "Evidence Auditor",
    subtitle: "Verdict Adjudication",
  },
];

function EnergyConnector({ idPrefix, mode }) {
  // mode: "active" | "completed" | "pending" | "fault" | "powered-off"
  const mainCurve = "M 0 32 C 52 8, 92 56, 140 32 C 188 8, 212 46, 240 32";
  const sineTrace =
    "M 0 32 C 15 14, 30 14, 45 32 C 60 50, 75 50, 90 32 C 105 14, 120 14, 135 32 C 150 50, 165 50, 180 32 C 195 14, 210 14, 225 32 C 232 41, 236 37, 240 32";

  const isActive = mode === "active";
  const isCompleted = mode === "completed";
  const isFault = mode === "fault";
  const isPoweredOff = mode === "powered-off";
  const isLive = isActive || isCompleted;

  const orbs = [
    {
      r: isActive ? 3.8 : 2.6,
      fill: "#ecfdf5",
      durActive: "0.95s",
      durCalm: "2.6s",
      begin: "0s",
    },
    {
      r: isActive ? 3.0 : 2.1,
      fill: "#bbf7d0",
      durActive: "1.28s",
      durCalm: "3.2s",
      begin: "0.35s",
    },
    {
      r: isActive ? 2.6 : 1.9,
      fill: "#4ade80",
      durActive: "1.62s",
      durCalm: "3.8s",
      begin: "0.7s",
    },
    {
      r: isActive ? 2.1 : 1.5,
      fill: "#86efac",
      durActive: "1.95s",
      durCalm: "4.4s",
      begin: "1.05s",
    },
  ];

  return (
    <div
      className="hidden h-20 flex-1 items-center justify-center px-1 md:flex"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 64"
        preserveAspectRatio="none"
        className="h-16 w-full overflow-visible"
      >
        <defs>
          <linearGradient
            id={`${idPrefix}-stream-grad`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="50%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#bbf7d0" />
          </linearGradient>

          <filter
            id={`${idPrefix}-orb-glow`}
            x="-120%"
            y="-120%"
            width="340%"
            height="340%"
          >
            <feGaussianBlur stdDeviation="2.8" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Layer 1: Background Track */}
        <path
          d={mainCurve}
          fill="none"
          stroke={
            isFault
              ? "#7f1d1d"
              : isPoweredOff
                ? "#27272a"
                : "#064e3b"
          }
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Layer 2: Ambient Glow Beam */}
        <path
          d={mainCurve}
          fill="none"
          stroke={isFault ? "#ef4444" : "#22c55e"}
          strokeWidth="6"
          strokeLinecap="round"
          style={{
            filter: "blur(4px)",
            opacity: isFault ? 0.36 : isActive ? 0.4 : isCompleted ? 0.22 : 0,
          }}
          className={
            isFault
              ? "cs-short-circuit"
              : isActive
                ? "cs-ambient-beam"
                : undefined
          }
        />

        {/* Secondary intertwined sine-wave telemetry trace */}
        {!isPoweredOff && (
          <path
            d={sineTrace}
            fill="none"
            stroke={
              isFault
                ? "rgba(248, 113, 113, 0.72)"
                : isLive
                  ? "rgba(74, 222, 128, 0.52)"
                  : "rgba(6, 78, 59, 0.55)"
            }
            strokeWidth={isActive || isFault ? "1.3" : "0.95"}
            strokeLinecap="round"
            className={
              isFault
                ? "cs-short-circuit"
                : isActive
                  ? "cs-sine-wave-active"
                  : isCompleted
                    ? "cs-sine-wave-calm"
                    : undefined
            }
            style={{
              opacity: isFault
                ? 0.9
                : isActive
                  ? 0.85
                  : isCompleted
                    ? 0.45
                    : 0.35,
            }}
          />
        )}

        {/* Layer 3: High-Speed Data Stream OR Short-Circuiting Crimson Arc */}
        {isFault && (
          <path
            d={mainCurve}
            fill="none"
            stroke="#f87171"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter={`url(#${idPrefix}-orb-glow)`}
            className="cs-short-circuit"
          />
        )}

        {isLive && (
          <>
            <path
              d={mainCurve}
              fill="none"
              stroke={`url(#${idPrefix}-stream-grad)`}
              strokeWidth={isActive ? "2.6" : "1.8"}
              strokeLinecap="round"
              filter={`url(#${idPrefix}-orb-glow)`}
              className={isActive ? "cs-stream-fast-a" : "cs-stream-calm-a"}
              style={{ opacity: isActive ? 1 : 0.7 }}
            />
            <path
              d={mainCurve}
              fill="none"
              stroke="#bbf7d0"
              strokeWidth={isActive ? "1.6" : "1.15"}
              strokeLinecap="round"
              className={isActive ? "cs-stream-fast-b" : "cs-stream-calm-b"}
              style={{ opacity: isActive ? 0.9 : 0.45 }}
            />
          </>
        )}

        {/* Travelling Plasma Orbs (active/completed only) */}
        {isLive &&
          orbs.map((orb, idx) => (
            <circle
              key={idx}
              r={orb.r}
              fill={orb.fill}
              filter={`url(#${idPrefix}-orb-glow)`}
              opacity={isActive ? 1 : 0.72}
            >
              <animateMotion
                dur={isActive ? orb.durActive : orb.durCalm}
                begin={orb.begin}
                repeatCount="indefinite"
                path={mainCurve}
              />
            </circle>
          ))}
      </svg>
    </div>
  );
}

function StepNode({ item, state, errorBadge }) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (state === "pending" || state === "powered-off") {
      setPercent(0);
      return undefined;
    }
    if (state === "completed") {
      setPercent(100);
      return undefined;
    }
    if (state === "failed") {
      return undefined;
    }

    let rafId;
    const startTime = performance.now();
    const durationMs = 820;

    function tick(now) {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - ratio, 2.4);
      const nextValue = Math.round(8 + eased * 92);
      setPercent((prev) => (nextValue > prev ? nextValue : prev));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [state]);

  const isCompleted = state === "completed";
  const isActive = state === "active";
  const isPending = state === "pending";
  const isFailed = state === "failed";
  const isPoweredOff = state === "powered-off";

  return (
    <div
      className={`flex flex-col items-center text-center md:w-44 md:shrink-0 ${
        isFailed ? "cs-node-shake" : ""
      }`}
    >
      <div
        className={`relative flex h-20 w-20 items-center justify-center rounded-full transition-all duration-300 ${
          isFailed
            ? "cs-halo-failed bg-red-100 dark:bg-red-950/45"
            : isActive
              ? "cs-halo-active bg-emerald-100 dark:bg-emerald-950/35"
              : isCompleted
                ? "bg-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.28)] dark:bg-emerald-950/30 dark:shadow-[0_0_22px_rgba(34,197,94,0.35)]"
                : isPoweredOff
                  ? "bg-slate-200 opacity-50 dark:bg-zinc-950/80 dark:opacity-45"
                  : "bg-white dark:bg-black/70"
        }`}
      >
        <svg viewBox="0 0 80 80" className="h-20 w-20 overflow-visible">
          <defs>
            <linearGradient
              id={`cs-arc-${item.step}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="55%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="rgba(34,197,94,0.05)" />
            </linearGradient>
          </defs>

          {/* Base ring */}
          <circle
            cx="40"
            cy="40"
            r="32"
            fill="none"
            stroke={
              isFailed
                ? "#ef4444"
                : isCompleted
                  ? "#22c55e"
                  : isActive
                    ? "rgba(34,197,94,0.22)"
                    : isPoweredOff
                      ? "#3f3f46"
                      : "rgba(34,197,94,0.12)"
            }
            strokeWidth={isFailed || isCompleted ? "3" : "2"}
          />

          {/* PENDING: slowly rotating dashed emerald circle */}
          {isPending && (
            <circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke="rgba(34,197,94,0.45)"
              strokeWidth="2"
              strokeDasharray="6 7"
              strokeLinecap="round"
              className="cs-ring-pending"
            />
          )}

          {/* ACTIVE: fast spinning bright emerald radial progress arc */}
          {isActive && (
            <circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke={`url(#${`cs-arc-${item.step}`})`}
              strokeWidth="3.5"
              strokeDasharray="125 85"
              strokeLinecap="round"
              className="cs-ring-active"
            />
          )}

          {/* COMPLETED: self-drawing checkmark */}
          {isCompleted && (
            <path
              d="M 27 41 L 36 50 L 54 31"
              fill="none"
              stroke="#4ade80"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="cs-check-draw"
            />
          )}

          {/* FAILED: self-drawing crimson X */}
          {isFailed && (
            <>
              <path
                d="M 28 28 L 52 52"
                fill="none"
                stroke="#f87171"
                strokeWidth="4"
                strokeLinecap="round"
                className="cs-x-draw-a"
              />
              <path
                d="M 52 28 L 28 52"
                fill="none"
                stroke="#ef4444"
                strokeWidth="4"
                strokeLinecap="round"
                className="cs-x-draw-b"
              />
            </>
          )}
        </svg>

        {!isCompleted && !isFailed && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            {isActive ? (
              <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-300 dark:drop-shadow-[0_0_8px_rgba(34,197,94,0.8)]">
                {percent}%
              </span>
            ) : (
              <span
                className={`font-mono text-xs font-medium ${
                  isPoweredOff ? "text-slate-400 dark:text-zinc-600" : "text-emerald-700/70 dark:text-emerald-500/60"
                }`}
              >
                0{item.step}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-2.5 space-y-1">
        <p
          className={`text-xs font-semibold tracking-tight ${
            isFailed
              ? "text-red-700 dark:text-red-300"
              : isActive
                ? "text-emerald-800 dark:text-emerald-200"
                : isCompleted
                  ? "text-emerald-800 dark:text-emerald-300"
                  : isPoweredOff
                    ? "text-slate-400 dark:text-zinc-600"
                    : "text-slate-600 dark:text-zinc-400"
          }`}
        >
          Step {item.step}: {item.title}
        </p>
        <p
          className={`font-mono text-[10px] ${
            isPoweredOff ? "text-slate-400 dark:text-zinc-700" : "text-slate-500 dark:text-zinc-500"
          }`}
        >
          {item.subtitle}
        </p>

        {isFailed && errorBadge && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-sm border border-red-300 bg-red-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-red-800 dark:border-red-500/60 dark:bg-red-500/15 dark:text-red-200">
            <AlertOctagon className="h-3 w-3" />
            {errorBadge}
          </span>
        )}
      </div>
    </div>
  );
}

export default function PipelineProgress({
  activeStep,
  isRunning,
  failedStep = null,
  errorBadge = "",
  onRetry,
}) {
  if (activeStep <= 0 && !failedStep) return null;

  const hasError = Boolean(failedStep);

  function getStepState(stepNumber) {
    if (hasError) {
      if (stepNumber < failedStep) return "completed";
      if (stepNumber === failedStep) return "failed";
      return "powered-off";
    }
    if (!isRunning || activeStep > stepNumber) return "completed";
    if (activeStep === stepNumber) return "active";
    return "pending";
  }

  function getConnectorMode(fromStep, toStep) {
    if (hasError) {
      if (toStep < failedStep) return "completed";
      if (toStep === failedStep) return "fault";
      return "powered-off";
    }
    if (!isRunning || activeStep > toStep) return "completed";
    if (activeStep >= fromStep && activeStep <= toStep) return "active";
    return "pending";
  }

  return (
    <section
      aria-label="Live investigation pipeline execution"
      className={`relative overflow-hidden rounded-xl border px-6 py-5 transition-all duration-300 ${
        hasError
          ? "cs-pipeline-shell-error border-rose-500/70 ring-2 ring-rose-500/70 shadow-lg shadow-rose-500/30 dark:border-red-500/50 dark:ring-0 dark:shadow-[0_0_44px_rgba(239,68,68,0.14)]"
          : "cs-pipeline-shell border-emerald-500/50 ring-2 ring-emerald-500/60 shadow-lg shadow-emerald-500/25 dark:border-emerald-500/25 dark:ring-0 dark:shadow-[0_0_40px_rgba(34,197,94,0.08)]"
      }`}
    >
      {isRunning && !hasError && (
        <div
          aria-hidden="true"
          className="cs-scanline-beam pointer-events-none absolute inset-x-0 top-0 h-px"
        />
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              hasError
                ? "animate-pulse bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.95)]"
                : isRunning
                  ? "animate-pulse bg-emerald-400 shadow-[0_0_10px_rgba(74,222,128,0.9)]"
                  : "bg-emerald-400"
            }`}
          />
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.22em] ${
              hasError ? "text-red-700 dark:text-red-200" : "text-emerald-800 dark:text-emerald-200/90"
            }`}
          >
            {hasError ? "Pipeline Fault Detected" : "Live Pipeline Execution"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasError ? (
            <>
              <span className="inline-flex animate-pulse items-center gap-1.5 rounded-sm border border-red-300 bg-red-100 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-red-800 dark:border-red-500/60 dark:bg-red-500/20 dark:text-red-200">
                <AlertOctagon className="h-3.5 w-3.5" />
                PIPELINE HALTED · STEP {failedStep} FAILED
              </span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-slate-900 bg-slate-900 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white transition hover:bg-red-700 dark:border-white dark:bg-white dark:text-black dark:hover:border-red-200 dark:hover:bg-red-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry Investigation
                </button>
              )}
            </>
          ) : (
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
              {isRunning
                ? `Running Step ${Math.min(activeStep, 3)} / 3`
                : "Verified · 3 / 3 Complete"}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-5 md:flex-row md:items-start md:gap-0">
        <StepNode
          item={PIPELINE_STEPS[0]}
          state={getStepState(1)}
          errorBadge={failedStep === 1 ? errorBadge : ""}
        />
        <EnergyConnector
          idPrefix="cs-conn-12"
          mode={getConnectorMode(1, 2)}
        />
        <StepNode
          item={PIPELINE_STEPS[1]}
          state={getStepState(2)}
          errorBadge={failedStep === 2 ? errorBadge : ""}
        />
        <EnergyConnector
          idPrefix="cs-conn-23"
          mode={getConnectorMode(2, 3)}
        />
        <StepNode
          item={PIPELINE_STEPS[2]}
          state={getStepState(3)}
          errorBadge={failedStep === 3 ? errorBadge : ""}
        />
      </div>
    </section>
  );
}
