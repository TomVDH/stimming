---
# stimming-5djl
title: 'Railgun: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-13T12:27:24Z
updated_at: 2026-12-20T11:59:12Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/railgun.json. Verdict keep. Every area marked ok. Tom: "there is much more here and this is a separate session chat".
- Master bean: stimming-e74b, section Railgun. Duplicates resolved: none.
- Toy doc: docs/toys/railgun.md (snapshot of 2026-11-14; its Files table still lists the old inline page).

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.170 WebGL, about 15 k lines of TypeScript. Sky dome, raymarched far country, dune ground, storm-cell clouds and light shafts, the gun with its own PBR chunk, the rock and its raymarched trail, the bow shock and halo cards, shards, fragments, volumes (muzzle, blast, plume), the ship. Post: bloom, K2 grade, output, FXAA, a flash guard. Own slow-frame ladder (`rung` 0 to 3). | `src/world/`, `src/sky/`, `src/clouds/`, `src/gun/`, `src/rock/`, `src/fx/`, `src/ship/`, `src/post/`, `src/view/` |
| Controls / bar / Dev rows | Signal bar. Slider Time. Actions Sight (V) and Reset (R). Settings: Aim, Shot (Single, Salvo), Letterbox, Resolution, Smoke detail. About 70 Dev rows, all toy-made. Not one comes from `shared/devrows.js`. | `src/setup.ts`, `src/input.ts`, `src/post/settings.ts` |
| Sound | Raw Web Audio, three samples, about 10 voices: wind, hum, surge, game over, rumble, shot, hit, ship, motor. | `src/sound/`, `*.mp3` |
| Content (scenes, kinds, presets) | One scene. Rock sizes: Boulder, Mountain, Moon, plus a Dev-only size. Target Asteroid or Ship, Dev only. Salvo mode. Game over and rewind. | `src/rock/`, `src/ship/`, `src/play/`, `salvo.js`, `ship.js` |
| Edu / annex / easter eggs | None. | None |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| `stim.js`, `intro.js` | Yes | No | n/a | None |
| `flare.js` | Yes (grade reads `FLARE`) | Own flare cards in `fx/flares.ts` | No | Check the cards against `flare.js` in the toy's debt pass |
| `clouds.js` | Yes (light shafts) | No | No | Dev group comes with stimming-qrvl |
| `flashguard-three.js` | Yes (bloom) | No | No | None |
| `film-gl.js`, `film.js`, `film-dev.js` | Trial, not committed (Film chat, stimming-dagk) | No | `filmRows()` | Belongs to the Film chat. Leave it. |
| `grade.js` | No | Yes: K2 grade in `post/grade.ts` | No | Debt. Port it after the first pass. |
| `sky.js` | No | Yes: K2 sky, haze and noise in `sky/k2-*.glsl` | No | Debt. Port it after the first pass. |
| `air.js`, `atmosphere.js` | No | Likely: `sky/air.glsl`, `sky/atmosphere.ts` | No | Compare them, then decide |
| `daytime.js` | No | Yes: sun and sky turn in `sky/sun.ts` | No | Tom's answer 5: move. Shared bean, after stimming-uo2p. |
| `clouddeck.ts` | No | Railgun's storm cells (`clouds/cellmarch.glsl`, `cell.glsl`, `layer.glsl`) are a source for it | No | Distant clouds come from the early deck, used as it is. Extensions go in the module (stimming-tmuk). |
| `volnoise.ts` | No | Yes: `fx/volnoise.ts` (a different version, it reads `storms.js`) | No | Debt. Swap it after a same-frame check. |
| `fire.js` (`volume()`), `smoke.js` | No | Volumes and trail march are toy-made (`fx/volumes.ts`, `fx/volfx.ts`, `rock/trail.ts`) | No | Assess only. Large-scale smoke may stay toy-owned. Ask Tom. |
| `three-post.ts` | No | Bloom chain in `post/bloom.ts`, `post/chain.ts` | No | Debt. Port it after the first pass. |
| `nvg/tube.js` | Yes (sight) | It lives in another toy | No | Move it to `shared/` later, in its own bean |
| `detail.js` | No | Own `rung` ladder | No | Debt. Note it only. |

## Findings
- Tom's asks (from the review):
  - "needs a small pbr pass on terrain and gun -- gun model looks good"
  - "when explosion happens -- the trail of the comet must [stay] behind it -- trail looks impressive"
  - "we want some type of distan[t] volumetric clouds, with extinction of light ef[f]ects"
  - "the splintering fragments need to be redone"
  - "the salvo mode needs to go since we haven't expanded it"
  - "the enemy ship etc needs to be done still and I'd like to promote that" (answer 2: its own mode)
  - "the bow shock needs to fit the rock more closely when it appears -- it also crashes BEHIND the mountains"
  - "in the rewind the trail is all the way down though -- so we must move the scene gradually up again -- if that's cheaply possible" (answer 3: only if cheap)
  - "the ToD same thing -- needs to be shared" (answer 5: move to the shared module)
  - "inspire upcoming shared modules or bring improvements back"
- Own findings:
  - Salvo touches 13 files: `src/setup.ts:90`, `play/charge.ts:84-110,204-206`, `play/shot.ts`, `ship/hit.ts:457-464`, `sound/hit.ts`, `qa.ts:105,163,293,449`, plus `salvo.js` and two tests. A stored `firemode: salvo` value must fall back to `rail`.
  - Draft bean stimming-e39e ("alternative fire modes (Salvo, Siege)") went against "salvo goes". Scrapped (Tom, 2026-12-13).
  - Bow shock: `fx/bowshock.ts:31` spans a fixed 6 radii and its nose sits at 1.3 radii (`:49`). It draws at `BAND.glows` with depth test on. The raymarched far country writes depth only in some passes (`world/farcountry.ts:232,289,314`). Check which pass lets the shock show through or cut off at the ridge.
  - Trail on the explosion: the tail already fades from its tip (`uCut`), drifts (`uDrift`) and swings aside (`uSwipe`) in `rock/trail.ts:31-38`. The fix extends these. No new train.
  - Rewind: `play/reset.ts` turns back the sky hour and fades to white. Nothing lifts the trail or the rock back up the sky.
  - Splinters: `rock/shards.ts` is one instanced mesh. Each shard has two flat cuts and a closed-form path. Fragments (`rock/fragments.ts`) are a separate thing: pieces on parallel tracks.
  - Ship: about 1.4 k lines (`ship/battleship.ts`, `hit.ts`, `hulks.ts`, `shipshot.ts`, `ship.js`). The player cannot reach it; it is the Dev Target row only.
  - The gun already has a PBR chunk (`gun/pbr.glsl`, sky IBL). The ground (`world/ground.ts:36`) is a hand-lit ShaderMaterial. The PBR pass extends both.
  - Toy doc drift: `docs/toys/railgun.md` lists the old inline `index.html` (9431 lines) and Bar v2 notes. Fix it with the first commit that touches a line it covers.
  - Overlap: the Film chat has uncommitted edits in `src/loop.ts`, `play/reset.ts`, `setup.ts`, `view/render.ts`, and a new `view/film-trial.ts`. The salvo and reset work touch `setup.ts` and `reset.ts`. Commit with hunks only.
  - Open beans on this toy: stimming-qrvl (Dev rows from devrows.js), stimming-h45e (r187 re-tier), stimming-4c0k (breech clips the mount).

## Dev plan
### Shipped WebGL pass
- [x] Remove Salvo, including the Shot setting, banked rounds, sound and QA (stimming-3wag).
- [x] Check Reset order. The later standard keeps the arrow after Reset.
- [x] Fit the bow shock to the projected rock and move contact behind the ridge (stimming-h0vb).
- [x] Layer the trail through soot and dust and soften the wake (stimming-vuq3, stimming-84w0).
- [x] Rewind the rock and trail after a ground strike (stimming-fv75).
- [x] Rework the splinters and slow the debris (stimming-u80s, stimming-8x7z).
- [x] Tune dune and gun materials (stimming-u4g9, stimming-y3be).
- [x] Double ignition, blast, pressure skirt and cloud response (stimming-3zbx, stimming-wuvd, stimming-kbkm, stimming-zgqe).
- [x] Weight the spent case and traverse audio (stimming-6h5d).

### Remaining work
- [ ] Claude: prove marched storms first for WebGPU (stimming-e1e6). Coordinate r187 (stimming-h45e).
- [ ] Separate distant deck and light extinction (stimming-tmuk, proposal stimming-i85o). Tom approves shared extensions first.
- [ ] Move time of day to shared/daytime.js and replace K2 grade, sky, volnoise and bloom copies in the migration.
- [ ] Shared module Dev rows (stimming-qrvl).
- [ ] Film trial: Tom decides whether to keep it (stimming-9ehm).
- [ ] Enemy ship: specify the random target and dramatic jump-in before building.

## Complexity
- Overall: XL. A 15 k-line scene with many asks, two shared moves and a new mode. The first pass (salvo, bow shock, trail) is M.
- Risks: GPU cost of a second cloud march next to the storm cells. Cloud changes need Tom's look in the pane (`look-approved:`). Shared changes wait for other chats (cloud deck, daytime, Film). Uncommitted edits from the Film chat sit in the same files.
- Spike first? Yes. Can the rewind lift the trail and rock cheaply, by replaying `ast.s` backwards?

## Open questions for Tom
None. Answered 2026-12-13:
1. Draft bean stimming-e39e (Salvo and Siege): scrapped.
2. Cloud gate: Tom's look in the Browser pane at `?dev`. The commit carries `look-approved:` with his words.
3. Distant clouds: "we should have a deck already -- albeit early". Railgun uses `shared/clouddeck.ts` as it is. An extension goes in the module, in its own bean.
4. Enemy ship: "Its random -- when its the ship as target -- it dramatically jumps in first". The target is picked at random; a ship target makes a dramatic jump-in entrance first.

## Log
- 2026-12-13: stock taken, plan written. Nothing built.
- 2026-12-13: Tom answered the four questions. stimming-e39e scrapped.

2026-12-20: Astra baseline in the in-app pane, Mountain, Lively. A full hit retained a dense trail at +5.3 s. Check later erosion separately. On ground impact the trail anchor stayed at 960 m at rewind +1.77 and +2.92 s. QA fall samples while struck moved the anchor from screen y 746 to 505 via 664, 603, 551. The main trail already reads ast.pos. A rewind can reuse the path without another volume or a history buffer. The QA run helper omits the white cut, so verify the transition live. Strict Railgun check and 27 tests passed. NEXT: Tom to approve a ground-strike rewind trial first.

2026-12-20: Tom approved rewind, destruction, atmospheric entry and materials. Clouds and WebGPU take priority (stimming-e1e6). Shared deck and light proposal: stimming-i85o. The Cloud deck slider is sky/dome.ts, not shared/clouddeck.ts. Storm volumes controls the old probe. Marched storms replaces tower and giant cards; Marched heaps only operates with that pass enabled. The current reset arrow matches the later code standard. NEXT: approval for the shared TSL deck and light work.

2026-12-20: Reconciled the WebGL work against the child tasks. The cloud capture fix shipped without a corrected rig PASS. NEXT: Claude takes the WebGPU port with Marched storms on as reference.
