---
# stimming-ta1z
title: 'Flare stack: Film look (trial)'
status: in-progress
type: task
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-13T22:00:14Z
updated_at: 2026-12-14T20:08:23Z
---

TRIAL, uncommitted, easy to remove. Film look on Flare stack: Look (Lively default, Film) in Settings > Performance (Quality moved into it), via makeFilm from shared/film-gl.js, made on first use. Film = 30 fps cap (overrides the Dev FPS row while on), frame blend, shutter blur from the camera orbit (dist to the rig). Wiring sits in the block marked film-trial in flarestack/src/loop.ts, plus lines tagged film-trial in bar.ts and main.ts. No Film with reduced motion.

## Checklist
- [x] Look row (Settings > Performance)
- [x] Cap, blend, blur, settle frames, context loss
- [x] Headless Edge check
- [x] docs/toys/flarestack.md Settings line
- [ ] Tom's look; keep or remove the trial
