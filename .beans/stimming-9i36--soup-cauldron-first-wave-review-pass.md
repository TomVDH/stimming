---
# stimming-9i36
title: 'Soup cauldron: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:cauldron
created_at: 2026-12-14T03:22:08Z
updated_at: 2026-12-14T09:39:35Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/cauldron.json. Tom: "the soup of the night menu looks fucked and out of place"; "lets get some better sounds for the fire and the bubbling"; "perhaps we can just acll it the soup shader"; "all ingredients need to be tested individually still in a separate pass befoer this is cleared"; "i love the spotting and specks of soup on the rim of the couldron -- lets refine that".
- Master bean: stimming-e74b, section Soup cauldron; Duplicates resolved: row "Soup cauldron" (the 15 are: copper salt, table salt, lithium, potassium, boric acid, glow stick, lava lamp blob, TV tree set, snow globe, marble, jar of fireflies, honeycomb, sea urchin, tin soldier, die). "Still open with Tom": review of the 15.
- Toy doc: docs/toys/cauldron.md (stale: it describes the raw WebGL2 build, the Lab shelf and old Dev rows).
- Related beans: stimming-fskg (toy), stimming-vawa (S-tier upgrades, in progress), stimming-n4iu (three.js rebuild, in progress: Windows timing check open), stimming-xvth (set skin too dry), stimming-6ubo (Dev rows), stimming-u2in (Bar v3), stimming-ie8s (r187).

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.186.1 WebGPU (WebGL2 fallback), TSL, TypeScript. Cast-iron pot (PBR, hammered), soup surface with dye field, ripples, films (fat, glitter, skin), depth absorption; flagstone floor (one Voronoi pass, hand-shaded); env map baked once at start; own fire gas solver (48x56x48 atlas) and volume march; own steam march; own post (shimmer, depth blur, bloom, grade, film curve); rim spatter (12 spots, wet to crust to flake) | cauldron/src/scene/*.ts (pot, soup, dye, ripples, room, env, fire, fire-solver, steam, post, spatter, bubbles, stream, shadows) |
| Controls / bar / Dev rows | Signal bar v3: Ingredients ribbon tray (Any, Solids, Witchy, Odd, Liquids), Clear (tip and pour), Heat slider, How to play, Settings. Ladle on the rim, click throws, T tosses, C clears, arrows stir. No Dev rows in the three.js build. Soup of the Night: a bare-text card top left | cauldron/src/ui/bar.ts, src/input.ts, src/ui/night-card.ts, src/sim/night.ts, cauldron/tray.css |
| Sound | Web Audio synthesis, muted by default: simmer bed, fire, stir, plops, pops, breaks, drain, fill | cauldron/src/ui/sound.ts (417 lines, ts-nocheck) |
| Content (scenes, kinds, presets) | 37 throwable kinds plus pieces (Solids 21, Witchy 13, Odd 15) and 4 liquids (cream, squid ink, chilli oil, saffron); each splashes, bobs, cooks, breaks, tints. 30 Soup of the Night recipes. Opening pot always carrot and onion | cauldron/src/things/*.ts, kinds.ts, src/sim/acts.ts, src/sim/pour.ts, src/main.ts:198 |
| Edu / annex / easter eggs | Per-kind acts (black hole lensing, slow clock, anti-gravity, magnet, prism and so on); Soup of the Night reveal. annex.json is empty. No flame colours | src/sim/acts.ts, cauldron/annex.json |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| stim.js, intro.js, detail.js | Yes | No | n/a | Keep. Use intro's load steps (buildSteps, loadNote) for stateful loading |
| signal-tray.js (via signal.js) | Yes, ribbon tray | No | n/a | Check its group mode against Planetarium's tray before any change |
| fire.js (WebGPU fire, Fire is the reference) | No | Yes: fire-solver.ts, fire.ts | No | Spike: move onto fire.js. Flame colour per ingredient goes into fire.js at module level (own bean) |
| smoke shading (fire.js smoke) | No | Yes: steam.ts | No | Move steam onto fire.js smoke shading with the fire |
| glow.js, grade.js, output.js | No (TSL re-write) | Yes: post.ts | No | Read FX lab cards; use the TSL shared path if one exists, else propose one (own bean) |
| devrows.js, fx-presets.js | No | n/a | No | One group per shared module once the toy uses them; toy rows after (stimming-6ubo) |
| Soup shader (new) | n/a | In toy: soup.ts, dye.ts, films | No | After the final pass, extract as a shared "soup shader" with an FX lab card (own bean, Tom's yes) |

## Findings
- Tom's asks (from the review):
  - "the soup of the night menu looks fucked and out of place" (answer: fix it into the new tray).
  - "we want stateful loading when the toy is loading".
  - "we want different regular ingredients in the pot on spwan".
  - "wahtever we can bake we should bake".
  - "let's slightly redo the floor".
  - "planetarium ha expandable object tray things -- let's bring those here as well per category".
  - "lets get some better sounds for the fire and the bubbling".
  - "one final pass on this soup shader ... call it the soup shader" (answer: to shared after the final pass).
  - "all ingredients need to be tested individually" (answer: a checklist run first, then Tom signs off).
  - "15 more ingredients across zanty, forbidden or weird or toy-references" (list: Duplicates resolved row; still open).
  - "different flame colorus too depending on the ingredient" (answer: real chemistry, forbidden ones playful).
  - "more soup related easter eggs dpeending on the ingredient".
  - "the spotting and specks of soup on the rim ... lets refine that".
- Own findings:
  - Fire and steam are toy copies of shared fire.js and its smoke shading (cauldron/src/scene/fire-solver.ts:1, fire.ts:1, steam.ts:1). Debt; flame colour lands cleaner on the shared fire.
  - Post is a TSL copy of glow, grade and output (cauldron/src/scene/post.ts:1-4). Debt.
  - No Dev rows at all in the three.js build; the toy doc still lists the old ones (docs/toys/cauldron.md, Controls).
  - Toy doc is stale: "Raw WebGL2", "Lab" shelf, old imports (docs/toys/cauldron.md, Renderer and Shared modules).
  - Load shows no steps: one pageReady(9000) and two stage marks (cauldron/src/main.ts:43-44, 406-412).
  - Opening pot is fixed to carrot and onion (cauldron/src/main.ts:198-205).
  - "Jar of fireflies" is close to the existing "Lightning jar" (cauldron/src/things/kinds.ts:54); "marble" sits near Moonstone and Moon pebble.
  - Many scene files run under ts-nocheck (TSL types 0.170 against runtime 0.186); sound.ts too.
  - stimming-n4iu still has the Windows timing check open; stimming-xvth (skin too dry) belongs in the soup shader pass.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [ ] Toy doc brought in line with the three.js build | S | toy-only | no
- [ ] Stateful loading: intro load steps for renderer, env bake, fire, things | S | toy-only | yes
- [ ] Soup of the Night moved into the tray (a pinned tray entry or group, not the corner text) | M | toy-only (shared if signal-tray needs a new slot) | yes
- [ ] Ingredient test run: one checklist row per kind and liquid, for Tom to sign off | M | toy-only | yes
- [ ] Dev rows for the toy's own values and each shared module it uses | S | toy-only, follows Film's pattern (stimming-dagk), stimming-6ubo | no
- [ ] Spike: fire and steam onto shared/fire.js; GPU cost and look against today | M | shared (new bean) | yes
- [ ] Post onto shared glow, grade, output (TSL path) | M | shared (new bean if no TSL path) | yes
- [ ] Floor redo (flagstones: PBR, grout, soot near the coals) | M | toy-only | yes
- [ ] Rim specks refined (shape, drip runs, crust, more spots) | S | toy-only | yes
- [ ] Soup shader final pass, with the dry skin (stimming-xvth) | L | toy-only | yes
- [ ] Bake pass: thing geometry, floor and env where static | M | toy-only | no
- [ ] Soup shader to shared, with an FX lab card | L | shared (new bean) | yes
- [ ] Varied opening pot: two or three regular Solids at random | S | toy-only | yes
- [ ] Tray per category, expandable as Planetarium's | M | shared signal-tray if it needs a new mode (new bean) | yes
- [ ] Better fire and bubbling sounds | M | toy-only | yes
- [ ] 15 new ingredients, one at a time, Tom judges each | L | toy-only | yes
- [ ] Flame colour per ingredient: flame-test chemistry for the salts, playful for forbidden ones | M | shared fire.js extension (new bean) or toy fire | yes
- [ ] Easter eggs per ingredient (combos and reactions) | M | toy-only | yes
- [ ] Annex: flame-test chemistry and the soup facts | S | toy-only | yes

## Complexity
- Overall: XL. Nineteen steps across fixes, shared extraction (fire, post, soup shader), 15 new models and a sound pass, on an S-tier toy.
- Risks: GPU cost (fire solver plus soup plus steam on WebGPU; pane GPU limits); size budget is fine (dist 588 KB of 10 MB); three shared changes need their own beans and Tom's yes; Windows timing check still open on stimming-n4iu; ts-nocheck files hide type errors.
- Spike first? Yes: can the pot's fire move onto shared/fire.js at today's look and cost, with a per-ingredient flame tint added in the module?

## Open questions for Tom
1. The 15 ingredients: approve the list? "Jar of fireflies" is close to the Lightning jar; swap it (for example a sugar cube or a sparkler)?
2. Fire: move the pot onto shared/fire.js first (flame colours land there), or add flame colours to the toy's own fire now and move later?
3. Sounds: better synthesis, or recorded CC0 samples (credited in CREDITS.md)?
4. Soup of the Night in the tray: a pinned entry at the head of the tray, or its own tray group?
5. Bake: which matters most to you: start time, frame cost or look?

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-14: renamed Soup o/t Night (nl: Soep v/d Nacht) in toys.json, the menu, the page and the toy doc (Tom). Spin-off Intergalactic Ramen goes to its own session and bean.
- 2026-12-14: bar order step added (today: tray, Clear, Heat; Reset in the Settings footer).
