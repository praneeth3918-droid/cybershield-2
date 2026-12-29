import { useMemo, useState } from "react";
import {
  Activity,
  ChevronDown,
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
        "border-red-500/45 bg-red-950/60 text-red-200 hover:border-red-500/70 hover:bg-red-500/20 hover:text-red-100 hover:shadow-[0_0_20px_rgba(239,68,68,0.45)] transition-all duration-200 ease-out",
    };
  }
  if (sev === "high") {
    return {
      dot: "bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.8)] ring-4 ring-orange-500/20",
      pill: "border-orange-500/40 bg-orange-500/15 text-orange-200",
      stripHover: "hover:border-orange-400/40",
      investigateBtn:
        "border-orange-500/45 bg-orange-950/60 text-orange-200 hover:border-orange-500/70 hover:bg-orange-500/20 hover:text-orange-100 hover:shadow-[0_0_20px_rgba(249,115,22,0.45)] transition-all duration-200 ease-out",
    };
  }
  if (sev === "medium" || sev === "warning" || sev === "warn" || sev === "suspicious") {
    return {
      dot: "bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.75)] ring-4 ring-amber-500/15",
      pill: "border-amber-500/40 bg-amber-500/15 text-amber-200",
      stripHover: "hover:border-amber-400/40",
      investigateBtn:
        "border-amber-400/45 bg-amber-950/60 text-amber-200 hover:border-amber-400/70 hover:bg-amber-400/20 hover:text-amber-100 hover:shadow-[0_0_18px_rgba(251,191,36,0.4)] transition-all duration-200 ease-out",
    };
  }
  return {
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)] ring-4 ring-emerald-500/15",
    pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
    stripHover: "hover:border-emerald-400/35",
    investigateBtn:
      "border-emerald-400/40 bg-emerald-950/60 text-emerald-200 hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-emerald-100 hover:shadow-[0_0_18px_rgba(16,185,129,0.3)] transition-all duration-200 ease-out",
  };
}

function getLogIds(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((id) => String(id).trim().toUpperCase())
    .filter(Boolean);
}

function getClaimLogIds(claim) {
  return [
    ...getLogIds(claim?.cited_log_ids),
    ...getLogIds(claim?.citedLogs),
    ...getLogIds(claim?.relatedLogIds),
    ...getLogIds(claim?.related_log_ids),
  ];
}

function getClaimText(claim) {
  return claim?.statement || claim?.summary || claim?.reason || "";
}

function getFindingForLog(report, logId) {
  const claims = Array.isArray(report?.claims) ? report.claims : [];
  const matchingClaims = claims.filter((claim) =>
    getClaimLogIds(claim).includes(logId)
  );
  const reportIds = [
    ...getLogIds(report?.cited_log_ids),
    ...getLogIds(report?.citedLogs),
    ...getLogIds(report?.relatedLogIds),
    ...getLogIds(report?.related_log_ids),
  ];
  const reportMatchesLog = reportIds.includes(logId);
  const statements = matchingClaims.map(getClaimText).filter(Boolean);
  if (statements.length === 0 && reportMatchesLog) {
    statements.push(report?.headline || report?.summary || "");
  }
  const relatedLogIds = Array.from(
    new Set([
      ...matchingClaims.flatMap(getClaimLogIds),
      ...(reportMatchesLog ? reportIds : []),
    ])
  ).filter((id) => id !== logId);

  return {
    statements: statements.filter(Boolean),
    relatedLogIds,
  };
}

function EvidenceTrail({
  log,
  threatFinding,
  counterFinding,
  auditor,
  validation,
  hasInvestigation,
}) {
  const logId = String(log?.id || log?.log_id || "").trim().toUpperCase();
  const timestamp = String(log?.timestamp || log?.time || "Timestamp unavailable");
  const source = String(
    log?.source || log?.src || log?.source_ip || log?.ip || "Source unavailable"
  );
  const message = String(
    log?.message || log?.msg || log?.event || log?.action || "Event details unavailable"
  );
  const citationResults = [validation?.threat, validation?.counter].filter(
    Boolean
  );
  const invalidIds = citationResults.flatMap((result) =>
    getLogIds(result.invalidIds)
  );
  const verifiedIds = citationResults.flatMap((result) =>
    getLogIds(result.verifiedIds)
  );
  const citedByInvestigator =
    threatFinding.statements.length > 0 || counterFinding.statements.length > 0;
  const status = !hasInvestigation
    ? "PENDING"
    : invalidIds.includes(logId)
      ? "UNVERIFIED"
      : verifiedIds.includes(logId)
        ? "VERIFIED"
        : citedByInvestigator
          ? "PARTIAL"
          : "UNVERIFIED";
  const statusStyle =
    status === "VERIFIED"
      ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
      : status === "PARTIAL"
        ? "border-amber-400/40 bg-amber-500/10 text-amber-200"
        : status === "UNVERIFIED"
          ? "border-rose-400/40 bg-rose-500/10 text-rose-200"
          : "border-zinc-500/40 bg-white/[0.05] text-zinc-300";
  const missingEvidence = Array.isArray(auditor?.missing_evidence)
    ? auditor.missing_evidence.filter(Boolean)
    : [];
  const auditorSummary =
    auditor?.plain_english_summary || auditor?.reasoning || "";

  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-black/45 p-4 text-left shadow-lg shadow-black/20 backdrop-blur-xl">
      <div className="grid gap-4 sm:grid-cols-2">
        <section>
          <h4 className="mb-1 font-display text-xs font-semibold text-white">
            What the log directly says
          </h4>
          <p className="text-xs leading-relaxed text-zinc-300">{message}</p>
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-zinc-500">
            {timestamp} · {source} · {logId}
            {log?.severityInferred &&
              ` · Severity ${log.severity || log.level || "unknown"} (inferred)`}
          </p>
        </section>

        <section>
          <h4 className="mb-1 font-display text-xs font-semibold text-rose-200">
            Why Threat Investigator flags it
          </h4>
          <div className="border-l-2 border-l-red-500/70 pl-3 text-xs leading-relaxed text-zinc-300">
            {threatFinding.statements.length > 0 ? (
              <ul className="space-y-1">
                {threatFinding.statements.map((statement, index) => (
                  <li key={`${logId}-threat-${index}`}>{statement}</li>
                ))}
              </ul>
            ) : (
              <p>No event-specific threat claim cited this log.</p>
            )}
            {threatFinding.relatedLogIds.length > 0 && (
              <p className="mt-2 font-mono text-[10px] text-zinc-400">
                Related logs: {threatFinding.relatedLogIds.join(", ")}
              </p>
            )}
          </div>
        </section>

        <section>
          <h4 className="mb-1 font-display text-xs font-semibold text-emerald-200">
            Benign explanation considered
          </h4>
          <div className="border-l-2 border-l-emerald-400/70 pl-3 text-xs leading-relaxed text-zinc-300">
            {counterFinding.statements.length > 0 ? (
              <ul className="space-y-1">
                {counterFinding.statements.map((statement, index) => (
                  <li key={`${logId}-counter-${index}`}>{statement}</li>
                ))}
              </ul>
            ) : (
              <p>No event-specific alternative explanation cited this log.</p>
            )}
            {counterFinding.relatedLogIds.length > 0 && (
              <p className="mt-2 font-mono text-[10px] text-zinc-400">
                Related logs: {counterFinding.relatedLogIds.join(", ")}
              </p>
            )}
          </div>
        </section>

        <section>
          <h4 className="mb-1 font-display text-xs font-semibold text-white">
            Evidence Auditor verification
          </h4>
          <span
            className={`inline-flex rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider ${statusStyle}`}
          >
            {status}
          </span>
          <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
            Citation status comes from deterministic validation against the original logs.
          </p>
          {auditorSummary && (
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              {auditorSummary}
            </p>
          )}
        </section>

        <section className="sm:col-span-2">
          <h4 className="mb-1 font-display text-xs font-semibold text-amber-200">
            What evidence is still missing
          </h4>
          <div className="border-l-2 border-l-amber-400/70 pl-3 text-xs leading-relaxed text-zinc-300">
            {missingEvidence.length > 0 ? (
              <ul className="space-y-1">
                {missingEvidence.map((item, index) => (
                  <li key={`${logId}-missing-${index}`}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>
                No event-specific evidence gap was returned; corroborating source records may still be needed.
              </p>
            )}
          </div>
        </section>
      </div>

      {!hasInvestigation && (
        <p className="mt-4 border-t border-white/10 pt-3 text-xs text-cyan-200/80">
          Run Investigate to populate full auditor trail.
        </p>
      )}
    </div>
  );
}

export default function IncidentStoryboard({
  logs = [],
  investigation,
  highlightedLogId,
  onInvestigate,
  isInvestigating,
}) {
  const [showRoutine, setShowRoutine] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [expandedLogId, setExpandedLogId] = useState(null);

  const { keyEvents, routineEvents, stats } = useMemo(() => {
    const normalized = normalizeLogs(logs);
    return buildStoryChapters(normalized);
  }, [logs]);
  const logsById = useMemo(
    () =>
      new Map(
        (Array.isArray(logs) ? logs : []).map((log, index) => [
          String(log?.id || log?.log_id || `LOG-${index + 1}`)
            .trim()
            .toUpperCase(),
          log,
        ])
      ),
    [logs]
  );
  const hasInvestigation = Boolean(investigation);

  function renderEvidenceTrail(logId) {
    const rawLog = logsById.get(String(logId).toUpperCase());
    if (!rawLog) return null;

    return (
      <EvidenceTrail
        log={rawLog}
        threatFinding={getFindingForLog(investigation?.threatInvestigator, logId)}
        counterFinding={getFindingForLog(investigation?.counterInvestigator, logId)}
        auditor={investigation?.evidenceAuditor}
        validation={investigation?.citationValidation}
        hasInvestigation={hasInvestigation}
      />
    );
  }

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
          const firstLogId = chapter.logIds[0];
          const evidenceOpen = expandedLogId === firstLogId;

          function toggleChapterEvidence() {
            if (isGrouped) {
              toggleExpand(chapter.key);
              setExpandedLogId(isExpanded ? null : firstLogId);
            } else {
              setExpandedLogId(evidenceOpen ? null : firstLogId);
            }
          }

          return (
            <div key={chapter.key} className="group relative">
              {/* Severity Dot on Vertical Spine */}
              <span
                aria-hidden="true"
                className={`absolute -left-[25px] top-5 h-2.5 w-2.5 rounded-full ${visuals.dot}`}
              />

              {/* Frosted Glass Timeline Strip */}
              <div
                onClick={toggleChapterEvidence}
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
                        className={`pointer-events-none inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] opacity-0 backdrop-blur-md hover:-translate-y-0.5 hover:scale-[1.03] active:translate-y-0 active:scale-[0.97] group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100 ${visuals.investigateBtn}`}
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>Investigate</span>
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={`Why this verdict? Evidence trail for ${isGrouped ? chapter.logIds.join(", ") : firstLogId}`}
                      aria-expanded={isGrouped ? isExpanded : evidenceOpen}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleChapterEvidence();
                      }}
                      className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500 transition hover:text-zinc-200 focus:outline-none focus:text-zinc-200"
                    >
                      <span>Why this verdict?</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform duration-300 ${
                          (isGrouped ? isExpanded : evidenceOpen) ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Expanded Underlying logIds[] for Grouped Bursts */}
                {isGrouped && (
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div
                        className="mt-3 border-t border-white/10 pt-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex flex-wrap gap-1.5">
                          {chapter.logIds.map((id) => (
                            <button
                              key={id}
                              type="button"
                              aria-expanded={expandedLogId === id}
                              onClick={(event) => {
                                event.stopPropagation();
                                setExpandedLogId(
                                  expandedLogId === id ? null : id
                                );
                              }}
                              onKeyDown={(event) => event.stopPropagation()}
                              className={`glass-btn rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                                expandedLogId === id
                                  ? "border-cyan-300 bg-cyan-300/20 text-cyan-100"
                                  : "border-white/15 bg-black/50 text-zinc-200"
                              }`}
                            >
                              <span>{id}</span>
                            </button>
                          ))}
                        </div>
                        <div
                          className={`grid transition-all duration-300 ease-in-out ${
                            chapter.logIds.includes(expandedLogId)
                              ? "mt-2 grid-rows-[1fr] opacity-100"
                              : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                          <div className="overflow-hidden">
                            {chapter.logIds.includes(expandedLogId) &&
                              renderEvidenceTrail(expandedLogId)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {!isGrouped && (
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    evidenceOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    {evidenceOpen && renderEvidenceTrail(firstLogId)}
                  </div>
                </div>
              )}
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
