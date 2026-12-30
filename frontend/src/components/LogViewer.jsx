import { useEffect, useMemo, useRef, useState } from "react";
import { Terminal, X, Crosshair, Play, Copy, Check, Search } from "lucide-react";

const SEVERITY_STYLES = {
  CRITICAL:
    "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/50 dark:bg-rose-500/15 dark:text-rose-300",
  HIGH: "border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-500/50 dark:bg-orange-500/15 dark:text-orange-300",
  MEDIUM:
    "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300",
  LOW: "border-slate-300 bg-slate-100 text-slate-700 dark:border-zinc-500/40 dark:bg-white/[0.05] dark:text-zinc-200",
  INFO: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200",
};

const ROW_HOVER_STYLES = {
  CRITICAL:
    "border-l-transparent hover:border-l-rose-500 hover:bg-rose-50/80 dark:hover:border-l-rose-400 dark:hover:bg-rose-500/[0.07] dark:hover:shadow-[inset_4px_0_16px_rgba(244,63,94,0.22)]",
  HIGH:
    "border-l-transparent hover:border-l-orange-500 hover:bg-orange-50/80 dark:hover:border-l-orange-400 dark:hover:bg-orange-500/[0.07] dark:hover:shadow-[inset_4px_0_16px_rgba(249,115,22,0.2)]",
  MEDIUM:
    "border-l-transparent hover:border-l-amber-500 hover:bg-amber-50/80 dark:hover:border-l-amber-400 dark:hover:bg-amber-500/[0.06] dark:hover:shadow-[inset_4px_0_14px_rgba(245,158,11,0.18)]",
  LOW:
    "border-l-transparent hover:border-l-slate-400 hover:bg-slate-100/80 dark:hover:border-l-zinc-300 dark:hover:bg-white/[0.04]",
  INFO:
    "border-l-transparent hover:border-l-emerald-500 hover:bg-emerald-50/80 dark:hover:border-l-emerald-400 dark:hover:bg-emerald-500/[0.06] dark:hover:shadow-[inset_4px_0_14px_rgba(34,197,94,0.18)]",
};

const ROW_INVESTIGATE_STYLES = {
  CRITICAL:
    "border-red-300 bg-red-50 text-red-800 hover:border-red-500 hover:bg-red-600 hover:text-white dark:border-red-500/50 dark:bg-red-950/80 dark:text-red-100 dark:hover:border-red-400 dark:hover:bg-red-500/25 hover:shadow-[0_0_18px_rgba(239,68,68,0.45)]",
  HIGH:
    "border-orange-300 bg-orange-50 text-orange-800 hover:border-orange-500 hover:bg-orange-600 hover:text-white dark:border-orange-500/50 dark:bg-orange-950/80 dark:text-orange-100 dark:hover:border-orange-400 dark:hover:bg-orange-500/25 hover:shadow-[0_0_18px_rgba(249,115,22,0.42)]",
  MEDIUM:
    "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500 hover:bg-amber-500 hover:text-white dark:border-amber-400/50 dark:bg-amber-950/80 dark:text-amber-100 dark:hover:border-amber-300 dark:hover:bg-amber-400/25 hover:shadow-[0_0_16px_rgba(251,191,36,0.38)]",
  LOW:
    "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-600 hover:text-white dark:border-emerald-400/45 dark:bg-emerald-950/80 dark:text-emerald-100 dark:hover:border-emerald-300 dark:hover:bg-emerald-500/20 hover:shadow-[0_0_16px_rgba(16,185,129,0.32)]",
  INFO:
    "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-600 hover:text-white dark:border-emerald-400/45 dark:bg-emerald-950/80 dark:text-emerald-100 dark:hover:border-emerald-300 dark:hover:bg-emerald-500/20 hover:shadow-[0_0_16px_rgba(16,185,129,0.32)]",
};

const FILTER_OPTIONS = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

function formatTimestamp(iso) {
  if (!iso) return "";
  return iso.replace("T", " ").replace("Z", " UTC");
}

export default function LogViewer({
  scenario,
  highlightedLogId,
  onSelectLog,
  onInvestigate,
  isInvestigating = false,
  inDrawer = false,
}) {
  const rowRefs = useRef({});
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const logs = useMemo(
    () => (Array.isArray(scenario?.logs) ? scenario.logs : []),
    [scenario?.logs]
  );

  // If a specific log is jumped to externally, ensure filter reveals it
  useEffect(() => {
    if (highlightedLogId && severityFilter !== "ALL") {
      const target = logs.find((l) => l.id === highlightedLogId);
      if (target && String(target.severity).toUpperCase() !== severityFilter) {
        setSeverityFilter("ALL");
      }
    }
  }, [highlightedLogId, logs, severityFilter]);

  useEffect(() => {
    if (highlightedLogId && rowRefs.current[highlightedLogId]) {
      rowRefs.current[highlightedLogId].scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [highlightedLogId, severityFilter, query]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const sev = String(log.severity ?? "").toUpperCase();
      if (severityFilter !== "ALL" && sev !== severityFilter) return false;
      if (!q) return true;
      return `${log.id} ${log.source} ${log.severity} ${log.message}`
        .toLowerCase()
        .includes(q);
    });
  }, [logs, severityFilter, query]);

  function handleCopyLog(event, log) {
    event.stopPropagation();
    const payload = `[${log.id}] ${log.timestamp} | ${log.source} | ${log.severity} | ${log.message}`;
    navigator.clipboard?.writeText(payload).catch(() => {});
    setCopiedId(log.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === log.id ? null : prev));
    }, 1500);
  }

  return (
    <section
      className={
        inDrawer
          ? "flex h-full min-h-0 flex-col bg-white/65 backdrop-blur-xl transition-all duration-300 dark:bg-[#0D0E12]/65"
          : "overflow-hidden rounded-2xl border-2 border-sky-300/80 border-t-sky-500 bg-white/65 shadow-[0_0_24px_rgba(2,132,199,0.14)] backdrop-blur-xl transition-all duration-300 dark:border-cyan-400/35 dark:border-t-cyan-400 dark:bg-[#0D0E12]/65 dark:shadow-[0_0_28px_rgba(34,211,238,0.14)] dark:backdrop-blur-xl"
      }
    >
      {!inDrawer && (
        <div className="flex flex-col gap-3 border-b border-slate-200/70 bg-white/45 px-5 py-4 text-slate-900 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.03] dark:text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <Terminal className="h-4 w-4 shrink-0 text-slate-700 dark:text-zinc-300" />
              <h2 className="truncate font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Raw Security Logs
              </h2>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-700 dark:border-white/[0.08] dark:bg-[#08090A] dark:text-zinc-300">
                {filteredLogs.length}/{logs.length} events
              </span>
            </div>

            <div className="flex items-center gap-2">
              {highlightedLogId ? (
                <button
                  type="button"
                  onClick={() => onSelectLog(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-200 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-900 transition hover:bg-slate-300 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Selected: {highlightedLogId}
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-zinc-500">
                  Click any row to focus · Hover to copy or investigate
                </span>
              )}
            </div>
          </div>

          {/* Interactive Severity Filter Chips + Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter logs by severity">
              {FILTER_OPTIONS.map((option) => {
                const isActive = severityFilter === option;
                const count =
                  option === "ALL"
                    ? logs.length
                    : logs.filter((l) => String(l.severity ?? "").toUpperCase() === option).length;
                if (option !== "ALL" && count === 0) return null;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSeverityFilter(option)}
                    className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider transition ${
                      isActive
                        ? "border-slate-900 bg-slate-900 text-white dark:border-white/30 dark:bg-white dark:text-slate-950"
                        : "border-slate-200 bg-slate-100 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/5 dark:text-slate-400 dark:hover:border-white/20 dark:hover:text-white"
                    }`}
                  >
                    {option} <span className="opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[210px] flex-1 sm:max-w-[280px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter ID, IP, source, message…"
                aria-label="Filter raw logs"
                className="w-full rounded-full border border-slate-200 bg-white py-1.5 pl-8 pr-3 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-slate-400 focus:outline-none dark:border-white/[0.08] dark:bg-[#08090A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-white/20 dark:focus:border-white/35"
              />
            </div>
          </div>
        </div>
      )}

      {scenario?.summary && (
        <div className="shrink-0 border-b border-slate-200/70 bg-white/40 px-5 py-2 text-[11px] leading-snug text-slate-700 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-300">
          <span className="font-semibold text-slate-900 dark:text-zinc-100">{scenario.name}</span>
          <span className="mx-2 text-slate-400 dark:text-zinc-600">/</span>
          {scenario.summary}
        </div>
      )}

      <div className={inDrawer ? "min-h-0 flex-1 overflow-auto" : "max-h-[480px] overflow-auto"}>
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/65 backdrop-blur-md dark:border-white/10 dark:bg-[#0D0E12]/70">
            <tr className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-slate-600 dark:text-zinc-400">
              <th className="w-28 px-5 py-3">Log ID</th>
              <th className="w-48 px-3 py-3">Timestamp</th>
              <th className="w-44 px-3 py-3">Source</th>
              <th className="w-28 px-3 py-3">Severity</th>
              <th className="px-5 py-3">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono dark:divide-white/[0.06]">
            {filteredLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-12 text-center font-sans text-xs text-slate-500 dark:text-zinc-500"
                >
                  {logs.length === 0
                    ? "No logs loaded for this scenario."
                    : "No logs match the active severity or search filter."}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const isSelected = highlightedLogId === log.id;
                const sevKey = String(log.severity ?? "INFO").toUpperCase();
                const badgeStyle = SEVERITY_STYLES[sevKey] || SEVERITY_STYLES.INFO;
                const rowHoverStyle = ROW_HOVER_STYLES[sevKey] || ROW_HOVER_STYLES.INFO;
                const invStyle = ROW_INVESTIGATE_STYLES[sevKey] || ROW_INVESTIGATE_STYLES.INFO;
                const isCopied = copiedId === log.id;

                return (
                  <tr
                    key={log.id}
                    ref={(el) => {
                      rowRefs.current[log.id] = el;
                    }}
                    onClick={() => onSelectLog(isSelected ? null : log.id)}
                    aria-selected={isSelected}
                    className={`group cursor-pointer border-l-2 transition-all duration-200 ease-out ${
                      isSelected
                        ? "border-l-sky-500 bg-sky-50 text-slate-900 dark:border-l-white dark:bg-white/[0.08] dark:text-white dark:shadow-[inset_4px_0_18px_rgba(255,255,255,0.16)]"
                        : `text-slate-700 dark:text-zinc-300 ${rowHoverStyle}`
                    }`}
                  >
                    <td className="whitespace-nowrap px-5 py-2.5">
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-semibold ${
                          isSelected
                            ? "border-sky-400 bg-sky-100 text-sky-900 dark:border-white/40 dark:bg-white/15 dark:text-white"
                            : "border-slate-200 bg-slate-100 text-slate-700 dark:border-white/[0.08] dark:bg-[#08090A] dark:text-zinc-200"
                        }`}
                      >
                        {log.id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 dark:text-slate-400">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 dark:text-slate-400">
                      {log.source}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${badgeStyle}`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="relative py-2.5 pl-5 pr-36 font-sans text-[13px] leading-relaxed text-slate-800 dark:text-zinc-200">
                      <span>{log.message}</span>
                      <div className="absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(event) => handleCopyLog(event, log)}
                          aria-label={`Copy ${log.id}`}
                          title={isCopied ? "Copied!" : `Copy ${log.id} log line`}
                          className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 font-mono text-[10px] transition ${
                            isCopied
                              ? "border-emerald-400 bg-emerald-100 text-emerald-800 opacity-100 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200"
                              : "border-slate-200 bg-white text-slate-600 opacity-0 hover:border-slate-300 hover:text-slate-900 group-hover:opacity-100 focus:opacity-100 dark:border-white/15 dark:bg-[#08090A]/90 dark:text-zinc-300 dark:hover:border-white/35 dark:hover:text-white"
                          }`}
                        >
                          {isCopied ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                        {onInvestigate && !isInvestigating && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onInvestigate();
                            }}
                            className={`pointer-events-none inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] opacity-0 backdrop-blur-md transition-all duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100 ${invStyle}`}
                          >
                            <Play className="h-2.5 w-2.5 fill-current" />
                            Investigate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
