# Emmerich Simulator (`emmerich/`)

| | |
|---|---|
| Dutch | None |
| Motto | A quiet village. For now. |
| Shelf | Lab, Slate, tag "Stimmings Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.74 0.17 38)` |
| Sound | Yes, off until the player turns it on |
| Legacy build | No |
| Signed off | No |

## Idea

A miniature village by the sea, seen from above. The player drops an object on it: a rock, a wave, a shell or a jet strike.
The land, the houses, the cows and the water react. The toy is Havoc, moved into Stimming. Bean `stimming-7y05`.

## Rules

- All three seas stay until Tom picks: Classic, New Lite and New (Tom, 2026-12-24: "Let's allow ourselves the three seas still -- well choose later").
- The toy stays off the public site: `LOCAL_ONLY` in `tools/assemble-site.mjs`.
- The first village uses the seed `havoc-1`. A new seed changes the land and breaks the comparison with Havoc.
- `src/sim/` and `src/geom/` use no three.js, no clock and no `Math.random`. `tests/emmerich/sim/purity.test.js` checks it.
- `src/view/threepatch.js` is the first import of `app.js`: it changes three.js before a material builds.

## Direction

A tilt-shift model on a cut slab, in warm daylight. The look is Havoc's, unchanged.

## Controls

| Group | Holds |
|---|---|
| Choice | Object: a tray with four groups, Sky, Ground, Guns and Air |
| Actions | `Pause` (P), `Look` (L), `View`, `Reset` (R, shown after a drop) |
| Slider | Time of day, 4 to 22 h |
| Settings | Speed, Water and its sea state, the look rows, Performance |
| Dev (`?dev`) | The rows by group, Slow TV, and the Bench group: readout and settings JSON |

| Gesture | Does |
|---|---|
| Click or tap | Drops the object |
| Drag | Turns the village. Right-drag or two fingers slide it |
| Keys | Space drops, O opens the tray, 1 to 0 pick, V and Home move the view, T changes the lens, Q and E turn, H hides the controls |
| Wheel, pinch | Zoom |

Flags: `?water=classic|lite|new`, `?sea`, `?seed`, `?tier`, `?webgl`, `?gpu`, `?debug`. Zen and Firefox take WebGL2 (`forceGL()` in `shared/backend.ts`); `?gpu` forces WebGPU there.

## The three seas

| Sea | `?water=` | What it is | Needs |
|---|---|---|---|
| Classic | `classic` | The first sea, and the default | WebGPU or WebGL 2 |
| New Lite | `lite` | The Aqua sea on baked waves | WebGPU and the bakes |
| New | `new` | The Aqua sea with waves made on the GPU | WebGPU |

- Without WebGPU, the toy draws Classic.
- Without the bakes, New Lite runs as New and Settings shows a note.
- The bakes are `calm`, `groups`, `choppy`, `rough` and `soup`, each a `.bin` and a `.json`, 768 MB in total. They go in `emmerich/bakes/`, which git ignores. Copy them from `lab/ocean/` in a Havoc checkout, or run `npm run bake` there.

## Renderer and libraries

| | |
|---|---|
| Stack type | Compute |
| Tier | three.js r187, WebGPU and TSL, with WebGL 2 as the fallback |
| Libraries | three.js, with its addons for sky, sun, bloom, depth of field, FXAA and AO |
| Importmap | Word for word |

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `calm`, `reduced`, `onCalm`, `onReducedChange`, `audioKit`, `sound`, `toyLoad` |
| `shared/slowtv.js` | `slowTV` |

The toy has its own water, sky, smoke, blast and lens effects. They came with Havoc and count as copies to remove (`docs/standards/shared-fx.md`). Each swap needs its own bean.

## Files

| Path | Role |
|---|---|
| `index.html`, `toy.css` | The page and its own styles |
| `src/main.ts` | The entry. It loads `app.js` |
| `src/app.js` | Boot, world build, frame loop, sea switch |
| `src/hooks.js` | Test hooks on `window.__havoc`, with the same names as in Havoc |
| `src/sim/` | The village, its water and its disasters, in fixed ticks |
| `src/geom/` | Shapes for houses, plants and animals |
| `src/view/` | Everything that draws. `view/aqua/` holds New Lite and New |
| `src/ui/` | Bar, trays, settings, sound |
| `src/config/` | Default settings and effect values |
| `assets/tray/` | Tray pictures, 0.7 MB |

About 16204 lines. The modules are JavaScript, a temporary exception to `docs/standards/typescript.md`. They move to strict TypeScript one folder at a time in `stimming-7y05`.

## Sound

`src/ui/voices.js` makes every sound with Web Audio through `audioKit()`. The toy has no sound files.

## Quality and performance

| | |
|---|---|
| Pixel ratio | Own tiers in `src/engine/quality.js` |
| Slow-frame step | Own: the resolution drops when frames run long |
| Idle | Drifts at 30 fps after 20 s, sleeps after 60 s. A hidden page stops |
| Reduced motion | The camera jumps, and a blast flash keeps 20% |
| Start-up | Five steps on the load line |
| Measured | Frame rate not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.emmerich.object` | The object in the hand |
| `stimming.emmerich.<row>` | One settings row each |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | Credits page |

No outside models, sounds or pictures. Havoc's tools draw the tray pictures from their own models.

## Tests and QA

- `node --test "tests/emmerich/**/*.test.js"`: Havoc's tests for the parts that came over.
- Comparison with Havoc commit `e62d882`, 2026-12-24, 960 by 540, 60 ticks, 14 h: 0 pixels differ in each sea.
- The village state after a meteorite and a tsunami, 300 ticks each, is the same as in Havoc.

## Known issues

- New and New Lite show no white foam ring after a meteorite in the sea. Classic does. Havoc is the same.
- No menu icon, Dutch name or share card yet.

## Legacy build

None.

## History

| | |
|---|---|
| Bean | `stimming-7y05` |
| Source | TomVDH/havoc, branch `claude/project-thread-uywa76`, commit `e62d882` |
