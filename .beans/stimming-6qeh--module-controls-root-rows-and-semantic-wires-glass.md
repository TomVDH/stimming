---
# stimming-6qeh
title: 'Module controls: root rows and semantic wires, Glass rain first'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-06T19:44:44Z
updated_at: 2026-12-06T19:48:22Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "doesnt a shared module come with a root list of master controls? Where we than combine or wire these root controls into semantic labels such as 'train speed etc' -- can we please STANDARDIZE that and also ensure we have a info label as to which root settins are used, multipled, operand'd for a semantic control". Picked: "Yes, pilot Glass rain" (his yes for the shared/ change).

Shape: DEV_ROWS[mod] lists the roots (module arguments). DEV_WIRES[mod][call] lists a toy's semantic rows, the roots it fixes, and each wire's formula; drive() computes the roots. FX lab shows semantic rows with their formulas, then the roots, moving live.

- [x] DEV_ROWS.glass: the roots of grBeads, grRuns and grFog
- [x] DEV_WIRES.glass: Train Ride and Window seat calls
- [x] FX lab card reads them: semantic rows, formula lines, live roots, a Module call with free roots
- [x] tests/devwires.test.mjs
- [x] Rule line in docs/standards/code.md and shared/AGENTS.md
- [ ] Tom's look
- [ ] Other modules, one at a time
