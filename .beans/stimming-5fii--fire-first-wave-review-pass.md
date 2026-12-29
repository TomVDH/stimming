---
# stimming-5fii
title: 'Fire: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:fire
created_at: 2026-12-14T03:23:55Z
updated_at: 2026-12-14T20:09:21Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/fire.json. Tom: "this is more of a tech demo and rip off of the three js one -- either we improve the scene or the fire effet itself (it aint perfect) and get some things to burn"; "the diff salts are good -- we want petrol -- water -- steam -- other things we can pour on -- caesium for instance"; "we want the camera a bit further out -- perhaps we wcan see the smoke colelction on surface -- we'd want some diferent lighting as wekk".
- Master bean: stimming-e74b, section Fire. Duplicates resolved: none (Fire has no row). Oil slick answer 3: "Becomes a burnable in Fire".
- Toy doc: none.

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.186.1 WebGPU only. The shared fluid volume, half-res volume pass, Gaussian blur, composite, BloomNode, ACES at exposure 2. A capsule fire light with a floor-shade term. A white key spot casts the smoke shadow. Flat dark floor plane, ember-tint background, no sky, no surroundings. Fixed camera at (5.4, 4.7, -10.8). Embers as GPU sprites. Quality steps Low to High with a slow-frame watchdog. Banks to embers at 30 Hz when idle, then sleeps. | fire/src/main.ts, shared/fire.js |
| Controls / bar / Dev rows | Bar: Salt stepper (9 salts), Size slider. Settings: Fuel (wood, methanol, magnesium), Motion (steady, gusts, twister, pulse), Temperature, Turbulence, Quality, Reset. Click adds salt, hold streams it, drag blows, drag the fire moves it, tap the fire flares it, type burns a word on an iron plate. No Dev sheet. | fire/src/main.ts:230-256 |
| Sound | Web Audio: roar, crackle, pop, whoosh, whump, fizz. Muted by default. | fire/src/main.ts:53-135 |
| Content (scenes, kinds, presets) | One scene. 12 chemicals: 3 fuels and 9 salts, each with a ramp, smoke, crackle, sparks, sputter and feel. A hidden slotted iron block (`object = 'none'`). Word plate. | fire/src/main.ts:144-192 |
| Edu / annex / easter eggs | Annex empty (`{}`). Burn a word is the one easter egg. No chemistry notes. | fire/annex.json |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| fire.js (fluid, emitters, volume, ramps) | Yes, Fire is the reference | No | No group in DEV_ROWS | Add a Fire group in the module (shared bean, Tom's yes); Fire shows it. Burnables and a ceiling need module extensions (below). |
| fire.js fire light | No: the capsule light and floor shade live in the toy | Yes, fire/src/main.ts:473-521 | No | Move into fire.js as the module's fire light (Tablecloth's copy already exports FIRE_LIGHT). Shared bean. |
| Volume composite and bloom (half-res pass, blur, max+add, BloomNode) | Toy-owned post | Yes, fire/src/main.ts:545-558, 660-668 | No | Propose `fire.compose()` in fire.js; Glow rows for bloom. Shared bean. |
| smoke.js (SM_FIRE look) | Indirect: SM_FIRE is Fire's smoke light in GLSL | No | DEV_ROWS.smoke exists, not shown in Fire | Wire Fire's smoke uniforms to the Smoke group once fire.js has Dev rows. |
| backend.ts | No | Yes: own `hasWebGPU()`, fire/src/main.ts:262 | n/a | Adopt `startRenderer`/`canWebGPU`, WebGPU kept (Tom: stay on WebGPU). |
| daytime.js / sky.js (night) | No | No | No | Night campfire needs a night sky. Only GLSL exists; no TSL sky. Open question. |
| film-tsl.ts / fx-presets.js | No | No | No | Not asked. Wait for Film's pattern (stimming-dagk) for Copy FX. |

## Findings
- Tom's asks (from the review):
  - "more of a tech demo and rip off of the three js one": the scene needs its own identity.
  - "improve the scene or the fire effet itself (it aint perfect)". Answer: scene and burnables first.
  - "get some things to burn". Answer: all, from a tray: logs, paper, a chair, a toy house; also an oil slick.
  - "the diff salts are good": keep the nine salts.
  - "petrol -- water -- steam -- other things we can pour on -- caesium". Answer: add thermite, magnesium, alcohol, flour (dust flash).
  - "camera a bit further out".
  - "see the smoke colelction on surface".
  - "different lighting". Answer: night campfire.
  - Renderer: stay on WebGPU.
- Own findings:
  - Duplicates: cesium is already a salt (main.ts:184); magnesium is already a Fuel (main.ts:183); alcohol overlaps methanol (main.ts:183). New pourables are petrol, water, steam, thermite, flour; magnesium and cesium need a pour form that differs from today's, or they drop.
  - The fluid takes emitters as a point set only (fire.js setEmitters). Burnables need emitters that follow a mesh surface and a burn front, plus char and collapse. This is new module work.
  - Smoke pooling under a surface needs a solid lid in the fluid. jet.ts has a solid floor as a Jet-only copy; fire.js has none.
  - The hidden slotted block is still built and its slot-ray shading compiles every frame path (main.ts:192, 370-470, 473-485, 561-596). Dead weight once burnables replace it.
  - No Dev sheet at all, against the Dev-rows rule.
  - `hasWebGPU()` is a copy of backend.ts (main.ts:262).
  - No GPU-safe start (0.45 MP, no retry after a lost context) as other heavy toys now have.
  - The box is 12 x 12 x 24 on a 100 x 100 x 200 grid; a wider camera shows the box edge where smoke stops. Taller box or a lid is needed with the camera move.
  - Water and steam pours put out or flash the fire: the fluid has no "quench" term; cooling is one global uniform.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [ ] Adopt backend.ts for the WebGPU start; GPU-safe first frame (0.45 MP, no retry after lost context) | S | toy-only | no
- [ ] Remove the hidden slotted block and its slot-ray shading | S | toy-only | no
- [ ] Fire group in DEV_ROWS from fire.js uniforms; Fire shows Fire and Smoke groups in ?dev | M | shared (new bean) | no
- [ ] Move the fire light (capsule light, floor shade) into fire.js | M | shared (new bean) | yes
- [ ] Night campfire set: earth and stone ring, dark surround, moonlight fill, camera further out | M | toy-only, sky open | yes
- [ ] Smoke lid: a solid surface in the fluid (a rock overhang or a lintel) where smoke collects; taller box | M | shared (fire.js extension, new bean) | yes
- [ ] Burnable kit in fire.js: mesh-surface emitters, a burn front, char amount per vertex | L | shared (new bean) | yes
- [ ] Burnables tray: logs, paper, chair, toy house, oil slick; char, collapse to ash and embers | L | toy-only on the kit | yes, per item
- [ ] Pourables tray: petrol, water, steam, thermite, flour dust flash (+ magnesium and cesium pour forms if Tom wants them) | L | toy, quench and flash terms in fire.js (new bean) | yes
- [ ] Annex: flame colours and why (salt emission lines), fire triangle, dust explosions | S | toy-only | yes
- [ ] Easter eggs beyond the word burn | S | toy-only | yes

## Complexity
- Overall: XL. Burnables need new fluid features (surface emitters, burn front, lid, quench) in a shared module that four callers use, then content on top.
- Risks: GPU cost (the volume is already heavy; a wider shot and a taller box raise it); shared changes to fire.js touch Cooling's spike, Tablecloth's copy and the FX lab card; size budget is fine (139 KB today) unless meshes are imported.
- Spike first? Yes: can fire.js burn a mesh surface (emitters from vertices plus a burn front) at today's frame rate?

## Open questions for Tom
1. Magnesium, cesium and alcohol already exist (Fuel or Salt). Pour forms of them, or drop them for petrol, water, steam, thermite and flour only?
2. Smoke collects on what surface: a rock overhang over the campfire, or a ceiling (fire in a hearth or a room)?
3. Night campfire sky: plain dark with stars only in the toy, or a TSL night sky as a shared module (own bean)?
4. Burnables first build: one item end to end (a log) before the tray, as the spike?

## Log
- 2026-12-13: stock taken, plan written.
