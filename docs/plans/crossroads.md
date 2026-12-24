# Lonely light: one signal at a polder crossroads: plan

Status: active · Bean: `stimming-eaqa`

## Context

Idea 385 "Lonely light" in `docs/toy-ideas.md`, Tom's add of 2026-12-06: "one high fidelity traffic light in a small or rural or abandoned crossroads somewhere".
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
It stays apart from Green wave (`greenwave/`: ten signals on a city avenue, traffic in a wave) and from Crossing button (`crossing/`: a push box close up, archived 2026-12-06).
"Lonely light" is a working name. Tom sets the real name.

Tom's choices (2026-12-06):
- Place: a Flemish polder crossroads (A).
- View: it opens wide on the whole crossroads; drag turns round the pole; scroll or pinch walks up to the lens (C).
- Weather: a Weather slider on the shared `weather.js` (C, "we have a weather module").
- Life: a rare car (B).
- Stack: Scene, three.js 0.170 in TypeScript (1).
- Fog: its own Fog slider (C). Weather does the rain and the wind; the toy sets the module's fog and haze from the Fog slider.
- "ok" on this plan.

My calls (Tom said ok to the plan; correct any of them):
- A quiet mood piece first, a toy second. The signal runs its cycle for nobody.
- Id `crossroads`, folder `crossroads/`. It stays true when Tom sets the name.
- One signal head on one pole at one corner, facing one approach road. The other approaches have no signal.
- An old installation: three incandescent lamps behind ribbed glass lenses, each with a reflector. A lamp fades on and off over about 80 ms, as a filament does.
- Belgian sequence: green, amber 3 s, red. No red and amber together.
- Fixed time: green 20 s, amber 3 s, red 25 s.
- From 00:00 to 06:00 the signal blinks amber, 1 s period, as quiet Belgian crossroads do at night.
- It opens at 23:00, so the first view shows the full cycle.
- The Hour slider runs free from 0 to 24 and stays where it is put. It does not follow the device clock. The blink shows when the slider sits between 00:00 and 06:00.
- Hour slider on `shared/daytime.js`. Weather slider on `shared/weather.js`: dry and still to storm. No snow (the module has none). Fog slider: clear to thick ground fog.
- A push box on the pole. A tap brings the next green sooner. It is a plain grey box, nothing like Crossing button's ring.
- No sound in the MVP. Each sound layer waits for Tom to name it.
- No downloads. Everything is drawn in code. Size M; target well under 2.5 MB.

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` goes in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`. Shared modules are imported as they are.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Model

- The signal: a state machine over a time `t` in seconds. Phase and lamp levels come from `t`, the hour and the last button press. Pure: gets a `.test.mjs`.
- A lamp's level eases to its target with a time constant of about 25 ms. The glass, the reflector glow and the light on the fog follow the level.
- The car: one car on the approach road. It drives at 70 km/h, brakes for red at the stop line, waits, and leaves on green. On blinking amber it slows to 20 km/h and goes on. A new car comes every 2 to 5 minutes at random.
- The frame loop follows `code.md`. Lively on input or while a car is in view. Drifting at 30 fps for fog and rain. Asleep after 60 s: the loop stops and rain freezes. A timer wakes the loop for about 150 ms at each lamp change, so the filament fade still shows. No car comes while the page is asleep.
- The car: `makeCar()` gives a parked car. The toy adds its own lit headlamp and tail lenses and two spot lights over the car's lamp boxes. Wheels do not turn; at night in fog this does not show. Straight front wheels need a `car.ts` option: that is a `shared/` change, its own bean and Tom's yes, only if Tom asks.

## Files

New, all under `crossroads/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word from `docs/standards/code.md`; tsconfig as `fakecash/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts` | Boot, renderer, state, frame loop with sleep and the lamp-change timer |
| `src/camera.ts` | Orbit and zoom round the pole; Dev POV rows under `?dev` |
| `src/signal.ts` | The cycle, the night blink, the button. Pure |
| `src/head.ts` | The signal head, pole, box: geometry and materials |
| `src/place.ts` | Roads, verges, ditch, poplars, fields, the far farm light |
| `src/sky.ts` | Hour and weather into lights, fog, wet road, rain |
| `src/car.ts` | The rare car on `shared/vehicles/car.ts` |
| `src/ui/bar.ts` | Bar spec for `initPage`: Hour, Weather, Fog |

Also: `toys.json` entry with `"slate": true`, `docs/toys/crossroads.md` from `_template.md`, this plan.

## Steps (Tom judges each one)

Tom, 2026-12-06: "focus on the lights first -- we want lights from all over the world -- we want a belgian one, a dutch one, a british one, a vancouver one, a japanese one, a taiwanese one, a texan one, a russian one -- at the same min fidelity as what you produced here -- the lensing is impressive -- we want even mre impressive glass, flare or glow effects". He said "go" to the order below.

1. **Scaffold and the light.** Done: the Belgian signal head on its pole, the cycle, orbit and zoom.
2. **The crossroads.** Built: roads, paint, verges, ditches, poplars, fields, the far farm. Tom's look waits until the lights are done.
3. **Glass and glow.** On the Belgian light: bloom with lens dirt (`shared/three-post.ts`), flare streaks when the eye is in a beam, lenses you see into (reflector, bulb and filament behind refracting ribbed glass).
4. **Signal tray and the Dutch light.** A Signal tray in the bar picks the light. Dutch: black heads, a ring of dots that counts down the wait.
5. **British.** Red and amber together before green.
6. **Vancouver.** Yellow heads; green blinks when the crossing is on a button.
7. **Japanese.** A horizontal LED head on an arm over the road; a blue-green go lamp.
8. **Taiwanese.** A red countdown number beside the head.
9. **Texan.** A yellow head hung from a span wire over the road; a blinking yellow turn arrow.
10. **Russian.** Green blinks three times before amber; a countdown.
11. **Hour.** The Hour slider on `daytime.js`: sky, moon, key light, the farm lamp. Each light's night mode.
12. **Fog.** The Fog slider: clear to thick ground fog.
13. **Weather.** The Weather slider on `weather.js`: wet road, drops on the visors, rain in the light.
14. **The rare car.** A car from `shared/vehicles/`: headlights through the fog, a stop at red, away on green.
15. **The push box.** Tap it: the next green comes sooner.
16. **Hardening.** Sleep and the lamp-change timer, reduced motion, hidden tab, three pane sizes, perf budget, clean console.
17. **Toy doc and tile.** `docs/toys/crossroads.md` complete. The Slate tile on its own bean with Tom's yes.

Built on 2026-12-06 (Tom: "go ahead with the regional variants for now -- incl their unique lens patterns"): steps 4 to 10 in one pass, each light a spec in `src/regions.ts`. Then Tom: "do some serious PBR and high fidelity photo passes here - invoke gemini to search the internet". Done the same day. Each awaits Tom's look.

Rules for the lights: each runs its home sequence and stands on its home mount (pole, arm or span wire). Modern lights are LED: the LED grid shows behind the lens up close. The Belgian light keeps its bulbs.

Later, only when Tom names them: sound layers, the real name, the Dutch name.

## Left to the builder

Geometry detail, material values, fog density curves, the car's colours, the exact camera limits.
