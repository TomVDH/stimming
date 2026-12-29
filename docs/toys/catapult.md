# Night catapult (`catapult/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.72 0.12 55)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A carrier deck at night in a swell. A jet waits on the bow catapult.
Hold to run the engines up to full afterburner. Let go at full power, and the catapult throws the jet off the bow.

## Rules

- The toy stays apart from Jet hover (366) and Apron at night (219).
- The exhaust and the deck steam run on the shared Jet exhaust, `shared/jet.js` (Tom, 2026-12-24: "Swap in shared jet"; bean `stimming-jgog`). The toy's own `gas.js` is gone.
- `fx.js` is still a copy of Jet hover's `fx.js`: the plume ribbons and the post chain.
- The jet is the Su-57 (Tom, 2026-12-24: "we'll use the su 57"). `su57.glb` is a copy of Jet hover's file, 0.6 MB, gear down.
- The ship shows navigation lights (Tom, 2026-12-24: "Lets get nav lights o nthis ship"): a white masthead light on the island's mast, a red port and a green starboard sidelight at the deck edges, a white stern light, and a red light on the mast top. Each shows only inside its sector. None stands in the home view, which looks toward the bow; the free camera shows them.
- Dim blue deck edge lights ring the flight deck, one every 9 m (Tom, 2026-12-24: "Add deck lights"). They stand on the deck plate, which is at y 1.28 on the model, along the plate's measured outline. The home view shows the starboard row.
- Small warm white lamps flank the catapult's slot, one pair every 4 m, from behind the jet to near the bow (Tom, 2026-12-24: "Catapult track lights"). The home view shows them.
- The view cuts between twelve locked-off frames, with hard cuts, long holds and a slow push in (Tom, 2026-12-24: "villeneuvian / ac8 ish camera cuts on the plane"). Five frames show the ship and not only the flight deck (Tom, 2026-12-24: "the cuts are of the ship more so than just the flight dec k"): abeam, the bow from the sea, the island from the deck, the stern quarter, from high. At rest the order mixes ship frames and jet frames. A ship frame raises the moon and the sky light 4 to 6 times, as a longer exposure does, so the hull reads (Tom, 2026-12-24: "Light the hull"); the jet frames keep the dark look. A hold cuts to the nozzles, then head on. The shot runs head on, the pass, then the island. The gap shows the empty track from above. With reduced motion there is no push in.
- The island shows no ship's name (Tom, 2026-12-24: "les take uss enterprise off of there"). The name is painted out of one texture inside `carrier.glb`. The ship shows no number either (Tom, 2026-12-24: "Remove the 65"). The island's 65 is painted out of the colour and normal textures; `dropDeckNumber` in `src/main.ts` drops the deck's 65, which is flat triangles on the bow.
- The carrier model is Tom's choice (2026-12-06). Its credit stays in `CREDITS.md` and on the credits page.

## Direction

- Step 1 is a blockout with Jet hover's exhaust as it is now (Tom, 2026-12-06).
- Step 2 is steam on the catapult track (Tom, 2026-12-06: "Steam on the track"). It is built and committed; Tom's verdict is open.
- The ship moves at real speed: a slow pitch, roll and heave. The launch is real speed too: about 3 g.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Run up` (Space, hold): run the engines up; the release fires the shot |
| Slider | None |
| How to play | Hold, let go, Space |
| Settings | Quality and Reset |
| Dev (`?dev`) | Jet exhaust: the module's rows. Camera: Camera cuts (on by default; off lets the rows set the view) and Next cut; Free camera (a drag turns the view, Shift and a drag slide the eye, the wheel moves along the view); eye along, across and height; look-at point; lens; Copy view JSON; Reset |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Hold to run up; let go at full power to launch |
| Drag | None |
| Keys | Space: as the hold |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Compute |
| Tier | three.js WebGPU (TSL) |
| Libraries | three.js 0.186.1; addons GLTFLoader, meshopt decoder, curl noise, bloom, Gaussian blur |
| Importmap | Word for word (Galaxy's Compute block) |
<!-- /gen:stack -->

The exhaust is Fire's fluid on the GPU, which needs WebGPU compute.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/jet.js` | `createJet` |
| `shared/jet-fx.js`, `shared/fxrows.js`, `shared/fx-presets.js` | `JET_FX`, `fxRows`, `fxStored` |
<!-- /gen:shared -->

`fx.js` is a copy of `jethover/fx.js`.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | The page |
| `src/main.ts` | | Boot, scene, launch, frame loop |
| `fx.js` | | Jet hover's plume ribbons and post chain |
| `load.js` | | glTF and meshopt loaders, curl noise |
| `carrier.glb` | | The carrier model, 2.56 MB |
| `su57.glb` | | The Su-57 model, 0.6 MB |
| `src/cuts.ts` | | The camera cuts: twelve fixed frames and the order they take |
| `src/navlights.ts` | | The ship's navigation lights (five sprites with a TSL material) its deck edge lights (one instanced sprite) and its catapult track lights (46 lamps, one instanced sprite) |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Full size | Standard materials | Carrier, Su-57, deflector, sea |
| Gas | Half size | `shared/jet.js` volume | The exhaust flame and soot |
| Steam | Half size | `shared/jet.js` volume, a second gas | Cold white steam along the catapult slot: a thin leak, and a burst behind the shuttle on the shot |
| Heat | Half size | `shared/jet.js` heat volume | The heat sum for the bend |
| Post | Screen | `fx.js` | Heat bend, gas over the scene, bloom, ACES, grade |

### Uniforms

The Jet exhaust rows stand in the Dev sheet (`?dev`), 26 rows in five groups, from `shared/jet-fx.ts`. A changed row is stored per toy. The start values are the module's defaults with this toy's trim (`TRIM` in `src/main.ts`): length 9, nozzle radius 0.66, spread 0.15, soot density 0.25.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`, at most 1.5, a budget of 2.2 million pixels |
| Slow-frame step | `detail()` |
| Idle | The loop stops 62 s after the last input |
| Reduced motion | No ship motion, no sway, no flicker while idle; the launch still answers |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| None | The toy stores nothing of its own yet |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| USS Enterprise CVN-65 Aircraft Carrier by Muhamad Mirza Arrafi (Sketchfab) | Model | CC BY 4.0 | Credits page |
| Sukhoi PAK FA T-50 by 42manako (Sketchfab) | Model | CC BY 4.0 | Credits page |
| three.js `webgpu_volume_fire` example, through `shared/fire.js` and Jet hover | Technique | MIT | Credits page (three.js) |

## Tests and QA

None yet. Checked in the in-app pane at 800 px wide on 2026-12-06.
Checked again on 2026-12-24: it boots on WebGPU, one launch runs, and the only console error is the favicon 404.

## Known issues

- The favicon is missing: `shared/favicons/catapult.png` gives a 404. The toy has no menu icon yet, and `tools/favicons.mjs` draws the favicon from that icon. Tom runs the tool. Bean `stimming-8k5s`.
- Tom has not judged the steam yet. From 3 s after the shot the steam thins faster (`S_CLEAR` in `src/main.ts`), so the haze is gone when the next jet waits; the thin leak is back about 7 s later. Bean `stimming-8k5s`.
- The frame rate is not measured. A rough reading in the in-app pane on 2026-12-24: about 36 fps during the run-up at 937 x 926.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/catapult.md` |
| Version | None |
