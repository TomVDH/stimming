---
# stimming-yzak
title: 'Shader bench: WebGPU pictures for the five cards with a hidden twin'
status: in-progress
type: task
priority: normal
created_at: 2026-12-27T07:02:48Z
updated_at: 2026-12-27T08:12:49Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Port them, one card at a time'. Each card on Tom's word, most-used first. The page's backend switch must work on each.

- [x] Water (water-tsl)
- [x] World precipitation (precipfield-tsl)
- [ ] Pane drops (wetglass-tsl)
- [ ] Volume noise (volnoise-tsl)
- [ ] Fluid 3D (fluid3d-tsl)

## Water (2026-12-27)

- The Lake model draws on WebGPU first: `shaderbench/waterbench.js` builds the same lake from `water-tsl.ts` and `sky-tsl.ts`. WebGL2 stays, from `water.js` and `sky.js`.
- The card has a Backend row on Lake. The page's WebGL2 switch and a browser with no WebGPU give the WebGL2 picture. The read-out names the backend.
- The Sea model has one backend (WebGL2) and no Backend row.
- `shared/water-fx.ts`: `WATER_FX` and `WATERS_FX` name the two files in `backends`. No other change in `shared/`.
- Seen in the pane: the two backends give the same picture, with still water and with rain rings; `?gl` gives WebGL2.
- Fonts: no type change.

## World precipitation (2026-12-27)

- On Albedo the drops draw on WebGPU first: `shaderbench/scenes/throughprecip.ts` builds them from `precipfield-tsl.ts`, in the camera's space, as the WebGL2 side does. WebGL2 stays, from `precipfield.js` through `bench.js`.
- The card has a Backend row on Albedo. The page's WebGL2 switch and a browser with no WebGPU give the WebGL2 picture. The read-out names the backend.
- The Night street draws on WebGL2 only and shows no Backend row.
- `shared/precip-fx.ts`: `PRECIP_FX` names the two files in `backends`. No other change in `shared/`.
- Seen in the pane: snow and hail on WebGPU; the drops stand in the same places on both backends; `?gl` gives WebGL2.
- Open, for Tom: the finish differs. WebGL2 puts the bench's own glow, vignette and grain on the picture. WebGPU keeps the scene's own tone curve, as the Sky and weather system does.
- Fonts: no type change.
