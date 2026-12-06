---
# stimming-klrn
title: 'Priming: docs that let an LLM make, update and port a toy'
status: todo
type: task
priority: normal
created_at: 2026-12-05T20:15:00Z
updated_at: 2026-12-06T07:23:55Z
parent: stimming-51dy
---

Tom, 2026-12-05: "we want further priming materials to make the further updating, creation etc of toys easy and a process well understood or interpretable by the LLM".

- [x] Audit what AGENTS.md, docs/standards and toy docs already say
- [x] Draft one guide per job: new toy, update a toy, port a toy (docs/guides/)
- [ ] Tom reviews

## Audit, 2026-12-05

- The rules exist, spread over 12 files. No file walks one job end to end. The guides link to the rules; they add none.
- Stale lines: docs/toy-dev-plan.md Ground rules, docs/plans/README.md Start a build, docs/plans/release-ready.md (Bar v2), docs/plans/ports.md (Playwright), code.md (800-line inline script), process.md (new-toy.mjs, npm test). docs/guides/README.md lists them. Each needs its own fix.
- Two rules live only in Claude memory, not in the repo: scene toys show the camera as Dev rows; one perf change at a time, judged live. Tom decides whether they go into docs/standards.
- AGENTS.md links docs/guides/ in Read before work (Tom, 2026-12-05: "Add the row").

Parked 2026-12-06, docs/plans/equalize.md. Draft is committed. Waits on Tom's review.
