import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import dotenv from "dotenv";
import {
  THREAT_INVESTIGATOR_PROMPT,
  COUNTER_INVESTIGATOR_PROMPT,
  EVIDENCE_AUDITOR_PROMPT,
  buildLogsUserMessage,
  buildAuditorUserMessage,
} from "./prompts.js";
import { verifyLogCitations } from "./validator.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Keep API keys strictly inside /backend/.env
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const MAX_CUSTOM_LOGS = 50;
const MAX_LOG_MESSAGE_LEN = 1000;

// Behind Render/reverse proxies so req.ip reflects the real client IP for rate limiting
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers (CSP disabled on JSON API to avoid interfering with API clients)
app.use(helmet({ contentSecurityPolicy: false }));

// CORS allowlist via ALLOWED_ORIGINS (comma-separated).
// Always allows local Vite dev server, Render's own RENDER_EXTERNAL_URL, and no-Origin requests.
const defaultOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
if (process.env.RENDER_EXTERNAL_URL) {
  defaultOrigins.push(process.env.RENDER_EXTERNAL_URL.trim().replace(/\/+$/, ""));
}
const configuredOrigins = String(process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const allowedOriginsSet = new Set([...defaultOrigins, ...configuredOrigins]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/+$/, "");
      if (allowedOriginsSet.has(normalized)) {
        return callback(null, true);
      }
      const corsErr = new Error("Origin not allowed by CORS.");
      corsErr.status = 403;
      return callback(corsErr);
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// Rate limiting: stricter on expensive LLM investigation endpoint
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again shortly." },
});

const investigateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Investigation rate limit reached. Please wait a minute and retry." },
});

app.use("/api", apiLimiter);

// Strict JSON body cap to prevent oversized payload abuse
app.use(express.json({ limit: "64kb" }));

const SCENARIOS_PATH = path.join(__dirname, "scenarios.json");
const VALID_CONFIDENCE = new Set(["High", "Medium", "Low"]);
const VALID_VERDICTS = new Set([
  "Malicious",
  "Likely Benign",
  "Insufficient Evidence",
]);
const LLM_TIMEOUT_MS = 25000;

function getProviderConfigs() {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const groqKey = process.env.GROQ_API_KEY?.trim() || "";

  const gemini = geminiKey
    ? {
      name: "Gemini",
      apiKey: geminiKey,
      apiUrl:
        process.env.GEMINI_API_URL?.trim() ||
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    }
    : null;

  const groq = groqKey
    ? {
      name: "Groq",
      apiKey: groqKey,
      apiUrl:
        process.env.GROQ_API_URL?.trim() ||
        "https://api.groq.com/openai/v1/chat/completions",
      model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    }
    : null;

  return { gemini, groq };
}

function getProviderOrder(preference) {
  const { gemini, groq } = getProviderConfigs();
  if (preference === "gemini-first") {
    return [gemini, groq].filter(Boolean);
  }
  return [groq, gemini].filter(Boolean);
}

function stripCodeFences(content) {
  return String(content ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

/**
 * Calls an OpenAI-compatible chat completions endpoint.
 * - For Gemini: sends ONLY standard fields (model, messages, temperature) to avoid
 *   unsupported parameter rejections like response_format.
 * - For Groq: sends standard fields (model, messages, temperature: 0.1) plus
 *   response_format: { type: "json_object" }.
 * Never sends logprobs, logit_bias, top_logprobs, or messages[].name.
 */
async function callChatCompletion({
  provider,
  systemPrompt,
  userContent,
  temperature = 0.1,
}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  const payload = {
    model: provider.model,
    temperature: temperature === 0 ? 0.1 : temperature,
    messages: [
      { role: "system", content: String(systemPrompt) },
      { role: "user", content: String(userContent) },
    ],
  };

  if (provider.name !== "Gemini") {
    payload.response_format = { type: "json_object" };
  }

  try {
    const response = await fetch(provider.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      console.error(
        `[${provider.name} API ERROR] HTTP ${response.status} (${provider.model}): ${bodyText}`
      );
      throw new Error(
        `${provider.name} HTTP ${response.status}: ${bodyText.slice(0, 300)}`
      );
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new Error(`${provider.name} response contained no message content.`);
    }

    return rawContent;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Cache scenarios.json once at startup so requests never block the event loop
const CACHED_SCENARIOS = (() => {
  try {
    const raw = fs.readFileSync(SCENARIOS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to load scenarios.json at startup:", err.message);
    return [];
  }
})();

function loadScenarios() {
  return CACHED_SCENARIOS;
}

function normalizeConfidence(value) {
  const str = String(value ?? "").trim();
  const match = Array.from(VALID_CONFIDENCE).find(
    (level) => level.toLowerCase() === str.toLowerCase()
  );
  return match ?? "Low";
}

function normalizeLogIds(...values) {
  return Array.from(
    new Set(
      values
        .filter(Array.isArray)
        .flat()
        .map((id) => String(id).trim().toUpperCase())
        .filter(Boolean)
    )
  );
}

function parseJsonResponse(content, agentName) {
  const cleaned = stripCodeFences(content);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`${agentName} returned invalid JSON.`);
  }

  const claims = Array.isArray(parsed.claims)
    ? parsed.claims
      .filter((claim) => claim && typeof claim.statement === "string")
      .map((claim) => {
        const citedLogIds = normalizeLogIds(
          claim.cited_log_ids,
          claim.citedLogs,
          claim.relatedLogIds,
          claim.related_log_ids
        );
        return {
          statement: claim.statement.trim(),
          cited_log_ids: citedLogIds,
          ...(Array.isArray(claim.citedLogs)
            ? { citedLogs: normalizeLogIds(claim.citedLogs) }
            : {}),
          ...(Array.isArray(claim.relatedLogIds)
            ? { relatedLogIds: normalizeLogIds(claim.relatedLogIds) }
            : {}),
          ...(Array.isArray(claim.related_log_ids)
            ? { related_log_ids: normalizeLogIds(claim.related_log_ids) }
            : {}),
        };
      })
    : [];
  const citedLogs = normalizeLogIds(parsed.citedLogs);
  const relatedLogIds = normalizeLogIds(parsed.relatedLogIds);
  const relatedLogIdsSnake = normalizeLogIds(parsed.related_log_ids);
  const citedLogIds = normalizeLogIds(
    parsed.cited_log_ids,
    citedLogs,
    relatedLogIds,
    relatedLogIdsSnake
  );

  const rawSummary =
    typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const rawHeadline =
    typeof parsed.headline === "string" && parsed.headline.trim()
      ? parsed.headline.trim()
      : rawSummary;

  return {
    headline:
      rawHeadline || `${agentName} completed analysis with no headline provided.`,
    summary:
      rawSummary ||
      rawHeadline ||
      `${agentName} completed analysis with no summary provided.`,
    claims: claims.slice(0, 2),
    ...(Array.isArray(parsed.citedLogs) ? { citedLogs } : {}),
    ...(Array.isArray(parsed.relatedLogIds) ? { relatedLogIds } : {}),
    ...(Array.isArray(parsed.related_log_ids)
      ? { related_log_ids: relatedLogIdsSnake }
      : {}),
    ...(Array.isArray(parsed.cited_log_ids) ? { cited_log_ids: citedLogIds } : {}),
    technical_analysis:
      typeof parsed.technical_analysis === "string" &&
        parsed.technical_analysis.trim()
        ? parsed.technical_analysis.trim()
        : rawSummary || "",
    confidence: normalizeConfidence(parsed.confidence),
  };
}

function collectCitedIds(result) {
  return [
    ...normalizeLogIds(
      result?.cited_log_ids,
      result?.citedLogs,
      result?.relatedLogIds,
      result?.related_log_ids
    ),
    ...(result?.claims ?? []).flatMap((claim) =>
      normalizeLogIds(
        claim.cited_log_ids,
        claim.citedLogs,
        claim.relatedLogIds,
        claim.related_log_ids
      )
    ),
  ];
}

/**
 * Isolated LLM call for a single investigator agent with graceful fallback to Mock Mode.
 * Receives ONLY its own systemPrompt and the rawLogs array (zero shared context).
 */
async function runIsolatedInvestigator({
  agentName,
  systemPrompt,
  rawLogs,
  providerOrder,
  mockFallback,
}) {
  const userContent = buildLogsUserMessage(rawLogs);

  for (const provider of providerOrder) {
    try {
      const rawContent = await callChatCompletion({
        provider,
        systemPrompt,
        userContent,
        temperature: 0.1,
      });
      const parsed = parseJsonResponse(rawContent, `${agentName} (${provider.name})`);
      return {
        ...parsed,
        provider: provider.name,
        model: provider.model,
      };
    } catch (err) {
      console.warn(
        `[${agentName}] ${provider.name} call failed, attempting fallback: ${err.message}`
      );
    }
  }

  return {
    ...mockFallback,
    provider: "Mock",
    model: "mock-fallback",
  };
}

/**
 * Realistic fallback mock outputs used strictly when LLM_API_KEY is missing.
 * Keeps Threat and Counter Investigator perspectives realistically distinct per scenario.
 */
function normalizeVerdict(value) {
  const str = String(value ?? "").trim();
  const match = Array.from(VALID_VERDICTS).find(
    (verdict) => verdict.toLowerCase() === str.toLowerCase()
  );
  return match ?? "Insufficient Evidence";
}

function normalizeStringArray(value) {
  return Array.isArray(value)
    ? value.map((item) => String(item ?? "").trim()).filter(Boolean)
    : [];
}

function parseAuditorJsonResponse(content) {
  const cleaned = stripCodeFences(content);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("Evidence Auditor returned invalid JSON.");
  }

  return {
    verdict: normalizeVerdict(parsed.verdict),
    plain_english_summary:
      typeof parsed.plain_english_summary === "string" &&
        parsed.plain_english_summary.trim()
        ? parsed.plain_english_summary.trim()
        : typeof parsed.reasoning === "string" && parsed.reasoning.trim()
          ? parsed.reasoning.trim()
          : "The auditor reviewed the available records and issued this verdict.",
    reasoning:
      typeof parsed.reasoning === "string" && parsed.reasoning.trim()
        ? parsed.reasoning.trim()
        : "Evidence Auditor completed evaluation with no reasoning provided.",
    contradictions: normalizeStringArray(parsed.contradictions),
    missing_evidence: normalizeStringArray(parsed.missing_evidence),
  };
}

/**
 * Calls the Evidence Auditor AFTER both isolated investigators complete and
 * deterministic citation validation has run in /backend/validator.js.
 * Gracefully falls back across configured providers and then Mock Mode.
 */
async function runEvidenceAuditor({
  rawLogs,
  threatReport,
  counterReport,
  citationValidation,
  providerOrder,
  mockFallback,
}) {
  const userContent = buildAuditorUserMessage({
    rawLogs,
    threatReport,
    counterReport,
    citationValidation,
  });

  for (const provider of providerOrder) {
    try {
      const rawContent = await callChatCompletion({
        provider,
        systemPrompt: EVIDENCE_AUDITOR_PROMPT,
        userContent,
        temperature: 0.1,
      });
      const parsed = parseAuditorJsonResponse(rawContent);
      return {
        ...parsed,
        provider: provider.name,
        model: provider.model,
      };
    } catch (err) {
      console.warn(
        `[Evidence Auditor] ${provider.name} call failed, attempting fallback: ${err.message}`
      );
    }
  }

  return {
    ...mockFallback,
    provider: "Mock",
    model: "mock-fallback",
  };
}

function buildMockAuditorVerdict(scenarioId, citationValidation) {
  const mocks = {
    "scenario-1-malicious": {
      verdict: "Malicious",
      plain_english_summary:
        "An attacker broke in, stole customer data, sent it outside, and covered their tracks without approval.",
      reasoning:
        "Verified telemetry establishes a complete, unauthorized intrusion kill chain: 47 external brute-force failures against svc_deploy followed by legacy-token MFA bypass (LOG-003, LOG-004), root privilege escalation via sudoers wildcard abuse (LOG-006), credential file reads (LOG-007), 2.4GB staging and outbound TLS exfiltration to a 2-day-old external domain (LOG-008–LOG-010), and anti-forensic cleanup with no approved change ticket (LOG-011, LOG-012).",
      contradictions: [
        "Counter Investigator notes outbound traffic used standard port 443 TLS, conflicting with a 2-day-old domain immediately after /etc/shadow access.",
        "No approved change tickets or maintenance windows exist for svc_deploy (LOG-012).",
      ],
      missing_evidence: [
        "Decrypted TLS payload inspection or DLP hash confirming exact contents of the 2.58GB outbound transfer.",
        "IdP audit logs explaining how legacy token MFA bypass remained enabled for svc_deploy.",
      ],
    },
    "scenario-2-benign": {
      verdict: "Likely Benign",
      plain_english_summary:
        "This matches an approved, signed nightly backup moving files only to the internal backup server.",
      reasoning:
        "Every high-severity alert is corroborated by authorization and integrity controls: approved ServiceNow ticket CHG-0049182 covering the exact window (LOG-001, LOG-009), scheduled task under a machine-bound gMSA with valid corporate code-signing and CMDB-matched hash (LOG-002, LOG-003, LOG-005, LOG-007), internal-only transfer to backup-vault-01.corp.local, verified checksum, and zero external egress (LOG-006, LOG-008, LOG-010).",
      contradictions: [
        "PowerShell and 7z alerts look suspicious in isolation, but contradict valid code-signing (LOG-003) and zero external egress (LOG-010).",
      ],
      missing_evidence: [
        "Historical baseline confirming 18,420 files in 120s matches prior quarterly migrations.",
        "Backup vault-side retention confirmation verifying immutable storage.",
      ],
    },
    "scenario-3-insufficient": {
      verdict: "Insufficient Evidence",
      plain_english_summary:
        "An after-hours login lacked location, MFA, and device logs, so we cannot confirm safety or attack.",
      reasoning:
        "Neither compromise nor benign authorization can be proven from the available logs. While the after-hours password-only login (LOG-001) and collector outage (LOG-003) warrant follow-up triage, the session only opened a read-only dashboard with zero exports and logged out normally (LOG-004, LOG-005).",
      contradictions: [
        "After-hours login with offline collectors suggests risk, while read-only viewing and normal logout appear benign.",
      ],
      missing_evidence: [
        "Source IP address and geolocation for session sess_7f31a9 (truncated in LOG-002).",
        "MFA provider logs verifying whether a second factor was challenged or bypassed.",
        "VPN concentrator logs and endpoint EDR telemetry for elena.martinez's workstation.",
      ],
    },
  };

  const base = mocks[scenarioId] ?? {
    verdict: "Insufficient Evidence",
    plain_english_summary:
      "Not enough verified evidence in these logs to confirm whether activity was safe or harmful.",
    reasoning:
      "Mock fallback verdict: insufficient scenario-specific metadata to issue a definitive ruling.",
    contradictions: [],
    missing_evidence: [
      "Complete endpoint, network, and identity telemetry for independent verification.",
    ],
  };

  const invalidAll = [
    ...(citationValidation?.threat?.invalidIds ?? []),
    ...(citationValidation?.counter?.invalidIds ?? []),
  ];

  if (invalidAll.length > 0) {
    return {
      ...base,
      contradictions: [
        ...base.contradictions,
        `Deterministic validator flagged invalid/hallucinated cited log ID(s): ${Array.from(new Set(invalidAll)).join(", ")}. Claims relying on those IDs were discounted.`,
      ],
    };
  }

  return base;
}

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

function stripControlChars(value) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function normalizeLogEntry(log, index) {
  const safe =
    typeof log === "string"
      ? { message: log }
      : log && typeof log === "object" && !Array.isArray(log)
        ? log
        : { message: String(log ?? "") };

  const rawId = safe.id ?? safe.log_id;
  const id =
    stripControlChars(rawId)
      .trim()
      .toUpperCase()
      .slice(0, 32) || `LOG-${String(index + 1).padStart(3, "0")}`;
  const timestamp =
    stripControlChars(safe.timestamp ?? safe.time)
      .trim()
      .slice(0, 64) || new Date().toISOString();
  const source =
    stripControlChars(safe.source ?? safe.src)
      .trim()
      .slice(0, 80) || "custom-upload";
  const message =
    stripControlChars(safe.message ?? safe.msg ?? safe.event ?? safe.action)
      .trim()
      .slice(0, MAX_LOG_MESSAGE_LEN) || "Raw log entry";
  const hasExplicitSeverity = Boolean(
    stripControlChars(safe.severity ?? safe.level).trim()
  );
  const severity = hasExplicitSeverity
    ? stripControlChars(safe.severity ?? safe.level)
      .trim()
      .toUpperCase()
      .slice(0, 16)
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

function normalizeCustomLogs(input) {
  const rawList =
    typeof input === "string"
      ? input
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => ({ message: line }))
      : input;

  if (!Array.isArray(rawList) || rawList.length === 0) {
    return { error: "customLogs must be a non-empty array or raw text lines." };
  }

  if (rawList.length > MAX_CUSTOM_LOGS) {
    return {
      error: `Too many custom logs (max ${MAX_CUSTOM_LOGS} entries per request).`,
    };
  }

  return {
    logs: rawList.map((entry, index) => normalizeLogEntry(entry, index)),
  };
}

function buildMockInvestigation(scenarioId, rawLogs) {
  const mocks = {
    "scenario-1-malicious": {
      threat: {
        headline: "External brute-force led to root takeover and 2.4GB data theft.",
        summary: "External brute-force led to root takeover and 2.4GB data theft.",
        claims: [
          {
            statement: "47 failed logins preceded legacy-token MFA bypass login.",
            cited_log_ids: ["LOG-003", "LOG-004"],
          },
          {
            statement: "Root archived customer data and exfiltrated 2.58GB externally.",
            cited_log_ids: ["LOG-006", "LOG-008", "LOG-010"],
          },
        ],
        technical_analysis:
          "Inbound spike from 185.220.101.47 (AS205100) using python-requests/2.31.0 targeted svc_deploy before bypassing MFA via legacy token (LOG-001–LOG-004). Session escalated to euid=0 via sudoers wildcard abuse on prod-app-04, read /etc/shadow and prod-db-credentials.env, compressed /var/lib/customer_exports/ into /tmp/.cache_dump.tar.gz, resolved 2-day-old domain sync-node-84x.xyz (91.214.124.88), sent 2,576,980,377 bytes over TLS, and truncated bash history with zero approved change tickets (LOG-005–LOG-012).",
        confidence: "High",
      },
      counter: {
        headline: "No approved ticket or benign evidence explains this activity.",
        summary: "No approved ticket or benign evidence explains this activity.",
        claims: [
          {
            statement: "No change ticket or maintenance window authorizes svc_deploy.",
            cited_log_ids: ["LOG-012"],
          },
          {
            statement: "Port 443 TLS targeted a newly registered external domain.",
            cited_log_ids: ["LOG-009", "LOG-010"],
          },
        ],
        technical_analysis:
          "Although svc_deploy occasionally runs archiving tasks during deployments and used standard TLS port 443, LOG-012 confirms zero approved ITSM change tickets. Missing valid code-signing signatures, gMSA bindings, or MFA verification leaves no defensible benign explanation.",
        confidence: "Low",
      },
    },
    "scenario-2-benign": {
      threat: {
        headline: "PowerShell read 18,420 finance files and compressed staging archive.",
        summary: "PowerShell read 18,420 finance files and compressed staging archive.",
        claims: [
          {
            statement: "EDR flagged rapid file reads by PowerShell script.",
            cited_log_ids: ["LOG-003", "LOG-004"],
          },
          {
            statement: "7z compression and staging deletion resemble data staging.",
            cited_log_ids: ["LOG-005", "LOG-008"],
          },
        ],
        technical_analysis:
          "Sequential reads across D:\\FinanceShares\\Q1-Q4_Ledgers\\ (18,420 files in 120s) followed by 7z.exe archiving into E:\\Staging\\CHG0049182_fin_archive.7z triggered anomaly rules. However, no failed logins, privilege abuse, or external egress occurred.",
        confidence: "Low",
      },
      counter: {
        headline: "Approved change ticket confirms scheduled internal finance backup.",
        summary: "Approved change ticket confirms scheduled internal finance backup.",
        claims: [
          {
            statement: "Ticket CHG-0049182 authorized this signed backup script.",
            cited_log_ids: ["LOG-001", "LOG-003"],
          },
          {
            statement: "Data moved internally with zero external network egress.",
            cited_log_ids: ["LOG-006", "LOG-010"],
          },
        ],
        technical_analysis:
          "ServiceNow ticket CHG-0049182 covers filesrv-fin-02 from 01:00Z to 03:30Z (LOG-001, LOG-009). Task \\CorpBackup\\FinanceArchiveSync ran under machine-bound gMSA CORP\\svc_veeam_bkp with VALID_CORP_CODESIGN and CMDB-matched SHA-256 hash (LOG-002, LOG-003, LOG-005, LOG-007). 13.8 GiB transferred strictly to backup-vault-01.corp.local (10.10.99.10:6162) with checksum verification.",
        confidence: "High",
      },
    },
    "scenario-3-insufficient": {
      threat: {
        headline: "After-hours login occurred while key security logs were offline.",
        summary: "After-hours login occurred while key security logs were offline.",
        claims: [
          {
            statement: "Password-only login happened outside normal working hours.",
            cited_log_ids: ["LOG-001"],
          },
          {
            statement: "MFA, VPN, and endpoint feeds stopped reporting earlier.",
            cited_log_ids: ["LOG-002", "LOG-003"],
          },
        ],
        technical_analysis:
          "User elena.martinez authenticated via PASSWORD_ONLY_LOGGED at 03:42:11Z (normal hours 08:00–18:00 EST). Reverse proxy truncation hid src_ip (LOG-002), while mfa-provider-feed, vpn-concentrator-01, and edr-workstation-agent went silent at 02:55:00Z (LOG-003), creating a 47-minute blind spot.",
        confidence: "Low",
      },
      counter: {
        headline: "Brief read-only dashboard visit ended normally with no exports.",
        summary: "Brief read-only dashboard visit ended normally with no exports.",
        claims: [
          {
            statement: "Session only viewed one read-only summary dashboard.",
            cited_log_ids: ["LOG-004"],
          },
          {
            statement: "User logged out normally after five minutes.",
            cited_log_ids: ["LOG-005"],
          },
        ],
        technical_analysis:
          "Session sess_7f31a9 opened /analytics/quarterly-summary with read_only=true and exports=0 (LOG-004), then terminated normally after 5m08s (LOG-005). Because IP, MFA, VPN, and EDR logs are absent, benign remote work cannot be conclusively verified.",
        confidence: "Low",
      },
    },
  };

  if (mocks[scenarioId]) {
    return mocks[scenarioId];
  }

  const highOrCrit = rawLogs.filter(
    (log) => log.severity === "CRITICAL" || log.severity === "HIGH"
  );
  const firstId = rawLogs[0]?.id ?? "LOG-001";
  const lastId = rawLogs[rawLogs.length - 1]?.id ?? firstId;
  const suspiciousIds =
    highOrCrit.length > 0
      ? highOrCrit.slice(0, 3).map((log) => log.id)
      : [firstId];
  const benignCandidates = rawLogs.filter((log) =>
    /ticket|change|chg-|approved|backup|scheduled|signed|internal|read.?only|info/i.test(
      `${log.source} ${log.message} ${log.severity}`
    )
  );
  const counterIds =
    benignCandidates.length > 0
      ? benignCandidates.slice(0, 3).map((log) => log.id)
      : [lastId];

  return {
    threat: {
      summary:
        highOrCrit.length > 0
          ? `Mock Threat Analysis (Custom Logs): ${highOrCrit.length} high/critical event(s) require immediate triage for possible unauthorized activity or security policy violation.`
          : "Mock Threat Analysis (Custom Logs): No critical/high severity alerts found, though unusual timing or incomplete logging warrants cautious review.",
      claims: [
        {
          statement:
            highOrCrit.length > 0
              ? `Elevated severity entries (${suspiciousIds.join(", ")}) indicate potentially suspicious activity in the submitted custom log batch.`
              : `Initial custom log entry (${firstId}) was flagged for baseline anomaly review.`,
          cited_log_ids: suspiciousIds,
        },
        ...(rawLogs.length > 1
          ? [
            {
              statement: `Sequence terminates at ${lastId}; verify whether downstream alerts or unauthorized changes followed.`,
              cited_log_ids: [lastId],
            },
          ]
          : []),
      ],
      confidence: highOrCrit.length >= 2 ? "Medium" : "Low",
    },
    counter: {
      summary:
        benignCandidates.length > 0
          ? "Mock Counter Analysis (Custom Logs): One or more entries reference operational context, low severity, or potential authorized activity that could explain the alert."
          : "Mock Counter Analysis (Custom Logs): No explicit change ticket or approval artifact is present in the submitted batch, though isolated events alone may still reflect routine operations.",
      claims: [
        {
          statement:
            benignCandidates.length > 0
              ? `Event(s) ${counterIds.join(", ")} suggest possible legitimate operational context or non-destructive activity.`
              : `Available custom entry ${counterIds[0]} does not by itself confirm malicious intent without corroborating context.`,
          cited_log_ids: counterIds,
        },
      ],
      confidence: benignCandidates.length > 0 ? "Medium" : "Low",
    },
  };
}

app.get("/health", (_req, res) => {
  return res.status(200).json({ status: "ok" });
});

app.get("/api/health", (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.json({ status: "ok", service: "cybershield-backend" });
  }
  const { gemini, groq } = getProviderConfigs();
  return res.json({
    status: "ok",
    service: "cybershield-backend",
    checkpoint: 4,
    providers: {
      geminiConfigured: Boolean(gemini),
      groqConfigured: Boolean(groq),
      geminiModel: gemini?.model || process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
      groqModel: groq?.model || process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    },
  });
});

app.get("/api/scenarios", (_req, res) => {
  try {
    const scenarios = loadScenarios();
    res.json({ scenarios });
  } catch (err) {
    console.error("Failed to load scenarios:", err);
    res.status(500).json({ error: "Failed to load scenarios." });
  }
});

app.get("/api/scenarios/:id", (req, res) => {
  try {
    const scenarios = loadScenarios();
    const scenario = scenarios.find((item) => item.id === req.params.id);
    if (!scenario) {
      return res.status(404).json({ error: "Scenario not found." });
    }
    return res.json({ scenario });
  } catch (err) {
    console.error("Failed to load scenario:", err);
    return res.status(500).json({ error: "Failed to load scenario." });
  }
});

app.post("/api/investigate", investigateLimiter, async (req, res) => {
  const { scenarioId, customLogs } = req.body ?? {};

  let activeScenarioId;
  let rawLogs;

  if (customLogs !== undefined) {
    const validated = normalizeCustomLogs(customLogs);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    activeScenarioId = "custom-logs";
    rawLogs = validated.logs;
  } else {
    const scenarios = loadScenarios();
    const scenario = scenarios.find((item) => item.id === scenarioId);
    if (!scenario) {
      return res.status(404).json({ error: "Scenario not found." });
    }
    activeScenarioId = scenario.id;
    rawLogs = scenario.logs;
  }

  const mockData = buildMockInvestigation(activeScenarioId, rawLogs);

  // Strict Context Isolation & Multi-Model Routing:
  //   - Threat Investigator: Gemini -> Groq -> Mock
  //   - Counter Investigator: Groq -> Gemini -> Mock
  const [threatResult, counterResult] = await Promise.all([
    runIsolatedInvestigator({
      agentName: "Threat Investigator",
      systemPrompt: THREAT_INVESTIGATOR_PROMPT,
      rawLogs,
      providerOrder: getProviderOrder("gemini-first"),
      mockFallback: mockData.threat,
    }),
    runIsolatedInvestigator({
      agentName: "Counter Investigator",
      systemPrompt: COUNTER_INVESTIGATOR_PROMPT,
      rawLogs,
      providerOrder: getProviderOrder("groq-first"),
      mockFallback: mockData.counter,
    }),
  ]);

  // Deterministic citation verification gate (100% plain JS, NO LLM calls).
  const threatValidation = verifyLogCitations(
    collectCitedIds(threatResult),
    rawLogs
  );
  const counterValidation = verifyLogCitations(
    collectCitedIds(counterResult),
    rawLogs
  );

  const citationValidation = {
    verifiedBy: "/backend/validator.js",
    allValid: threatValidation.allValid && counterValidation.allValid,
    threat: threatValidation,
    counter: counterValidation,
  };

  // Evidence Auditor: Groq (fast adjudication) -> Gemini -> Mock
  const mockAuditor = buildMockAuditorVerdict(
    activeScenarioId,
    citationValidation
  );
  const auditorResult = await runEvidenceAuditor({
    rawLogs,
    threatReport: threatResult,
    counterReport: counterResult,
    citationValidation,
    providerOrder: getProviderOrder("groq-first"),
    mockFallback: mockAuditor,
  });

  const liveProviders = [
    threatResult.provider,
    counterResult.provider,
    auditorResult.provider,
  ].filter((p) => p !== "Mock");
  const distinctLive = Array.from(new Set(liveProviders));
  const modeLabel =
    distinctLive.length >= 2
      ? "live-multi-model"
      : distinctLive.length === 1
        ? "live"
        : "mock";

  return res.json({
    checkpoint: 4,
    mode: modeLabel,
    providers: {
      threat: threatResult.provider,
      counter: counterResult.provider,
      auditor: auditorResult.provider,
    },
    scenarioId: activeScenarioId,
    contextIsolation: {
      enforced: true,
      executedInParallel: true,
      threatSawCounterOutput: false,
      counterSawThreatOutput: false,
    },
    threatInvestigator: threatResult,
    counterInvestigator: counterResult,
    citationValidation,
    evidenceAuditor: auditorResult,
  });
});

// 404 handler for unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Unified production hosting: serve built React/Vite bundle from /frontend/dist
const FRONTEND_DIST = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, "index.html"));
  });
}

// Global error handler — returns clean JSON, never stack traces or HTML pages
app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err)) {
    return res.status(400).json({ error: "Malformed JSON request body." });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body exceeds the 64kb limit." });
  }
  if (err?.status === 403) {
    return res.status(403).json({ error: err.message || "Forbidden." });
  }
  console.error("[Server Error]", err?.message || err);
  return res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, () => {
  const { gemini, groq } = getProviderConfigs();
  const status = [
    gemini ? `Gemini (${gemini.model})` : "Gemini: off",
    groq ? `Groq (${groq.model})` : "Groq: off",
  ].join(" | ");
  console.log(
    `CyberShield 2.0 backend running at http://localhost:${PORT} [${status}] | Allowed origins: ${Array.from(allowedOriginsSet).join(", ")}`
  );
});
