---
# stimming-y7sc
title: 'Star Chart: probe cameras and wavelength filters (paused)'
status: draft
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:57:04Z
updated_at: 2026-12-14T20:11:49Z
parent: stimming-z2kc
---


Tom, 2026-12-06: "pause this as a bean for now -- this may be a reason why we need to get star chart out to threej s".

Give Star Chart the shared probe cameras and wavelength filters that Planetarium and Deep Field have. Star Chart is raw WebGL2; the passes exist only in TSL (`shared/probecam-tsl.ts`). Paused before any code: the choice is a GLSL copy of the passes, or a Star Chart port to three.js that takes the TSL passes as they are.

## Findings

- A GLSL copy is six passes: sense (two sensor frames that ping-pong), block means, column means, the previous-input copy, show, and the band. Each one needs a twin in GLSL; each later change to a look needs two edits. The plan's parity check in FX lab is the guard.
- A new `shared/*.ts` entry in `tools/build.mjs` does not build on a running `npm run dev`; the server needs a restart. A plain `shared/*.js` runner avoids this.
- The hook points in `starchart/render.js`: `frame(v)` starts with `camera.due(now)` (else `present()` and return); FINAL's two screen draws (`tri(gl, pp ? pp.src : null)` and the post copy `tri(gl, null)`) go to the camera's input; `camera.render(now, reduced)` runs last.
- `starchart/main.js`: `probeRows('starchart', onChange)` from `shared/probeui.js`; Settings rows in group Picture; Dev rows at the end; apply after `makeRender` in `setup()` (also after a context restore); the loop keeps running while a frame is held (`again = ... || ren.held`), else the last view may never be shot.

## Checklist

- [ ] Tom picks: GLSL copy now, or the three.js port first
- [ ] Runner (GLSL `probeGl(gl)`, or the TSL module as is after a port)
- [ ] Wire into the FINAL pass; off costs nothing
- [ ] Settings › Camera and Filter, Dev rows
- [ ] Check live: Voyager, Explorer 6, a filter
- [ ] Docs: `docs/toys/starchart.md`, `shared/AGENTS.md` probecam row, plan status line
