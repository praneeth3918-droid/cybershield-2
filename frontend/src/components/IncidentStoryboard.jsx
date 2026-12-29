import { useMemo, useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Play,
} from "lucide-react";

const KEY_SEVERITIES = new Set([
  "warning",
  "warn",
  "suspicious",
  "critical",
  "malicious",
  "error",
  "high",
  "medium",
]);

const CRITICAL_SEVERITIES = new Set(["critical", "malicious", "error"]);

/**
 * Stage 1 — Universal Normalizer
 * Converts any log entry (built-in or custom JSON upload) into a uniform safe shape.
 */
function normalizeLogs(rawLogs) {
  if (!Array.isArray(rawLogs)) return [];
  return rawLogs.map((log, index) => {
    const safe = log && typeof log === "object" ? log : {};
    return {
      id: String(safe.id || safe.log_id || `LOG-${index + 1}`),
      timestamp: String(safe.timestamp || safe.time || ""),
      actor: String(
        safe.source_ip || safe.ip || safe.src || safe.source || safe.user || "Unknown"
      ),
      action: String(
        safe.event || safe.action || safe.message || safe.msg || "Event"
      ),
      severity: String(safe.severity || safe.level || "info").toLowerCase(),
    };
  });
}

/**
 * Stage 2 — Burst Grouper & Noise Filter
 * Collapses consecutive repeated events with the same actor + action + severity
 * into a single chapter item with count badge, timestamp range, and underlying logIds[].
 */
function buildStoryChapters(normalizedLogs) {
  const chapters = [];

  for (const log of normalizedLogs) {
    const prev = chapters[chapters.length - 1];
    const isSameBurst =
      prev &&
      prev.actor === log.actor &&
      prev.action === log.action &&
      prev.severity === log.severity;

    if (isSameBurst) {
      prev.count += 1;
      prev.endTimestamp = log.timestamp || prev.endTimestamp;
      prev.logIds.push(log.id);
    } else {
      chapters.push({
        key: `${log.id}-${chapters.length}`,
        actor: log.actor,
        action: log.action,
        severity: log.severity,
        startTimestamp: log.timestamp,
        endTimestamp: log.timestamp,
        count: 1,
        logIds: [log.id],
      });
    }
  }

  const keyEvents = [];
  const routineEvents = [];

  for (const chapter of chapters) {
    if (KEY_SEVERITIES.has(chapter.severity)) {
      keyEvents.push(chapter);
    } else {
      routineEvents.push(chapter);
    }
  }

  const actorCounts = new Map();
  let criticalCount = 0;
  for (const log of normalizedLogs) {
    actorCounts.set(log.actor, (actorCounts.get(log.actor) || 0) + 1);
    if (CRITICAL_SEVERITIES.has(log.severity)) {
      criticalCount += 1;
    }
  }
  let topActor = "—";
  let maxCount = 0;
  for (const [actor, count] of actorCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      topActor = actor;
    }
  }

  return {
    keyEvents,
    routineEvents,
    stats: {
      totalRawLogs: normalizedLogs.length,
      keyEventCount: keyEvents.length,
      criticalCount,
      topActor,
    },
  };
}

function formatShortTime(iso) {
  if (!iso) return "—";
  const match = String(iso).match(/T(\d{2}:\d{2}:\d{2})/);
  return match ? `${match[1]}Z` : String(iso);
}

function getTimeRange(start, end) {
  const s = formatShortTime(start);
  const e = formatShortTime(end);
  return s === e || !end ? s : `${s} → ${e}`;
}

function getHeadline(action) {
  const trimmed = String(action || "Event").trim();
  return trimmed.length > 96 ? `${trimmed.slice(0, 93)}…` : trimmed;
}

function getSeverityVisuals(severity) {
  const sev = String(severity || "info").toLowerCase();
  if (CRITICAL_SEVERITIES.has(sev)) {
    return {
      dot: "bg-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.95)] ring-4 ring-rose-500/25",
      pill: "border-rose-500/40 bg-rose-500/15 text-rose-200",
      stripHover: "hover:border-rose-400/45",
      investigateBtn:
        "border-red-500/45 bg-red-950/60 text-red-200 hover:border-red-500/70 hover:bg-red-500/20 hover:text-red-100 hover:shadow-[0_0_20px_rgba(239,68,68,0.45)]",
    };
  }
  if (sev === "high") {
    return {
      dot: "bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.8)] ring-4 ring-orange-500/20",
      pill: "border-orange-500/40 bg-orange-500/15 text-orange-200",
      stripHover: "hover:border-orange-400/40",
      investigateBtn:
        "border-orange-500/45 bg-orange-950/60 text-orange-200 hover:border-orange-500/70 hover:bg-orange-500/20 hover:text-orange-100 hover:shadow-[0_0_20px_rgba(249,115,22,0.45)]",
    };
  }
  if (sev === "medium" || sev === "warning" || sev === "warn" || sev === "suspicious") {
    return {
      dot: "bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.75)] ring-4 ring-amber-500/15",
      pill: "border-amber-500/40 bg-amber-500/15 text-amber-200",
      stripHover: "hover:border-amber-400/40",
      investigateBtn:
        "border-amber-400/45 bg-amber-950/60 text-amber-200 hover:border-amber-400/70 hover:bg-amber-400/20 hover:text-amber-100 hover:shadow-[0_0_18px_rgba(251,191,36,0.4)]",
    };
  }
  return {
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)] ring-4 ring-emerald-500/15",
    pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
    stripHover: "hover:border-emerald-400/35",
    investigateBtn:
      "border-emerald-400/40 bg-emerald-950/60 text-emerald-200 hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-emerald-100 hover:shadow-[0_0_18px_rgba(16,185,129,0.3)]",
  };
}

export default function IncidentStoryboard({
  logs = [],
  highlightedLogId,
  onSelectLog,
  onInvestigate,
  isInvestigating,
}) {
  const [showRoutine, setShowRoutine] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());

  const { keyEvents, routineEvents, stats } = useMemo(() => {
    const normalized = normalizeLogs(logs);
    return buildStoryChapters(normalized);
  }, [logs]);

  if (!Array.isArray(logs) || logs.length === 0) {
    return (
      <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center backdrop-blur-xl">
        <Activity className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
        <p className="font-display text-sm font-medium text-zinc-400">
          No logs loaded for the storyboard.
        </p>
      </section>
    );
  }

  const visibleChapters = showRoutine
    ? [...keyEvents, ...routineEvents]
    : keyEvents.length > 0
      ? keyEvents
      : routineEvents;

  const hiddenRoutineCount =
    !showRoutine && keyEvents.length > 0 ? routineEvents.length : 0;

  function toggleExpand(key) {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  return (
    <section
      aria-label="Vertical incident flow storyboard"
      className="space-y-5 p-4 sm:p-5"
    >
      {/* Narrative Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <Activity className="h-4 w-4 text-cyan-300" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-white">
            Incident Storyboard
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 text-zinc-200">
            <span className="text-white">{stats.totalRawLogs}</span> raw logs
          </span>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-200">
            {stats.keyEventCount} key events
          </span>
          <span className="rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1 text-rose-200">
            {stats.criticalCount} critical pivots
          </span>
          <span className="max-w-[220px] truncate rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-cyan-200">
            Top: {stats.topActor}
          </span>
        </div>
      </div>

      {/* Vertical Spine Timeline */}
      <div className="relative flex flex-col gap-4 pl-8">
        <div
          aria-hidden="true"
          className="absolute bottom-2 left-3 top-2 w-px bg-gradient-to-b from-white/5 via-white/25 to-white/5"
        />

        {visibleChapters.map((chapter) => {
          const visuals = getSeverityVisuals(chapter.severity);
          const isGrouped = chapter.count > 1;
          const isExpanded = expandedKeys.has(chapter.key);
          const isHighlighted = chapter.logIds.includes(highlightedLogId);

          return (
            <div key={chapter.key} className="group relative">
              {/* Severity Dot on Vertical Spine */}
              <span
                aria-hidden="true"
                className={`absolute -left-[25px] top-5 h-2.5 w-2.5 rounded-full ${visuals.dot}`}
              />

              {/* Frosted Glass Timeline Strip */}
              <div
                onClick={() => {
                  if (isGrouped) {
                    toggleExpand(chapter.key);
                  } else {
                    onSelectLog(chapter.logIds[0]);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (isGrouped) {
                      toggleExpand(chapter.key);
                    } else {
                      onSelectLog(chapter.logIds[0]);
                    }
                  }
                }}
                className={`cursor-pointer rounded-xl border bg-white/[0.04] px-5 py-3.5 backdrop-blur-xl transition-all duration-200 ease-out ${
                  isHighlighted
                    ? "border-cyan-300/70 bg-cyan-300/[0.08] shadow-[0_0_20px_rgba(103,232,249,0.22)]"
                    : `border-white/10 ${visuals.stripHover}`
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-zinc-400">
                        {getTimeRange(
                          chapter.startTimestamp,
                          chapter.endTimestamp
                        )}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${visuals.pill}`}
                      >
                        {chapter.severity}
                      </span>
                      {isGrouped && (
                        <span className="rounded-full border border-cyan-300/35 bg-cyan-300/10 px-2 py-0.5 font-mono text-[10px] font-medium text-cyan-200">
                          ×{chapter.count}
                        </span>
                      )}
                      <span className="rounded-md border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                        {isGrouped
                          ? `${chapter.logIds[0]}..${chapter.logIds[chapter.logIds.length - 1]}`
                          : chapter.logIds[0]}
                      </span>
                      <span className="truncate font-mono text-[10px] text-zinc-500">
                        {chapter.actor}
                      </span>
                    </div>

                    <p className="font-display text-sm font-semibold leading-snug text-white sm:text-[15px]">
                      {getHeadline(chapter.action)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {onInvestigate && !isInvestigating && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onInvestigate();
                        }}
                        className={`pointer-events-none inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] opacity-0 backdrop-blur-md transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] active:translate-y-0 active:scale-[0.97] group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100 ${visuals.investigateBtn}`}
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Investigate</span>
                      </button>
                    )}

                    {isGrouped &&
                      (isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-zinc-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-zinc-400" />
                      ))}
                  </div>
                </div>

                {/* Expanded Underlying logIds[] for Grouped Bursts */}
                {isGrouped && isExpanded && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                    {chapter.logIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelectLog(id);
                        }}
                        className={`glass-btn rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                          highlightedLogId === id
                            ? "border-cyan-300 bg-cyan-300/20 text-cyan-100"
                            : "border-white/15 bg-black/50 text-zinc-200"
                        }`}
                      >
                        <span>{id}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Quiet Collapse Toggle for Routine Events */}
        {hiddenRoutineCount > 0 && (
          <button
            type="button"
            onClick={() => setShowRoutine(true)}
            className="w-fit rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 font-mono text-[11px] text-zinc-400 transition hover:border-white/25 hover:text-zinc-200"
          >
            + {hiddenRoutineCount} routine event
            {hiddenRoutineCount === 1 ? "" : "s"} hidden — Show all
          </button>
        )}

        {showRoutine && keyEvents.length > 0 && routineEvents.length > 0 && (
          <button
            type="button"
            onClick={() => setShowRoutine(false)}
            className="w-fit rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 font-mono text-[11px] text-zinc-400 transition hover:border-white/25 hover:text-zinc-200"
          >
            Hide routine events ({routineEvents.length})
          </button>
        )}
      </div>
    </section>
  );
}
