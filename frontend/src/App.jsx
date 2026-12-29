import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Scale,
  Terminal,
  Users,
} from "lucide-react";
import TopBar from "./components/TopBar.jsx";
import LogViewer from "./components/LogViewer.jsx";
import IncidentStoryboard from "./components/IncidentStoryboard.jsx";
import InvestigatorCard from "./components/InvestigatorCard.jsx";
import AuditorPanel from "./components/AuditorPanel.jsx";
import CustomLogsModal from "./components/CustomLogsModal.jsx";
import PipelineProgress from "./components/PipelineProgress.jsx";
import StatusFlashOverlay from "./components/StatusFlashOverlay.jsx";
import EvidenceConvergenceStage from "./components/EvidenceConvergenceStage.jsx";
import BinaryMatrixPreloader from "./components/BinaryMatrixPreloader.jsx";
const API_URL = import.meta.env.VITE_API_URL || "";

const CUSTOM_SCENARIO_ID = "custom-logs";

const TABS = [
  { id: "storyboard", label: "Storyboard", icon: Activity },
  { id: "investigators", label: "Investigators", icon: Users },
  { id: "verdict", label: "Verdict", icon: Scale },
  { id: "logs", label: "Raw Logs", icon: Terminal },
];

export default function App() {
  const [presetScenarios, setPresetScenarios] = useState([]);
  const [customScenario, setCustomScenario] = useState(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState("");
  const [activeTab, setActiveTab] = useState("storyboard");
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
  const [showPreloader, setShowPreloader] = useState(true);
  const [error, setError] = useState("");
  const stepTimersRef = useRef([]);
  const flashTimersRef = useRef([]);
  const weighTimerRef = useRef(null);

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
    return () => {
      isMounted = false;
      clearStepTimers();
      clearFlashTimers();
      clearWeighTimer();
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
    setActiveTab("investigators");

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

  const isInvestigating = pipelinePhase === "running";
  const isBusy = isInvestigating || pipelinePhase === "weighing";
  const showPipelineBanner = isInvestigating || Boolean(failedStep);
  const logCount = selectedScenario?.logs?.length ?? 0;

  return (
    <div className="min-h-screen bg-black text-white">
      <TopBar
        scenarios={allScenarios}
        selectedScenarioId={selectedScenarioId}
        onSelectScenario={handleSelectScenario}
        onOpenCustomLogs={() => setIsCustomModalOpen(true)}
        isCustomActive={selectedScenarioId === CUSTOM_SCENARIO_ID}
        onInvestigate={handleInvestigate}
        onInvestigateScenario={runInvestigationForScenario}
        isInvestigating={isInvestigating}
        investigation={investigation}
        disabled={isLoading || isBusy}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Floating Glass Tab Bar */}
        <div className="flex justify-center">
          <nav
            role="tablist"
            aria-label="Investigation views"
            className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1.5 shadow-xl backdrop-blur-xl"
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
                  onClick={() => setActiveTab(tab.id)}
                  className={`glass-btn inline-flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-semibold tracking-tight sm:text-sm ${
                    isActive
                      ? "border-white/30 bg-white text-black shadow-lg shadow-white/10"
                      : "border-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === "logs" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                        isActive
                          ? "bg-black/10 text-black"
                          : "bg-white/10 text-zinc-300"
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
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 backdrop-blur-xl">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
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

        {/* Active Tab View (Single-View Layout) */}
        {activeTab === "storyboard" && (
          <div
            key="tab-storyboard"
            className="cs-tab-enter rounded-2xl border border-white/10 bg-white/[0.04] p-2 backdrop-blur-xl"
          >
            <IncidentStoryboard
              logs={selectedScenario?.logs ?? []}
              investigation={investigation}
              highlightedLogId={highlightedLogId}
              onInvestigate={handleInvestigate}
              isInvestigating={isInvestigating}
            />
          </div>
        )}

        {activeTab === "investigators" && (
          <div
            key="tab-investigators"
            className="cs-tab-enter grid gap-5 lg:grid-cols-2"
          >
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl">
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
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl">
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
            </div>
          </div>
        )}

        {activeTab === "verdict" && (
          <div key="tab-verdict" className="space-y-5">
            <AuditorPanel investigation={investigation} />

            {investigation && (
              <section className="cs-tab-enter rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-white">
                    Threat vs. Counter Findings
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("investigators")}
                    className="glass-btn rounded-full border border-white/15 bg-black/40 px-3.5 py-1 font-display text-xs font-semibold text-zinc-200"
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
                      border: "border-rose-500/25 bg-rose-500/[0.04]",
                      tag: "text-rose-300",
                    },
                    {
                      label: "Counter Investigator",
                      stance: investigation.counterInvestigator?.stance || "Counter hypothesis",
                      data: investigation.counterInvestigator,
                      border: "border-emerald-500/25 bg-emerald-500/[0.04]",
                      tag: "text-emerald-300",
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
                            <p className="mt-0.5 text-[10px] text-zinc-400">
                              {side.stance}
                            </p>
                          </div>
                          <span className="rounded-full border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                            {side.data?.confidence || "Low"} Conf.
                          </span>
                        </div>
                        <p className="text-sm font-medium leading-snug text-white">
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
                                className="rounded-md border border-white/15 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-zinc-200 transition hover:border-cyan-300/60 hover:text-cyan-200"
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
          </div>
        )}

        {activeTab === "logs" && (
          <div
            key="tab-logs"
            className="cs-tab-enter overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl"
          >
            <LogViewer
              scenario={selectedScenario}
              highlightedLogId={highlightedLogId}
              onSelectLog={handleFocusLog}
              onInvestigate={handleInvestigate}
              isInvestigating={isInvestigating}
            />
          </div>
        )}
      </main>

      <CustomLogsModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onLoadLogs={handleLoadCustomLogs}
      />

      <StatusFlashOverlay status={flashStatus} isFading={isFlashFading} />

      {pipelinePhase === "weighing" && investigation && (
        <EvidenceConvergenceStage investigation={investigation} />
      )}

      {showPreloader && (
        <BinaryMatrixPreloader onDone={() => setShowPreloader(false)} />
      )}
    </div>
  );
}
