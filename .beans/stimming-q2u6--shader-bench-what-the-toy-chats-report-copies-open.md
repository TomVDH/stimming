---
# stimming-q2u6
title: 'Shader bench: what the toy chats report (copies, open work, missing modules)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T02:29:39Z
updated_at: 2026-12-25T02:29:57Z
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
