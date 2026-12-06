# Planetarium (`planetarium/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Planetarium |
| Motto | Every world keeps its own hours. |
| Shelf | Lab, Other, until `stimming-gy43` adds the Out there series |
| Stage | Alpha |
| Series | Out there (planned, `stimming-gy43`) |
| Accent | `oklch(0.74 0.1 240)`, Earth blue |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

The worlds of the Solar System, one at a time, in true 3D. Each world turns at its true rate, sped up, with its true tilt, lit by the Sun from the side.
A tap starts the world's own weather. Zooming in swings the camera to the night side, to a backlit crescent at the long lens.

## Rules

- The MVP is Earth with the Moon as its sub-view, and Saturn. Plan: `docs/plans/planetarium.md`.
- Moons are sub-views of their world, never tray entries.
- Both backends draw the same picture: check `?gl` and `?gpu`. No compute in the MVP.
- The card, article, zoom rail and turn clock come from `shared/catalog/` (bean `stimming-2gks`). The renderer, weather, tray glyphs and orbit mark stay in the toy.
- Each downloaded map needs Tom's yes (file, source, size, licence) and a `CREDITS.md` row.
- S tier: the S tier size budget applies (`AGENTS.md`, hard rule 12).

## Direction

- True tilt, Sun from the side, Star Chart's four zoom stops. The long lens is a backlit quarter crescent after Interstellar's Saturn shot.
- Slow, heavy camera motion. Reduced motion jumps.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `world` (tray, W opens, W closes): the world tray, one ribbon in groups. `turn` (T): Real time, ×5, ×10, ×25, ×100; each press shows the turn clock for 12 s. `info` (I): the card; again, the article |
| Slider | None |
| How to play | W, [ and ], T, I |
| Settings | Quality |
| Dev (`?dev`) | Card: Card style (persists), Card (plays the card now) |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet (step 8) |
| Drag | Nothing yet (step 2) |
| Keys | W opens the world tray; [ and ] step worlds; T steps the turn speed; I shows the card, then the article; Escape shuts the article |
| Wheel, pinch, tilt | Nothing yet (step 2) |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Compute |
| Tier | three.js WebGPU (TSL), WebGL2 backend as the fallback |
| Libraries | three 0.186.1 (`three/webgpu`, `three/tsl`) |
| Importmap | Word for word Galaxy's block |
<!-- /gen:stack -->

True 3D with a moving camera, on the WebGPU stack Cauldron and Beer pour use; the MVP uses no compute.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `reduced`, `onReducedChange`, `oklchLinear`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/catalog/card.js` | `makeCard`, `CARD_STYLES` |
| `shared/catalog/article.js` | `makeArticle` |
| `shared/catalog/clock.js` | `makeClock` |
<!-- /gen:shared -->

`src/backend.ts` is a copy of `cauldron/src/backend.ts` (the backend rule and `visibleDeadline`).

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 69 | The page |
| `src/main.ts` | 88 | Boot: the view, the globes, the loop, the bar's handlers, the card and the clock |
| `src/setup.ts` | 23 | The stage, the canvas, storage, the intro |
| `src/state.ts` | 15 | The picked world and turn speed |
| `src/backend.ts` | 28 | WebGPU or WebGL2, and the start deadline |
| `src/turn.ts` | 34 | The turn rule: true rate, sped up per body |
| `src/loop.ts` | 59 | The frame loop; a hold keeps drift frames while the clock shows |
| `src/qa.ts` | 6 | `window.__planetarium` |
| `src/view/view.ts` | 66 | Renderer, scene, the Sun's light, the full-view camera |
| `src/world/bodies.ts` | 35 | The worlds' sizes, shapes, tilts, days and distances |
| `src/world/globe.ts` | 36 | The grey test globe |
| `src/ui/bar.ts` | 85 | The bar, the keys and the card's Dev rows |
| `src/ui/glyphs.ts` | 32 | The tray icons |
| `src/ui/info.ts` | 46 | The card, the article and the turn clock from the catalog kit |
| `src/ui/orbit.ts` | 51 | The card's orbit mark: the planets' orbits on a log scale, this body's lit |
| `src/facts.ts` | 34 | What the card and the article say: Earth, Saturn, the Moon |
| `src/articles.ts` | 6 | The article texts; empty until step 9 |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | `MeshStandardNodeMaterial`, a TSL grid | One grey globe in the Sun's directional light |

The card, the article and the clock are DOM over the stage.

### Uniforms

None.

## Sound

None. Muted by default; no layers until Tom names them.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`: max 2, budget 2.6e6 |
| Slow-frame step | `detail()`, one rung |
| Idle | The loop and three's frame clock stop 60 s after the last input, after a 2 s ease; hidden, at once. The turn clock holds drift frames while it shows |
| Reduced motion | No turn; the world stands still; T shows no clock |
| Start-up | The renderer starts (20 s deadline on drawn frames), the scene compiles; shell default load line |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.planetarium.world` | The picked world |
| `stimming.planetarium.rate` | The turn speed |
| `stimming.planetarium.cardStyle` | The Dev card style |
| `stimming.quality` | The shell's Quality pick, site-wide |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.186.1 | Library | MIT | `CREDITS.md` |
| NASA planetary fact sheets | Data: radii, masses, distances, tilts, days | Public domain | Not yet |
| IAU Minor Planet Center (March 2025) | Data: Saturn's moon count | Published result | Not yet |
| Wikipedia | Each body's source link in the article | A link only; no text is copied | The article's source line |
| Mankovich and others (2019), Saturn's rotation from ring seismology | Data: Saturn's day | Published result | Not yet |

## Tests and QA

- `tests/planetarium-turn.test.mjs`: the turn rule.
- `tests/planetarium-card.test.mjs`: the kit's ratio, compare mark and time words; the orbit scale; the card rows.
- `npm run build`, `npm run check`; the pane at `/planetarium/`, `?gl`, `?gpu`; 1280 px, 375 x 812, 812 x 375.

## Known issues

- The favicon is the shell's S until Tom runs `tools/favicons.mjs` for the Limb icon. Until then the shell's probe for `shared/favicons/planetarium.png` logs a 404.
- The menu icon is Limb (`shared/menu/icons/planetarium.js`), from the Star Chart icon round. The spike copy stays in `icons/spike/starchart-1/limb.js` while that round runs.
- On a phone, the card's rows cross the centred globe (Star Chart's phone placement).

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-f492` |
| Plans | `docs/plans/planetarium.md`, `docs/plans/outthere.md` |
| Version | None |
