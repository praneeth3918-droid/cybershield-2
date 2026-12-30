import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import WebGLTerrainMesh from "./WebGLTerrainMesh.jsx";
import CyberGlobeHero from "./CyberGlobeHero.jsx";

export default function HeroSection({
  onOpenCommandCenter,
  verdict = "",
  heroShieldRef,
  shieldVisible = true,
  contentVisible = true,
  isDark = true,
}) {
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);
  const globeY = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const globeScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);

  return (
    <section
      ref={heroRef}
      aria-labelledby="hero-title"
      className="cs-hero relative flex min-h-[calc(100vh-58px)] items-center overflow-hidden bg-background transition-colors duration-300"
    >
      <WebGLTerrainMesh verdict={verdict} isDark={isDark} />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ${
          isDark ? "opacity-100" : "opacity-35"
        }`}
        style={{
          background: isDark
            ? "radial-gradient(ellipse 60% 55% at 74% 48%, rgba(34,211,238,0.12), rgba(168,85,247,0.09) 45%, transparent 72%), radial-gradient(ellipse 80% 72% at 48% 50%, transparent 42%, rgba(8,9,10,0.88) 100%)"
            : "radial-gradient(ellipse 60% 55% at 74% 48%, rgba(2,132,199,0.16), rgba(124,58,237,0.12) 45%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className={`cs-hero-grid pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          isDark ? "opacity-25" : "opacity-[0.16]"
        }`}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-[1600px] grid-cols-1 items-center gap-10 px-6 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-14 xl:px-16">
        <motion.div
          style={{ y: textY, opacity: textOpacity }}
          initial={false}
          animate={
            contentVisible
              ? { opacity: 1, y: 0, filter: "blur(0px)" }
              : { opacity: 0, y: 20, filter: "blur(4px)" }
          }
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 text-center lg:text-left"
        >
          <p className="mb-6 font-mono text-xs text-muted">
            Two independent investigators. One verified verdict.
          </p>
          <h2
            id="hero-title"
            className="mx-auto max-w-2xl font-display text-[clamp(2.6rem,5vw,5.4rem)] font-medium leading-[0.98] tracking-[-0.035em] text-text lg:mx-0"
          >
            Security alerts,{" "}
            <span
              className={
                isDark
                  ? "bg-gradient-to-r from-[#A855F7] to-[#22D3EE] bg-clip-text text-transparent"
                  : "bg-gradient-to-r from-[#7C3AED] to-[#0284C7] bg-clip-text text-transparent"
              }
            >
              cross-examined.
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg font-sans text-base leading-relaxed text-muted lg:mx-0">
            One agent builds the case for an attack. Another looks for a normal explanation. Every cited log ID is checked against the original record before a verdict is shown.
          </p>
          <motion.button
            type="button"
            onClick={onOpenCommandCenter}
            whileHover={{ y: -2, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className={`group relative mt-9 inline-flex items-center gap-2.5 overflow-hidden rounded-full border px-7 py-3.5 font-display text-sm font-semibold tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
              isDark
                ? "border-cyan-300/60 bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500 text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.42),0_0_52px_rgba(168,85,247,0.28)] hover:shadow-[0_0_38px_rgba(34,211,238,0.68),0_0_72px_rgba(168,85,247,0.46)]"
                : "border-indigo-500/60 bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 text-white shadow-[0_10px_30px_rgba(79,70,229,0.36)] hover:shadow-[0_12px_36px_rgba(79,70,229,0.52)]"
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
            />
            <span className="relative z-10 opacity-100">Open investigation</span>
            <span
              aria-hidden="true"
              className="relative z-10 font-bold opacity-100 transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </motion.button>
        </motion.div>

        <motion.div
          style={{ y: globeY, scale: globeScale }}
          className="relative z-10 flex items-center justify-center lg:pr-4"
        >
          <CyberGlobeHero
            onOpenCommandCenter={onOpenCommandCenter}
            heroShieldRef={heroShieldRef}
            shieldVisible={shieldVisible}
            isDark={isDark}
          />
        </motion.div>
      </div>
    </section>
  );
}
