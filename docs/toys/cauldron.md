# Soupe Nocturne (`cauldron/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Soep v/d Nacht (Tom, 2026-12-14) |
| Motto | The existence of Soup of the Day implies the existence of Soup of the Night. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.62 0.2 35), oklch(0.82 0.14 80))` (proposal) |
| Sound | Yes |
| Legacy build | No (removed 2026-11-30) |
| Signed off | Yes (Tom, 2026-11-30) |
| Size | S tier (Tom, 2026-11-28): up to 10 MB |
<!-- /gen:identity -->

## Idea

One big iron pot of broth over a fire, seen from a little above, so the soup is the stage.
A drag stirs it with a wooden spoon: the soup turns with weight, the middle dips, and the things ride round. A tap or `+ Ingredients` throws in the next thing (carrot, onion, fish, beetroot, rubber duck, peas, boot, star, tomato, mushroom). Each one splashes, bobs, cooks, breaks up and gives the soup its colour, so the colour and the thickness are a record of what went in.

## Controls

<!-- gen:bar -->
Bar: v3, the Signal bar, over Bar v2 (`signal: true` in `cauldron/index.html`). Copy rewritten 2026-11-17 (bean `stimming-u2in`).

| Slot | Holds |
|---|---|
| Choice | `Ingredients` tray: Any, Solids, Witchy, Odd and Liquids in a scrollable ribbon |
| Actions | `Clear` (C): the pot tips about 29 degrees toward the viewer on its front feet, the soup stays level and pours over the front lip onto the coals (hiss, steam, the flames dip), the things slide out, the pot rocks back with a clank and fresh broth fills (Tom, 2026-11-29). Reduced motion keeps the quiet drain |
| Slider | `Heat`, 0 to 1, default 0.5: flame height, heat, bubbles, steam, the simmer's sound |
| How to play | Click: add an ingredient, push an ingredient down. Drag: stir with the ladle, move an ingredient, pour the liquid. ← →: stir the soup. T: add an ingredient; hold for more. C: throw out the soup |
| Settings | Simmer sound (toggle); Quality; Reset in the footer |
| Dev (`?dev`) | Look: Exposure, Bloom, Blur. Camera: Height, Turn (near 0 is a side view). Fire: X, Z, Height, Size, Power, Spread. The camera and fire rows keep no value |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Adds the tray's pick at that point: a thing is thrown, a liquid pours for 1.2 s |
| Drag the ladle | The ladle rests on the back rim, always in view (Tom, 2026-11-29). A press on it grabs it; a drag stirs, the blade pulling the soup toward its own speed. Let go and it slides back to the rim. A drag on open soup pours a liquid pick and does nothing else |
| Keys | T tosses the pick from below the screen on a high arc with a whoosh, a shadow growing where it lands; held, one more every 0.25 s. C throws out; hold ← or → to stir round the pot. The + Ingredients button is gone (Tom, 2026-11-29) |
| Hover | The eye swings a little round the pot (none under reduced motion) |
| Wheel, pinch, tilt | None |

Clear drains the pot with a whirl, then fresh broth fills it (`:2119`). Reset (Settings) returns to the opening pot: broth, a carrot, an onion, Fire at 0.5 (`:2449`).
The throw order repeats: fish, beetroot, duck, peas (seven), boot, star, tomato, mushroom, carrot, onion (`:1481`).
What breaks into what: carrot into coins, onion into rings, fish into its bones, beetroot into cubes, star into small stars and glitter, tomato into chunks, mushroom into slices. Peas and pieces melt away. The duck and the boot never cook through.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Tier | Raw WebGL2 |
| Libraries | None imported |
| Importmap | Word for word |
<!-- /gen:stack -->

One ray per pixel draws the whole scene from one shader source, so three.js would add a scene graph and gain nothing (`docs/stack.md`, decision 1). The source compiles as five programs: on Windows the D3D11 compiler cannot finish it as one.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `onQuality`, `reduced`, `onReducedChange`, `audioKit`, `stage`, `pageReady` |
| `shared/detail.js` | `detail` |
| `shared/backend.js` | `forceGL`, `visibleDeadline` |
| `shared/glow.js` | `bloomChain`, `glowDetail` |
| `shared/output.js` | `OUTPUT` |
| `shared/grade.js` | `GRADE` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Local copies: the full-screen triangle and target helpers (the same as `stone/`), and the GLSL hash and value noise. No shared module holds either yet (`docs/plans/modularize.md`).

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 2489 | The page |
<!-- /gen:files -->

## Render pipeline

This section and the line numbers below describe the Classic build, `legacy.html`, removed on 2026-11-30. The live build: "three.js build" below.

The CPU runs first each frame: the stir field (stable fluids, 128 × 128, 18 warm-started pressure sweeps, about 3.3 ms; Tom, 2026-11-28, was 64 × 64), the things (`:1660`), bubbles (`:1578`), droplets, puffs and sparks.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| 1. Velocity | `velTex`, RG16F, 128² | `texSubImage2D` | Uploads the stir field |
| 2. Dye | Two RGBA16F maps (MRT), 1024² on High, 768² on Standard, 384² on Low (Tom, 2026-11-28; was 512²) | `DYE_FS` (`:439`) | Carries the colour (OKLab times weight), fat and glitter; the plumes mix in the pot's mean; the things add their tint |
| 3. Ripples | RG16F, 256² | `RIP_FS` (`:493`) | A wave field, two steps a frame at 60 fps; splashes, pops and the spoon push it |
| 4. Fire | Five RGBA16F atlases, 384 × 336: a 48 × 56 × 48 grid of 0.08 cells cut into z slices | `SOLID_FS` (once), `CURL_FS`, `VEL_FS`, `DIV_FS`, `JAC_FS` (12 sweeps), `PROJ_FS`, `FDYE_FS` | Fire's solver (`fire/index.html`), one or two steps a frame: buoyancy, curl-noise turbulence, vorticity confinement, a gas-expansion source, wind at high fire, a coal bed that feeds heat and smoke. The belly (up to the rim) and the legs are solids, baked once into an R16F mask; hot gas clings to the iron and climbs it. After 20 s at Fire 0 the solver rests |
| 5. Layers | Two RGBA16F maps (MRT), half the CSS size (a third on Low) | `LAYER_FS` | Back: the haze and the flagstone floor, lit through a bump normal (one Voronoi pass, an analytic slope) and by the solver's heat. Front: Fire's volume, marched 24 steps (16 on Low) with Fire's wood ramp, emission and smoke light, sparks, and the steam with Fire's smoke light; the steam skips its noise outside the column and the puffs. The march stops at the belly, the rim and the far inner wall |
| 6. Scene | RGBA32F hit buffers, then RGBA16F, full size | `SCENE_FS` in five programs (`PASS_G`, `PASS_T`, `PASS_S`, `PASS_L`, then the last) | G: the ray cast (belly, rim, legs, inner wall, the soup heightfield, bubble caps, the things by an SDF march over a short candidate list, droplets, the spoon) into a hit buffer. T: each thing pixel's normal and look. S: each soup pixel's rays under the surface and in its mirror, and the dark ring's distance. L: the look of the thing each soup ray met, drawn twice. Last: all the light, from the buffers |
| 7. Bloom | Half size chain | `bloomChain` | Threshold 0.9 |
| 8. Out | Canvas | `OUT_FS` (`:1191`) | `GRADE` (tint, vignette, grain), then `OUTPUT` (film curve, sRGB, dither) |

### Uniforms: `SCENE_FS` (`:718`)

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uDip` | `float` | The stir's paraboloid dip, from the pot's spin | 0 to 0.2 |
| `uFunnel` | `float` | The extra funnel at the centre for a fast spin | 0 to 0.1 |
| `uSoupK` | `float` | The soup's own warm glow | 0.75 + 0.35 × Fire |
| `uKeyDir`, `uKeyCol` | `vec3` | The lamp high behind the pot | `(-0.12, 0.68, -0.72)`, warm white |
| `uFireCol`, `uFlick` | `vec3`, `float` | Firelight colour and its flicker | Flicker 0.35 + 1.1 × Fire |
| `uMarch` | `int` | SDF march steps for the things | 56; 36 on Low |

## Sound

| | |
|---|---|
| Graph | `audioKit({ gain: 0.6, sleepMs: 2500 })` (`:1917`) |
| Engine | Raw Web Audio |
| Voices | Bed on one looping noise source (`:1956`): the simmer, the fire's rumble, a slosh that follows the spin, the spoon's scrape. Crackle bursts. Bubble pops: a rising sine, lower for bigger bubbles and thicker soup. Plop on each landing (`:2028`): a bloop, a splash hiss, droplets; the duck squeaks, the star chimes. A squelch as a thing breaks, drips, a whoosh on the Fire slider, glugs and a fill hiss for Clear |
| Sleep | The loop runs while the pot shows, so the bed plays; Simmer sound off silences the bed but not the events; hidden, or idle under reduced motion, the kit rests |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail({ maxDpr: 2, budget: 2.2e6 })` then `D.dpr()` (`:1268`) |
| Slow-frame step | `detail()`; only frames a hand drives are fed to it |
| Idle | A hand at work draws at up to 60 fps; the simmer draws at 30 fps; the frame gate keeps 2 ms of slack for rAF jitter; the CPU fluid sleeps when the soup is calm; a hidden pot stops (`whenVisible`, `:2481`) |
| Reduced motion | No simmer loop, no bubbles, sparks, droplets or steam puffs, no flicker, no boil currents, a fixed grain. A stir or a throw still moves, then the loop sleeps |
| Measured | 2026-11-15, laptop, built-in browser pane, Quality High: first frame 91 ms after navigation. 14 things at Fire 1, 2.2 M pixels: about 14 ms a frame. Empty pot: the 30 fps simmer at 120 Hz with no long frames |

### Windows compile (2026-11-22, `stimming-h4a1`)

Edge on ANGLE D3D11, RTX 3070. As one program the scene linked for 94 s, then failed, and the context was lost. As five programs the links take 2.1, 1.9, 9.4, 1.3 and 8.0 s. They run on the driver's threads (`KHR_parallel_shader_compile`), and the page waits without blocking: first frame at about 20 s with a cold shader cache. The browser keeps the compiled programs, so a second visit is faster.
Offline, `d3dcompiler_47` at ANGLE's level times each pass the same as the browser; the tools are on `feature/stimming-azxj` in `tools/fxc/`.
Surface bubbles spawn 55% anywhere and keep clear of each other; their caps carry a soft sheen, not a pinpoint (`stimming-asdf`).
The star field had a second cause: `pow(1.0 - x, n)` with x a hair over 1 is NaN, and the bloom clamped each NaN into white glare round a black dot. Every Fresnel term now uses `om(x)`, clamped to 0 to 1.
`shadeSoup` runs in four stages on one `Soup` record: `soupSurface` (colour, films, normal, depth), `soupBody` (light through the soup), `soupGloss` (mirror, fat, film, glitter) and `soupDetail` (beads, rings, meniscus, foam, frost, prism, moonstone, thing lights).
The fire volume reads its atlas with `textureLod`: the old gradient read in the march loop was undefined, and on some drivers it dimmed the flames.


**three.js build, base (2026-11-29, `stimming-n4iu`).** Tom on Windows: `cauldron/next.html` (pot, still broth, room) loads in Chromium on WebGPU. Zen (Firefox) froze on WebGPU and loads with `?gl`. Firefox-based browsers now take WebGL2 by default (now `shared/backend.ts`); `?gpu` forces WebGPU, `?gl` forces WebGL2.
### Performance pass (2026-11-16, `stimming-mbpi`)

Apple M3 Pro laptop, Chrome, 1280 × 720 at device ratio 2, 22 things (peas count one by one), Fire 1.
GPU time is the frame cost with a 1-pixel `readPixels` sync, 60 frames back to back, best of four rounds, in headless Chrome with the Metal GPU.
Frame rate is real rAF in headed Chrome on the 120 Hz screen.

| Measure | Before | After |
|---|---|---|
| GPU time, High (3.35 M px), stirring | 5.71 ms | 4.86 ms |
| GPU time, Standard (2.20 M px), stirring | 4.70 ms | 3.85 ms |
| Frame rate, High, simmer / stirring | 29.5 / 55.7 fps | 30.0 / 60.0 fps |
| Frame rate, Standard, simmer / stirring | 29.4 / 57.2 fps | 30.0 / 60.0 fps |
| Gap p95, High, simmer / stirring | 41.8 / 25.1 ms | 35.3 / 18.5 ms |

| Change | Effect |
|---|---|
| Solid mask baked once (`SOLID_FS`) | 5.38 → 5.03 ms. The mask matches the inline test in all 11,450 solid cells |
| Steam skips its noise outside the column and the puffs | 5.58 → 5.12 ms. Pixel-identical |
| Floor bump from one Voronoi pass | No change on this GPU; a third of the floor's Voronoi work. Mean difference 0.08 of 255 |
| Solver rests after 20 s at Fire 0 | Heat peaks at 0.007 by then, under the wood ramp's 0.05 threshold |
| Frame gate with 2 ms slack | The gate dropped frames on rAF jitter; now 30.0 and 60.0 fps |
| Tried and kept out | Jacobi 12 → 8 saves 0.1 ms; not worth a change to the flames |

The fire is chaotic: a 0.01% nudge to the buoyancy moves the picture more (mean difference 10.2 of 255) than this whole pass (8.0). Soup, things, iron and floor match.


## three.js build (`stimming-n4iu`)

The cauldron is rebuilt on three.js 0.186.1 (Tom, 2026-11-29): the one-shader ray march no longer loads on Windows. Design: `docs/plans/cauldron-three.md`. Plans: `docs/plans/cauldron-three-base.md` (pot, room, fire) and `docs/plans/cauldron-three-soup.md` (the soup, then the things).

| | |
|---|---|
| Pages | `cauldron/index.html` (Fresh, live since 2026-11-29); `cauldron/next.html` (`noindex`, the build alone) |
| Source | TypeScript in `cauldron/src/`, built to `cauldron/dist/main.js` |
| Backend | WebGPU; WebGL2 on Firefox-based browsers (`shared/backend.ts`); `?gl` and `?gpu` force one. The renderer gets 8 s of drawn frames to start, so a background tab waits until it shows |
| Has | Pot, room, fire; soup (flow, colour field, films, ripples, wet gloss, see-through depth, drain and fill, tide line); the tray, Throw out, Heat; things thrown in, floating, cooking, breaking, melting, dragged by hand; liquids poured; the opening carrot and onion; all 53 kind models; every kind's behaviour; the paddle; today's sound, muted by default |
| Not yet | Steam, bubbles and bursts, spatter, wall foam, marbled relief, skin rafts, light patterns, boiling down, reflections of things, steam puffs, the frost look, the black hole's lensing, the reduced-motion sleep, Dev rows |
| Review | `next.html?things` lays out every model raw; `?things=cooked` cooked |
| Reference stills | `docs/qa/cauldron-three/`: every kind and piece, raw and cooked, and the opening pot |

Modules: `main.ts` (the frame loop), `view.ts` (renderer, camera, idle when hidden), `input.ts`, `ui/` (bar, picks, sound), `sim/` (fluid, tint, drain, bodies, acts), `scene/` (stage, pot, room, fire, fire-solver, soup, dye, ripples, things, paddle, fx), `things/` (one model per kind, `kinds.ts`, `lib.ts`).

### Cooking spikes

`?feast` combines the trials below. Add `&dev` for the Dev sheet.

| Query | Try |
|---|---|
| `?wet` | Pour cream and let it set. Switch between `#dry` and `#wet` on the same pot. |
| `?roll` | Turn the heat up, then down. The broth keeps circulating after the flame drops. |
| `?boilover` | Includes `roll`. Add two pours of cream at full heat. Cut the heat before the foam reaches the rim to stop a spill. |
| `?vortex` | Hold either arrow or circle the ladle. Reverse to unwind the funnel. |
| `?cook` | Try the ingredient passes across all four tray categories. Onions and leeks shed rings, garlic sheds cloves, and tomato skins split. Stir noodles, bring the spoon near a snail, or drop a sun beside ice. |
| `?tomato` | Start with one tomato selected. Its skin opens over seed chambers. Four wedges, loose seeds and pulp drift apart. **V** switches views. Reset repeats the trial. |
| `?ingredient=egg` | Start with one tray ingredient by ID. Add `&macro` for a closer view. Reset replays it. Try `egg` for poaching, `noodles` for loose strands around the ladle, `frog` for the crouch before a leap and `quick` for beads that split on a fast stir and merge on contact. |
| `?ingredient=saffron` | Start with a pour. `cream` folds over itself, `ink` branches, `chillioil` spreads into beads and `saffron` leaves threads in the current. |
| `?macro` | Start at the soup surface. **V** switches views here and in `?feast`. |
| `?residue` | Clear a thick soup. Its streaks stay on the iron as the pot refills. |

## Soup of the Night (Tom, 2026-11-29)

Each night the local date picks one of 30 recipes (`cauldron/src/sim/night.ts`): a name, three ingredients, a heat band (low, medium, high), a colour and a hint. The stage's top-left corner names it in bare words, no box (Tom, 2026-11-30: anti slop): "Tonight" in the bar's slab caps, the name in Gabarito, both with the bar's dark edge; the hint shows for 8 s, then fades, and a tap on the name brings it back. The soup takes when all three are in the pot together, cooked through (a piece counts as its whole; a thing that never cooks counts once it is in), with the heat in the band for 3 s. Then the broth turns the recipe's colour over 4 s, a light runs round the rim, the steam rises in a spiral (reduced motion: the colour only), and the name flashes white, then holds the toy's ink, under "Tonight · served". A served night is kept in `localStorage` (`cauldron.night`, the date) until the next night's soup. No new sound. Tests: `tests/cauldron-night.test.mjs`.

## State and storage

| Key | Holds |
|---|---|
| `stimming.cauldron.sound` | Sound on or off |
| `stimming.cauldron.simmer` | Simmer sound on or off |
| `stimming.cauldron.exposure` | Dev: exposure |
| `stimming.cauldron.bloom` | Dev: bloom strength |

## Tests and QA

The three.js build: `tests/cauldron-stage.test.mjs` (camera fit, pot measures), `cauldron-backend` (which browsers take WebGL2), `cauldron-tint`, `cauldron-fluid`, `cauldron-drain`, `cauldron-bodies` and `cauldron-acts`. Run `node --test tests/cauldron-*.test.mjs`. On the page, `__cauldron.fire.solver.probe()` checks the grid atlas round trip and `stats()` reads back the most smoke and heat.

The current build: checked on 2026-11-15 in the built-in browser pane: a clean console, the stir, a throw of each kind, Clear, Reset, the Fire slider at 0 and 1, the arrow-key stir, sound start after a click, and the layout at 1280 × 720, 375 × 812 and 812 × 375.

## Look (round 2)

| Part | Does |
|---|---|
| Soup | Marbled: Catmull-Rom advection clamped to its texels, a fine curl that wakes with the stir, plumes that fold in nearby soup, tints that land as ribbons, seams that stand up where colours meet. Only a drain evens the pot out |
| Depth | Light dies with depth in the soup, tinted by its own hue. Thin broth shows sunk things, the spoon and the iron near the wall; thick soup, skin and fat close it up. Dev row Soup density scales it |
| Fire glow | The fire glows up through thin soup over the boil's plumes and the hot base, tinted by the soup's hue, stronger with Fire. Dev row Soup glow scales it |
| Boil | The heat drives the ripple field: a calm shiver everywhere at low fire, rolling heaves over the plumes near Fire 1 (heat cubed). Dev row Boil scales both |
| Viscosity | The ripple field reads the local thickness: thick soup waves at a third of the speed, keeps less of each swing and holds a dent longer; thin broth rings as before |
| Wall foam | Above Fire 0.35 a pale foam line gathers at the wall in slow clumps, thicker in thick soup |
| Rising bubbles | Small bubbles rise through thin broth over the hot spots: three depth slices, each on its own turned, scaled and shifted grid, so no lattice shows. Soft discs with a faint rim and a soft sheen, softer deeper down, dimmed by the depth absorption; more with Fire |
| Waterline | The soup climbs each thing in a thin film with a lit lip; a thing that bobbed up keeps a wet, soup-tinted band that dries down at 2 cm a second. The mark rides in the rotation's w slot; the shader rebuilds w from xyz |
| Swept glints | While the soup moves, the normal averages five taps along the flow (14 cm span at full speed), so the lamp's glints sweep along the swirl; calm soup keeps its crisp ripples |
| Soft seams | The ridges between soups read over a 4-texel stencil from the capped thickness, not the raw weight, so a heavy pour has no crater or cliff |
| Paddle wake | A quick stroke (over 0.7 soup units a second) sheds an eddy each 8 cm behind the blade, one side then the other, as an oar does. The eddies drift with the soup, spread and fade in about 1.4 s, sooner in thick soup. The dye field adds their swirl, so the colours fold into marbling along the stroke (`eddies`, 12 at most) |
| Trail bubbles | Air pulled under at the blade's edges comes up as small domes, 6 to 16 mm. They ride the eddies, gather in their hearts and pop with a small ring; thick soup holds them longer (`froth`, 44 at most, after the boil's 20) |
| Settling | Freshness rides in aux a: a pour or a stir sets it, it fades over about 4 s and moves with the soup. The marbling's relief follows it down to a tenth, so old swirls lie flat and keep only their colour |
| Marble blend | The dye field blurs each frame with four neighbours a fixed distance away (2/512 of the map, at every map size), so streaks melt into the broth over about a minute. Thick soup blends at a third of the rate; skin and glitter creep at half of it. Dev row `blend` (0 is off) |
| Oil film | Fat runs out across the broth at four times the colour blend. A thin film calms the small ripples into a glassy slick, adds a golden sheen with a trace of rainbow, and shows a fine bright line at its edge. Dev row `oilFilm` (0 is off) |
| Lamp | The key lamp sits lower (height 0.45, was 0.68) and dimmer (0.8), so its reflection lies on the far rim, not across the soup. Dev group Light: `keyUp` (height), `keyTurn` (bearing, degrees), `keyI` (strength), `keyWarm` (0 cool white, 0.5 today, 1 amber), `room` (the room's ambient and reflected light) |
| Stiffness | The ripple field carries a held shape in z, apart from the waves. In thick soup a dent or a spoon stroke presses into it, with the pushed soup heaped round the edge; it levels out over about 6 s, in thin broth at once. Thick soup also rings less. Dev row `stiff` (0 is off) |
| Skin rafts | Calm, thick soup sets a skin slowly: a haze first, the folds last, about 25 s on the thickest soup (Tom, 2026-11-28). A cream pour lands wet, with no skin. Dev row `skinSet` (seconds). A stir tears it into rafts along cracks, and calm heals it at the same slow rate. The skin is a matte layer in the soup's own hue, a little paler (Tom, 2026-11-28; was a fixed pale yellow), with a sharp edge, irregular folds (ridged noise on a warped, turned grid, so no square pattern shows) and a raised lip (Tom, 2026-11-17: Look 1). Dev row `skinLook`, 0 the old glossy skin |
| Skin holes | A bubble that bursts through set skin punches a hole 1.3 times its size; the skin it pushes aside piles up at the edge. The wet broth shows through, glossy, until calm soup grows the skin back over it at the set rate |
| Stirrer | A wooden paddle (Tom, 2026-11-17; carved redo 2026-11-29, Tom: good): a blade 17 cm wide and 41 cm long, round at the tip, narrowing into the neck, thin at its edges; a knife-faceted shaft that tapers up the handle; a dark tide line and a scorched tip. The spoon, carved spoon and iron ladle proposals are gone |
| Reflections | The soup mirrors what stands over it: the inner iron wall (a dark band at the far side), the floating things and the stirrer's handle; the room otherwise. The gloss reads a little stronger than true Fresnel. The things show only at a glancing view (Fresnel over 0.05), so steep views skip their march. Dev toggle `mirror` |
| Fat beads | Round eyes of oil, drawn from two jittered grids that turn with the soup (`spin`). Fresh, stirred soup shows the small grid; calm soup fades it out and grows the large one, so the eyes merge. Thin oil gives fewer eyes, not smaller ones. Each is a low glossy dome with a lamp spot, a dark meniscus and a bright lip. Dev row `beads` |
| Bursts | A big pop throws a crown of six drops round its edge and a jet up the middle; any pop over 4.5 cm sends spatter wide. A drop that lands on the rim leaves a wet spot that dries to a pale crust ring in about 4 s and lasts about 20 s (`spats`, 12 at most). Thick soup keeps a crater where a glop burst. Drops show the soup's colour; the lamp's core is capped on them so they never bloom into sparks |
| Boiling down | Above Fire 0.3 the soup steams down (`reduce`, 0 to 1, about 4 minutes at full fire): the level drops up to 12 cm, the soup turns darker and browner and closes up. The wall keeps a stain down to the new level and a crust ring at the old one. Each pour tops it up by 6%; a drain or Reset refills it. Dev row `reduce` (speed; 0 is off) |
| Light patterns | Light through the moving surface gathers into wavy lines: brighter where the ripples focus it (the ripple field's curvature), plus a slow net of ridged noise that keeps a calm pot alive. Clear broth shows them in its body and on things under it; thick soup and skin hide them. Dev row `caustics` (0.6) |
| Fire caps | The Dev fire rows level off before the flames flood the view (`softCap`): Fire spread bends toward 0.8, and power times bed area toward 1.8. Below 60% of each cap a value passes unchanged, so the defaults (spread 0.45, power 1, size 0.62) look as before. At every row's maximum the pot stays readable |
| Film layers | Skin (aux b) sets on calm thick soup, matte and wrinkled, in the soup's hue; wet broth; glassy fat with a faint oil-film rainbow |
| Cooking | Things deepen, gloss and shrink a touch; a split thing clears in 0.45 s while its pieces grow in; melting pieces take on the soup's colour |
| Steam | Rises over the boil's plumes in threads (Fire's detail noise erodes it), thin at high fire, leans with the wind |
| Parked | `gpufire.js`: Fire's WebGPU engine over the pot, only with `?fire=gpu` |

## Round 3 (2026-11-16)

| Part | Does |
|---|---|
| Hands | Tap a thing to dunk it; drag a thing to pull it (it lifts, drips, leaves a wake); with a liquid picked, a drag pours along the path |
| Things | 16 kinds: the ten, cleaner and chunkier, plus potato (cubes), leek (rings), garlic (cloves), chilli (sweats oil), bay leaf (never cooks through), noodles (melt) |
| Carrot (S tier) | Redone 2026-11-28 (Tom: good): a bent root, full at the shoulder and tapering fast, with soft twisting lobes and a thin tail. Uneven root scars that wrap part of the way round, with pale pits (`carrotGroove`). A green-bronze shoulder, a paler tip. Five tapered stalks, each with a flat lobed leaf and a paler midrib |
| Onion (S tier) | Redone 2026-11-28 (Tom: good): a squat bulb drawn to a point, soft pole-to-pole ridges, a twisted neck with two split flaps, a root plate and six wiry roots. Copper skin with dark streaks; flaked patches show pale, glossy flesh with a dark torn edge (`onionPeel`) |
| Fish (S tier) | Redone 2026-11-28 (Tom: good): a full oval body down to a thin tail stalk (`fishH`), a mouth cut, a gill arc, raised eyes, a forked tail, two dorsal fins, an anal fin and two pectoral fins with dark rays. A dark blue-green back with wavy bars over a mirror-silver belly, fine scales, a lateral line, a gold eye |
| Potato (S tier) | Redone 2026-11-28 (Tom: good): two lumps askew, broad knobs and fine bumps, six eye pits under low brows (`potatoEyes`), two short pale buds blushed lilac. Tan russet skin with a fine pale net, small pores and light dry earth |
| Beetroot (S tier) | Redone 2026-11-28 (Tom: good): a globe flat at the crown, drawn into a taproot with two rootlets, faint growth rings. Deep purple-red with a dusty bloom, browner at the root, a woody crown scar. Three magenta stalks, each with a broad crinkled leaf, a red midrib and thin red veins (`beetLeaf`) |
| Leek (S tier) | Redone 2026-11-29 (Tom: good): a tapered white shaft with faint ribs, blanching into pale green, grit where the leaves part, a brown root plate with a cut beard of eight roots. Three blue-green blades fan flat, each folded into a shallow V, with fine ribs and a waxy bloom (`leekLeaf`) |
| Garlic (S tier) | Redone 2026-11-29 (Tom: good): eight cloves with deep seams that fade to the poles, a flat base, a root plate with seven stubs, a twisted neck of dry skin. Papery white with fine veins, violet streaks along the seams, flaky patches, a straw neck |
| Chilli (S tier) | Redone 2026-11-29 (Tom: good): a long curve that hooks at the tip, broad shoulders tapering to a fine point, three soft creases. Glossy deep red, darker in the creases and at the tip. A green cup cap with five points and a thick bent stem, brown at the cut |
| Tomato (S tier) | Redone 2026-11-29 (Tom: good): an oblate fruit with soft ribs at the shoulders, a dimple at the stem, a small base scar. Glossy red warming to orange round the stem, fine pale specks, a tan star at the base. Six curled sepals and a short knuckled stem, dull downy green |
| Mushroom (S tier) | Redone 2026-11-29 (Tom: good): a dome a little out of round with an in-rolled rim, warm brown and darker at the crown, radial fibres and pale cracks. Dusky pink-brown gills set back from the rim. A cream stem, thicker at the base, a torn ring under the cap, an earthy cut end |
| Bay leaf (S tier) | Redone 2026-11-29 (Tom: good): a lance-shaped blade (`bayW`) with a slow twist, a curl and a fold at the midrib, a wavy dry edge with a torn nick, a raised midrib and a short woody stalk. Dry matte sage-olive, fine side veins, browned edges and dry spots |
| Noodles (S tier) | Redone 2026-11-29 (Tom: good): a nest of six thin, wavy egg-noodle strands round a hollow middle, each loop tilted and wandering. Dry golden and matte with fine specks, shaded in the middle; cooked, they swell, pale and gloss |
| Duck (S tier) | Redone 2026-11-29 (Tom: good): a moulded bath duck on a flat base, an upturned tail, a chest bulge, moulded wings with a fine line round each (`duckWing`), a curl on the head, domed black eyes with catchlights, a two-part orange bill with a seam and nostrils, warmer cheeks, a faint mould seam |
| Boot (S tier) | Redone 2026-11-29 (Tom: good, second try; the first, of even rounded boxes, read as a bent pipe): an old work boot on its side, built from a side profile: a rounded heel, a tube shaft that flares at the top, a slim foot with a sprung toe. A shaped sole (`bootSole2`) with a welt, lugs and a heel block. A hollow opening under a dark padded collar, a tongue, a pull loop. Stitched toe cap, heel counter and quarter seams on the side that faces up, ankle creases, scuffs. Four pairs of brass eyelets, crossed laces and a loose lace end |
| Peas (S tier) | Redone 2026-11-29 (Tom: good): each a slightly squashed ball with soft dents and a small raised pod scar (`sdPea`). Glossy green, softly mottled, a paler rim; the scar a pale oval with a dark seam |
| Star (S tier) | Redone 2026-11-29 (Tom: good): a faceted star, each arm rising to a sharp ridge like cut glass. Warm gold glass, brighter ridges, small sparks inside; it still glows more as it cooks |
| Frog (S tier) | Redone 2026-11-29 (Tom: good, second try; the first read as a round toy): a flat body wide at the hips, a wedge head, small hooded eyes set up on the head, two low back folds, a mouth line and ear discs. Sitting, the hind legs fold in a Z (knee forward, heel by the hip, foot forward) and end in four webbed toes; kicking, they stretch back. Front legs with three fingers. Irregular blotches with pale rims, a pale spine stripe, barred legs |
| Candle stub (S tier) | Redone 2026-11-29 (Tom: good): an uneven hand-dipped stub, a melt pool under a crooked rim that dips where wax spilled, six wax runs of different lengths ending in beads (paler and glossier), a charred wick that curls at the tip. Lit, the pool is clear, amber and glassy |
| Eyeball (S tier) | Redone 2026-11-29 (Tom: good): a cornea bulge, a raw pink optic nerve and two torn muscle strands behind. The white warms toward the back; thick veins at the back and fine ones that thin toward the iris. A green iris with radial fibres, a pale ring round the pupil and a dark rim |
| Toadstool (S tier) | Redone 2026-11-29 (Tom: good): a glossy red dome that turns orange toward an uneven, upturned rim, with raised matte white warts. Thin cream gills under the cap. A slim white stem with a hanging skirt and a dirty bulb with torn scales |
| Bone (S tier) | Redone 2026-11-29 (Tom: good): a thigh bone with a bowed shaft, a ball head on an angled neck and a knob at one end, two uneven knuckles split by a notch at the other. Old ivory with a fine grain, yellower and pitted at the ends, a few brown stains and a hairline crack |
| Mandrake root (S tier) | Redone 2026-11-29 (Tom: good): a gnarled forked root shaped like a little man, with ring creases, warty knots and clinging dirt. Two legs bent at the knee that taper to hair roots, two short arms. Deep black eye pits and a wide-open dark red mouth cut into the head. Five crinkled dark green leaves with pale midribs fan from the crown |
| Bat wing (S tier) | Redone 2026-11-29 (Tom: good): a forearm on the leading edge to a wrist knob, a short thumb with a glossy hooked claw, four fingers fanned out with knuckles. A thin membrane scalloped between the finger tips, sagging between the bones with fine creases. Dusky violet-brown with faint red veins; the thin edge glows a dull red, the bones paler under the skin |
| Newt (S tier) | Redone 2026-11-29 (Tom: good): a slim trunk, a flat broad head with a round snout and bulging black eyes ringed gold, four splayed legs bent at the elbow with four toes each, a tall thin tail with a low fin. Wet granular skin: orange-red back with black speckles and two rows of black-ringed red spots, a yellow belly |
| Raven feather (S tier) | Redone 2026-11-29 (Tom: good): a bowed shaft from a bare pale quill, a narrow front vane and a wide back vane, split in three places, soft grey down at the base. Near black with fine barbs and broad dark blue-violet and green gloss. It sheds the soup: only a trace of the wet coat stays on it |
| Moonstone (S tier) | Redone 2026-11-29 (Tom: good): a lumpy oval with a polished dome, a flat chipped base and two rough facets. Milky and half clear, a faint peach toward the base, fine layered cracks that all run one way, and a blue sheen that drifts slowly across the dome |
| Antimatter (S tier) | Redone 2026-11-29 (Tom: good): a white-hot bead whose skin boils and fizzes violet, held in three thin magenta loops of light that tumble round it on three axes, with pulses racing round them |
| Tiny black hole (S tier) | Redone 2026-11-29 (Tom: good): no solid; the light pass draws it, after the Galaxy emblem. Rays that pass near it bend toward it, so the soup warps round a black horizon. The gold disk lies near edge-on and leans 16 degrees: its near half crosses in front, its far half shows bent up over the top. A thin bright ring at the horizon, faint violet-to-cyan jets along the axis. It hovers 0.11 over its dip |
| Moon pebble (S tier) | Redone 2026-11-29 (Tom: good): a lumpy grey ball with seven craters, each a bowl with a raised rim; the big ones have a central peak. Small pits all over. Pale highlands, darker smooth seas, darker crater floors, and bright rays from one young crater |
| Absolute-zero cube (S tier) | Redone 2026-11-29 (Tom: good): a slightly uneven ice block with soft edges, a tray dimple on top and fine spiky frost fur on its edges. Pale blue faces, a cloudy white core that shows through, two thin bright cracks, and a soft inner glow so it reads clear |
| Spoonful of sun (S tier) | Redone 2026-11-29 (Tom: good): a slowly turning ball of boiling granules, bright cells split by darker lanes, brighter patches, two sunspots with ragged rims, and two thin plasma loops off its edge. Its own glow is low enough that the detail shows through the bloom |
| Rain cloud (S tier) | Redone 2026-11-29 (Tom: good): a heaped cumulus of round billows over a flat, slightly ragged base; the surface churns slowly. Bright white tops, slate-blue below, darkest under the middle where the rain falls, and a faint glow at the edges |
| Prism (S tier) | Redone 2026-11-29 (Tom: good): a triangular glass bar with crisp edges and one small chip. Clear dark glass; white light enters at one end and fans into a spectrum across the bar, with a fainter fold back off the far face. Only the true edges shine, white with a thin rainbow fringe |
| Slow clock (S tier) | Redone 2026-11-29 (Tom: good): a gold pocket watch with a fluted band, a raised bezel, engraved rings on the back, a knurled crown and a flat bow. Cream enamel face, 12 toward the crown: a sixty-tick minute track, hour bars bolder at 12, 3, 6 and 9, blued hour (spade) and minute hands running clockwise with the pot's time, and a small seconds dial at 6 that ticks once a pot-second |
| Magnet (S tier) | Redone 2026-11-29 (Tom: good): a chunky horseshoe in glossy red paint, worn pale on its edges and chipped to bare steel. Brushed steel tips, a white band on the north pole, and a bristling tuft of dark iron filings on each tip end. Bound 0.135 so the tufts fit |
| Anti-gravity drop (S tier) | Redone 2026-11-29 (Tom: good): the drop that falls up, round below with its point up, wobbling as a liquid does, with two small droplets trailing beneath. Green light, brightest low down, with bright strands and specks rising through it |
| Carrot coin (S tier) | Redone 2026-11-29 (Tom: good): an uneven round cut, a little wider on one face, with the carrot's grooves round its edge. A pale fibrous core, a darker ring, deep orange flesh and grooved skin on the rim; glossier as it cooks |
| Onion ring (S tier) | Redone 2026-11-29 (Tom: good): two thin layers, one inside the other and a little off-centre, each a flat band not quite round. Pale cream with fine fibres, brighter on the cut faces; cooked, golden, glossy, with a faint glow |
| Fish bones (S tier) | Redone 2026-11-29 (Tom: good): a beaded spine with darker joints, thin ribs curving back along both sides (longest mid-body), a tapered skull with a crown ridge, dark eye sockets open upward and an open jaw, a gill arc, and a fan of five tail rays. Ivory, a little see-through |
| Beet cube (S tier) | Redone 2026-11-29 (Tom: good): a hand-cut dice, not quite square, faces a little skewed, edges softened. Deep magenta and pink growth rings across the cut faces, a strip of rough dark skin on one face; glossier as it cooks. Bound 0.075 |
| Tomato chunk (S tier) | Redone 2026-11-29: a wedge cut from a whole tomato, lying on its side with one cut face up. Glossy red skin on the curve; inside, a thick red wall, a pocket of yellow-green jelly with pale seeds split by a septum, and a pale core |
| Mushroom slice (S tier) | Redone 2026-11-29: the cap dome with its lip reaching down past the gills, over a stem that flares at the top and swells at the foot. Cream flesh with fibres, a brown skin edge on the cap, a dark band of gills under it; tan and glossy as it cooks |
| Tray | A scrollable ribbon with Any, Solids, Witchy, Odd and Liquids. Any throws only the Solids |
| Tray icons | 3D cut-outs (Tom, 2026-11-29: good), prebaked like the fruit tray: cauldron/previews/<id>.webp, a 49-frame strip, 96 px, turning 60 degrees, played under the pointer or in focus and still with reduced motion. The tile shows the SVG until its strip loads; the tray bakes nothing at runtime. ?bake re-makes all strips and downloads them, ?bake=<id> just one; move them into cauldron/previews. Studio light: a warm key with soft shadow, sky fill, warm bounce, occlusion, rim and a filmic curve. Each is framed by its real outline. Each thing's top points to the tile's upper left and its face turns to the viewer (Tom, 2026-11-29); `POSE` in the bake names each kind's top and face. Each liquid shows as a corked glass vial filled with it (Tom, 2026-11-29). The tiny black hole keeps its SVG |
| Witchy and Odd | Tom, 2026-11-17: ten witchy and ten odd things, two of each per round, bean `stimming-bont`. All twenty are in. Each has its own step in `ACT`; `AIM` runs after the springs; `free()` names the things on the soup |
| Frog | Kicks now and then (legs out, a shove, a wake). Sometimes it hops onto the rim at the sides or back, turns to face the soup, sits 2.5 to 5 s and jumps back in; a hotter pot makes hops likelier. It croaks on each jump. A tap makes it kick away. It never cooks |
| Candle stub | Floats upright and burns down over 90 s, then melts away. Its wax leaves a film of fat. The flame lights the soup, the things and the iron near it, and glints in the soup. A tap puts it out with a hiss and a puff; it lights again after 2.5 s |
| Antimatter | A violet-white bead that hovers just above the soup and drops glitter. The first thing it touches goes with it in a white flash that lights the whole pot, a crater, a ring of drops and a crack and thump |
| Tiny black hole | A black horizon in a tilted gold disk, hovering over its own dip; it bends the light round it. The soup turns round it into a dip with two spiral arms; things near it spiral in and vanish with a falling note. It fades and pops in a small blue flash after 20 s |
| Eyeball | Floats iris up and watches the spoon, else the pointer over the soup (3 s), else the viewer. It cooks milky in 35 s and then stares up. A faint pink cloud |
| Toadstool | Stands upright. After 14 s, or at a tap, the cap bursts: violet spores fly up, a violet tint and glitter spread, a soft violet flash and a puff; then it melts away |
| Moon pebble | A cratered grey ball with a faint glow. It tilts the whole soup (3 cm at the wall), and the tilt turns once in 7 s; things slide downhill. Moons add up |
| Absolute-zero cube | Frost spreads from the cube as a crust of ice ferns with a ragged edge that glints. Things in the frost freeze still and no bubbles rise there. Fire thaws it back; at Fire 1 it shrinks. The cube melts in the heat |
| Bone | A cartoon bone that never cooks. It boils out a pale stock that slowly thickens the soup |
| Mandrake root | A tan root with legs, a leafy tuft and a small face. It shrieks as it lands and rolls now and then so its face comes up |
| Bat wing | A dark violet scalloped wing on three finger bones. It flutters and lifts a little, then sinks and melts into a dark ink |
| Newt | Orange with dark spots and a yellow belly, its tail swinging. It swims slow laps round the wall and turns away from the spoon |
| Raven feather | Never sinks and rides the swirl. Near black, with a blue-violet sheen at a slant |
| Moonstone | Sinks and lies under the soup. The soup above it glows cold blue and breathes slowly |
| Wolfsbane | New 2026-11-29 (Tom: good), kind 46. A stem flushed purple toward the tip, two clumps of cut leaves, and a spike of six blue-violet hoods that lean out on short stalks; 1.4 times its model size. It stains the soup violet as it cooks (30 s at full heat), and drops its lowest hood each sixth of the way with a violet bloom and a little glitter |
| Rune stone | New 2026-11-29 (Tom: good), kind 47. A flat worn slate pebble with pale lichen; a rune (a stave with two raised arms) cut a third deep into its top glows amber and breathes. It floats, and every 3 to 5 s draws its rune large in glitter on the soup, turned with the stone; none with reduced motion |
| Snail | New 2026-11-29 (Tom: good), kind 48, 1.5 times its model size. A glossy grey-beige foot with fine wrinkles, eye stalks with black tips, short feelers, and a coiled shell banded along its spiral, dark in each suture. It wanders slowly (0.035 a second), turns back before the wall, and leaves a glossy fat trail behind it; it stays put with reduced motion |
| Spoonful of sun | The fire goes to full for 8 s and the pot glows orange for about 12 s; then the slider's fire comes back. Taking it out early gives the fire back too |
| Rain cloud | Hangs 0.5 above the soup and drifts. It rains drops that ring the surface, with a soft patter, for 25 s |
| Prism | A glass bar with rainbow edges. The light patterns in the soup turn to colours and grow stronger, and a spectrum falls on the soup away from the lamp |
| Slow clock | A gold pocket watch whose hands turn with the pot's time. While it floats, everything in the pot runs at half speed: bubbles, ripples, swirl, flames. It ticks once a pot-second |
| Magnet | A red horseshoe magnet. It draws the other things in to cluster round it |
| Quicksilver | New 2026-11-29 (Tom: good), kind 49. A flattened bead of liquid metal that wobbles; a mirror lit by a soft studio sky, a hard lamp spot, the soup round its rim. A hard stir (speed over 1.2) through a bead splits it in two, down to about half size; beads that touch merge back, up to 1.4 times |
| Lightning jar | New 2026-11-29 (Tom: good), kind 50, 1.5 times its model size. A round-shouldered glass jar with a cork; the shading marches each view ray through the glass and lights it where it passes a jagged blue-white bolt inside, which takes a new shape nine times a second. It cracks when heated through (cook 10 s) or struck hard by the paddle (speed over 1.4): a blue flash, a dip, then for 6 s a bolt leaps from the soup to the rim every 0.4 to 0.7 s, drawn as a chain of blue-white spark segments; none with reduced motion. No sound |
| Sprouting seed | New 2026-11-29 (Tom: good), kind 51. A split brown seed. Once it starts to cook it drifts to the nearer side wall (x 0.74, z 0.12), turns to face it and stays upright; a vine climbs, arches out over the rim and hangs down outside, with six broad pointed leaves on short stalks (pale midrib, side veins) that open as it passes. Growth over the first 60 per cent of its cook (40 s), then it wilts, droops and browns, and melts away. A cheap ellipsoid hull keeps the shape fast; bound 0.64. Its tray strip shows it fully grown |
| Egg | New 2026-11-29 (Tom: good), kind 52, a Solid. Whole in a speckled brown shell in the air; it cracks open as it lands (cook set to 8 per cent) with a white bloom and a dip, then lies flat and poaches: a ragged, ribboned white spreads and sets from grey and glassy to opaque, and a glossy orange yolk pales and goes matte. It tints the soup faintly white (cook 30 s) |
| Shrimp | New 2026-11-29 (Tom: good), kind 53, a Solid. A small shrimp on its side: a ringed body, a beak, black eyes, two long feelers and a tail fan. Raw, it lies nearly straight, see-through blue-grey with dark rings; as it cooks it curls into a tight C and turns coral red, with pale bands at the joints and a deeper red back. It tints the soup faintly coral (cook 14 s) |
| Dumpling | New 2026-11-29 (Tom: good), kind 54, a Solid. A half-moon of dough whose sides pinch up into a pleated seam, its spine bent into a crescent. Raw, it is pale and floury and sits low; it bobs up as it cooks through, goes glossy and puffs a little, the filling and chive flecks dark under the skin. A faint warm light through the dough keeps its shaded side from going grey. It clouds the soup faintly (cook 18 s) |
| Anti-gravity drop | A glowing green drop that falls up. After 0.7 s every thing on the soup lifts 22 to 42 cm, turns slowly in the air and drips, then falls back with a splash |
| Thing lights | Up to six small lights (`uGlow`): flames, beads, the hole's disk and flashes. They light the soup, the things and the iron, glint in the soup and bloom where the ray passes them. High, a full pot of 16 plus the four: 20.2 to 21.1 ms a frame |
| Spoon | Rests on the rim at the back when let go; taps the iron as it settles; clinks on a hard stir |
| Stir and thickness | Thick soup holds the paddle back (lag 0.04 + 0.22 T s) and its drag is wider and weaker (reach 0.13 + 0.07 T, rate 10 / (1 + 2 T)). The blade pushes a bow wave and leaves a trough; thick soup heaps wider. In thin broth (T < 0.4) a fast stir throws splash drops |
| Paddle and things | Things meet the blade as a flat bar across the handle: pushed out of it, they take its speed along the push, drag a little along it, and spin on the surface |
| Air | Heat shimmer above the flames (output pass); steam parts under a passing hand |
| Floor | Cobbles tilt one by one, warm to cool, ash in the joints; a depth-of-field blur away from the pot (Dev: Background blur) |

## Known issues

- The fire grid is coarse (0.08 cells); fine flame detail comes from Fire's simplex detail noise in the march.
- Frame time after the fire solver and the PBR iron is not measured with the pane in view.

- Things push each other as circles of their half-width, so two long things can overlap a little. The wall test uses each thing's true length.
- The steam layer runs at half the CSS size; on a large High-quality screen it reads soft.
- The sound was checked for its start and its voices, not by ear.

## Legacy build

None. The Classic build `legacy.html` went on 2026-11-30 (Tom: "we will sunset and take off any of the classic variations -- ALL of them"); git keeps it. It was the one-shader WebGL2 ray march with `gpufire.js`, which went with it.

## History

| | |
|---|---|
| Epic | `stimming-fskg` |
| Plans | None; the idea is 363 in `docs/toy-ideas.md` |
| Version | None |
