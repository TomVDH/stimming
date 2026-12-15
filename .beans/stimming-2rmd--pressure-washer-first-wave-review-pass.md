---
# stimming-2rmd
title: 'Pressure washer: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:washer
created_at: 2026-12-13T12:46:26Z
updated_at: 2026-12-14T20:07:46Z
parent: stimming-e74b
---

Tom's 2026-12-13 asks and answers for washer (stimming-e74b, Pressure washer section; Duplicates resolved row).

## Checklist

Fixes
- [x] Stateful loading: the intro names each build step
- [x] Small refinement of water and dirt mixing

Fidelity and PBR
- [x] Small PBR and colour pass on the moss lines

New content
- [x] Boat deck: rework the existing Deck
- [ ] New themes up to 15: tropical boardwalk, 1950s boardwalk, cathedral stained glass, church or crypt floor, fresco, modern street sidewalk, kitchen floor, carpet deep clean, more proposed
- [ ] 10 rotations per theme
- [x] Spray heads: oval, chevron, line, dot and more (Fan stays)
- [ ] Own photo scan in the browser: luminance to height, Sobel edges for grout and cracks, grime from low-frequency darkness plus edge nearness; deterministic
- [ ] Leaves blow away when spraying near
- [ ] Ambient birds and distant lawn mowers (muted with the toy's sound)
- [ ] Gobo light on the floor from shared/gobo.js (adopt only; a shared change gets its own bean)

Edu and easter eggs
- [ ] Bad Jesus fresco easter egg

## Progress (2026-12-13)

Surfaces built, committed locally, not yet compiled or seen: Kitchen floor, Tropical boardwalk, 1950s boardwalk, Sidewalk, Church floor, Stained glass, Fresco. Surface is a ribbon tray; every surface has 10 rotations. Paused before the last four themes (carpet, garage floor, cobbled street, graffiti wall) for Tom's check. Push waits on Tom.

## Patio rebuild (2026-12-13)

- [x] Reference photos: clay herringbone (bevelled arris, sand joints, flashing, efflorescence)
- [x] PBR pass: parallax joints, height-map sun shadow, bevel and chip normals, per-brick colour and roughness
- [x] Remove the compass rose; Tom picked a diamond of dark bricks, off centre
- [x] Patio grime: moss in joints, weeds, foot traffic, drip lines, leaf stains
- [x] Centrepiece: a new compass rose, centred, on about half the floors (Tom, 2026-12-13; the glyph inlay is dropped)
- [x] Tom signs off Patio (2026-12-13)

## Boat deck rebuild

- [ ] Reference photos: teak yacht decks
- [x] PBR pass: planks, caulking, kingplank
- [ ] Hidden picture: ask Tom
- [x] Grime that fits a deck
- [ ] Tom signs off Boat deck

## Pool rebuild

- [x] Reference photos: drained mosaic pools
- [x] PBR pass: tile tilt glints, blend drifts, midday light
- [x] Grime that fits a drained pool
- [x] Tom signs off Pool (2026-12-14: 'Pool is good')

## New menu icon

- [x] Tom picks D of washer-3 (2026-12-14: "lets do D"); live module, emblem, picks.json
- [ ] Static menu icon: Tom runs tools/iconstatic.mjs
