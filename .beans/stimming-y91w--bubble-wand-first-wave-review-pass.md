---
# stimming-y91w
title: 'Bubble wand: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:bubbles
created_at: 2026-12-14T03:24:20Z
updated_at: 2026-12-14T20:12:56Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/bubbles.json. Verdict blank. Every area marked ok. Tom: "ux needs to be better -- only small bubblestrail as we move the cursor / wand -- when we click and hold we trail actual bubbles".
- Master bean: stimming-e74b, section Bubble wand. Duplicates resolved: none.
- Toy doc: none (`docs/toys/bubbles.md` does not exist).

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.170 WebGL, one 1316-line TypeScript file. Orthographic 2D air. Instanced sphere bubbles (two LODs) with a thin-film shader: spectral interference LUT, film drains with age, swirl, Fresnel, a procedural room and window reflection, faint refraction of the backdrop. A live film on the ring (dome, stretch, pinch, ripple). Pop: a tear races round the film, a flash, a ring of point droplets. Backdrop: gradient and 8 bokeh discs. Own post: highlight shoulder, sRGB, dither. Wand: MeshStandardMaterial plastic in a RoomEnvironment. Slow-frame drop to DPR 1. | `bubbles/src/main.ts:595-850` (shaders), `:909-1005` (draw), `:1128-1315` (setup) |
| Controls / bar / Dev rows | Signal bar. Actions: Blow (Space, hold), Pop (P). Quality setting. Pointer: move slow for one big bubble, fast for a spray; click pops. No Dev rows. | `bubbles/src/main.ts:4-18`, `:1047-1120` |
| Sound | Synthesised Web Audio: a breath loop (noise, band filter) that follows air speed; a plip per pop (sine glide plus a noise tick), pitched by size; compressor, voice cap 14. Snapshot says `sound: false`. | `bubbles/src/main.ts:35-144` |
| Content (scenes, kinds, presets) | One scene, one soap, one pink wand. Merging, clinging, wobble modes, wind field, edge pops. | `bubbles/src/main.ts:340-593` |
| Edu / annex / easter eggs | None. `annex.json` is `{}`. | `bubbles/annex.json` |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| `stim.js`, `intro.js` | Yes | No | n/a | None |
| `output.js` | No | Yes: `POST_FS` shoulder, sRGB, dither (`main.ts:835-850`) | No | Debt. Swap to `output.js` with its Dev group in the PBR step. |
| `three-post.ts` (bloom) | No | No | No | Use it if the PBR pass wants bloom on rims and pop flashes. Ask Tom. |
| `grade.js` | No | No | No | Use per substance backdrop if a grade is wanted. |
| `wetglass-sim.ts`, `glassrain.js` | No | No | No | Screen drips: extend at module level with a splat call (drop at x, y, size, tint). Own shared bean, Tom's yes. |
| `bokeh.js` | No | Backdrop discs are drawn, not gathered (`BACK_FS`, `main.ts:811-833`) | No | Not a copy. Keep, or replace per substance backdrop. |
| Thin-film interference | No shared module | Yes in spirit: many toys carry their own interference code (bismuth, foil, oilslick, glass, cauldron and more) | No | Propose a shared thin-film part later. Not in this pass. |
| `devrows.js`, `fx-presets.js` | No | No | No | Add groups for each shared module the toy takes up, after the Film API (stimming-dagk). |
| `film.ts` | No | No | No | None |

## Findings
- Tom's asks (from the review):
  - "only small bubblestrail as we move the cursor / wand"
  - "when we click and hold we trail actual bubbles"
  - "click and holding in place will make a big bubble, click and holding in plaec while gently moving will make an even bigger one"
  - "we also want differnt bubble types -- different evil and forbidden substances to blow bubbles from -- all have diff background and diff bubble want" (answer 1: mercury, tar, liquid gold, squid ink, blood-red syrup, nitrogen fog)
  - "we will ahve to get some sound ehre" (answer 3: soft breath on blow, glassy pops pitched by size)
  - "we want some particle efects for the pop"
  - "we want a pbr shader pass on the bubbles ass we ll vis a vis the background"
  - "have the bubbles sometimes float into z as well and as they pop by the camera there will be drips on the screne (e.g. shared module)" (answers 2 and 4: shared effect; drift up to about 3 m)
- Own findings:
  - Sound exists already: breath loop and size-pitched plips (`main.ts:104-144`). The ask extends it. Pops are "wet plips", not "glassy". Snapshot `sound: false` and access `sound: extra` need a check after.
  - Controls today map air speed to size (slow = one big, fast = spray, `targetR`, `main.ts:221-224`). Answer 5 replaces this: move = small trail, hold = real bubbles, hold still = big, hold plus gentle motion = bigger. This rewrites `stepBlow` (`main.ts:276-315`) and the input (`:1084-1107`). Click currently pops (`popAt`, `:1092`); hold-to-blow conflicts with click-to-pop. Needs a rule.
  - Help and keys text (`main.ts:12-17`) and the aria label (`index.html:56`) describe the old scheme. They change with the controls.
  - Depth: the world is a flat orthographic plane; `aPos.z` carries fade, not depth (`main.ts:674-675`). Drift into z needs a perspective camera or a fake depth scale. Collisions and merges are 2D (`collide`, `:471-507`).
  - Bubble radius caps at a fifth of the short side (`rCap`, `:33`). "Even bigger" may need the cap raised.
  - Pop particles exist: a ring of point droplets (`droplets`, `:564-577`), plain grey-blue. The ask upgrades these: per substance colour, film shards, mist.
  - PBR: the film shades against a hard-coded room (`room()`, `pane()`, `:604-626`), not the backdrop it floats over. Refraction only samples the backdrop near the rim. The PBR pass ties reflection and refraction to the substance backdrop.
  - Substances: mercury, tar and gold are opaque or metallic films, not soap. Each needs its own film model (metal Fresnel, viscous slow pop, drips). Balloon letters has a Chrome look that "spits beads of liquid mercury" (commit 4371d8135): a reference, not a shared module.
  - three.js 0.170; bean stimming-km41 (r187 move) is open. Do the r187 move before or after this pass, not in the middle.
  - No toy doc. Write `docs/toys/bubbles.md` with the first commit that changes behaviour.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [ ] Controls: move leaves a small trail; hold blows real bubbles; hold still grows one big bubble; hold with gentle motion grows a bigger one; help, keys and aria text follow | M | toy-only | yes
- [ ] Sound: breath on blow, glassy pops pitched by size (extend the existing synth) | S | toy-only | yes
- [ ] Pop particles: film shards and mist on top of the droplet ring | S | toy-only | yes
- [ ] PBR pass: film reflects and refracts the real backdrop; swap `POST_FS` for `output.js` | M | toy-only (uses shared `output.js`) | yes
- [ ] Depth: bubbles sometimes drift toward the camera, up to about 3 m, and grow as they come | M | toy-only | yes
- [ ] Screen drips when a near bubble pops: a splat call in `wetglass-sim.ts` | M | shared (new bean, Tom's yes) | yes
- [ ] Substances, one at a time, each with its own film, wand and backdrop: mercury, tar, liquid gold, squid ink, blood-red syrup, nitrogen fog | L | toy-only | yes
- [ ] Dev rows for each shared module the toy takes up | S | shared API from stimming-dagk | no
- [ ] Toy doc `docs/toys/bubbles.md` | S | toy-only | no
- [ ] Edu and easter eggs | None asked | n/a | n/a

## Complexity
- Overall: L. One 1.3 k-line file, but the controls rewrite, a depth axis and six substances with their own films touch most of it.
- Risks: depth turns a 2D world 3D (camera, collisions, merges). Six film models add shader weight; keep one material with a substance switch. The screen drips need a shared change. Size budget is fine.
- Spike first? Yes, a short one: fake depth (scale and parallax on the ortho camera) or a real perspective camera?

## Open questions for Tom
1. Click today pops a bubble. With hold-to-blow, how does a pop happen: a quick click, or popping only by touching with the wand?
2. Depth: fake it with scale and blur on the flat world (cheap), or a real perspective camera (bigger rewrite)?
3. Screen drips: OK to open a shared bean that adds a splat call to `wetglass-sim.ts`?
4. Substances: a bar choice, or does each substance come up in turn? Which one first?
5. The r187 move (stimming-km41): before this pass or after it?

## Log
- 2026-12-13: stock taken, plan written. Nothing built.
