# Volcano (`volcano/`)

| | |
|---|---|
| Dutch | Vulkaan /vʏlˈkaːn/ (draft) |
| Motto | The mountain has something to get off its chest. |
| Shelf | Lab, Slate (Tom, 2026-12-07) |
| Stage | Concept (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.72 0.17 45)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |

## Idea

Idea 365, group C: a volcano erupts. Bean `stimming-4wnw`. Plan: [volcano.md](../plans/volcano.md). Tom sized the full toy XXXXXL; this is the MVP cut: one shot, one eruption. Stage 2 (2026-11-23) moved it to a Java range seen from a village.

## Rules

- One fixed shot, one eruption kind, scaled by the hold. No modes.
- The sim is in metres and seconds. Sound travels at 343 m/s; nothing heard comes before its light.
- The loop runs at full rate only while something flies, rolls hot, flashes or builds. The cloud drifts at 30 fps until the toy sleeps.

## Direction

- 3D, three.js 0.170, at true scale. It opens in the blue hour, from a village 8.5 km out, facing the afterglow in the west.
- The time of day moves all the light. The sun rises behind the village and sets ahead, left of the cone. Every load opens at 19.3, the look that the toy was made with.
- A Java range: a 2.2 km active cone, after Semeru: a steep ash summit with a notched crater, an old scar on the right, a worn older summit on the left, deep gullies on the flanks, and two cinder cones. Then a twin cone with a cap cloud, a caldera wall, far cones in the haze.
- Raymarched clouds: a broken collar round the summit and a broken deck overhead, for scale. A storm closes the deck.
- By night the vent is the key light; by day it is the sun, and a storm hides it. The flash, the fountain, the bolts and the hot bombs light the clouds, the column, the cone and the village.
- Lava: each blast raises the magma in the crater, and the vent glows brighter. From about the second full hold it spills over the lowest notch of the rim; more blasts open up to five streams, with three forks. The streams follow the real gullies at up to 17 m/s, the pace of the fastest known lava. Two full holds give a stream of 2.5 km in 4 min; about nine, one every 40 s, take it to the foot in some 10 min. They light the slope and the clouds. An emptied channel glows dull red for some minutes and leaves dark rock. The Dev sheet has a Lava group (`LAVA_FX` in `lava.js`).
- A Vulcanian blast that opens into a short fountain: bombs on trails, an ash column, lightning, rings of pressed air, mist and dust.
- The ash column is a GPU fluid with Fire's smoke and flame shading. The vent feeds it for up to 4 min after a full hold. Its gas runs at a third of real time (Tom, 2026-12-25), so it climbs at about the pace of filmed clouds: some 0.9 km in 10 s and 1.8 km in 45 s after a full hold. The wind keeps its true speed. As Weather rises, it cools and breaks the jet, so the ash stands lower and streams off to the left: some 1.9 km high in calm air and 0.9 km in a full storm (Tom, 2026-12-25: 'Stronger wind effect'). The Dev sheet has Ash pace and Wind on the ash (`ASH_FX` in `plume.js`).
- Hold on past full pressure and the mountain strains, for 9.5 s more: the picture shakes in slow waves, red cracks open round the crater, the clouds turn red and the village lamps sink and come back. At 12 s it blows by itself. This overpressure gives a bigger blast, a bigger head of ash and stronger rings. The cracks and the red light heal in about half a minute. Reduced motion keeps the picture and the lamps still.
- The mountain remembers. Each long hold adds a third of dread: the sky, the haze and the clouds go blood red, a bright day dims as under smoke, and fine ash falls. At full dread the cracks no longer heal, and one glowing line stands down the old scar. After half a minute of quiet it fades in 3.5 minutes; Reset clears it. The Dev sheet has a Dread slider (`DREAD_FX` in `erupt.js`). At full dread, a hold to the 12 s breaks the mountain.
- Krakatoa (design: [volcano-krakatoa.md](../plans/volcano-krakatoa.md); steps 1 to 5 are built): the old column dies while the mountain strains. A first blast opens the crack down the scar, with fire in it. The front half parts into slabs and slides at up to 80 m/s, the lowest first and the summit last, under a wall of dust that thins away after some 80 s. At 7 s the great blast comes, and its flash fills the view once. A giant ash column takes over: it climbs past the clouds, tears them open, fills the sky after some 90 s with a bolt at most every 2 s, and is gone about 7 min after the blast. A hold in that time feeds it. From 20 s after the break an ash cloud runs out of the hollow, down over the rubble and out on the plain, at up to 95 m/s. It stops before the village and has thinned away after some 4.5 min; the Dev sheet has its rows (Surge). Then the usual ash works again, from the new vent. What stands is the broken mountain: an open hollow 700 m deep between two horns, layered walls, a glowing floor, and rubble down to the plain. The vent, the bombs, the ash, the dust and the lava work on the new ground. Reset, or a new visit, brings the old mountain back. Reduced motion shows no slide and no ash cloud: the flash hides the change.
- A big blast reaches you in rings, all on one clock at the speed of sound (Tom, 2026-12-25): a clear shell that bends the view, a white ring of mist at the summit cloud, a dust ring down the slopes to 14 s, and a gap with rings behind it that runs out through the clouds. At 25 s the front reaches the village: the boom lands and the picture shakes. After a long hold it also puts the village lamps out, far rows first; they come back one house at a time from 45 s on. After a plain full hold the lamps only dip. At 48 s the clouds have closed. A click makes no rings, and reduced motion has none. Only the toy's own clouds open; the shared deck does not. The Dev sheet has a Rings group (`RINGS_FX` in `rings.js`). Design: [volcano-hands.md](../plans/volcano-hands.md).
- Wide stage: the vent sits right of centre. Tall stage: the lens widens.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Actions | Erupt (Space, hold): builds pressure; the release erupts |
| Slider | Weather: calm to storm. It sets the wind on the ash, the cloud cover, the haze and the rain; stored as `stimming.volcano.storm`. It opens at 0.15: dry, with the wind that the old Wind slider opened with |
| Settings | Time of day (0 to 24 h; not stored), Quality (shared), Reset (clears the eruption and the lava; weather and hour back to their defaults) |

| Input | Does |
|---|---|
| Hold on the stage | Builds pressure: tremor, glow, steam |
| Release | Erupts; a longer hold makes a bigger blast: full at 2.5 s, overpressure up to 12 s |
| Click | A small burst |
| Space (hold) | The same as a hold |

## Sound

Web Audio on the shared kit, muted by default. The tremor plays at once. The boom (with two echoes), the roar and crackle, the thunder and the bomb landings play late by distance, scheduled on the audio clock. Mute and a hidden tab stop every pending sound; the context sleeps after the last one.

## Files

| File | Holds |
|---|---|
| `index.html` | Page skeleton |
| `main.js` | Bar, camera, frame loop, gestures, drawing upload |
| `terrain.js` | The height function: the cone from `cone.bin`, joined to `land.js` |
| `land.js` | The land without the active cone, the noise, and the cone's mean profile (the cloud collar in `clouds.js` copies it) |
| `cone.bin` | The active cone: 960 x 740 heights, 12 m apart, 320 KB. Never edit it by hand |
| `broken.bin`, `broken.js` | The broken mountain: the change from `cone.bin` and its heat (73 KB), and the switch to it. It loads when the dread passes 0.6 (`stimming-5i8x`) |
| `slide.js` | The slide on its clock (`slideAt()`), the slabs in the ground's shader and the dust in the clouds' march (`stimming-3kam`) |
| `giant.js` | The giant column: the shared Explosion's `giant` kind in a box of 190 m cells (`GIANT`), its two jets (`giantDrive()`), how far the clouds are torn (`tornAt()`) and its bolts (`stimming-wps7`) |
| `ashcloud.js` | The ash cloud on the ground: the shared Surge over the broken mountain, when it leaves (`LEAVES`), and the light that the vent, the bolts and the red mountain give it (`stimming-21cg`) |
| `dev/break.mjs` | Makes `broken.bin` from `cone.bin`. `node volcano/dev/break.mjs --preview <folder>` also draws it. Run it again after `bake.mjs`. Not published |
| `dev/bake.mjs` | Makes `cone.bin`: it shapes a young cone, wears it down with rivers, slides and rain, and writes the file. `node volcano/dev/bake.mjs --preview <folder>` also draws it. Not published (`stimming-9klk`) |
| `erupt.js` | The sim |
| `scene.js` | three.js objects and shaders: sky, range, halo, streaks |
| `clouds.js` | The raymarched cloud pass and its depth composite; it also marches the plume |
| `look.js` | The Look setting (Lively, Film) on `shared/film-gl.ts`; the intro always plays in Film |
| `deck.js` | The shared cloud deck (`shared/clouddeck.ts`), its light and values; the Dev row Clouds (Own, Shared) picks it. Own is the default |
| `conditions.js` | The weather state (`shared/conditions.ts`, `stimming-vqjw`): one storm, wind and clock for the ash, the clouds, the haze and the rain. All go down one wind, from right to left |
| `day.js` | The time of day: one row of colours for each key hour, the sun's path, and `applyDay()`, which gives them to the sky, land, village, clouds, ash and rain. It joins `shared/system-skyweather.ts` with the weather state (`stimming-r1qh`) |
| `rain.js` | The rain, and the ash that falls under dread (`stimming-t3zd`): `shared/precipfield.js` drops in a box of air ahead of the camera, from Weather 0.15 up. The sky lights them by the hour; the vent, the flash and the bolts light them from behind |
| `lava.js` | The lava: the streams' courses on `terrain.js`, the crater's level, and the flow, heat and rock in each 20 m cell. The ground's shader in `scene.js` draws it from two small maps (`stimming-vq5g`) |
| `rings.js` | The rings of a blast: one front for the shared shell and dust ring (`SHELL_GLSL`, `SLOPE_GLSL` in `shared/explosion.ts`), and the mist and the cloud rings that `clouds.js` reads (`stimming-wdqq`) |
| `umbrella.js` | The ash that reaches the deck: a flat map that spreads, drifts and turns into cloud; `clouds.js` reads it |
| `plume.js` | The ash column on the shared Explosion (`shared/explosion.ts`), with the bolts' light and the umbrella's mask; its slow clock (`ASH_FX`) and the heaves at the vent (`ashJet()`) (`stimming-fj4s`) |
| `village.js` | The village houses, one instanced mesh |
| `lamps.js` | Each house's lamps: when the shock puts them out and when they come back (`stimming-57e7`) |
| `sound.js` | Web Audio |

## QA

Captures: `docs/qa/volcano/`. Headless Chromium with `--use-angle=gl` on the dev PC (RTX 3070): 60 fps through a full eruption at 1280 x 800, stage 2 included. Idle: no frames 62 s after the last input or the end of an eruption; none when hidden; none at rest under reduced motion. The audio context runs after a gesture and suspends at the end.

## Open

- Tom's look at the blockout and the hero moment.
- The icon round `volcano-1` has no pick yet; A is on the menu.
- Later stages are in the plan; none is built.
