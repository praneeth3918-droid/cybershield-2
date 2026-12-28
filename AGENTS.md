# CyberShield 2.0 Architecture Rules
- Frontend: React + Vite + Tailwind CSS in `/frontend`.
- Backend: Node.js + Express in `/backend`.
- Context Isolation: Threat Investigator and Counter Investigator must NEVER see each other's outputs.
- Citation Verification: Every cited log ID must be verified deterministically in `/backend/validator.js` against the original JSON logs before calling the Evidence Auditor.
- Security: Keep API keys strictly inside `/backend/.env`. Never expose keys in `/frontend`.