---
# stimming-tz6a
title: 'Shared handles: Signal Stim ring, knob, grip and arc sliders'
status: completed
type: feature
priority: normal
created_at: 2026-12-14T07:19:23Z
updated_at: 2026-12-14T07:30:20Z
parent: stimming-a5rs
---

Tom, 2026-12-13: "those rotation handles return in wind tunnel -- may return in other toys -- can we signal stim style them".

One shared module, shared/handles.ts, for on-stage selection handles in the Signal Stim look: the selection ring, the turn knob with 15-degree snap ticks, the size grip, and arc sliders on the ring. It draws on a 2D canvas, hit-tests, and maps a drag to a value. Prism moves first; Wind tunnel adopts it in its own chat.

- [x] Propose one design: a screenshot of Prism, lamp selected, arcs showing
- [x] Tom's yes on the design
- [x] Build shared/handles.ts with a tools/build.mjs entry
- [x] Prism uses the module, same behaviour
- [x] shared/AGENTS.md Files row and DESIGN.md (Prism has no toy doc)
- [x] Commit and push

## Summary of Changes

shared/handles.ts draws the ring, knob, snap ticks with a degree readout, size grip and arc sliders in the Signal Stim look, and hit-tests and maps arc drags. Prism draws its ring and lamp arcs through it; hit and drag maths are unchanged. DESIGN.md has a Handles section; shared/AGENTS.md a Files row. Wind tunnel adopts it in its own chat (its ring is in a shader today).
