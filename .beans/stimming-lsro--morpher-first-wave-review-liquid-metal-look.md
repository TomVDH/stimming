---
# stimming-lsro
title: 'Morpher: first-wave review, liquid-metal look'
status: completed
type: feature
priority: normal
tags:
    - toy:morpher
created_at: 2026-12-13T12:46:51Z
updated_at: 2026-12-14T01:59:37Z
parent: stimming-e74b
---

Tom's first-wave ask for Morpher: a liquid-metal look in the spirit of the raymarched metaball shader he pasted (review JSON ____reviews/morpher.json).

Answers (2026-12-13): licence unclear, so write our own in the same spirit; credit the inspiration; add as a mode first, default if it wins; keep the cursor pull.

- [x] Metal look as a Look setting: our own shader, same field, same pull and blobs
- [x] Tom: 'not the metallic shading, the 3D liquid shading'; Metal becomes Liquid: 3D beads, shadows, translucent rims
- [x] Screenshot for Tom
- [x] Credit the inspiration in CREDITS.md
- [x] Update docs/toys/morpher.md
- [x] Tom picks: Liquid is the default (Tom: 'the 3d blobs is the upgrade we wanted')
- [x] Tom: 'fix the stray smudges, flatten the look ever so slightly'; beads 18% lower, higher key light, panel shadow fades with distance

- [x] Tom: 'less latexy look -- more a glowing goo or mass'; inner glow by thickness, translucent rims, dim sheen, coloured halo, no cast shadow
- [x] Tom: 'reduce the glow slightly, a bit higher quality', no specular glints; Changing 'way slower' (6.5 s hold, slower spring)
- [x] Tom: 'the shapes change way too quickly'; Changing holds 15 s, morph spring slowed further
- [x] Tom: shapes 'slowly convulse and breathe' through Changing, not fully static
- Colour: no change; it already turns round OKLCH once a minute (closed by final slate)

## Summary of Changes

Morpher's look is now Liquid by default: the shape field stands as glossy 3D beads with short soft shadows, light through thin rims and a wet reflection, after Radiant's Metamorphosis by Paul Bakaus (MIT, credited). Candy stays as the flat option. Tom set the toy to final slate on 2026-12-13: only controls, copy and annex work remain.
