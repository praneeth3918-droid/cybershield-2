---
name: ui-cross-checker
description: Automatically cross-checks UI, layout, component, and styling tasks against web-design-guidelines, .ai-skills/hallmark/, .ai-skills/ark-ui/, and .ai-skills/web-resources.md before finalizing frontend changes. Use whenever building, redesigning, reviewing, or polishing any React, Tailwind, or CSS UI.
---
# UI Cross-Checker Workflow
Before finishing any frontend or UI change:
1. **Guidelines Check:** Verify layout, spacing, contrast, responsiveness, and hierarchy against `.agents/skills/web-design-guidelines/SKILL.md`.
2. **Component & Accessibility Check:** Check `.ai-skills/ark-ui/` for accessible interaction patterns (keyboard support, focus states, modals, tabs, tooltips) and adapt cleanly to React + Vite + Tailwind CSS.
3. **Visual Polish Check:** Check `.ai-skills/hallmark/` and `.ai-skills/web-resources.md` for clean modern UI patterns.
4. **Safety Check:** Never import directly from `.ai-skills/` or `.agents/`. Copy/adapt patterns cleanly into `frontend/src/` and do not break existing API/backend integration.
