import { useEffect, useRef } from "react";

export default function WireframeWaveCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const ctx = canvas.getContext("2d");
    const rootStyle = window.getComputedStyle(document.documentElement);
    const accentRgb =
      rootStyle.getPropertyValue("--cs-accent-rgb").trim() || "214 59 214";
    const violetRgb =
      rootStyle.getPropertyValue("--cs-violet-rgb").trim() || "139 60 255";
    let rafId;
    let time = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || 64;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || 64;
      ctx.clearRect(0, 0, w, h);

      const rows = 5;
      const cols = 28;

      for (let r = 0; r < rows; r += 1) {
        const yBase = (h * 0.28) + r * (h * 0.16);
        const alpha = 0.08 + r * 0.032;
        ctx.beginPath();
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgb(${accentRgb} / ${alpha})`
            : `rgb(${violetRgb} / ${alpha * 0.9})`;
        ctx.lineWidth = 0.85;

        for (let c = 0; c <= cols; c += 1) {
          const x = (c / cols) * w;
          const wave =
            Math.sin(c * 0.35 + time + r * 0.7) * 5 +
            Math.cos(c * 0.18 - time * 0.6 + r * 0.4) * 3.5;
          const y = yBase + wave;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!prefersReduced) {
        time += 0.018;
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw();
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-75"
    />
  );
}
