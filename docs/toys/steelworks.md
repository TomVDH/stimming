# Steelworks (`steelworks/`)

| | |
|---|---|
| Dutch | Staalfabriek /ˈstaːlfaːˌbrik/ (draft) |
| Motto | It's getting warm in here. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.76 0.17 62)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |

## Idea

Idea 204 Furnace tap, grown to XXL (Tom's picks, 2026-11-23): a steel mill at night; tap the blast furnace and the iron runs. Bean `stimming-2t3o`; the full retouch, `stimming-sw7r` (Tom, 2026-12-23: "steelworks needs to be retouched altogher -- fully"). Plan: [steelworks.md](../plans/steelworks.md). This build is the MVP: the tap and the iron run. The ladle's trip, the converter charge and the blow wait.

## Rules

- The camera does not move. The drill, the iron, the gun and the light change the scene.
- One sim drives the iron: the surface shader draws it, its hot cells place the lights, the fume emitters and the sparks.
- No people and no props (Tom, 2026-11-23). The drill and the clay gun move on their own.
- No real mill, company or plant names, and no markings (hard rule 11).

## Direction

- The cast house at night, seen from a raised walk 9.4 m over the cast floor and past its front edge. The furnace stands at the back, left of centre; the trough comes toward the eye. Past the skimmer the iron runner bends right and the slag runner left. Both spill over the front edge in full view: iron into the ladle, slag into its pot.
- The iron is the key light. The second light is cool: the yard lights shine through the right wall's high windows as shafts in the haze (Tom, 2026-11-23).
- A narrow stage widens the lens and steps the eye back and up.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Actions | Tap (hold; Space), Plug (P) |
| Slider | Flow: the bore, so the cast rate and the jet's size |
| Settings | Quality (shared), Reset |

| Input | Does |
|---|---|
| Hold on the stage | The drill bores; it breaks through after 1.2 s of hold |
| Release early | The drill backs off |
| Click the running iron | A splash of sparks |
| Space | Hold to drill |
| P | Plug the taphole |

## The cast

1. Drill: the drill swings in, grinds and throws sparks. The taphole clay glows brighter as the bore deepens.
2. Blow (2.2 s): the taphole gushes iron and gas, a large spark fountain, a light flash, a shake.
3. Cast (40 s, then the gun plugs by itself): the trough fills, the iron passes the skimmer and reaches the ladle about 10 s in; the slag floats over the gate and reaches its pot a few seconds later. Both vessels fill. Sparks fountain out of the ladle. The next drilling empties the vessels.
4. Plug: the clay gun swings in, the jet chokes and stops. The runners drain, crust over and cool from yellow to red to grey with a silver skin and dull red cracks.

## The model

- The iron: a channel sim in JS (`iron.js`) on three channels (trough, iron runner, slag runner), 0.25 m cells, 120 steps a second. Each cell holds iron depth, slag depth and heat. A pipe model moves it: each link keeps a flux with inertia, linear damping and a drag that stops thin, cold iron. Gravity runs about 40 times strong: the toy compresses the cast in time.
- The skimmer passes only iron, over a dam; the gate past it passes only the slag on top. The spout and the slag lip are free overfalls.
- Heat: thin iron cools fast, deep iron slowly; a pool over 0.1 m stays liquid while the taphole runs. After the plug everything sets, so the page can sleep. `tests/steelworks-iron.test.mjs` holds the sim to that, to a steady flux and to the kerb's height. Hot iron melts back into the cold skull from the last cast.
- Light: eight lights. The jet and the two vessels are points; the trough and each half of the two runners are line lights over their hot cells. Four cube maps hold the hall's shadows from the trough, the iron runner, the ladle and the slag pot: the hall does not move, so each bakes once at load, and again after a lost context. The drill and the gun cast no shadow.
- Surfaces: one hall material draws relief in the shader: riveted plate, firebrick, sand, ribbed sheet, plain steel.
- Sparks: up to 9,000 streaks in a ring buffer. The CPU writes each once at launch; the vertex shader solves its flight with drag. One spark in three is a carbon spark that bursts into three to five forks at its end.
- Fume: `shared/fluid3d.ts` solves it (56 x 40 x 48 cells, 0.3 m); `fume.js` adds four emitters (the jet, the trough, the skimmer, the runner) and the hood's draught. It lights from the iron below, as Fire's smoke does.

## Passes

1. The scene: the hall (one merged mesh, one material), the iron surface, the three streams, the two pools, the sparks.
2. Haze: a half-size march for the shafts and for the iron's light with its shadows, laid over by depth.
3. Fume: a half-size march, blurred, laid over the scene with the heat's shimmer.
4. Bloom and film grade from `shared/three-post.ts`, then output. The values sit in `FX_PRESETS.steelworks`; `?dev` shows them.

## Sound

Web Audio, muted by default. The hall's fans and mains hum while the cast runs. The drill grinds with a hammer rattle. The tap roars with gas thumps, and the run rushes. Sparks crackle with the fountains. The blow, the clay gun and a splash each have their own hit. Indoors, so no distance delay.

## Frame loop

Lively while the drill turns, the iron moves or sparks fly; drifting at 30 fps while the fume settles; asleep 60 s after the last input, over 2 s. Hidden stops the loop and the sound. Reduced motion: no shake, no flicker, fewer sparks; the cast still runs. Slow frames step down: the pixel ratio, then the haze steps and the soft shadows, then sparks and fume steps.

## Known

- The retouch of 2026-12-23 was checked in headless Chromium on a software GPU only: no frame rate, no real GPU, no phone yet.
