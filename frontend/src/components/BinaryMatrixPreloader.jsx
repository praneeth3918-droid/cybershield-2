import { useEffect, useRef, useState } from "react";

export default function BinaryMatrixPreloader({ onDone }) {
  const canvasRef = useRef(null);
  const [percent, setPercent] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const durationMs = prefersReduced ? 350 : 1200;
    const start = performance.now();
    let rafId;
    let doneTimer;

    function tick(now) {
      const ratio = Math.min((now - start) / durationMs, 1);
      setPercent(Math.round(ratio * 100));
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsFading(true);
        doneTimer = window.setTimeout(() => {
          onDone?.();
        }, 320);
      }
    }

    rafId = window.requestAnimationFrame(tick);

    // Lightweight flickering 0/1 matrix canvas
    const canvas = canvasRef.current;
    let matrixRaf;
    if (canvas && !prefersReduced) {
      const ctx = canvas.getContext("2d");
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener("resize", resize);

      const fontSize = 14;
      const cols = Math.floor(canvas.width / fontSize);
      const drops = Array.from({ length: cols }, () => Math.random() * 40);

      let frame = 0;
      const draw = () => {
        frame += 1;
        if (frame % 2 === 0) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

          for (let i = 0; i < drops.length; i += 1) {
            const bit = Math.random() > 0.5 ? "1" : "0";
            ctx.fillStyle =
              Math.random() > 0.85
                ? "rgba(103, 232, 249, 0.28)"
                : "rgba(148, 163, 184, 0.13)";
            ctx.fillText(bit, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.96) {
              drops[i] = 0;
            }
            drops[i] += 0.85;
          }
        }
        matrixRaf = window.requestAnimationFrame(draw);
      };
      matrixRaf = window.requestAnimationFrame(draw);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.cancelAnimationFrame(matrixRaf);
        window.clearTimeout(doneTimer);
        window.removeEventListener("resize", resize);
      };
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      aria-hidden={isFading}
      className={`fixed inset-0 z-[70] flex items-center justify-center bg-black transition-opacity duration-300 ${
        isFading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 opacity-80"
      />
      <div className="relative flex flex-col items-center gap-3">
        <span className="font-mono text-xs uppercase tracking-[0.28em] text-cyan-200/85">
          Initializing…
        </span>
        <span className="font-mono text-3xl font-medium tracking-tight text-white">
          {percent}%
        </span>
        <div className="h-0.5 w-44 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-[width] duration-75"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
