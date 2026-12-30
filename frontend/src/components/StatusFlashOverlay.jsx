import { AlertTriangle } from "lucide-react";

/**
 * 2-second full-viewport glowing status flash overlay.
 * Strictly pointer-events-none so it never blocks clicking.
 * Only the error state uses a full-viewport flash.
 */
export default function StatusFlashOverlay({ status, isFading }) {
  if (status !== "danger") return null;

  return (
    <div
      aria-live="assertive"
      aria-atomic="true"
      className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] transition-opacity duration-[400ms] ease-out ${
        isFading ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Pulsing radial edge vignette */}
      <div className="absolute inset-0 cs-vignette-red" />

      {/* Centered glowing emblem + label */}
      <div className="relative flex flex-col items-center gap-5">
        <div className="relative flex h-32 w-32 items-center justify-center">
          {/* Radiating neon pulse ring */}
          <span
            className="absolute inset-0 rounded-full border-2 cs-flash-ring-red border-red-500/80 shadow-[0_0_32px_rgba(239,68,68,0.6)]"
          />
          <span
            className="absolute inset-2 rounded-full border border-red-500/50 bg-red-950/55 shadow-[0_0_48px_rgba(239,68,68,0.55),inset_0_0_24px_rgba(239,68,68,0.3)]"
          />

          <AlertTriangle
            strokeWidth={1.9}
            className="cs-flash-danger-icon relative h-16 w-16 text-red-400 drop-shadow-[0_0_24px_rgba(239,68,68,0.95)]"
          />
        </div>

        <span className="cs-flash-pop rounded-sm border border-rose-500/70 bg-rose-50/95 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.24em] text-rose-800 ring-2 ring-rose-500/70 shadow-lg shadow-rose-500/30 dark:border-red-500/70 dark:bg-red-950/80 dark:text-red-200 dark:ring-0 dark:shadow-[0_0_24px_rgba(239,68,68,0.45)]">
          PIPELINE FAULT DETECTED
        </span>
      </div>
    </div>
  );
}
