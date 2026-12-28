import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Terminal,
  X,
} from "lucide-react";
import TopBar from "./components/TopBar.jsx";
import LogViewer from "./components/LogViewer.jsx";
import IncidentStoryboard from "./components/IncidentStoryboard.jsx";
import InvestigatorCard from "./components/InvestigatorCard.jsx";
import AuditorPanel from "./components/AuditorPanel.jsx";
import CustomLogsModal from "./components/CustomLogsModal.jsx";
import PipelineProgress from "./components/PipelineProgress.jsx";
import StatusFlashOverlay from "./components/StatusFlashOverlay.jsx";

const CUSTOM_SCENARIO_ID = "custom-logs";

export default function App() {
  const [presetScenarios, setPresetScenarios] = useState([]);
  const [customScenario, setCustomScenario] = useState(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState("");
  const [highlightedLogId, setHighlightedLogId] = useState(null);
  const [isLogsDrawerOpen, setIsLogsDrawerOpen] = useState(false);
  const [investigation, setInvestigation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
  const [failedStep, setFailedStep] = useState(null);
  const [pipelineErrorBadge, setPipelineErrorBadge] = useState("");
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [flashStatus, setFlashStatus] = useState(null); // null | "success" | "danger"
  const [isFlashFading, setIsFlashFading] = useState(false);
  const [error, setError] = useState("");
  const stepTimersRef = useRef([]);
  const flashTimersRef = useRef([]);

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
        const response = await fetch("/api/scenarios");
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
    setIsLogsDrawerOpen(true);
  }

  function handleLoadCustomLogs({ logs, label }) {
    clearStepTimers();
    clearFlashTimers();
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
  }

  async function runInvestigationForScenario(targetScenario) {
    if (!targetScenario) return;
    clearStepTimers();
    clearFlashTimers();
    let currentStep = 1;

    setSelectedScenarioId(targetScenario.id);
    setHighlightedLogId(null);

    try {
      setIsInvestigating(true);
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

      const fetchPromise = fetch("/api/investigate", {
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
      triggerStatusFlash("success");
    } catch (err) {
      clearStepTimers();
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
    } finally {
      setIsInvestigating(false);
    }
  }

  function handleInvestigate() {
    return runInvestigationForScenario(selectedScenario);
  }

  const showPipelineBanner = isInvestigating || Boolean(failedStep);
  const logCount = selectedScenario?.logs?.length ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-black text-white xl:h-screen xl:overflow-hidden">
      {/* Top Bar (~56px) */}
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
        disabled={isLoading}
      />

      {/* Main Command Center Workspace (locked 100vh on desktop 1280px+) */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 px-4 py-3 sm:px-6 xl:min-h-0 xl:overflow-hidden">
        {error && !showPipelineBanner && (
          <div className="flex shrink-0 items-center gap-2 rounded-sm border border-rose-500/50 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span className="truncate">{error}</span>
          </div>
        )}

        {/* Upper Strip (~110px): Horizontal Incident Flow Storyboard */}
        <IncidentStoryboard
          logs={selectedScenario?.logs ?? []}
          highlightedLogId={highlightedLogId}
          onSelectLog={handleFocusLog}
          onInvestigate={handleInvestigate}
          isInvestigating={isInvestigating}
        />

        {/* Live 3-Step Pipeline Execution (shown while running or on fault) */}
        {showPipelineBanner && (
          <div className="shrink-0">
            <PipelineProgress
              activeStep={pipelineStep}
              isRunning={isInvestigating}
              failedStep={failedStep}
              errorBadge={pipelineErrorBadge}
              onRetry={handleInvestigate}
            />
          </div>
        )}

        {/* Main 3-Column Grid (35% / 35% / 30%) */}
        <div className="grid flex-1 gap-3 md:grid-cols-2 xl:min-h-0 xl:grid-cols-[35fr_35fr_30fr]">
          <InvestigatorCard
            title="Threat Investigator"
            variant="threat"
            result={investigation?.threatInvestigator ?? null}
            validation={investigation?.citationValidation?.threat ?? null}
            highlightedLogId={highlightedLogId}
            onSelectLog={handleFocusLog}
          />
          <InvestigatorCard
            title="Counter Investigator"
            variant="counter"
            result={investigation?.counterInvestigator ?? null}
            validation={investigation?.citationValidation?.counter ?? null}
            highlightedLogId={highlightedLogId}
            onSelectLog={handleFocusLog}
          />
          <div className="md:col-span-2 xl:col-span-1 xl:min-h-0">
            <AuditorPanel investigation={investigation} />
          </div>
        </div>
      </main>

      {/* Collapsible Bottom Drawer for Raw Security Logs (default collapsed) */}
      <footer className="relative z-20 shrink-0 border-t border-[#262626] bg-[#050505]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setIsLogsDrawerOpen((prev) => !prev)}
            aria-expanded={isLogsDrawerOpen}
            className="flex h-10 flex-1 items-center gap-2.5 text-left transition hover:text-cyan-200"
          >
            <Terminal className="h-3.5 w-3.5 text-cyan-300" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-200">
              Raw Logs ({logCount})
            </span>
            {isLogsDrawerOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
            )}
            <span className="hidden text-[10px] uppercase tracking-[0.14em] text-zinc-500 sm:inline">
              {isLogsDrawerOpen ? "Click to collapse" : "Click to expand table"}
            </span>
          </button>

          {highlightedLogId && (
            <button
              type="button"
              onClick={() => handleFocusLog(null)}
              className="inline-flex items-center gap-1 rounded-sm border border-cyan-300/60 bg-cyan-300/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-300/25"
            >
              <Crosshair className="h-3 w-3" />
              Selected: {highlightedLogId}
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div
          className={`overflow-hidden border-t border-[#262626] transition-[height,opacity] duration-300 ease-out ${
            isLogsDrawerOpen
              ? "h-[260px] opacity-100"
              : "h-0 border-t-0 opacity-0"
          }`}
        >
          <div className="mx-auto h-full max-w-[1600px]">
            <LogViewer
              scenario={selectedScenario}
              highlightedLogId={highlightedLogId}
              onSelectLog={handleFocusLog}
              onInvestigate={handleInvestigate}
              isInvestigating={isInvestigating}
              inDrawer
            />
          </div>
        </div>
      </footer>

      <CustomLogsModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onLoadLogs={handleLoadCustomLogs}
      />

      <StatusFlashOverlay status={flashStatus} isFading={isFlashFading} />
    </div>
  );
}
