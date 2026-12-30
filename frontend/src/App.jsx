import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Lenis from "lenis";
import {
  Activity,
  AlertCircle,
  Scale,
  Terminal,
  Users,
} from "lucide-react";
import TopBar from "./components/TopBar.jsx";
import HeroSection from "./components/HeroSection.jsx";
import AtmosphericBackdrop from "./components/AtmosphericBackdrop.jsx";
import SpotlightCard from "./components/SpotlightCard.jsx";
import ShieldLoader from "./components/ShieldLoader.jsx";
import CyberGlobeHero from "./components/CyberGlobeHero.jsx";
import { useTheme } from "./context/ThemeContext.jsx";
import LogViewer from "./components/LogViewer.jsx";
import IncidentStoryboard from "./components/IncidentStoryboard.jsx";
import InvestigatorCard from "./components/InvestigatorCard.jsx";
import AuditorPanel from "./components/AuditorPanel.jsx";
import CustomLogsModal from "./components/CustomLogsModal.jsx";
import PipelineProgress from "./components/PipelineProgress.jsx";
import StatusFlashOverlay from "./components/StatusFlashOverlay.jsx";
import EvidenceConvergenceStage from "./components/EvidenceConvergenceStage.jsx";
import InvestigationAtmosphereOverlay from "./components/InvestigationAtmosphereOverlay.jsx";
const API_URL = import.meta.env.VITE_API_URL || "";

const CUSTOM_SCENARIO_ID = "custom-logs";

const TABS = [
  { id: "storyboard", label: "Storyboard", icon: Activity },
  { id: "investigators", label: "Investigators", icon: Users },
  { id: "verdict", label: "Verdict", icon: Scale },
  { id: "logs", label: "Raw Logs", icon: Terminal },
];

export default function App() {
  const { isDark } = useTheme();
  const [presetScenarios, setPresetScenarios] = useState([]);
  const [customScenario, setCustomScenario] = useState(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState("");
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        return false;
      }
      if (window.location.hash.replace(/^#\/?/, "").length > 0) {
        return false;
      }
      return window.sessionStorage.getItem("cs-intro-seen") !== "1";
    } catch {
      return false;
    }
  });
  const [heroDocked, setHeroDocked] = useState(!showIntro);
  const heroShieldRef = useRef(null);
  const [pageView, setPageView] = useState(() => {
    if (typeof window !== "undefined") {
      const h = window.location.hash.replace(/^#\/?/, "");
      if (["dashboard", "storyboard", "investigators", "verdict", "logs"].includes(h)) {
        return "dashboard";
      }
    }
    return "landing";
  });
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const h = window.location.hash.replace(/^#\/?/, "");
      if (["storyboard", "investigators", "verdict", "logs"].includes(h)) {
        return h;
      }
    }
    return "storyboard";
  });
  const [highlightedLogId, setHighlightedLogId] = useState(null);
  const [investigation, setInvestigation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pipelinePhase, setPipelinePhase] = useState("idle");
  const [pipelineStep, setPipelineStep] = useState(0);
  const [failedStep, setFailedStep] = useState(null);
  const [pipelineErrorBadge, setPipelineErrorBadge] = useState("");
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [flashStatus, setFlashStatus] = useState(null);
  const [isFlashFading, setIsFlashFading] = useState(false);
  const [error, setError] = useState("");
  const stepTimersRef = useRef([]);
  const flashTimersRef = useRef([]);
  const weighTimerRef = useRef(null);
  const dashboardRef = useRef(null);

  function clearWeighTimer() {
    if (weighTimerRef.current !== null) {
      window.clearTimeout(weighTimerRef.current);
      weighTimerRef.current = null;
    }
  }

  function clearStepTimers() {
    stepTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    stepTimersRef.current = [];
  }

  function clearFlashTimers() {
    flashTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    flashTimersRef.current = [];
    setFlashStatus(null);
    setIsFlashFading(false);
  }

  function triggerStatusFlash(nextStatus) {
    clearFlashTimers();
    setFlashStatus(nextStatus);
    setIsFlashFading(false);

    const fadeTimer = window.setTimeout(() => setIsFlashFading(true), 1600);
    const hideTimer = window.setTimeout(() => {
      setFlashStatus(null);
      setIsFlashFading(false);
    }, 2000);
    flashTimersRef.current = [fadeTimer, hideTimer];
  }

  useEffect(() => {
    let isMounted = true;

    async function fetchScenarios() {
      try {
        setIsLoading(true);
        setError("");
        const response = await fetch(`${API_URL}/api/scenarios`)
        if (!response.ok) {
          throw new Error(`Backend returned HTTP ${response.status}`);
        }
        const data = await response.json();
        if (!isMounted) return;
        const list = Array.isArray(data.scenarios) ? data.scenarios : [];
        setPresetScenarios(list);
        if (list.length > 0) {
          setSelectedScenarioId(list[0].id);
        }
      } catch (err) {
        if (!isMounted) return;
        setError(
          `Unable to load scenarios from backend (/api/scenarios). Ensure the Express server is running on port 3001. (${err.message})`
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchScenarios();

    // Silky cinematic smooth scrolling via Lenis (disabled for reduced motion)
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let lenisInstance = null;
    let lenisRaf = null;

    if (!prefersReduced) {
      lenisInstance = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      const raf = (time) => {
        lenisInstance.raf(time);
        lenisRaf = window.requestAnimationFrame(raf);
      };
      lenisRaf = window.requestAnimationFrame(raf);
    }

    // Sync browser Back/Forward with hash routing between Landing page and Command Center
    const handleHashChange = () => {
      const h = window.location.hash.replace(/^#\/?/, "");
      if (["storyboard", "investigators", "verdict", "logs"].includes(h)) {
        setPageView("dashboard");
        setActiveTab(h);
      } else if (h === "dashboard") {
        setPageView("dashboard");
      } else {
        setPageView("landing");
      }
    };
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      isMounted = false;
      window.removeEventListener("hashchange", handleHashChange);
      clearStepTimers();
      clearFlashTimers();
      clearWeighTimer();
      if (lenisRaf !== null) window.cancelAnimationFrame(lenisRaf);
      lenisInstance?.destroy();
    };
  }, []);

  const allScenarios = customScenario
    ? [...presetScenarios, customScenario]
    : presetScenarios;

  const selectedScenario =
    allScenarios.find((s) => s.id === selectedScenarioId) ?? null;

  function handleSelectScenario(nextId) {
    clearStepTimers();
    clearFlashTimers();
    clearWeighTimer();
    setPipelinePhase("idle");
    setSelectedScenarioId(nextId);
    setHighlightedLogId(null);
    setInvestigation(null);
    setPipelineStep(0);
    setFailedStep(null);
    setPipelineErrorBadge("");
    setError("");
  }

  function handleFocusLog(logId) {
    if (!logId) {
      setHighlightedLogId(null);
      return;
    }
    setHighlightedLogId(logId);
    setActiveTab("logs");
  }

  function handleLoadCustomLogs({ logs, label }) {
    clearStepTimers();
    clearFlashTimers();
    clearWeighTimer();
    setPipelinePhase("idle");
    const nextCustom = {
      id: CUSTOM_SCENARIO_ID,
      label,
      name: label,
      summary: `User-supplied JSON batch (${logs.length} event${logs.length === 1 ? "" : "s"}). Ready to run through the isolated dual-agent and validator pipeline.`,
      logs,
    };
    setCustomScenario(nextCustom);
    setSelectedScenarioId(CUSTOM_SCENARIO_ID);
    setHighlightedLogId(null);
    setInvestigation(null);
    setPipelineStep(0);
    setFailedStep(null);
    setPipelineErrorBadge("");
    setError("");
    setActiveTab("storyboard");
  }

  async function runInvestigationForScenario(targetScenario) {
    if (!targetScenario) return;
    clearStepTimers();
    clearFlashTimers();
    clearWeighTimer();
    setPipelinePhase("running");
    let currentStep = 1;

    setSelectedScenarioId(targetScenario.id);
    setHighlightedLogId(null);
    setPageView("dashboard");
    setActiveTab("investigators");
    window.history.replaceState(null, "", "#/investigators");

    try {
      setInvestigation(null);
      setError("");
      setFailedStep(null);
      setPipelineErrorBadge("");
      setPipelineStep(1);

      const t1 = window.setTimeout(() => {
        currentStep = 2;
        setPipelineStep(2);
      }, 850);
      const t2 = window.setTimeout(() => {
        currentStep = 3;
        setPipelineStep(3);
      }, 1700);
      stepTimersRef.current = [t1, t2];

      const payload =
        targetScenario.id === CUSTOM_SCENARIO_ID
          ? { customLogs: targetScenario.logs }
          : { scenarioId: targetScenario.id };

      const fetchPromise = fetch(`${API_URL}/api/investigate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const minDisplayDelay = new Promise((resolve) =>
        window.setTimeout(resolve, 2550)
      );

      const [response] = await Promise.all([fetchPromise, minDisplayDelay]);

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        const msg =
          errBody.error ||
          `Investigation request failed (HTTP ${response.status})`;
        const err = new Error(msg);
        err.status = response.status;
        throw err;
      }

      const data = await response.json();
      clearStepTimers();
      setPipelineStep(4);
      setInvestigation(data);
      setPipelinePhase("weighing");
      weighTimerRef.current = window.setTimeout(() => {
        weighTimerRef.current = null;
        setPipelinePhase("verdict");
        setActiveTab("verdict");
      }, 2400);
    } catch (err) {
      clearStepTimers();
      clearWeighTimer();
      setPipelinePhase("verdict");
      const msg = String(err.message || "");
      let stepToFail = currentStep || 1;
      let badge = "API ERROR";

      if (
        err.name === "TypeError" ||
        /failed to fetch|network|econnrefused/i.test(msg)
      ) {
        stepToFail = Math.max(2, currentStep);
        badge = "BACKEND OFFLINE";
      } else if (err.status === 400) {
        stepToFail = 1;
        badge = "INVALID INPUT";
      } else if (/evidence auditor/i.test(msg)) {
        stepToFail = 3;
        badge = "API ERROR";
      } else if (/citation|validator/i.test(msg)) {
        stepToFail = 2;
        badge = "INVALID CITATION";
      } else if (/investigator/i.test(msg)) {
        stepToFail = 1;
        badge = "API ERROR";
      }

      setFailedStep(stepToFail);
      setPipelineErrorBadge(badge);
      setPipelineStep(stepToFail);
      setError(`Investigation failed: ${msg}`);
      triggerStatusFlash("danger");
    }
  }

  function handleInvestigate() {
    return runInvestigationForScenario(selectedScenario);
  }

  function handleOpenCommandCenter() {
    setPageView("dashboard");
    setActiveTab("storyboard");
    window.history.pushState(null, "", "#/storyboard");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function handleGoHome() {
    setPageView("landing");
    window.history.pushState(null, "", "#/");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function handleReplayIntro() {
    try {
      window.sessionStorage.removeItem("cs-intro-seen");
    } catch {
      // ignore
    }
    setPageView("landing");
    window.history.replaceState(null, "", "#/");
    setHeroDocked(false);
    setShowIntro(true);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function handleSwitchTab(tabId) {
    setActiveTab(tabId);
    window.history.replaceState(null, "", `#/${tabId}`);
  }

  const isInvestigating = pipelinePhase === "running";
  const isBusy = isInvestigating || pipelinePhase === "weighing";
  const showPipelineBanner = isInvestigating || Boolean(failedStep);
  const logCount = selectedScenario?.logs?.length ?? 0;

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-screen bg-background text-text">
      <AtmosphericBackdrop
        verdict={investigation?.evidenceAuditor?.verdict}
        hasFault={Boolean(failedStep)}
        isDark={isDark}
      />

      {/* Persistent revolving Earth + orbiting Shield drifting behind all dashboard tabs */}
      {pageView === "dashboard" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden opacity-[0.62] transition-opacity duration-500 dark:opacity-[0.64]"
        >
          <CyberGlobeHero backgroundMode isDark={isDark} />
        </div>
      )}

      <div className="relative z-10">
      <TopBar
        scenarios={allScenarios}
        selectedScenarioId={selectedScenarioId}
        onSelectScenario={handleSelectScenario}
        onOpenCustomLogs={() => setIsCustomModalOpen(true)}
        isCustomActive={selectedScenarioId === CUSTOM_SCENARIO_ID}
        onInvestigate={handleInvestigate}
        onInvestigateScenario={runInvestigationForScenario}
        onGoHome={handleGoHome}
        onReplayIntro={handleReplayIntro}
        showControls={pageView === "dashboard"}
        isInvestigating={isInvestigating}
        investigation={investigation}
        disabled={isLoading || isBusy}
      />

      <AnimatePresence mode="wait">
      {pageView === "landing" ? (
        <motion.div
          key="page-landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroSection
            onOpenCommandCenter={handleOpenCommandCenter}
            verdict={investigation?.evidenceAuditor?.verdict}
            heroShieldRef={heroShieldRef}
            shieldVisible={!showIntro}
            contentVisible={heroDocked}
            isDark={isDark}
          />
        </motion.div>
      ) : (
      <motion.main
        key="page-dashboard"
        id="command-center"
        ref={dashboardRef}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex min-h-[calc(100vh-58px)] w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6"
      >
        {/* Floating Glass Tab Bar with shared-layout spring pill */}
        <div className="flex justify-center">
          <nav
            role="tablist"
            aria-label="Investigation views"
            className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-slate-300/75 bg-white/45 p-1.5 shadow-[0_8px_32px_rgba(109,40,217,0.10)] backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)] dark:backdrop-blur-xl"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-xs font-semibold tracking-tight transition-colors sm:text-sm ${
                    isActive
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="cs-active-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-violet-300/80 bg-white/85 shadow-[0_0_14px_rgba(124,58,237,0.18)] backdrop-blur-md transition-all duration-300 dark:border-violet-400/40 dark:bg-white/15 dark:shadow-[0_0_16px_rgba(168,85,247,0.25)] dark:backdrop-blur-md"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                  {tab.id === "logs" && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                        isActive
                          ? "bg-slate-200/90 text-slate-900 dark:bg-white/20 dark:text-white"
                          : "bg-white/60 text-slate-700 dark:bg-white/10 dark:text-zinc-300"
                      }`}
                    >
                      {logCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {error && !showPipelineBanner && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 backdrop-blur-xl dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {showPipelineBanner && (
          <PipelineProgress
            activeStep={pipelineStep}
            isRunning={isInvestigating}
            failedStep={failedStep}
            errorBadge={pipelineErrorBadge}
            onRetry={handleInvestigate}
          />
        )}

        {/* Active Tab View (Smooth AnimatePresence Transitions, razor-sharp flat text) */}
        <AnimatePresence mode="wait">
        {activeTab === "storyboard" && (
          <motion.div
            key="tab-storyboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border-2 border-violet-300/80 border-t-violet-500 bg-white/65 p-2 shadow-[0_0_24px_rgba(124,58,237,0.12)] backdrop-blur-xl transition-all duration-300 dark:border-violet-400/35 dark:border-t-violet-400 dark:bg-[#0D0E12]/65 dark:shadow-[0_0_28px_rgba(168,85,247,0.16)] dark:backdrop-blur-xl"
          >
            <IncidentStoryboard
              logs={selectedScenario?.logs ?? []}
              investigation={investigation}
              highlightedLogId={highlightedLogId}
              onJumpToLog={handleFocusLog}
              onInvestigate={handleInvestigate}
              isInvestigating={isInvestigating}
            />
          </motion.div>
        )}

        {activeTab === "investigators" && (
          <motion.div
            key="tab-investigators"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-5 lg:grid-cols-2"
          >
            <SpotlightCard
              spotlightColor="rgba(244, 63, 94, 0.14)"
              className="rounded-2xl"
            >
              <InvestigatorCard
                title="Threat Investigator"
                variant="threat"
                result={investigation?.threatInvestigator ?? null}
                validation={investigation?.citationValidation?.threat ?? null}
                isAnalyzing={isInvestigating && pipelineStep === 1}
                isComplete={Boolean(investigation?.threatInvestigator)}
                highlightedLogId={highlightedLogId}
                onSelectLog={handleFocusLog}
              />
            </SpotlightCard>
            <SpotlightCard
              spotlightColor="rgba(16, 185, 129, 0.14)"
              className="rounded-2xl"
            >
              <InvestigatorCard
                title="Counter Investigator"
                variant="counter"
                result={investigation?.counterInvestigator ?? null}
                validation={investigation?.citationValidation?.counter ?? null}
                isAnalyzing={isInvestigating && pipelineStep === 1}
                isComplete={Boolean(investigation?.counterInvestigator)}
                highlightedLogId={highlightedLogId}
                onSelectLog={handleFocusLog}
              />
            </SpotlightCard>
          </motion.div>
        )}

        {activeTab === "verdict" && (
          <motion.div
            key="tab-verdict"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            <SpotlightCard
              spotlightColor={
                String(investigation?.evidenceAuditor?.verdict || "").toLowerCase().includes("malicious")
                  ? "rgba(239, 68, 68, 0.14)"
                  : String(investigation?.evidenceAuditor?.verdict || "").toLowerCase().includes("benign")
                    ? "rgba(16, 185, 129, 0.14)"
                    : "rgba(245, 158, 11, 0.12)"
              }
              className="rounded-2xl"
            >
              <AuditorPanel investigation={investigation} />
            </SpotlightCard>

            {investigation && (
              <section className="cs-tab-enter rounded-2xl border border-slate-300/80 bg-white/65 p-5 shadow-md shadow-slate-900/5 backdrop-blur-xl transition-all duration-300 dark:border-white/10 dark:bg-[#0D0E12]/65 dark:shadow-none dark:backdrop-blur-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Threat vs. Counter Findings
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("investigators")}
                    className="rounded-full border border-slate-200 bg-slate-100 px-3.5 py-1 font-display text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-200 hover:text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-zinc-200 dark:hover:border-white/30 dark:hover:text-white"
                  >
                    <span>Open Full Investigators View</span>
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    {
                      label: "Threat Investigator",
                      stance: investigation.threatInvestigator?.stance || "Threat hypothesis",
                      data: investigation.threatInvestigator,
                      border:
                        "border-rose-200 bg-rose-50/70 dark:border-rose-500/25 dark:bg-rose-500/[0.04]",
                      tag: "text-rose-700 dark:text-rose-300",
                    },
                    {
                      label: "Counter Investigator",
                      stance: investigation.counterInvestigator?.stance || "Counter hypothesis",
                      data: investigation.counterInvestigator,
                      border:
                        "border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/[0.04]",
                      tag: "text-emerald-700 dark:text-emerald-300",
                    },
                  ].map((side) => {
                    const firstClaim = side.data?.claims?.[0];
                    const citedIds = Array.from(
                      new Set([
                        ...(firstClaim?.cited_log_ids ?? []),
                        ...(firstClaim?.citedLogs ?? []),
                        ...(firstClaim?.relatedLogIds ?? []),
                      ])
                    );
                    return (
                      <div
                        key={side.label}
                        className={`rounded-xl border p-4 ${side.border}`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div>
                            <span
                              className={`font-display text-xs font-semibold uppercase tracking-wider ${side.tag}`}
                            >
                              {side.label}
                            </span>
                            <p className="mt-0.5 text-[10px] text-slate-600 dark:text-zinc-400">
                              {side.stance}
                            </p>
                          </div>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:border-white/10 dark:bg-black/40 dark:text-zinc-300">
                            {side.data?.confidence || "Low"} Conf.
                          </span>
                        </div>
                        <p className="text-sm font-medium leading-snug text-slate-900 dark:text-white">
                          {firstClaim?.statement ||
                            side.data?.headline ||
                            side.data?.summary ||
                            "No finding returned."}
                        </p>
                        {citedIds.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {citedIds.map((id) => (
                              <button
                                key={id}
                                type="button"
                                onClick={() => handleFocusLog(id)}
                                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-white/15 dark:bg-black/50 dark:text-zinc-200 dark:hover:border-cyan-300/60 dark:hover:text-cyan-200"
                              >
                                {id}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </motion.div>
        )}

        {activeTab === "logs" && (
          <motion.div
            key="tab-logs"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl"
          >
            <LogViewer
              scenario={selectedScenario}
              highlightedLogId={highlightedLogId}
              onSelectLog={handleFocusLog}
              onInvestigate={handleInvestigate}
              isInvestigating={isInvestigating}
            />
          </motion.div>
        )}
        </AnimatePresence>
      </motion.main>
      )}
      </AnimatePresence>

      <CustomLogsModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onLoadLogs={handleLoadCustomLogs}
      />

      <StatusFlashOverlay status={flashStatus} isFading={isFlashFading} />

      <InvestigationAtmosphereOverlay
        isRunning={isInvestigating}
        activeStep={pipelineStep}
        hasFault={Boolean(failedStep)}
      />

      {pipelinePhase === "weighing" && investigation && (
        <EvidenceConvergenceStage investigation={investigation} />
      )}

      {showIntro && (
        <ShieldLoader
          targetRef={heroShieldRef}
          isDark={isDark}
          onDockStart={() => setHeroDocked(true)}
          onComplete={() => {
            setHeroDocked(true);
            setShowIntro(false);
          }}
        />
      )}
      </div>
    </div>
    </MotionConfig>
  );
}
