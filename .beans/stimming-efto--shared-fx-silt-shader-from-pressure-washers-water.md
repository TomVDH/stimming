---
# stimming-efto
title: 'Shared FX: silt shader from Pressure washer''s water, silt and dirt mixing'
status: todo
type: feature
priority: normal
tags:
    - toy:washer
created_at: 2026-12-13T23:12:19Z
updated_at: 2026-12-14T20:13:30Z
---

Tom, 2026-12-13: "we want the water / silt / dirt shader here as the silt shader for shared ffx".

Lift washer's muddy-water shading into a shared module (shared/silt.js or similar) for other toys to use.

Source: washer/index.html SHADE_FS mud block (silt per depth, thin-water tint, silt streaks along the flow, tide rim) and WATER_FS silt transport.

- [ ] Read the mud and water code; list its inputs (water depth, silt, flow, floor albedo) and uniforms
- [ ] Propose the module shape (GLSL chunk + JS uniform helper) to Tom
- [ ] Tom's yes before any edit in shared/
- [ ] Extract; washer adopts it with the same frame at defaults
- [ ] Add a card in fxlab
- [ ] Doc: shared/AGENTS.md and docs/toys/washer.md
