# CyberShield 2.0 Architecture Rules
- Frontend: React + Vite + Tailwind CSS in `/frontend`.
- Backend: Node.js + Express in `/backend`.
- Context Isolation: Threat Investigator and Counter Investigator must NEVER see each other's outputs.
- Citation Verification: Every cited log ID must be verified deterministically in `/backend/validator.js` against the original JSON logs before calling the Evidence Auditor.
- Security: Keep API keys strictly inside `/backend/.env`. Never expose keys in `/frontend`.

## Local AI Skills & Reference Repos
- Scan `.ai-skills/` for relevant `.md` guides, design patterns, UI components, or skill instructions before generating new code.
- Never modify files inside `.ai-skills/`—treat them as read-only reference material.
- Never import directly from `.ai-skills/` into `frontend/` or `backend/`; instead, adapt and copy the patterns cleanly into `frontend/src/` or `backend/`.

## Automatic Skill Usage
- Always evaluate and load matching skills from `.agents/skills/` automatically on every task. Before completing any frontend change, run the `ui-cross-checker` checklist to cross-check your output against `.ai-skills/` and report briefly which skill/reference checks passed.