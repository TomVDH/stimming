---
# stimming-tkgm
title: 'Shader bench: guides, the generated module reference, and bench notes cut to rules'
status: completed
type: task
priority: normal
created_at: 2026-12-26T08:07:48Z
updated_at: 2026-12-26T08:09:29Z
parent: stimming-sluc
---

Plan step 8 (Tom, 2026-12-26). docs/guides/shader-bench.md and weather.md brought up to date; tools/benchdocs.mjs writes docs/reference/modules.md from the fronts; shaderbench/AGENTS.md cut to rules.

- [x] tools/benchdocs.mjs and docs/reference/modules.md, with a test that the file matches
- [x] docs/guides/shader-bench.md
- [x] docs/guides/weather.md
- [x] shaderbench/AGENTS.md cut to rules

## Summary of Changes

- `tools/benchdocs.mjs` writes `docs/reference/modules.md` (every card: files, backends, role, signals, systems, knobs). `tests/benchdocs.test.mjs` fails when it is out of date.
- `docs/guides/shader-bench.md`: how to read a card, the Systems family, the reference table, the steps to write the references again.
- `docs/guides/weather.md`: the pane's row, and the Sky and weather card as the place to see it run.
- `shaderbench/AGENTS.md` holds the rules only (25 points). The 31 notes on single cards moved, word for word, to `docs/reference/bench-cards.md`. Four stale lines on All together and the tab count were put right.
