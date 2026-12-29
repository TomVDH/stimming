---
# stimming-k9c0
title: 'Star Chart: the tray shows the rendered alpha portraits'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-11-30T18:15:35Z
updated_at: 2026-12-14T20:06:25Z
---


Tom: 'Yes, swap them in' (2026-11-30). The live tray uses the portraits from scene-portrait.js and portrait-frame.js, as on spike-identity.html, in place of the old thumbnails.

- [x] Wire the portraits into the tray
- [x] Hover loop on tray items: superseded by the Signal Brut drawings tray (Tom, 2026-12-07); the portrait loop lives only on the identity workbench
- [x] Check live; idle and reduced motion: live drawings tray checked clean in the pane; the portrait-specific idle/reduced-motion check is superseded with the portraits
- [x] Docs: starchart.md

- 2026-12-06: the tray fell back to the flat icons. The portrait frame lacked values the renderer gained later (CME, tap hit, puff, clumps, accretion, the stream path in the donor frame), so the render threw on the first star that read one. portrait-frame.js now sets them; all 51 portraits render. Tom: 'Yes, fix it'.

## Summary of Changes

Closed as superseded: the live tray uses the Signal Brut drawings, not the rendered portraits. The pane check opened the tray with a clean console and 102 tiles. The portrait hover loop remains only on the identity workbench; any new hover motion for the drawings is a separate ask.
