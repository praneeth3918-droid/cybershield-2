import {
  Activity,
  ChevronRight,
  Database,
  EyeOff,
  FileArchive,
  FileCheck2,
  Globe,
  KeyRound,
  LogOut,
  Play,
  Server,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";

function classifyLogEvent(log) {
  const text = `${log.source ?? ""} ${log.message ?? ""}`.toLowerCase();
  const severity = String(log.severity ?? "").toUpperCase();

  const isBenignVerified =
    severity === "INFO" &&
    /(approved|change ticket|chg-|checksum verified|valid_corp_codesign|zero outbound|no subsequent|completed|scheduled task|kerberos tgt renewal)/.test(
      text
    );

  if (/(brute|failed login|multiple failed|invalid_password)/.test(text)) {
    return { Icon: KeyRound, label: "Brute-Force Attempt", isBenignVerified: false };
  }
  if (/(bypassed|authentication success|successful sso|successful login)/.test(text)) {
    return { Icon: ShieldAlert, label: "Suspicious Login", isBenignVerified: false };
  }
  if (/(privilege escalation|sudoers|euid=0|as root)/.test(text)) {
    return { Icon: ShieldAlert, label: "Privilege Escalation", isBenignVerified: false };
  }
  if (/(shadow|credentials|secrets|iam access key)/.test(text)) {
    return { Icon: Database, label: "Credential Access", isBenignVerified: false };
  }
  if (/(archive|tar -czf|7z\.exe|compression)/.test(text)) {
    return { Icon: FileArchive, label: "Data Archived", isBenignVerified: false };
  }
  if (/(large outbound|bytes_sent|exfiltrat)/.test(text)) {
    return {
      Icon: Globe,
      label: /external_egress=false/.test(text)
        ? "Internal Transfer"
        : "Large Outbound Flow",
      isBenignVerified: /external_egress=false/.test(text),
    };
  }
  if (/(dns query|newly registered)/.test(text)) {
    return { Icon: Globe, label: "Suspicious DNS Lookup", isBenignVerified: false };
  }
  if (/(deleted|rm -f|truncated)/.test(text)) {
    return {
      Icon: Trash2,
      label: /checksum verified|post-hook/.test(text)
        ? "Verified Cleanup"
        : "Evidence Cleanup",
      isBenignVerified: /checksum verified|post-hook/.test(text),
    };
  }
  if (/(approved change ticket|work note appended|checksum verified)/.test(text)) {
    return { Icon: FileCheck2, label: "Change Verified", isBenignVerified: true };
  }
  if (/(zero outbound external)/.test(text)) {
    return { Icon: ShieldCheck, label: "No External Egress", isBenignVerified: true };
  }
  if (/(scheduled task)/.test(text)) {
    return { Icon: FileCheck2, label: "Scheduled Backup", isBenignVerified: true };
  }
  if (/(powershell|\/bin\/bash|process spawned)/.test(text)) {
    return { Icon: Terminal, label: "Script Execution", isBenignVerified: false };
  }
  if (/(high-volume|sequential read)/.test(text)) {
    return { Icon: Database, label: "High-Volume Reads", isBenignVerified: false };
  }
  if (/(telemetry gap|not reported|unavailable|truncation)/.test(text)) {
    return { Icon: EyeOff, label: "Telemetry Gap", isBenignVerified: false };
  }
  if (/(logged out)/.test(text)) {
    return { Icon: LogOut, label: "Normal Logout", isBenignVerified: true };
  }
  if (/(read_only=true|opened dashboard)/.test(text)) {
    return { Icon: Activity, label: "Read-Only View", isBenignVerified: true };
  }
  if (/(no approved it change|no approved change)/.test(text)) {
    return { Icon: ShieldAlert, label: "No Change Ticket", isBenignVerified: false };
  }
  if (/(traffic spike|firewall)/.test(text)) {
    return { Icon: Globe, label: "Network Spike", isBenignVerified: false };
  }
  if (/(kerberos|tgt)/.test(text)) {
    return { Icon: KeyRound, label: "Service Auth Renewal", isBenignVerified: isBenignVerified };
  }

  // Fallback short label from first 3 words of message
  const fallbackWords = String(log.message ?? "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(" ");

  return {
    Icon: Server,
    label: fallbackWords || "Security Event",
    isBenignVerified,
  };
}

function getNodeStyles(severity, isBenignVerified, isSelected) {
  if (isSelected) {
    return {
      card: "border-cyan-300 bg-cyan-300/12 shadow-[0_0_22px_rgba(103,232,249,0.28)]",
      iconWrap: "border-cyan-300/60 bg-cyan-300/15 text-cyan-200",
      pill: "border-cyan-300/70 bg-cyan-300/20 text-cyan-100",
    };
  }

  const sev = String(severity ?? "").toUpperCase();
  if (sev === "CRITICAL") {
    return {
      card: "border-rose-500/75 bg-[#0A0A0A] shadow-[0_0_16px_rgba(244,63,94,0.2)] hover:border-rose-400 hover:bg-rose-500/[0.06] hover:shadow-[0_0_22px_rgba(244,63,94,0.5)]",
      iconWrap: "border-rose-500/45 bg-rose-500/12 text-rose-300",
      pill: "border-rose-500/40 bg-rose-500/10 text-rose-200",
      investigateBtn:
        "border-rose-400/80 bg-black/90 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.55)] hover:bg-rose-500/25",
    };
  }
  if (sev === "HIGH" || sev === "MEDIUM") {
    return {
      card: "border-amber-500/55 bg-[#0A0A0A] hover:border-amber-400 hover:bg-amber-500/[0.06] hover:shadow-[0_0_22px_rgba(245,158,11,0.42)]",
      iconWrap: "border-amber-500/40 bg-amber-500/10 text-amber-300",
      pill: "border-amber-500/35 bg-amber-500/10 text-amber-200",
      investigateBtn:
        "border-amber-400/80 bg-black/90 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.5)] hover:bg-amber-500/25",
    };
  }
  if (isBenignVerified) {
    return {
      card: "border-emerald-500/55 bg-[#0A0A0A] hover:border-emerald-400 hover:bg-emerald-500/[0.06] hover:shadow-[0_0_22px_rgba(34,197,94,0.42)]",
      iconWrap: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
      pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
      investigateBtn:
        "border-emerald-400/80 bg-black/90 text-emerald-100 shadow-[0_0_14px_rgba(34,197,94,0.5)] hover:bg-emerald-500/25",
    };
  }
  return {
    card: "border-[#27272A] bg-[#0A0A0A] hover:border-cyan-300/70 hover:bg-cyan-300/[0.05] hover:shadow-[0_0_20px_rgba(103,232,249,0.34)]",
    iconWrap: "border-zinc-700 bg-black text-zinc-300",
    pill: "border-zinc-700 bg-black text-zinc-300",
    investigateBtn:
      "border-cyan-300/80 bg-black/90 text-cyan-100 shadow-[0_0_14px_rgba(103,232,249,0.5)] hover:bg-cyan-300/25",
  };
}

function formatShortTime(iso) {
  if (!iso) return "";
  const match = String(iso).match(/T(\d{2}:\d{2}:\d{2})/);
  return match ? `${match[1]}Z` : String(iso);
}

export default function IncidentStoryboard({
  logs = [],
  highlightedLogId,
  onSelectLog,
  onInvestigate,
  isInvestigating,
}) {
  if (!Array.isArray(logs) || logs.length === 0) return null;

  return (
    <section
      aria-label="Visual incident flow storyboard"
      className="group/sb shrink-0 overflow-hidden rounded-sm border border-[#262626] bg-[#0A0A0A]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] px-4 py-1.5">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-cyan-300" />
          <h2 className="font-serif text-base font-normal tracking-tight text-white">
            Incident Flow Storyboard
          </h2>
          <span className="rounded-sm border border-[#27272A] bg-black px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            {logs.length} steps
          </span>
        </div>

        <div className="flex items-center gap-3">
          {onInvestigate && !isInvestigating && (
            <button
              type="button"
              onClick={onInvestigate}
              className="cs-investigate-hover-btn inline-flex items-center gap-1 rounded-sm border border-cyan-300/70 bg-cyan-300/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-100 opacity-0 group-hover/sb:opacity-100 focus:opacity-100"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              Investigate
            </button>
          )}
          <span className="hidden text-[10px] uppercase tracking-[0.14em] text-zinc-500 sm:inline">
            Click node to inspect log
          </span>
        </div>
      </div>

      <div className="overflow-x-auto px-4 py-2.5">
        <div className="flex w-max items-center gap-1.5">
          {logs.map((log, index) => {
            const { Icon, label, isBenignVerified } = classifyLogEvent(log);
            const isSelected = highlightedLogId === log.id;
            const styles = getNodeStyles(
              log.severity,
              isBenignVerified,
              isSelected
            );

            return (
              <div key={log.id} className="flex items-center gap-1.5">
                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelectLog(log.id)}
                    className={`flex w-[148px] shrink-0 flex-col gap-1.5 rounded-sm border px-2.5 py-2 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 ${styles.card}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border ${styles.iconWrap}`}
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                      <span
                        className={`rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${styles.pill}`}
                      >
                        {log.id}
                      </span>
                    </div>

                    <p className="truncate text-[11px] font-semibold leading-tight text-white">
                      {label}
                    </p>

                    <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-zinc-500">
                      <span>{formatShortTime(log.timestamp)}</span>
                      <span className="truncate uppercase">
                        {isBenignVerified ? "VERIFIED" : log.severity}
                      </span>
                    </div>
                  </button>

                  {onInvestigate && !isInvestigating && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onInvestigate();
                      }}
                      className={`cs-investigate-hover-btn pointer-events-none absolute inset-x-2 bottom-1.5 z-10 inline-flex items-center justify-center gap-1 rounded-sm border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] opacity-0 backdrop-blur-sm transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100 ${
                        styles.investigateBtn ||
                        "border-cyan-300/80 bg-black/90 text-cyan-100 shadow-[0_0_14px_rgba(103,232,249,0.5)]"
                      }`}
                    >
                      <Play className="h-2 w-2 fill-current" />
                      Investigate
                    </button>
                  )}
                </div>

                {index < logs.length - 1 && (
                  <div
                    className="flex items-center text-cyan-300/50"
                    aria-hidden="true"
                  >
                    <span className="h-px w-2 bg-gradient-to-r from-zinc-700 to-cyan-300/60" />
                    <ChevronRight className="-ml-1 h-3 w-3 drop-shadow-[0_0_6px_rgba(103,232,249,0.55)]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
