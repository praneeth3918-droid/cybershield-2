import { useRef, useState } from "react";
import { X, Upload, FileJson2, Sparkles, AlertCircle } from "lucide-react";

const SAMPLE_CUSTOM_LOGS = [
  {
    log_id: "LOG-001",
    timestamp: "2026-12-28T04:12:08Z",
    source: "idp-auth-01",
    severity: "HIGH",
    message:
      "Repeated failed logins for admin_portal from external IP 203.0.113.84 (18 attempts in 30 seconds).",
  },
  {
    log_id: "LOG-002",
    timestamp: "2026-12-28T04:12:41Z",
    source: "idp-auth-01",
    severity: "CRITICAL",
    message:
      "Successful login for admin_portal from 203.0.113.84 without MFA prompt.",
  },
  {
    log_id: "LOG-003",
    timestamp: "2026-12-28T04:14:02Z",
    source: "cloud-audit",
    severity: "HIGH",
    message:
      "New IAM access key created for svc_billing by session admin_portal.",
  },
  {
    log_id: "LOG-004",
    timestamp: "2026-12-28T04:15:19Z",
    source: "itsm-servicenow",
    severity: "INFO",
    message:
      "No approved change ticket found matching admin_portal activity on 2026-12-28.",
  },
];

function inferSeverity(message) {
  const text = String(message ?? "").toLowerCase();
  if (
    /(bypassed|exfil|ransom|root|privilege escalation|mimikatz|c2|cobalt|backdoor|shadow copy)/.test(
      text
    )
  ) {
    return "CRITICAL";
  }
  if (
    /(brute|multiple failed|unauthorized|encodedcommand|powershell|suspicious|malware|injection|reverse shell)/.test(
      text
    )
  ) {
    return "HIGH";
  }
  if (
    /(failed|denied|timeout|warning|anomaly|spike|retry|blocked)/.test(text)
  ) {
    return "MEDIUM";
  }
  return "INFO";
}

function normalizeLogEntry(item, index, seenIds) {
  const safe =
    typeof item === "string"
      ? { message: item }
      : item && typeof item === "object" && !Array.isArray(item)
        ? item
        : { message: String(item ?? "") };

  const rawId = safe.log_id ?? safe.id;
  let id =
    String(rawId ?? "")
      .trim()
      .toUpperCase() || `LOG-${String(index + 1).padStart(3, "0")}`;

  if (seenIds.has(id)) {
    id = `${id}-${index + 1}`;
  }
  seenIds.add(id);

  const timestamp =
    String(safe.timestamp ?? safe.time ?? "").trim() || new Date().toISOString();
  const source =
    String(safe.source ?? safe.src ?? "").trim() || "custom-upload";
  const message =
    String(safe.message ?? safe.msg ?? safe.event ?? safe.action ?? "").trim() ||
    "Raw log entry";
  const hasExplicitSeverity = Boolean(
    String(safe.severity ?? safe.level ?? "").trim()
  );
  const severity = hasExplicitSeverity
    ? String(safe.severity ?? safe.level).trim().toUpperCase()
    : inferSeverity(message);

  return {
    id,
    timestamp,
    source,
    severity,
    severityInferred: !hasExplicitSeverity || safe.severityInferred === true,
    message,
  };
}

function validateAndNormalizeLogs(rawText) {
  const trimmed = String(rawText ?? "").trim();
  if (!trimmed) {
    return { error: "Paste a JSON array or plain-text log lines first." };
  }

  let parsed;
  try {
    const json = JSON.parse(trimmed);
    parsed = Array.isArray(json) ? json : [json];
  } catch {
    // Plain-text fallback: wrap each non-empty line into { message: line }
    parsed = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ message: line }));
  }

  if (parsed.length === 0) {
    return { error: "No valid log entries found." };
  }

  const seenIds = new Set();
  const normalized = parsed.map((item, i) =>
    normalizeLogEntry(item, i, seenIds)
  );
  return { logs: normalized };
}

export default function CustomLogsModal({ isOpen, onClose, onLoadLogs }) {
  const [jsonText, setJsonText] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  function handleInsertSample() {
    setJsonText(JSON.stringify(SAMPLE_CUSTOM_LOGS, null, 2));
    setFileName("sample-custom-logs.json");
    setError("");
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");

    const reader = new FileReader();
    reader.onload = () => {
      setJsonText(String(reader.result ?? ""));
    };
    reader.onerror = () => {
      setError("Failed to read the selected .json file.");
    };
    reader.readAsText(file);
  }

  function handleSubmit() {
    const result = validateAndNormalizeLogs(jsonText);
    if (result.error) {
      setError(result.error);
      return;
    }

    onLoadLogs({
      logs: result.logs,
      label: fileName ? `Custom: ${fileName}` : "Custom JSON Logs",
    });
    setError("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-logs-title"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-sm border border-[#262626] bg-[#0A0A0A] shadow-2xl shadow-black">
        <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FileJson2 className="h-4 w-4 text-cyan-300" />
            <div>
              <h2
                id="custom-logs-title"
                className="font-serif text-xl font-normal tracking-tight text-white"
              >
                Load Custom Security Logs
              </h2>
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                Paste JSON array or upload a .json file
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom logs modal"
            className="glass-btn rounded-sm border border-[#27272A] bg-black p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="glass-btn inline-flex items-center gap-1.5 rounded-sm border border-[#27272A] bg-black px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-200 hover:text-cyan-200"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload .json
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={handleInsertSample}
                className="glass-btn inline-flex items-center gap-1.5 rounded-sm border border-cyan-300/40 bg-cyan-300/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-cyan-200"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Insert Sample JSON
              </button>
            </div>

            {fileName && (
              <span className="truncate font-mono text-[11px] text-zinc-400">
                {fileName}
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="custom-logs-textarea"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500"
            >
              Expected fields (auto-inferred if missing): id, timestamp, source, severity, message — or paste raw text lines
            </label>
            <textarea
              id="custom-logs-textarea"
              rows={11}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setError("");
              }}
              placeholder={`[\n  {\n    "log_id": "LOG-001",\n    "timestamp": "2026-12-28T04:12:08Z",\n    "source": "idp-auth-01",\n    "severity": "HIGH",\n    "message": "Describe the security event..."\n  }\n]`}
              className="w-full resize-y rounded-sm border border-[#27272A] bg-black p-3 font-mono text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-cyan-300 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-sm border border-rose-500/50 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#262626] bg-[#050505] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-btn rounded-sm border border-[#27272A] bg-black px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="glass-btn-accent rounded-sm border border-white bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-black hover:border-cyan-200 hover:bg-cyan-200"
          >
            Load Custom Logs
          </button>
        </div>
      </div>
    </div>
  );
}
