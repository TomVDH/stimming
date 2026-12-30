# Havoc (`havoc/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | A quiet village. For now. |
| Shelf | Slate, tag "Stimmings Lab" |
| Stage | alpha |
| Series | None |
| Accent | `oklch(0.74 0.17 38)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A miniature village by the sea. The hand holds one object from a tray and drops it: a meteorite, a shell, a bomb, a wave.
The land, the water, the houses and the cows all react.

## Rules

- All three seas stay until Tom picks one (Tom, 2026-12-24).
- The toy stays off the public site: only main-shelf toys reach it.
- No model, texture or recording from the private Havoc repo comes in: some have no cleared licence, and this repo is public.
- `src/sim/` and `src/geom/` stay pure: no three.js, no clock, no random. `tests/havoc-sim-purity.test.mjs` checks it.
- `src/sim/objects.ts` is the one table of objects.

## Direction

None yet.

## Controls

| Group | Holds |
|---|---|
| Choice | Tray: 14 objects, in groups |
| Actions | `Pause` (P), `Look` (L) tray, `View` tray, `Reset` (R), shown after a hit |
| Slider | Time of day |
| Settings | Speed, Lens, Edge, Sea colour, All settings; Performance holds Detail, Resolution, Water and more |
| Dev (`?dev`) | One closed group per part of the scene |

| Gesture | Does |
|---|---|
| Click or tap | Drops the held object |
| Drag | Turns the village; a right or two-finger drag slides it |
| Keys | Space drops, O opens the tray, 1 to 0 pick, V and Home move the view, T changes the lens, Q and E turn the isometric view, H hides the controls |
| Wheel, pinch | Zoom |

## Renderer and libraries

| | |
|---|---|
| Stack type | Compute |
| Tier | three.js WebGPU (TSL), with a WebGL 2 fallback |
| Libraries | three.js 0.187.0 and its addons (`WebGPU`, `SunLight`, `BloomNode`, `DepthOfFieldNode`, `FXAANode`, `SSAONode`, `curlNoise`) |
| Importmap | Word for word |

The New sea and the particles are compute work, so the toy takes WebGPU.
Zen and Firefox take WebGL 2 (`forceGL()` in `shared/backend.ts`); `?gpu` forces WebGPU there.

## The three seas

| Sea | How | Needs |
|---|---|---|
| Classic | The flood solver's own surface | WebGPU or WebGL 2 |
| New | Live waves on the graphics card | WebGPU |
| New Lite | The New sea, from baked waves | WebGPU and `havoc/bakes/` (768 MB, not in git) |

- Settings, Performance, Water picks one; `?water=classic`, `?water=new` or `?water=lite` opens on it.
- Without the baked files, New Lite runs as New. Without WebGPU, both run as Classic.
- `bakes/` holds `calm`, `groups`, `choppy`, `rough` and `soup`, each a `.json` and a `.bin`. They come from `lab/ocean/` in the private Havoc repo.

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `toyLoad`, `audioKit`, `sound`, `calm`, `reduced`, `onCalm`, `onReducedChange` |
| `shared/slowtv.js` | `slowTV` |

Its sea, sky, smoke, flare and film looks are its own. Each could move to a shared module, in its own bean.

## Files

| Folder | Role |
|---|---|
| `src/sim/` | The village and what happens to it: land, water, houses, debris, cows, the objects |
| `src/geom/` | Shapes as plain arrays |
| `src/view/` | What draws it; `aqua/` is the New sea, `fxstyles/` the blast looks |
| `src/ui/` | The bar, the trays, the settings and the sound |
| `src/app/` | What ties it together: build, reset, frame, water mode, quality |
| `src/qa.ts` | Test hooks on `window.__qa` |

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio, all made in code; muted by default |
| Sleep | The bus goes quiet when the toy sleeps |

## Quality and performance

| | |
|---|---|
| Pixel ratio | Own: the Detail tier times an automatic scale, 3 at most |
| Slow-frame step | Own: the automatic scale steps down on slow frames |
| Idle | Calm at 20 s, asleep at 60 s; no frame runs asleep |
| Reduced motion | The view jumps, the camera does not shake, a flash keeps a fifth of its light |
| Start-up | Five named steps on the load line |
| Measured | 2026-12-24, M3 Pro, 2420 by 1354 (the default 85%), HI, default lens, overview: Classic 14.5 to 16 ms, New 15 to 20 ms a frame. Another app shared the graphics card |

## State and storage

| Key | Holds |
|---|---|
| `stimming.havoc.object` | The held object |
| `stimming.havoc.<section>-<row>` | One settings row each |
| `stimming.havoc.sound` | Sound on or off |

## Attributions

None beyond the libraries. The tray pictures are drawn from the toy's own models.

## Tests and QA

`tests/havoc-*.test.mjs`, moved from the private repo. The shell tests need `npm run build` first.

## Known issues

- Classic keeps a foam ring after a hit in water; the New sea's ring is smaller and fades sooner.
- At night the New sea's cut face glows brighter than its surface.
- Classic shows thin beige dashes and pale blobs along the top of the cut face.

## Legacy build

None.

## History

| | |
|---|---|
| Bean | `stimming-emmr` |
| Before | The Toy in the private Havoc repo; an untyped copy of the same source stood on `main` first (`stimming-7y05`) |
