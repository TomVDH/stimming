---
# stimming-9ehm
title: 'Railgun: Film look (trial)'
status: in-progress
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-13T22:03:25Z
updated_at: 2026-12-14T20:07:43Z
---

TRIAL, uncommitted, easy to remove. Film look on Railgun: Look (Lively default, Film) in Settings > Performance (Quality moved into it), via makeFilm from shared/film-gl.js, made on first use. Film = 30 fps cap (overrides the Dev FPS row while on), frame blend, shutter blur from the camera's turn (no depth). All wiring sits in the new file railgun/src/view/film-trial.ts plus lines tagged film-trial in loop.ts, setup.ts and view/render.ts. No cloud code touched. No Film with reduced motion. Railgun has no context-loss handler, so Film has none either.

## Checklist
- [x] Look row (Settings > Performance)
- [x] Cap, blend, blur, settle frames
- [x] Headless Edge check
- [x] docs/toys/railgun.md Settings line
- [ ] Tom's look; keep or remove the trial
