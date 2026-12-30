import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import CyberShieldLogo from "./CyberShieldLogo.jsx";

const WORDMARK = "CYBERSHIELD 2.0";

/**
 * Full-screen interactive vault-lock + shield cinematic intro:
 *   - Moving the mouse gently tilts the giant glowing shield and outer vault rings.
 *   - Opposing Threat/Counter clamp wings close in, armored shackle SLAMS SHUT,
 *     triggering a whole-screen radial shockwave + anamorphic laser flare + ring lock.
 *   - Exact same shield glides & scales seamlessly into its hero slot.
 */
export default function ShieldLoader({
  targetRef,
  isDark = true,
  onComplete,
  onDockStart,
}) {
  const backdropRef = useRef(null);
  const shockRef = useRef(null);
  const shockBRef = useRef(null);
  const ringARef = useRef(null);
  const ringBRef = useRef(null);
  const flareRef = useRef(null);
  const shieldBoxRef = useRef(null);
  const shieldTiltRef = useRef(null);
  const shieldSvgRef = useRef(null);
  const wordmarkRef = useRef(null);
  const statusRef = useRef(null);
  const timelineRef = useRef(null);
  const completedRef = useRef(false);
  const [percent, setPercent] = useState(0);
  const [locked, setLocked] = useState(false);

  function finishIntro() {
    if (completedRef.current) return;
    completedRef.current = true;
    timelineRef.current?.kill();
    try {
      window.sessionStorage.setItem("cs-intro-seen", "1");
    } catch {
      // ignore storage errors
    }
    onDockStart?.();
    onComplete?.();
  }

  function handlePointerMove(event) {
    const tiltEl = shieldTiltRef.current;
    if (!tiltEl) return;
    const nx = (event.clientX / window.innerWidth) * 2 - 1;
    const ny = (event.clientY / window.innerHeight) * 2 - 1;
    tiltEl.style.transform = `perspective(950px) rotateY(${(nx * 14).toFixed(2)}deg) rotateX(${(-ny * 10).toFixed(2)}deg)`;
  }

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (prefersReduced) {
      finishIntro();
      return undefined;
    }

    const svgEl = shieldSvgRef.current;
    const boxEl = shieldBoxRef.current;
    const backdropEl = backdropRef.current;
    if (!svgEl || !boxEl || !backdropEl) {
      finishIntro();
      return undefined;
    }

    const drawPaths = Array.from(svgEl.querySelectorAll(".cs-draw-path"));
    drawPaths.forEach((path) => {
      if (typeof path.getTotalLength === "function") {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      }
    });

    const outerPaths = svgEl.querySelectorAll("#outer-shield .cs-draw-path");
    const circuitGroup = svgEl.querySelector("#circuit-traces");
    const circuitPaths = svgEl.querySelectorAll("#circuit-traces .cs-draw-path");
    const leftWing = svgEl.querySelector("#core-left");
    const rightWing = svgEl.querySelector("#core-right");
    const leftPaths = svgEl.querySelectorAll("#core-left .cs-draw-path");
    const rightPaths = svgEl.querySelectorAll("#core-right .cs-draw-path");
    const shackleGroup = svgEl.querySelector("#padlock-shackle");
    const shacklePaths = svgEl.querySelectorAll("#padlock-shackle .cs-draw-path");
    const bodyPaths = svgEl.querySelectorAll("#padlock-body .cs-draw-path");
    const arcPaths = svgEl.querySelectorAll("#energy-arcs .cs-draw-path");
    const letters = wordmarkRef.current?.querySelectorAll(".cs-wm-char") ?? [];

    gsap.set(circuitGroup, { opacity: 0.15 });
    gsap.set(leftWing, { x: -32, opacity: 0 });
    gsap.set(rightWing, { x: 32, opacity: 0 });
    gsap.set(shackleGroup, { y: -22, opacity: 0 });
    gsap.set(letters, { opacity: 0, y: 14 });
    gsap.set(statusRef.current, { opacity: 0, y: 8 });
    gsap.set([shockRef.current, shockBRef.current], { scale: 0.2, opacity: 0 });
    gsap.set(flareRef.current, { scaleX: 0, opacity: 0 });
    gsap.set(ringARef.current, { scale: 0.65, opacity: 0, rotation: -55 });
    gsap.set(ringBRef.current, { scale: 0.55, opacity: 0, rotation: 60 });

    const progressObj = { value: 0 };
    const tl = gsap.timeline({ onComplete: finishIntro });
    timelineRef.current = tl;

    // Smooth 0 -> 100% progress counter
    tl.to(
      progressObj,
      {
        value: 100,
        duration: 1.78,
        ease: "power2.inOut",
        onUpdate: () => setPercent(Math.round(progressObj.value)),
      },
      0
    )
      // Rotating full-screen vault iris rings locking into alignment
      .to(
        ringARef.current,
        { scale: 1, opacity: 0.72, rotation: 0, duration: 1.05, ease: "power3.out" },
        0
      )
      .to(
        ringBRef.current,
        { scale: 1.04, opacity: 0.5, rotation: 0, duration: 1.15, ease: "power3.out" },
        0.05
      )
      // Draw shield armor & circuits
      .to(
        outerPaths,
        { strokeDashoffset: 0, duration: 0.62, ease: "power2.out", stagger: 0.07 },
        0.04
      )
      .to(circuitGroup, { opacity: 1, duration: 0.3, ease: "power1.out" }, 0.28)
      .to(
        circuitPaths,
        { strokeDashoffset: 0, duration: 0.48, ease: "power2.out", stagger: 0.025 },
        0.28
      )
      .to(
        [...bodyPaths, ...leftPaths, ...rightPaths, ...shacklePaths],
        { strokeDashoffset: 0, duration: 0.34, ease: "power2.out" },
        0.44
      )
      // Threat & Counter clamp wings converge INWARD around the lock
      .to(leftWing, { x: 0, opacity: 1, duration: 0.38, ease: "power3.out" }, 0.58)
      .to(rightWing, { x: 0, opacity: 1, duration: 0.38, ease: "power3.out" }, 0.58)
      // Armored shackle SLAMS SHUT with crisp mechanical snap
      .to(
        shackleGroup,
        { y: 0, opacity: 1, duration: 0.26, ease: "back.out(2.5)" },
        0.74
      )
      .add(() => setLocked(true), 0.96)
      // WHOLE-SCREEN DOUBLE SHOCKWAVE + ANAMORPHIC LASER FLARE
      .to(
        shockRef.current,
        { scale: 5.5, opacity: 0.9, duration: 0.08, ease: "power2.out" },
        0.96
      )
      .to(
        shockRef.current,
        { scale: 13.5, opacity: 0, duration: 0.92, ease: "expo.out" },
        1.02
      )
      .to(
        shockBRef.current,
        { scale: 4, opacity: 0.65, duration: 0.08, ease: "power2.out" },
        1.08
      )
      .to(
        shockBRef.current,
        { scale: 11, opacity: 0, duration: 0.85, ease: "expo.out" },
        1.14
      )
      .to(
        flareRef.current,
        { scaleX: 1, opacity: 1, duration: 0.14, ease: "power3.out" },
        0.96
      )
      .to(flareRef.current, { opacity: 0, duration: 0.65, ease: "power2.out" }, 1.1)
      .to(
        arcPaths,
        { strokeDashoffset: 0, duration: 0.34, ease: "power2.out", stagger: 0.05 },
        0.96
      )
      .fromTo(
        boxEl,
        { scale: 1 },
        { scale: 1.09, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" },
        0.96
      )
      // Stagger wordmark reveal
      .to(
        letters,
        { opacity: 1, y: 0, duration: 0.34, stagger: 0.026, ease: "power3.out" },
        1.06
      )
      .to(statusRef.current, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" }, 1.2)
      // Glide-to-slot shared-element docking into hero
      .add(() => {
        onDockStart?.();
        const targetEl = targetRef?.current;
        const currentRect = boxEl.getBoundingClientRect();
        if (targetEl) {
          const targetRect = targetEl.getBoundingClientRect();
          if (targetRect.width > 0 && targetRect.height > 0) {
            const dx =
              targetRect.left +
              targetRect.width / 2 -
              (currentRect.left + currentRect.width / 2);
            const dy =
              targetRect.top +
              targetRect.height / 2 -
              (currentRect.top + currentRect.height / 2);
            const scale = targetRect.width / currentRect.width;

            gsap.to(boxEl, {
              x: dx,
              y: dy,
              scale,
              duration: 0.9,
              ease: "power3.inOut",
            });
          }
        }
      }, 1.92)
      .to(
        [wordmarkRef.current, statusRef.current, ringARef.current, ringBRef.current],
        { opacity: 0, duration: 0.36, ease: "power2.in" },
        1.92
      )
      .to(backdropEl, { opacity: 0, duration: 0.72, ease: "power2.inOut" }, 2.1)
      .to({}, { duration: 0.05 }, 2.86);

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onPointerMove={handlePointerMove}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden"
      role="dialog"
      aria-label="CyberShield 2.0 vault lock intro"
    >
      {/* Full-screen deep atmospheric backdrop + perspective grid */}
      <div
        ref={backdropRef}
        className={`absolute inset-0 overflow-hidden transition-colors duration-300 ${
          isDark
            ? "bg-[#050608] bg-[radial-gradient(ellipse_80%_70%_at_50%_46%,rgba(34,211,238,0.2),rgba(168,85,247,0.12)_40%,transparent_74%)]"
            : "bg-[#F8FAFC] bg-[radial-gradient(ellipse_80%_70%_at_50%_46%,rgba(2,132,199,0.16),rgba(124,58,237,0.1)_42%,transparent_74%)]"
        }`}
      >
        <div className="cs-perspective-grid absolute inset-x-0 bottom-0 h-[56vh] opacity-45" />
      </div>

      {/* Double full-screen expanding radial shockwave rings */}
      <div
        ref={shockRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 mix-blend-normal dark:mix-blend-screen ${
          isDark
            ? "border-cyan-300/90 shadow-[0_0_60px_rgba(34,211,238,0.75),inset_0_0_40px_rgba(168,85,247,0.5)]"
            : "border-[#0284C7] shadow-[0_0_42px_rgba(2,132,199,0.45),inset_0_0_24px_rgba(109,40,217,0.3)]"
        }`}
      />
      <div
        ref={shockBRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 mix-blend-normal dark:mix-blend-screen ${
          isDark
            ? "border-purple-400/75 shadow-[0_0_50px_rgba(168,85,247,0.65)]"
            : "border-[#6D28D9] shadow-[0_0_38px_rgba(109,40,217,0.42)]"
        }`}
      />

      {/* Full-width anamorphic horizontal laser flare */}
      <div
        ref={flareRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 origin-center mix-blend-normal dark:mix-blend-screen ${
          isDark
            ? "bg-gradient-to-r from-transparent via-cyan-100 to-transparent shadow-[0_0_38px_rgba(34,211,238,1),0_0_72px_rgba(168,85,247,0.75)]"
            : "bg-gradient-to-r from-transparent via-[#3730A3] to-transparent shadow-[0_0_28px_rgba(109,40,217,0.55),0_0_48px_rgba(2,132,199,0.42)]"
        }`}
      />

      {/* Large viewport-spanning vault-lock iris rings */}
      <div
        ref={ringARef}
        aria-hidden="true"
        className={`pointer-events-none absolute h-[58vmin] w-[58vmin] rounded-full border-2 border-dashed ${
          isDark ? "border-cyan-300/35" : "border-[#0284C7]/60"
        }`}
      />
      <div
        ref={ringBRef}
        aria-hidden="true"
        className={`pointer-events-none absolute h-[82vmin] w-[82vmin] rounded-full border-2 ${
          isDark ? "border-purple-400/28" : "border-[#6D28D9]/45"
        }`}
      />

      {/* Skip intro button */}
      <button
        type="button"
        onClick={finishIntro}
        className={`absolute right-6 top-6 z-20 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 ${
          isDark
            ? "border-white/15 bg-white/[0.06] text-zinc-300 hover:border-white/35 hover:text-white focus-visible:ring-cyan-400"
            : "border-slate-300 bg-white/90 text-slate-600 hover:border-slate-400 hover:text-slate-900 focus-visible:ring-sky-500"
        }`}
      >
        Skip intro
      </button>

      {/* Shared-Element Interactive Shield + Vault Lock */}
      <div
        ref={shieldBoxRef}
        className="relative z-10 w-[200px] sm:w-[245px] will-change-transform"
      >
        <div
          ref={shieldTiltRef}
          className="transition-transform duration-150 ease-out"
        >
          <CyberShieldLogo
            ref={shieldSvgRef}
            className="h-auto w-full"
            isDark={isDark}
            idPrefix="cs-loader-shield"
          />
        </div>
      </div>

      {/* Staggered Wordmark */}
      <div
        ref={wordmarkRef}
        className={`relative z-10 mt-6 flex flex-wrap justify-center font-display text-2xl font-semibold tracking-[0.16em] sm:text-4xl ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        {WORDMARK.split("").map((char, idx) => (
          <span
            key={idx}
            className={`cs-wm-char inline-block ${
              idx >= 12 ? (isDark ? "text-cyan-400" : "text-sky-600") : ""
            }`}
          >
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </div>

      {/* Lock state + live progress bar */}
      <div ref={statusRef} className="relative z-10 mt-3 flex flex-col items-center gap-2">
        <p
          className={`font-mono text-[11px] uppercase tracking-[0.22em] transition-colors duration-300 ${
            locked
              ? isDark
                ? "text-cyan-300"
                : "text-sky-700"
              : isDark
                ? "text-zinc-400"
                : "text-slate-500"
          }`}
        >
          {locked ? "Shield locked · Ready" : `Locking shield · ${percent}%`}
        </p>
        <div
          className={`h-0.5 w-48 overflow-hidden rounded-full ${
            isDark ? "bg-white/10" : "bg-slate-300/70"
          }`}
        >
          <div
            className={`h-full transition-[width] duration-75 ${
              isDark
                ? "bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500 shadow-[0_0_12px_rgba(34,211,238,0.8)]"
                : "bg-gradient-to-r from-sky-500 to-violet-600"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
