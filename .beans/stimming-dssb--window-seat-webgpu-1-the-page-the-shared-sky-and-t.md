---
# stimming-dssb
title: 'Window seat WebGPU 1: the page, the shared sky and the window'
status: todo
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T12:02:28Z
updated_at: 2026-12-23T12:02:55Z
parent: stimming-o22d
---

- [ ] `window/next.html` starts on WebGPU, and on the WebGL2 backend with `?gl`
- [ ] The hours and the seat's geometry come from one file, read by both versions
- [ ] The shared baked sky (`atmosphere-tsl.ts`) at 11 km, the sun or moon, stars, and a plain ground
- [ ] A plain stand-in for the wall and frame
- [ ] It draws only on a change
- [ ] Compared with the current toy at each hour; no console errors; tests pass
- [ ] docs/toys/window.md
- [ ] Tom's look

## Notes for the build

- No code is written yet. The shared modules were read first.
- The build needs one line in `tools/build.mjs`: `window: ['next']` in `extras`. A running `npm run dev` must restart to see it.
- `tools/assemble-site.mjs` publishes a second page only when it is in `PUBLIC_NESTED_HTML`. Leave `window/next.html` out.
- The hours (`HOURS`) and the seat (`WIN`, `EYE`, `AIM`, `FOV`, `ROLL`) sit in `window/src/main.ts`. Move them to files of their own; do not copy them.
- The current world looks along +z, a mirror of three.js. Use -z in the new one, so meshes keep their normals.
- The current frame ends with `1 - exp(-3.2 c)`, a 2.2 gamma and a soft S-curve in `cabinFS`. Use the same curve, or the two do not compare.
- The baked sky holds the light in the air, not what the air lets through. The ground needs that from `A.density` and `A.extinction`.
