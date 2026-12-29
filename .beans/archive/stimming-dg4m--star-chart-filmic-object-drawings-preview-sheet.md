---
# stimming-dg4m
title: 'Star Chart: filmic object drawings, preview sheet'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-08T05:41:40Z
updated_at: 2026-12-14T20:11:28Z
---


Tom, 2026-12-07: "make drawings for all the objects in star chart and deep field too", then "go". Round 2 of 3, after Planetarium (stimming-fneg). Same look: filmic, Villeneuvian, one drawing per object, no two alike.

Files: starchart/drawings-preview.html, starchart/src/drawings.ts, chart.ts, main.ts, glyphs.ts (a comment), chart.css, docs/toys/starchart.md. starchart/icons-preview.html is an untracked earlier sheet from another agent; left untouched.

- [x] Kit: star face, spikes, flare, nebula cloud, black hole, lensed arc
- [x] 51 objects in the tray's seven groups
- [x] Three scales: hero, tray tile, 18px chip; unique defs ids per instance
- [x] Tom reviews on port 8000

## Trial in the toy (Tom, 2026-12-07: "can we trial inserting them in star chart")

- [x] Edge rule: every drawing fades out before its box edge (soft rounded-square mask); nothing bright composed against the edge (Sirius B, Stephenson 2-18 redrawn)
- [x] `starchart/src/drawings.ts`: the drawings as a module; `?drawings` swaps the tray tiles and the bar button, and skips the portrait render
- [x] `chart.ts`, `main.ts`: the two hooks; without `?drawings` nothing changes
- [x] `docs/toys/starchart.md`: file row and the trial section
- [x] Tom tries `/starchart/?drawings`

## Standard (Tom, 2026-12-07: "ensure all icons have same size -- persist this as the new standard icons for star chart")

- [x] The trial flag goes: the tray and the bar show the drawings by default
- [x] Every tray tile at one size, the well's full 96 px
- [x] No portraits render in the tray; scene-portrait stays for the identity workbench
- [x] docs/toys/starchart.md: the tray paragraph, the file rows, the Drawings section, the portrait lines

## Summary of Changes

- starchart/src/drawings.ts: 51 filmic SVG drawings, one per object, from the preview sheet's kit (star face, spikes, flare, nebula cloud, black hole, EHT ring, lensed arc, the planet kit for lit bodies). Each fades out before its box edge.
- chart.ts, main.ts: the tray and the bar draw them; one size for all; the tray's portrait pass is gone. glyphs.ts stays as the fallback.
- starchart/drawings-preview.html: the noindex tuning sheet at 320, 72 and 18 px.
- Follow-up: stimming-0j7i types drawings.ts.
