# Flare stack: an oil rig at sea: plan

Status: active · Bean: `stimming-dx20`

## Context

Tom wants a moody oil rig scene at sea: one rig close, one far away for scale, clouds, atmospheric light, and later a cataclysm.
The scene must reuse the strong shaders the repo already has.
Idea 239 "Flare stack" in `docs/toy-ideas.md` is open (not Tool-approved, not Cut); this toy takes that slot.

Tom's choices (2026-11-29):
- The hand operates the rig: click parts of the close rig.
- The cataclysm comes after the MVP, as its own bean.
- Light runs on the full daytime clock (`shared/daytime.js`).
- Build route: three.js 0.170, TypeScript in `src/`, shared GLSL bundles in `ShaderMaterial`s.

My calls (correct any of them):
- Id `flarestack`, working name "Flare stack". No Dutch name until Tom gives one.
- Rigs are built in code from boxes, tubes and lattices. No downloaded model, no new library.
- Bar: slider = Weather (calm to storm, through `weather(k)`). Choice = hour presets from `HOURS`; the page opens at the local hour.
- Camera: a low, slow orbit near sea level; POV rows under `?dev`.
- No sound in the MVP. Each sound layer waits for Tom's ask.
- Target size under 2.5 MB.

## Rules that bind this work

- Bean first: `feature`, "Flare stack: MVP in the Lab". Toy work commits on `main` in the shared checkout through `tools/commit.sh`.
- One visual change per step. Tom judges each step live before the next one starts.
- The Lab tile in `index.html` is a menu change: own bean, Tom's yes.
- No edit in `shared/`. If a bundle lacks something, copy the lines into the toy and note it.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.
- Windows WebGL2 compile risk (`stimming-h4a1`): keep sea, sky, fog and post as separate small programs; loop bounds in uniforms.

## Files

New, all under `flarestack/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap, copied word for word from `docs/standards/code.md`; tsconfig as `beer/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `input.ts` | Boot, renderer, shared state, frame loop with sleep, pointer and picking. Model: `trainride/src/main.ts` |
| `src/scene/back.ts` | Full-screen sky and sea pass, layered as Wind farm's `BACK_FS` |
| `src/scene/rig.ts`, `farrig.ts` | The close rig and the far rig, built in code |
| `src/scene/lamps.ts`, `flame.ts`, `fog.ts`, `rain.ts`, `bolts.ts` | Rig lamps and streaks, flare flame, fog march, rain, lightning |
| `src/post/post.ts` | Bloom, lens flare, grade, output |
| `src/ui/bar.ts` | Bar spec for `initPage`. Model: `cauldron/src/ui/bar.ts` |

Also: `toys.json` entry (Lab shape, as `tarpwrap`), `docs/toys/flarestack.md` from `_template.md`, `docs/plans/flarestack.md` (this plan with a `Status:` line).

## Reuse

| Need | Take from |
|---|---|
| Sea shape | Buoy Business's FFT ocean (Havoc `lab/ocean/oceanbake.mjs`), run live on the GPU: Tom's crossover, 2026-11-29 |
| Sea mirror, glints, rain rings | `shared/water.js` (`WATER`) |
| One weather value for sea, rain, fog, cloud | `shared/weather.js` `weather(k)` |
| Sky by hour, stars, cloud layer, haze | `shared/sky.js` (`skSky`, `skCloudsN`, `skHaze`, `skyAt`) |
| Silver lining, light shafts at low sun | `shared/clouds.js` (`clPhase`, `clShaftsField`, `clShaftGate`) |
| Storm deck and torn scud | Copy `SKY_FS` from `tarpwrap/main.js` |
| Floodlight glow in wet air | Copy `air()` from `tarpwrap/main.js` `HAZE_FS` |
| Sea mist, fog banks, rain curtains, spray veil | Copy the `FOG` chunk from `windfarm/src/main.ts` |
| Lamp reflection streaks on the sea | Copy `REFL_VS/FS` from `windfarm/src/main.ts` |
| Sun, moon, key light, lamp switch-on, eased clock | `shared/daytime.js` (`dayAt`, `dayClock`, `photocell`, `HOURS`) |
| Lit rain drops | `shared/precipfield.js`, wired as `RAIN_VS/FS` in `tarpwrap/main.js` |
| Flare flame | `shared/rocket.js` `makeFlame({ mode: 'tail' })`; smoke light from `shared/smoke.js`; colour from `lavacoast` `incand()` |
| Lightning channel and flash timing | `wheat/bolt.js` `makeChannel`, `gasgiant/bolts.js` |
| Lens flares on rig lights | `shared/flare.js` (`FLARE_BUOY`, `flarePass`, `flareAt`) |
| Grade, tone map, quality ladder | `shared/grade.js` `gradePass`, `shared/output.js`, `shared/detail.js` |

## Steps (Tom judges each one)

1. **Scaffold.** Page, shell, bar, camera, Dev POV rows, grey block rigs, hour presets wired to `dayClock`. No look yet.
2. **Sea.** A live FFT ocean after Buoy Business, lit by `dayAt`. The Weather slider sets the sea state.
3. **Sky.** Hour palette, cloud deck and scud; the deck thickens with weather.
4. **Close rig.** Legs, deck, derrick, crane, helideck, flare boom, quarters. Real materials: wet steel, rust, paint.
5. **Far rig and air.** Small on the horizon, heaving haze and fog banks give the distance.
6. **Lamps.** Floodlights, nav lights and beacon; `photocell` switch-on at dusk; glow in air; streaks on the sea.
7. **Flare.** The flame on the boom; it lights the cloud base, the deck and the sea; smoke trails downwind.
8. **Operate.** Click the flare (burst), floodlights (on/off), crane (slew), helideck beacon. How-to rows in the bar.
9. **Storm.** Rain, spray at the legs, lightning that lights fog and deck, at the top of the Weather slider.
10. **Post.** Bloom, lens flares, grade.
11. **Hardening.** Sleep after 60 s, hidden tab, reduced motion, phone sizes, quality ladder, Windows compile time.
12. **Lab.** Toy doc, then the Lab tile on its own bean with Tom's yes. Icon later in its own pass.

## Later: the cataclysm (own bean, not in the MVP)

Candidates already in the repo, to show Tom when the MVP stands:
- Impact and tsunami wall: `meteor/index.html` `impact(d)`.
- Blowout fireball, shock rings, light shafts: `railgun/src/fx/blast.ts`, `rings.ts`, `post/grade.ts`.
- The sky tear left Fireworks (Tom, 2026-12-13); its seam shader is in git before stimming-amd4.

Step 5 keeps the far rig as its own module so an event can act on it.

## Verification

- `npm run check` and `npm run build` pass.
- In the in-app pane at `http://localhost:8000/flarestack/` (Tom's server): clean console at 1280, 375x812 and 812x375.
- Every bar control and every clickable rig part answers.
- Each hour preset and both ends of the Weather slider look right; Tom judges in motion.
- The loop stops 60 s after the last input and in a hidden tab; reduced motion stops ambient drift.
- `?dev` shows the camera rows.
- Restore only the localStorage keys the check changed; close own test tabs.
