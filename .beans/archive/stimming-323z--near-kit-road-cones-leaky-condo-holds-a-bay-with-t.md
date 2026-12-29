---
# stimming-323z
title: 'Near kit: road cones; Leaky condo holds a bay with them'
status: completed
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-07T01:31:20Z
updated_at: 2026-12-14T20:13:47Z
parent: stimming-w7to
---


Tom, 2026-12-06: street "Too empty"; "Yes, start cones". Placement: "Hold the bay (Recommended)". Code home: "Near kit (Recommended)".

A new shared part, shared/megacity/near/cones.js: its own bean, Tom's yes before the edit.

## Checklist

- [x] Tom approves the design (2026-12-06: "Approve it"; docs/plans/cones.md)
- [x] cones.js: makeCones, instanced
- [x] Leaky condo: the bay between the sedan and the van; City lab: a Cones variant
- [x] Check in the pane: console clean, idle sleeps
- [x] Tom judges live (2026-12-06: "Looks good")
- [x] Docs; commit and push

## Summary of Changes

- `shared/megacity/near/cones.js`: `makeCones(keep, places, { seed })` and `CONE_H`. A worn 0.75 m cone: square rubber base with a collar, muted orange body darker at the foot, two off-white bands, a soft shadow. Four `InstancedMesh`es for any count; a tipped cone rests on its base edge and tip.
- `tarpwrap/main.js`: `CONES`, five in the bay between the sedan and the van, one tipped; in the load step The street. `tarpwrap/index.html`: a modulepreload.
- `citylab/index.html`: a Cones variant under Near.
- Docs: `docs/plans/cones.md`, `shared/AGENTS.md`, `citylab/AGENTS.md`, `docs/toys/tarpwrap.md`.
