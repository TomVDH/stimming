---
# stimming-2p8e
title: 'Agents: stepped delegation scaffold for Gemini and Kimi'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T08:28:54Z
updated_at: 2026-12-07T08:31:15Z
---

Claude hands plain work to Gemini and Kimi through one wrapper, to cut Claude spend.

- [x] docs/standards/delegation.md: tiers, routing table, brief format, check step
- [x] tools/delegate.sh: headless runner for gemini and kimi, read and write modes
- [x] AGENTS.md, CLAUDE.md, GEMINI.md, docs/standards/agents.md point to it
- [x] Smoke test Kimi (read run through the wrapper)
- [ ] Smoke test Gemini: needs Tom's one-time login (run gemini)
