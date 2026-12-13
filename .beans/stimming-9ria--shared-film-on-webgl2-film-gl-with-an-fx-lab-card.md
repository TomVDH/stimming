---
# stimming-9ria
title: 'Shared: Film on WebGL2 (film-gl) with an FX lab card'
status: in-progress
type: task
created_at: 2026-12-13T21:10:13Z
updated_at: 2026-12-13T21:10:13Z
---

Film's frame blend and shutter as a drop-in WebGL2 filter (the look only, not the finish). Follows stimming-dagk. No toy is wired yet.

Call: makeFilm(gl) once, render(now, motion) once a frame, set(look | null) for on and off. While on, the toy caps at filmDue(look.fps).

## Checklist

- [x] shared/film-gl.ts, built to shared/film-gl.js
- [x] filmNdcZ in shared/film.ts: the dist fallback for an orbit camera without depth
- [x] tests/film-gl.test.mjs and the filmNdcZ test
- [x] FX lab card Film WebGL (fxlab/filmglbench.js)
- [x] Headless Edge check on the GPU: pass-through, alpha, blur direction, a three.js host
- [x] Docs: shared/AGENTS.md, fxlab/AGENTS.md, docs/plans/shared-shaders.md
- [ ] Tom's look at fxlab/?m=filmgl
- [ ] Committed and pushed
