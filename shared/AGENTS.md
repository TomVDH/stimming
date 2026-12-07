# shared/

Code every toy uses. A change here reaches every page.

## Before you edit

- A change here needs its own bean and Tom's yes before the edit. Commit hunks only.
- Shell, menu or multi-toy changes go on a worktree and a PR, with `/code-review` before merge.
- One module at a time. A reference toy proves it first. Other toys adopt it in their own chats.
- A module that should give the same frame must give it: 1/255 on a few pixels at most.

## Files

| File | Rule |
|---|---|
| `stim.js`, `stim.css` | The shell. Types and API documentation live in `stim.ts`; `stim.js` is generated. |
| `gl.js` | Raw WebGL2 kit. It never imports three.js. Bismuth is the reference. |
| `environment.js` | Environment runner: a toy gives `vec3 envScene(vec2 uv)`. Start a new Environment toy here. |
| `smoke.js` | Fire's smoke light in GLSL: Beer, the scatter lobe, powder, the ambient floor, the phase. Each toy keeps its shadow taps. Whiteout is the reference; no `fxlab/` card. |
| `fire.js` | Fire and smoke (three.js 0.186.1, WebGPU, TSL). It imports nothing; the toy passes the namespaces. Fire is the reference. |
| `wetglass.js`, `water.js`, `precip.js`, `sky.js`, `flare.js`, `glow.js`, `grade.js`, `output.js`, `weather.js`, `detail.js` | Shader bundles. Each has a card in `fxlab/`. Glass effects stay one group. `weather(k, { fog })`: fog is a second input (Tom, 2026-12-06); it gives `fogD`, `fogH` for `skHaze()`, `vis` and `sunK`, and stills wind and chop. Fog 0 keeps the storm's values. |
| `precipfield.js` | Rain and snow as particles in the world, lit by lamps: streaks, blur discs, the forward lobe. Each toy keeps its crowds, lights and depth test. Whiteout is the reference; no `fxlab/` card. |
| `sunmoon.js` | Where the sun and the moon stand for a date and a place: directions, the moon's phase, lit share, distance and tilt, risings and settings. It imports nothing. `tests/sunmoon.test.mjs` checks it against almanac values. Tarp wrap is the test bed; no toy uses it yet. |
| `atmosphere.js` | The sky from the ground by physics, on `air.js`: Rayleigh, Mie and ozone, lit by the sun and by the moon at its phase; the two discs; a city-glow term; the same sky on the CPU for lights and exposure. Paste `AIR` before `ATMOSPHERE`. `tests/atmosphere.test.mjs` checks the CPU side. Tarp wrap is the test bed; no toy uses it yet. |
| `tarp.js` | A site tarp on a scaffold in GLSL: `TARP_WIND` (the wall wind, a bay's belly; vertex-safe) and `TARP` (lamp light through the sheet, tube bars, grime, seams, scrim, the outside light). It declares no uniforms. Each toy keeps its sim, lamps and geometry. Tarp wrap is the reference; no `fxlab/` card. |
| `cars.js` | Parked cars at close-up fidelity (three.js 0.170; Tom, 2026-12-06: "a shared module for other toys"). `makeCar(keep, { kind, paint, seed })` returns `group`, `length`, `width`, `height` and `body`, the paint to recolour. `CARS` lists the kinds: sedan, hatchback, small van. The car points along +x; its origin is on the ground under its centre. About 8 meshes a car. Leaky condo is the first user; its bench is `citylab/` (Cars). A cheap version for traffic is not built yet. |
| `volnoise.ts` | Volume noise (three.js 0.170): `volTex(THREE, renderer, size)` bakes a tiled 3D Perlin-Worley texture once per renderer; R billows, G fine Worley, B Worley. `VOL_NOISE` is its GLSL, word for word Railgun's. Strict TypeScript; the build writes `volnoise.js`. Flare stack is the reference. Its `fxlab/` card is Volume noise. |
| `clouddeck.ts` | Cloud deck (three.js 0.170): `makeCloudDeck(THREE, opts)` marches a volume of cumulus at part size with history, after Window seat's deck. `cover(c)`, `quality(share, steps)`, `render(renderer, camera)` before the scene, `texture()` for the sky pass: `sky * a + rgb`. The host sets sun, sky, fog and haze in `u`; a host with no frame curve sets `uCdTone`. Cloud shadow: `shadeBox(cx, cz, size)`, then `SHADE_GLSL` and `shadeU` in lit materials: `cdShade(p, sun)`. `DECK_GLSL` is its march. Strict TypeScript; the build writes `clouddeck.js`. Albedo is the reference. Plan: `docs/plans/clouddeck.md`. |
| `three-post.ts` | three.js post (0.170), Railgun's look as Observatory trimmed it. `bloomPass(THREE, UnrealBloomPass, { strength, radius, threshold, renderer })`: soft knee, round Gaussian layers, B-spline upsample, lens dirt, warm halation. `lensDirt(THREE)`. `filmGrade(THREE, ShaderPass, look)`: split tone, contrast, matte floor, vignette, grain. `dofPass(THREE, { Pass, FullScreenQuad }, camera)`: a spiral gather from the depth texture. Import `flashguard-three.js` before `bloomPass`. Strict TypeScript; the build writes `three-post.js`. Observatory is the reference. Its `fxlab/` card is Three post. |
| `catalog/` | The catalog kit for the space band, ported from Star Chart: `card.ts` (the card: compare mark, figure slot, styles), `article.ts` (the article), `rail.ts` (the zoom rail), `clock.ts` (the turn clock), `format.ts` (ratios and time in words), `types.ts` (the `CatalogFact` record). Each module loads its own CSS. Strict TypeScript; the build writes each `.js`. Star Chart still runs its own copies. Planetarium is the reference. |
| `gobo.js` | Gobo: the shadow of leaves in the sun, as a light mask (raw WebGL2; Tom, 2026-12-06: "may be reused as gobos"; "primarily about the shadowing"). Four shadow controls, 1 is the toy's own: cover (`growLeaves`), soft and depth (`render`), size (`goboSun`). `goboSun(az, el, size)`, `growLeaves(seed, { cover })`, `goboWind(tree)` (the branch springs, the gust fronts, the phases), `goboRenderer(gl, { tree, sun })` (the leaf pass and the sun-disc blur into `far` and `near` masks), and `GOBO` (`goboT()` in the lit pass). `render({ filter })`: `'clean'` (half-float masks, taps from mips: no speckle in soft shadow) or `'v1'` (the default: 8-bit masks, the extraction's pixel-identical proof). Leaf shadows is the reference and runs `'clean'` (Tom, 2026-12-06). |
| `clouds.js` | Cloud light: the two-lobe phase and light shafts under clouds. The look is common; each toy gives its occlusion source. Railgun is the reference; no `fxlab/` card. |
| `megacity/` | Megacity Procedural (three.js 0.170): a city of real 3D buildings on a street grid, built from code. `city.js` is the door: `makeMegacity(U, keep, options)` returns a group, its uniforms and `update(t)`. An optional `land(u, v)` test keeps blocks, streets and traffic on land (Albedo's island). Under it: the model kinds (`models.js` cranes and towers, `midrises.js`, `giants.js`, `lowrises.js`, `works.js`, `rigs.js`, `vehicles.js`, `atmos.js`), their kit (`parts.js`), the merger, the three LODs and the city shader (`protos.js`), the street grid (`roads.js`). Every model is under construction, repair or demolition. `near/` is the near kit, close-up parts at the hero's fidelity (Tom, 2026-12-06: "Near kit, not hero"): `block.js` (`makeBlock`, a wrapped neighbour block; `tarpFS`, the tarp's fragment shader), `wall.js` (`sideWall`; a room behind each window by interior mapping, with TV flicker in the screen rooms on `opts.clock`), `facade.js` (`makeFacade`, a wrapped tower with no cloth sim), `street.js` (`makeStreet`), `lot.js` (`makeLot`, a construction lot), `cones.js` (`makeCones`, road cones in one set of instances). `makeBlock` and `makeFacade` take the scene's uniform bag; their JSDoc names the uniforms. Its bench is `citylab/`; the Near kind shows the near kit. Tarp wrap is the reference: its own choices are in `tarpwrap/city.js`. The prop emitters in `atmos.js` are low quality and off in Tarp wrap. No `fxlab/` card. |
| `edgecity/` | Edge City (three.js 0.170; Tom, 2026-12-06: "futuristic, more slab, more monolithic -- but also a little less mega than megacity"): a finished city of white slabs and monoliths. `city.js` is the door: `makeEdgeCity(U, keep, { seed, land, cores, shoreH, inlandH, ramp, plaza, megas, megaCone, fan, streets })` returns `group`, `u` (the Megacity's uniform set), `count` and `tris`. It uses the Megacity's street grid (`roads.js`) with its own districts, the Megacity's merger and shader (`protos.js`). With `streets` (polylines from a map, `[width, u0, v0, ...]` in grid metres), `web.js` replaces the grid: buildings line the streets and turn to face them, and towers stand at most seven times as tall as they are deep. Heights are low on the shore, rise inland, and peak at the `cores`. `models.js` holds the kinds, each a few plain boxes that never overlap: bar, slab, monolith, stepped, twin, podium, cantilever. Megastructures (Tom, 2026-12-06: "a mega structure here and there"): arch, sky slab, wall, lattice, 640 m to 1.15 km, each on a whole big block, 2.5 km apart, clear of the cores, inside `megaCone`. The lattice (Tom, 2026-12-06: "ziggurath is cheap -- take off -- hollow or structure with perforations is cooler") is a hollow tower whose four walls are punched through; it turns its long side to the camera (`FACING`), so the sky shows through its holes. The grid's `fan` defaults to 3, wider than the Megacity's. A wall's red byte picks its glass: 1 ribbon windows, 2 full glazing; its green byte carries the building's tone, as white parts carry it in all three, so a shader can pick out a building. No traffic, props or lamps. Albedo is the first user. |
| `flashguard.js`, `flashguard-three.js` | The flash guard: `fgSafe()` turns NaN into 0 and clamps Inf and overflow to 60000, so a blur never spreads broken light into a black blot. `glow.js`'s bloom chain reads through it. A three.js toy imports `flashguard-three.js` before `UnrealBloomPass`; a toy with its own blur guards its scene write. `tests/flashguard.html` proves both paths. Frietkot is the first. Its `fxlab/` card is Flash guard: broken pixels through a lab blur, the guard on or off. |
| `devrows.js` | Dev rows for shared modules: one group per module (Glow, Grade, Output, Flare, Daytime, Clouds, Smoke, Precip, Sky, Water, Glass rain), the same ids, labels and ranges in every toy. These rows are the module's roots. `DEV_WIRES` maps a toy's semantic controls onto the roots, one formula per root (Glass rain: Train Ride, Window seat; Glow: each main-shelf and Slate toy). A call may leave a root free, with the reason. `moduleRows()` builds rows, `readRows()` reads restored values. `fxlab/bench.js` reads both tables. Wires is the reference. |
| `intro.js`, `intro.css` | The intro. Signal ships (`DEFAULT_VARIETY`); Punch, in Signal's look, plays one time in ten (`RARE`); `?intro=<variety>` forces one. It shows the toy's access flags and Best with sound (`access.js`), tech tags in the bottom-left corner, and places the block with `placeBlock()`. It is also the preloader: the load line, and the load note above it (`loadNote`, fed by `buildSteps(n, notes)`). |
| `access.js` | Access glyphs, flags and tech tags, from each toy's `access` and `tech` in `toys.json`. The intro and the workbenches use it. |
| `loadwatch.js` | Load watch for heavy toys: a visible, stored load step. A load that died shows on the next open. Opt-in per toy. |
| `menu/` | Signal Dial (`dial.js`, `dial.css`), the live main menu. Menu icons: `icons/`, one module per toy, drawn by `icons-menu.js`; `icons/mount.js` draws one on any page. Legacy Clock files (`clock.js`, `clock.css`, `tube.js`, `mesh.js`) are parked. Rules: `docs/menu.md`. |
| `series/shots.js` | Series shots and `shotIcon()`. |
| `type.css` | Text roles: one set of type for stage text (Tom, 2026-12-06). Ten `tx-` classes in a `.tx` block, and `--tx-` tokens. A toy opts in with a link after `stim.css`. Rules: `DESIGN.md`, Text roles. Bench: `accesslab/roles.html`. Star Chart is the first user. |
| `fonts/` | B612 (400, 700) and Iosevka Term Slab (400, 500, 700, 800). `fonts/fonts.css` is the one canonical font sheet; `stim.css`, `intro.css`, `index.html`, and pages off the shell load it. |
| `stills/`, `loops/` | Tube pictures. Rules: `docs/menu.md`. |
| `cards/` | Share cards, one og:image per main-shelf toy, 1200 x 630 JPEG. `tools/sharecards.mjs` writes them from `accesslab/share-card.js`; never edit one by hand. Each toy page points at its card through `tools/ogtags.mjs`. |

## Code

- JavaScript source carries `// @ts-check` and JSDoc on its exports. The core shell, live menu and `ui-motion.ts` use strict TypeScript; edit sources, never generated `.js`. A new FX module starts in TypeScript (Tom, 2026-12-06). Build rules: `docs/standards/typescript.md`.
- `stim.js` imports culori by the importmap URL, so it loads once.
- Quality: High renders at the screen's pixel ratio (up to 3) with no budget; Standard keeps each toy's caps. A new quality choice clears the slow-frame step.

## Shell (Signal Stim, Signal)

- Spec: `docs/plans/bar-v3.md`. Every page with a `bar` spec gets it; no toy sets a flag.
- `signal-core.js` holds the bar's state with no markup: the handles `initPage` returns, the keys, the stored values. `signal.js` and `signal.css` draw it. `signal.js` builds from `signal.ts`: edit the `.ts`.
- Any control on any page (bar, sheet, lab, desk, overlay) is a real `sg-` part from `signal.css`. It needs a `.sg-ui` scope, which sets `--h`, `--ink` and the font. Never hand-copy a part (`DESIGN.md`, The Lab Voice Rule).
- Bar v2 is gone (Tom, 2026-11-30). Check 1280 px, 375 x 812 and 812 x 375.
- Settings holds what a player may want. Builder tuning goes in `dev: [...]` rows, shown with `?dev`.
- `?dev` also skips the pre-play gate and the phone notice; `?phone` still forces the notice (Tom, 2026-12-06).
- The pre-play gate opens only when `stimming.access` is `on` (`gatesOn()` in `access.js`); gates are off by default (Tom, 2026-12-06).
- The footer's Access switch (`accessToggle()` in `motion.js`) writes that key. On, it also means reduced motion. Only a stored Calm skips the gate.
- The bar has no workbench (the bar lab went on 2026-11-30). A change of look is tried on a small toy, such as Pop field.

## Intro

- The intro is the preloader. `progress(part)` runs 0 to 1 and never goes back. The intro lifts on its `ready` promise.
- `stage(name)` puts `libs` at 0.3, `build` at 0.5, `first-frame` at 0.95. `buildSteps(n)` gives a `step()`.
- The load line shows only when the toy still loads 10 frames after the titles open. It fills in 6 frames when ready.
- The flash sequence takes no breathing or pulsing parts. Boxes, lines, cuts and steps only.
- The logo's centre (`--origin`) never moves at any intro beat.
- Reduced motion: no creep, no sheen; a still line and "Loading" after 1.2 s.
- The overlay's failsafe is 10 s.
- A look is a variety with `look`, `style`, optional `stack` and `fonts`. Every look shares the base beats. `introlab/` tunes them.
