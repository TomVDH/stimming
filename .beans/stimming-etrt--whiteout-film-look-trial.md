---
# stimming-etrt
title: 'Whiteout: Film look (trial)'
status: completed
type: task
priority: normal
tags:
    - toy:whiteout
created_at: 2026-12-13T21:37:19Z
updated_at: 2026-12-14T20:11:15Z
---

TRIAL, uncommitted, easy to remove. Film look on Whiteout: a Look setting (Lively default, Film) in Settings, wired through makeFilm from shared/film-gl.js. Film = 30 fps cap and frame blend. The camera never moves, so no shutter blur. All wiring sits in the block marked film-trial in whiteout/main.js, plus lines tagged film-trial.

## Checklist
- [x] Look row (Settings > Performance; Quality moved into it)
- [x] Cap, blend, settle frames, context loss
- [x] Headless Edge check: Lively matches baseline (max 1 of 255 on 2 px)
- [x] Tom's look; keep or remove the trial

## Summary of Changes

Tom kept Film (2026-12-14) and made it Whiteout's default look, with his values in shared/fx-presets.js.
