---
# stimming-4fy8
title: 'Fake Cash: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:fakecash
created_at: 2026-12-14T03:24:11Z
updated_at: 2026-12-14T20:08:36Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/fakecash.json. Tom: "this is an internal toy and shoudl be made to be accessible in the lab or by password only"; "we want at least 10 different dioramas here (all interactive with their intended purpose)"; "the public version wil ltake a generic fake version".
- Master bean: stimming-e74b, section Fake Cash; Duplicates resolved: none
- Toy doc: none

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.170, WebGL2. Ten custom bills (colleague faces) with traced security masks; paper shader with intaglio, cotton grain, foil, subsurface, polymer windows; own AgX display curve; directional bill shadow map; studio backdrop with analytic lens bokeh; separable Gaussian blur behind the inspected bill. Pixel-ratio budget 1.8 MP, slow rung, context-loss handling, 60 s idle sleep. | fakecash/src/material.ts, stage.ts, post.ts, shadows.ts, main.ts |
| Controls / bar / Dev rows | Shell bar v3: Bill choice (mix or one), Rain (hold, Space), Inspect (I), Flip (F), Rain slider. Settings: Wind, Flutter, Clear. Dev: Exposure, Inspect blur, Inspect dim, Intaglio, Cotton grain, Foil glint, Subsurface, Max bills (toy rows, no shared groups). Own bill tray sheet. | fakecash/src/main.ts:174, tray.ts, tray.css |
| Sound | Synthesised paper flick, air gust, flip on audioKit; muted by default by the shell. | fakecash/src/sound.ts |
| Content (scenes, kinds, presets) | One scene: bills rain and settle in a studio; pool of 72, up to 28 live; inspector for both sides; random wear tiers. No dioramas. | fakecash/src/physics.ts, inspect.ts, bills.ts |
| Edu / annex / easter eggs | annex.json is empty ({}). None. | fakecash/annex.json |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| output.js (AgX) | no | yes: agxDisplay, material.ts:389-416, 740 | no | Adopt ouAgx (stimming-agx1 lists Fake Cash); add the Output Dev group |
| bokeh.js | no | maybe: post.ts Gaussian blur, stage.ts:30 bokehOrb | no | Check against the FX lab Bokeh card; Tom decides keep or adopt |
| grade.js | no | no | no | None |
| oilfire.ts / smoke.js | no | no | no | Burning pile diorama uses them (0.170 GLSL) |
| weather.js (wind) | no | no | no | Out the window and fan dioramas: check before own wind |
| devrows.js, fx-presets.js | no | no | no | Wire each adopted module after the Film pattern (stimming-dagk) |

## Findings
- Tom's asks (from the review):
  - "internal toy ... accessible in the lab or by password only" (answer: Lab only, no password)
  - "we want sme efefcts with the moeny and diff background"
  - "cahs of this moeny sprrad out on am atress"
  - "drop a pallet of bills ... explode in a epxlosion of bills"
  - "burn cash"
  - "cash blow out the window"
  - "at least 10 different dioramas here (all interactive with their intended purpose)" (answer: mattress, pallet explosion, burning pile, out the window, money gun, briefcase, bathtub, vault, fan, shredder; one page with a diorama tray; sound per diorama)
  - "the public version wil ltake a generic fake version" (answer: a plain generic bill, no real currency look)
- Own findings:
  - Privacy: the colleague bills sit in a public repo and on GitHub Pages; Lab only hides the tile, not the files (fakecash/bills/).
  - Size: the toy is 7.4 MB (bills 7.1 MB), already in the S-tier window; dioramas must be procedural.
  - Debt: own AgX copy, material.ts:389.
  - Debt: three.js 0.170; r187 move is stimming-oljl, not this pass.
  - Gap: no shared module Dev groups (AGENTS.md, Direction).
  - Gap: annex.json is empty.
  - Wheel: the inspector takes the wheel and blocks the annex scroll (stimming-34kw, shared).
  - toys.json says sound false, but the toy has sound.ts; check the flag (toys.json fakecash).

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [ ] Move to the Lab shelf (menu, toys.json) | S | shared: new menu bean, Tom's yes | yes
- [ ] Adopt output.js ouAgx; remove the toy copy; Output Dev group via devrows and fx-presets | S | toy-only (stimming-agx1 adoption) | yes
- [ ] Inspect blur and studio bokeh: keep or adopt bokeh.js | S | toy-only, or shared bean if bokeh.js falls short | yes
- [ ] Diorama frame: tray of scenes, per-scene camera, props, input verb and sound hooks on the CashField | L | toy-only | yes
- [ ] Pilot diorama: mattress spread | M | toy-only | yes
- [ ] Pallet explosion | M | toy-only | yes
- [ ] Burning pile (oilfire.ts, smoke.js; flash guard) | L | toy-only; shared bean if fire needs an extension | yes
- [ ] Out the window (wind from weather.js if it fits) | M | toy-only | yes
- [ ] Money gun | M | toy-only | yes
- [ ] Briefcase | M | toy-only | yes
- [ ] Bathtub (water.js surface) | M | toy-only | yes
- [ ] Vault | M | toy-only | yes
- [ ] Fan blowing | S | toy-only | yes
- [ ] Shredder | M | toy-only | yes
- [ ] Sound per diorama, muted by default | M | toy-only | yes
- [ ] Toy doc docs/toys/fakecash.md | S | toy-only | no
- [ ] Annex (only if Tom asks) | S | toy-only | yes
- [ ] For later (Tom: "public is a nice to have for later"): public copy, a second toy page on the same src with one plain procedural note, no faces, no real currency look, every diorama; starts in the Lab (rule 6) | M | toy-only, plus the menu bean for its tile | yes

## Complexity
- Overall: XL. Ten interactive dioramas with new props, fire and water, on a 4,000-line toy at 7.4 MB.
- Risks: GPU cost (72 bills, shadow map, fire volume); size budget (no new textures); shared fire and wind on 0.170.
- Spike first? yes: build the diorama frame and the mattress pilot, then Tom judges the prop look before the other nine.

## Open questions for Tom
1. Answered (Tom, 2026-12-13: "Keep them public"): the colleague bills stay in the repo and at /fakecash/.
2. Answered (Tom, 2026-12-13: "Separate public copy"): this page keeps the colleague bills and goes to the Lab; a second toy page carries the generic bill.
5. Answered (Tom, 2026-12-13: "Dioramas too"): the public copy gets every diorama, with the generic bill. Its id and name wait until the public copy starts.
3. Answered (Tom, 2026-12-13: "Mattress first"): the mattress is the pilot diorama.
4. Burning: oilfire.ts on 0.170 now, or wait for the r187 move and fire.js?

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-13: Tom keeps the colleague bills public.
- 2026-12-13: Tom picks a separate public copy with the generic bill.
- 2026-12-13: the public copy gets the dioramas too; the dioramas take the bill set as an input.
- 2026-12-13: Tom: "we will use our own internal to start with first -- public is a nice to have for later". The internal page comes first; the public copy moves to the end.
- 2026-12-13: Tom picks the mattress as the pilot diorama.
- 2026-12-14: bar order checked against bar-v3 (Order row): the Bill selector sits far left; no Reset or Shuffle in the bar (Clear lives in Settings). Each diorama keeps that order.
