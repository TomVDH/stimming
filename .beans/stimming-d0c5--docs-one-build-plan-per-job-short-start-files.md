---
# stimming-d0c5
title: 'Docs: one build plan per job, short start files, and a test that holds them'
status: completed
type: feature
priority: high
created_at: 2026-12-29T06:14:00Z
updated_at: 2026-12-29T07:00:00Z
---

Tom, 2026-12-29: a full review of every file an agent starts from, with clear build plans and examples. His answers are in `docs/decisions.md`. Layout approved: "Yes, rewrite them".

- [x] `AGENTS.md` under 100 lines: the job, then the file
- [x] Build plans in `docs/build/`: finish a toy, new toy, shader card; diorama, weather and moon moved there
- [x] `docs/standards/code.md`: WebGPU first, 5 s and 20 s, no freeze. `controls.md` is its own file
- [x] `shared/AGENTS.md`: one line per module; full notes in `docs/reference/shared/`
- [x] Dates and quotes out of the rule files, into `docs/decisions.md`
- [x] `tests/docs-standard.test.mjs` and `tests/toy-standard.test.mjs`, with the faults of today in `tests/toy-owed.mjs`
- [x] Moved: `docs/plans/bar-v3.md` to `docs/reference/bar.md`; the shader and split guides to `docs/reference/`
- [x] After PR 256: join its Windows loads section with Loading in `code.md`, and its new modules with the index
- [x] Second pass: `DESIGN.md`, `docs/menu.md`, `docs/reference/bar.md`; the cursor lab options go to `docs/reference/cursor-lab.md`
- [x] Tom merges (PRs 260, 261; 256 joined its own section)
