---
# stimming-eard
title: 'Audit: toy sizes, library and shared-module inventory, module lab plan (1.2)'
status: completed
type: task
priority: normal
created_at: 2026-11-29T04:51:03Z
updated_at: 2026-11-29T05:59:38Z
---

Audit for Stimming 1.2.

- [x] Measure each toy's shipped size with the shared assets it loads
- [x] Size table and outliers; propose limit changes (no standard change)
- [x] Inventory libraries, WebGL extensions, shared modules per toy
- [x] Hand-rolled code a shared module already does; gaps for new modules
- [x] Write docs/inventory-stack.md and JSON
- [x] Plan the module and shader lab; show Tom before building

- [x] Tom picks: a new modlab (2026-11-28)
- [x] Lab steps 1 and 2: value reader, glow, grade, output with coverage
- [x] Lab step 3: copies list
- [x] Lab step 4: Daytime tab
- [x] Lab step 5a: Clouds tab
- [x] Lab step 5b: Smoke tab
- [x] Lab step 5c: Precip tab
- [x] Lab step 5d: plain-module rows

Docs: docs/inventory-stack.md, docs/inventory-stack.json (tools/stackaudit.mjs), docs/plans/modulelab.md.

## Summary of Changes

- docs/inventory-stack.md and .json (tools/stackaudit.mjs): size per toy against the 2.5/5/10 MB bands with first-open notes, libraries, WebGL extensions, shared modules, hand-rolled copies, gaps. Limit changes proposed, not made.
- modlab/: a noindex workbench. Tabs for Glow, Grade, Output, Daytime, Clouds, Smoke, Precip and Plain. Each slider shows every toy's value as a tick; each tab lists users and own copies with source lines.
- Findings for follow-up beans: golden preset has the sun set; clShaftGate halves dawn rays through night; smoke.js phase comment sign; PF_RAIN faint with one lamp; Kintsugi, ShadyOS, Tornado load gl.js without onContextLoss; 16 toys copy ouAces word for word.
