---
# stimming-q2u6
title: 'Shader bench: what the toy chats report (copies, open work, missing modules)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T02:29:39Z
updated_at: 2026-12-27T06:55:09Z
parent: stimming-sluc
---

Replies to Tom's ask of 2026-12-24, one block per chat. Reported, not verified, unless a line says so.

## No shader work
- Robot car park review.
- Untouched slate and lab toys (triage chat).

## Toy-own copies (debt)
- Night catapult: catapult/gas.js (an older shared/jet), catapult/fx.js (copy of jethover/fx.js, own grain, no shared Film).
- Hurricane eye (archived): own sky() in scene.js, noise.js equals shared/cloudnoise.js, own sea and rain streaks.
- Pencil sharpener: own tone map and exposure.
- Car wash: beans stimming-9moe (own Look rows to shared Film) and stimming-1opm (sky extras to the shared sky) are open.

## Missing modules
- Light shafts as a shared module: asked by the Airship hangar planning bean stimming-5857. Today the shafts live in the Clouds card's light part (clouds-fx).

## Files no chat claims
- shared/menu/controls.js, shared/slowtv.js, shared/seascape.js (seen uncommitted by the triage chat)

## Replies, second batch (14 of 18 chats so far; all report no open shader work and no held files)

No shader work: Merge local work into main.

### Toy-own effects and copies, by toy
| Toy | Own effect or copy | Shared home, if any |
|---|---|---|
| Terrarium | Ray-marched jar; fine bead layer and glint on top of shared wet glass; moss onBeforeCompile clamp | Bead layer could be a wetglass option |
| Night catapult | catapult/fx.js (copy of jethover/fx.js: plume ribbons, heat bend, bloom, grade, own grain); flat dark sea; navlights.ts lamp sprites | Film; ocean; none for lamps |
| Pencil sharpener | Own tone map and exposure (src/setup.ts) | Film or output |
| Havoc (PR 246, draft, not in main) | All own, TSL: three seas, sky, particles, blast and fxstyles, lensflare, impactwash, pipeline (AO, bloom, tilt-shift, grade, FXAA), noisetex, nightlight | Not compared. Tom has not picked the sea: leave the water alone |
| Robot car park | scene/glow.ts, lampmap.ts and lamps.ts in 12 garages, beacon.ts, heads.ts, soil.ts, strips.ts, relays.ts | None for lamps |
| Boomerang | Sun disc and glow (src/scene/sky.ts); three.js Fog in place of skHaze; leaf backlight patch | sky.js draws no disc |
| Car wash | Glass sim (glass/shader.ts), its draw (post/pane.ts), station volumes (scene/stations.ts) | Overlaps wetglass-sim.js, not compared |
| S 4417 b | VOL_NOISE in src/clouds.ts (copy; alpha differs from shared volnoise); corona and dust ring (brief-tsl.ts); lightning (bolts.ts); lost-block gate and text strip (scope.ts, slips.ts) | volnoise; none for the rest |
| Parcel sorter | hub/air.ts (shafts, lamp cones), dust.ts (volume), lamplight.ts (line lights), glow.ts (lamp-only bloom feed); older roof.ts, lamps.ts; blob shadows | Tom asked for these by name: show him before a swap |

### Missing modules, asked for by more than one chat first
1. Many cheap local lamps in TSL, with a lamp source for fogvolume-tsl (Robot car park, Parcel sorter line lights, Night catapult lamp sprites).
2. Light shafts and lamp cones as their own module (Airship hangar plan, Parcel sorter).
3. Lightning (S 4417 b, two chats; Tom, 2026-12-23, on its cadence).
4. Sky: a front (SKY_FX), a sun disc, skHaze on three.js standard materials (Boomerang).
5. A post chain for the jet toys: heat bend, bloom, grade (Night catapult).
6. A bloom input that takes marked lamps only (Parcel sorter).
7. Single asks: calm night sea preset; foam or lather on glass; spray curtain and mist volume; volnoise bake for raw WebGL2 and an alpha option; star corona with dust ring; probecam lost-block signal and text-strip slot; landing dust; soft contact shadow; a warm-key sky palette for 16.5 to 18.5 h.

### Cautions the chats gave
- gasgiant/: three chats work there. Tell them before any edit. gasgiant/gpu/*.json is built from shared GLSL: after a shared chunk changes, run `npm run build`, then `node gasgiant/src/compile-gpu.mjs`, and commit the JSON. Storm flashes and telescope pictures are approved looks.
- havoc/: agree any swap with the PR 246 chat or Tom.
- At 17:58 a chat held uncommitted billows and explosion work (bean stimming-ewsk): shared/billows*.ts, fluid3d-tsl.ts, explosion*.ts, volnoise-tsl.ts, devrows.js. Check before touching those files.
- shared/seascape.js: untracked since 13 Dec, no chat claims it; it is the one root type-check failure.

### Not yet replied
Volcano, Transit hub, Shared vehicles (busy), Fable nukes.

## Volcano (reply 15 of 18)
- No open shader work, no held files. Volcano is on makeSkyWeather() (5a32d97f7), on Tom's "ok" in that chat. This chat holds the billows and explosion work named above: it is committed.
- Toy-own: clouds.js (Tom keeps it as the fallback; the shared deck is a Dev switch); SKY_BASE, stars, sun disc, HAZE and blackbody ramp in scene.js; colours by hour and sun path in day.js; grade with pressure ring in main.js; drop shading in rain.js; lava.js.
- Missing: a light with a place (vent, flash, bolt) in clouddeck, which keeps clouds.js alive; a sky and haze module that takes a toy's colours by hour; a sun path option in dayAt(); a shared blackbody ramp; lava, if a second toy needs it.
- Open: 16 explosion kinds are not on WebGPU yet (stimming-b15g).
- Sun disc is now asked by two toys (Boomerang, Volcano). Sky by hour with a toy's own colours: two toys (Boomerang palette, Volcano).

Not yet replied: Transit hub, Shared vehicles, Fable nukes.

## Transit hub (reply 16 of 18)
- No open shader work, no held files (last 2de269fb7). Uses system-skyweather already.
- Toy-own light: sun shadows through a distance field, soft light grid, baked lamp grid (transit/src/scene/light.ts); traced figure shadows (folk.ts); a small sky for the mirror image (skin.ts).
- Missing: a shared home for traced sun shadows (shared/vehicles/trace.ts holds it, under vehicles/); baked light from many lamps (probegi takes 12 at most). Many lamps is now asked by four toys.
- shared/vehicles/trace.ts and mirror.ts have no card.
- Next there, on Tom's pick: rain with wet streets, or fog, through precipfield, conditions and fogvolume.

Not yet replied: Shared vehicles, Fable nukes.

## Shared vehicles (reply 17 of 18)
- Committed so far (4be619c9b, a2f854bc4). It works on now: shared/vehicles/car.ts, carbody.ts, sizes.ts (stimming-9qdv). Keep out of those files.
- car.ts holds two paint finishes as onBeforeCompile code: metal, pearl. Matte and rusty are planned (stimming-3pov).
- Missing later: the paint finishes in TSL, for Robot car park. It plans them in shared/vehicles/.
- It found shared/AGENTS.md without the signals.ts row in the working copy. Fixed: the file is back at HEAD; the row was the only difference.

Not yet replied: Fable nukes (it waits on Tom's input in its own chat).

## Transit hub, new shared part (2026-12-24)
- shared/wetground.ts, front WETGROUND_FX, WebGL2 only: puddles, soaking, rain rings, stretched mirror light. From Tom's "Rain, wet streets" in that chat. Uncommitted there.
- Owed: a Shader bench card and a WebGPU half (stimming-qciz). The paramount rule asks for both.
- Copies that could move to it: carwash/src/scene/outside.ts, eastvan/postcard/real/rkit.js.

## East Van, notice before shader work (2026-12-24)
- A View stop, from a lane to downtown (stimming-fyt4, docs/plans/eastvan-view.md).
- Uses, unchanged: daytime, conditions, system-skyweather, atmosphere, clouddeck, precipfield, fogvolume, wetground, lens-fx, grade, Film's stage. No edits in shared/.
- Gaps it may bring later: lit windows on footprint buildings; wetground on WebGPU.
- Tell it before any of these modules changes its calls. Labels, tips and units are not calls.

### Tornado alley (stimming-wudc, 2026-12-26)
Performance first. Test a scissor for the distant storm cache, as in Gas giant dive. The existing supercell and funnel draw on raw WebGL2. The shared Cloud deck storm work is stimming-tmuk, step 3. No shared files claimed.

### Tornado alley (stimming-8adv)
Tom approved a shared Storm base model on Clouds. Broad folds, a rotating wall and warm edge light on WebGPU and WebGL2. The first host is Tornado alley. This covers the underside in stimming-tmuk step 3.

### Tornado alley (stimming-wudc, storm timing)
After Storm base: profile the live WebGL2 march and remove redundant work at the same resolution. Check pixels against the approved sky. No shared module change.

### Tornado alley (stimming-vyxa)
Tom reports the funnel rim light lost contrast. Matched old and new shots isolate the bright cloud edge behind the funnel. Trial: tune Tornado’s existing sun scatter at grazing angles and reduce its Storm base edge light. Tom approved the trial. Add the updraft rim to Storm base on both backends. Tornado preset: edge light 0.24 and rim 0.82.
