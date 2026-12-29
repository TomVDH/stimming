---
# stimming-r60v
title: 'Tarp wrap: Film look (trial)'
status: in-progress
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-13T21:42:04Z
updated_at: 2026-12-14T20:13:33Z
---

TRIAL, uncommitted, easy to remove. Film look on Tarp wrap: a Look setting (Lively default, Film) after Fog in Settings, wired through makeFilm from shared/film-gl.js. Film = 30 fps cap, frame blend, shutter blur from the camera (turn, move, crane), eye-to-tarp distance for depth. All wiring sits in the block marked film-trial in tarpwrap/main.js, plus lines tagged film-trial. Film overrides the Dev Frame rate row while on; no Film with reduced motion.

## Checklist
- [x] Look row (Settings > Performance; Quality moved into it)
- [x] Cap, blend, blur, settle frames, context loss, slow-frame watch
- [x] Headless Edge check: Lively matches baseline
- [x] docs/toys/tarpwrap.md Settings line
- [ ] Tom's look; keep or remove the trial
