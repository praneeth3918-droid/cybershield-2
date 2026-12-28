import { useEffect, useRef } from "react";
import { Terminal, X, Crosshair, Play } from "lucide-react";

const SEVERITY_STYLES = {
  CRITICAL: "border-rose-500/50 bg-rose-500/15 text-rose-300",
  HIGH: "border-orange-500/50 bg-orange-500/15 text-orange-300",
  MEDIUM: "border-amber-500/50 bg-amber-500/15 text-amber-300",
  LOW: "border-cyan-400/40 bg-cyan-400/10 text-cyan-200",
  INFO: "border-zinc-700 bg-zinc-900 text-zinc-300",
};

const ROW_HOVER_STYLES = {
  CRITICAL:
    "border-l-transparent hover:border-l-rose-400 hover:bg-rose-500/[0.08] hover:shadow-[inset_4px_0_16px_rgba(244,63,94,0.28)]",
  HIGH:
    "border-l-transparent hover:border-l-amber-400 hover:bg-amber-500/[0.07] hover:shadow-[inset_4px_0_16px_rgba(245,158,11,0.25)]",
  MEDIUM:
    "border-l-transparent hover:border-l-amber-400 hover:bg-amber-500/[0.06] hover:shadow-[inset_4px_0_14px_rgba(245,158,11,0.2)]",
  LOW:
    "border-l-transparent hover:border-l-cyan-300 hover:bg-cyan-300/[0.06] hover:shadow-[inset_4px_0_14px_rgba(103,232,249,0.2)]",
  INFO:
    "border-l-transparent hover:border-l-emerald-400 hover:bg-emerald-500/[0.06] hover:shadow-[inset_4px_0_14px_rgba(34,197,94,0.2)]",
};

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

  useEffect(() => {
    if (highlightedLogId && rowRefs.current[highlightedLogId]) {
      rowRefs.current[highlightedLogId].scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [highlightedLogId]);

  const logs = scenario?.logs ?? [];

  return (
    <section
      className={
        inDrawer
          ? "flex h-full min-h-0 flex-col bg-[#0A0A0A]"
          : "overflow-hidden rounded-sm border border-[#262626] bg-[#0A0A0A]"
      }
    >
      {!inDrawer && (
        <div className="flex flex-col gap-2 border-b border-[#262626] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Terminal className="h-4 w-4 shrink-0 text-cyan-300" />
            <h2 className="truncate font-serif text-xl font-normal tracking-tight text-white">
              Raw Security Logs
            </h2>
            <span className="rounded-sm border border-[#27272A] bg-black px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              {logs.length} events
            </span>
          </div>

          <div className="flex items-center gap-2">
            {highlightedLogId ? (
              <button
                type="button"
                onClick={() => onSelectLog(null)}
                className="inline-flex items-center gap-1.5 rounded-sm border border-cyan-300/60 bg-cyan-300/15 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-300/25"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Selected: {highlightedLogId}
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                Select a row to highlight its ID
              </span>
            )}
          </div>
        </div>
      )}

      {scenario?.summary && (
        <div className="shrink-0 border-b border-[#262626] bg-[#050505] px-4 py-1.5 text-[11px] leading-snug text-zinc-400">
          <span className="font-semibold uppercase tracking-[0.08em] text-zinc-200">
            {scenario.name}
          </span>
          <span className="mx-2 text-zinc-700">/</span>
          {scenario.summary}
        </div>
      )}

      <div className={inDrawer ? "min-h-0 flex-1 overflow-auto" : "max-h-[340px] overflow-auto"}>
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-[#262626] bg-black">
            <tr className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
              <th className="w-28 px-5 py-3">Log ID</th>
              <th className="w-48 px-3 py-3">Timestamp</th>
              <th className="w-44 px-3 py-3">Source</th>
              <th className="w-28 px-3 py-3">Severity</th>
              <th className="px-5 py-3">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1A1A] font-mono">
            {logs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center font-sans text-xs uppercase tracking-[0.14em] text-zinc-500"
                >
                  No logs loaded for this scenario.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const isSelected = highlightedLogId === log.id;
                const badgeStyle =
                  SEVERITY_STYLES[log.severity] || SEVERITY_STYLES.INFO;
                const rowHoverStyle =
                  ROW_HOVER_STYLES[log.severity] || ROW_HOVER_STYLES.INFO;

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
                        ? "border-l-cyan-300 bg-cyan-300/12 text-white shadow-[inset_4px_0_18px_rgba(103,232,249,0.28)]"
                        : `text-zinc-300 ${rowHoverStyle}`
                    }`}
                  >
                    <td className="whitespace-nowrap px-5 py-2.5">
                      <span
                        className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-semibold ${
                          isSelected
                            ? "border-cyan-300 bg-cyan-300/20 text-cyan-100"
                            : "border-[#27272A] bg-black text-zinc-200"
                        }`}
                      >
                        {log.id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-zinc-400">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-zinc-300">
                      {log.source}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-sm border px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-[0.12em] ${badgeStyle}`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="relative py-2.5 pl-5 pr-28 font-sans text-[13px] leading-relaxed text-zinc-200">
                      <span>{log.message}</span>
                      {onInvestigate && !isInvestigating && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onInvestigate();
                          }}
                          className="cs-investigate-hover-btn pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-sm border border-cyan-300/75 bg-black/90 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-cyan-100 opacity-0 shadow-[0_0_14px_rgba(103,232,249,0.45)] transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Investigate
                        </button>
                      )}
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
