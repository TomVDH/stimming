---
# stimming-yzak
title: 'Shader bench: WebGPU pictures for the five cards with a hidden twin'
status: completed
type: task
priority: normal
created_at: 2026-12-27T07:02:48Z
updated_at: 2026-12-27T21:56:10Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Port them, one card at a time'. Each card on Tom's word, most-used first. The page's backend switch must work on each.

- [x] Water (water-tsl)
- [x] World precipitation (precipfield-tsl)
- [x] Pane drops (wetglass-tsl)
- [x] Volume noise (volnoise-tsl)
- [x] Fluid 3D (fluid3d-tsl)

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

## Pane drops (2026-12-27)

- On Albedo the Simulated pane draws on WebGPU first: `shaderbench/scenes/throughpane.ts` draws the drops of `wetglass-sim.ts` with `wetglass-tsl.ts`. WebGL2 stays, from `wetglass-sim.ts` through `bench.js`.
- The card has a Backend row on Albedo with Simulated. The page's WebGL2 switch and a browser with no WebGPU give the WebGL2 picture. The read-out names the backend.
- The Analytic pane (`glassrain.js`) has no WebGPU file. It draws on WebGL2 only and shows no Backend row. The Field scene is the same.
- `shared/glass-fx.ts`: `WETGLASS_FX` and `GLASSES_FX` name the two files in `backends`. No other change in `shared/`.
- Seen in the pane: drops, runs and mist on both backends; a drag wipes the pane on WebGPU; `?gl` gives WebGL2; Analytic and Field draw as before.
- Open, for Tom: the finish differs, as on World precipitation. WebGL2 has the bench's glow, vignette and grain, and Train Ride's bokeh behind the mist. WebGPU keeps the scene's own tone curve and a plain soft copy behind the mist.
- Fonts: no type change.

## Volume noise (2026-12-27)

- The card draws on WebGPU first: `shaderbench/noisebench.js` reads the baked atlas of `volnoise-tsl.ts`, or the noise itself at size 0. WebGL2 stays, from `volnoise.js` through `bench.js`.
- The card has a Backend row. The page's WebGL2 switch and a browser with no WebGPU give the WebGL2 picture. The read-out names the backend.
- `shared/volnoise-fx.ts`: `VOLNOISE_FX` names the two files in `backends`. No other change in `shared/`.
- Seen in the pane: the three panels show the same shapes in the same places on both backends; one channel alone; size 128 is finer; `?gl` gives WebGL2. Not seen: the Not baked look.
- Open, for Tom: the finish differs, as on the two cards before. WebGL2 has the bench's glow, vignette, grain and tone curve. WebGPU shows the slice as plain linear light.
- Fonts: no type change.

## Fluid 3D (2026-12-27)

- The card runs on WebGPU first: `shaderbench/fluid3dbench.js` runs `fluid3d-tsl.ts` in compute, with the same source, dye pass and march as the WebGL2 side. WebGL2 stays, from `fluid3d.js`.
- The card's Backend row now switches the gas. The page's WebGL2 switch and a browser with no WebGPU give the WebGL2 picture. The read-out names the backend.
- No change in `shared/`: `FLUID3D_FX` named the two files already.
- Seen in the pane: the gas rises with a warm core on both backends, in the same place and with the same finish; `?gl` gives WebGL2.
- Fonts: no type change.

## Summary of Changes

The five cards with a hidden WebGPU file draw on WebGPU first: Water (Lake), World precipitation (Albedo), Pane drops (Simulated on Albedo), Volume noise and Fluid 3D. Each keeps WebGL2 as the other backend, has a Backend row, and follows the page's backend switch.

Open, for Tom: on World precipitation, Pane drops and Volume noise the WebGL2 side has the bench's own finish (glow, vignette, grain) and the WebGPU side has none.
