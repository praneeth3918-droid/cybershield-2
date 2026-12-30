import { useRef } from "react";

/**
 * Interactive cursor-following radial border spotlight wrapper.
 * - Keeps text 100% razor-sharp and flat by default (tilt={false}).
 * - Enable tilt={true} only for summary/overview cards without dense logs or JSON.
 */
export default function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(255, 255, 255, 0.14)",
  tilt = false,
}) {
  const cardRef = useRef(null);

  function handlePointerMove(event) {
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    el.style.setProperty("--spot-x", `${x}px`);
    el.style.setProperty("--spot-y", `${y}px`);
    el.style.setProperty("--spot-opacity", "1");

    if (tilt) {
      const prefersReduced =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
      if (!prefersReduced) {
        const rx = ((rect.height / 2 - y) / rect.height) * 5;
        const ry = ((x - rect.width / 2) / rect.width) * 5;
        el.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
    }
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--spot-opacity", "0");
    if (tilt) {
      el.style.transform = "perspective(950px) rotateX(0deg) rotateY(0deg)";
    }
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        "--spot-color": spotlightColor,
        "--spot-opacity": "0",
        "--spot-x": "50%",
        "--spot-y": "50%",
      }}
      className={`cs-spotlight-card relative transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      <div aria-hidden="true" className="cs-spotlight-glow pointer-events-none absolute inset-0 rounded-[inherit]" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
