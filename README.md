# CyberShield 2.0

**Multi-Agent Cybersecurity Incident Investigation with Deterministic Evidence Verification**  
*Built by Team RUAH (Lead: Nalli Praneeth) for ORIGINATE 2.0*

---

## The Problem
Single-model AI security tools suffer from **confirmation bias** and **hallucinated citations**—when given ambiguous logs, one LLM often locks onto its first guess and invents supporting evidence.

## How CyberShield 2.0 Solves It
CyberShield 2.0 isolates two independent AI investigators and forces a deterministic code-based auditor to fact-check every single citation before delivering a verdict:

1. **Threat Investigator** (`gemini-3.5-flash-lite`) — Analyzes raw logs strictly for malicious intent. Zero shared context with the Counter Investigator.
2. **Counter Investigator** (`openai/gpt-oss-120b` via Groq) — Independently argues the benign / false-positive explanation.
3. **Deterministic Evidence Auditor** (`backend/validator.js`) — Verifies every cited `LOG-ID` against the actual raw JSON logs, flags contradictions, and outputs **Malicious**, **Likely Benign**, or **Insufficient Evidence**.

## Key Features
- **No-Scroll 100vh Command Center UI** — Shows the incident timeline, both isolated AI arguments, and the verified verdict in one screen.
- **Interactive Incident Flow Storyboard** — Auto-generates a color-coded visual timeline from built-in scenarios or custom uploaded JSON logs.
- **Hover-to-Investigate Triggers** — Hover any storyboard node or raw log row to launch an investigation instantly.
- **Multi-Model Live Execution + Offline Mock Mode** — Runs Gemini and Groq simultaneously in the cloud with seamless fallback to offline Mock Mode.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express.js
- **AI Providers:** Google Gemini (`gemini-3.5-flash-lite`), Groq (`openai/gpt-oss-120b`)
- **Verification:** Deterministic log-ID validator (`validator.js`)

## Quick Start
```bash
# 1. Start the backend
cd backend
npm install
# Add GEMINI_API_KEY and GROQ_API_KEY in backend/.env
node server.js

# 2. Start the frontend (new terminal)
cd frontend
npm install
npm run dev
