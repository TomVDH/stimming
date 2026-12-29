---
# stimming-ontp
title: 'Window seat: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:window
created_at: 2026-12-14T03:21:29Z
updated_at: 2026-12-23T11:00:11Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/window.json, verdict rework. Tom: "the scattering here is great and potential for the shared sky"; "the cozy flight lets off after a while -- it currently stays forever and even on reload"; "rocket launch and jellyfish looks good so far -- ... it currently kind of disppears at the end of its anm -- not supposed to happen".
- Master bean: stimming-e74b, section Window seat; Duplicates resolved: none
- Toy doc: docs/toys/window.md
- Weight (Tom, 2026-12-13, via the orchestrator): "window seat is nearly done but needs a lot of UX love". UX steps come first after the fixes; look work stays small.

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | three.js 0.170 raw shader passes: outside pass (baked single-scatter sky, cloud deck, four kinds of storm cell, Vancouver map, towns, airports, aurora, fog bank), cabin glass pass (pane, frame, shade, breath fog, glass rain, dim), 3D wing with nav lights and strobe, Line2 bolts, a glow pass, history blend. Film look trial (Lively or Film), uncommitted, bean stimming-2hkl. | window/src/main.ts, shader.ts, wing3.ts, bolts3.ts, van.ts, ode.ts |
| Controls / bar / Dev rows | Signal bar. Choice: Time stepper with 8 hour presets (Dawn to Midnight). Actions: Dim (D, five levels), Beacon (W, fixed wing light), Cozy (Q). Slider: Storm 0 to 1. Settings: Clouds, Rain, Towns, Aurora, Seat, Sights (Meteor, Fireball, Impact, Rocket, Jet). Hold B or the cue breathes on the glass. Dev rows: Film only (film-trial). Head lean, track offset, event and time Dev rows are planned in the toy doc but not built. | window/src/main.ts:2097-2130, 2075-2084 |
| Sound | Web Audio: recorded cabin bed (cabin.mp3), strike crack and boom, storm rumble | window/src/main.ts:922, 2205-2260 |
| Content (scenes, kinds, presets) | Vancouver flight (default), invented country (?van=0), ode world (?ode, "strangereal" typed). Four seats. Storm cells: tcu, multi, old, cb. Sights: meteor, fireball, rocket with jellyfish bell, jet with contrail, impact with ejecta. St Elmo's fire and strikes on the plane. | window/src/main.ts:683-695, 899-920, 1158-1260 |
| Intro / copy / page | Signal intro with emblem; helpQuip "Drag to look around, then lean in. The storm will show up."; og:description "Always worth the extra climb over two strangers"; stage aria-label lists drag, scroll, click and arrows; stage cursor is the `grab` keyword | window/index.html, toys.json |
| Edu / annex / easter eggs | annex.json (two how lines, three credits, three notes from 2026-11-09); Cozy (worst weather as a joke); "strangereal" ode world; Fireball and Impact (apocalyptic) | window/annex.json, window/src/main.ts:1080-1090, 2086-2094 |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| stim.js, intro.js | yes | no | n/a | keep |
| skybake.js | yes (origin: this toy) | no | no | Dev rows group (Sky), module-level bean |
| cloudnoise.js | yes (origin: this toy) | no | no | keep |
| glassrain.js | yes, in cabinFS | no | wire exists in devrows.js (Glass rain, window), not shown in the toy's Dev sheet | show the Glass rain group in Dev |
| film-gl.js, film.js, film-dev.js | yes, trial | no | yes (filmRows) | follow stimming-dagk presets API when it lands |
| clouddeck.ts | no | yes: the toy's own deck (deckDens, deckLight) in shader.ts is the source clouddeck.ts was built from; now a parallel copy | no | spike: move Window seat onto clouddeck.ts or extend it; Tom likes this deck |
| daytime.js | no | yes: HOURS table, sun, moon, exposure and tint per hour in main.ts:139-151 | no | use with the shared ToD slider (stimming-uo2p, true 24 h day) |
| weather.js | no | yes: own storm-to-fog, turbulence and strobe mapping in main.ts | no | adopt when the storm slider is redone |
| wetglass-sim.ts | no | partial: own breath fog and wipe field (main.ts:939-1000) | no | out of scope unless Tom asks; breath goes anyway |
| sky.js, clouds.js | no | storm cell march and scattering are toy-only (shader.ts) | no | share cloud cover and scattering: own shared bean |
| devrows.js | film only | n/a | partial | one group per module in use |

## Findings
- Tom's asks (from the review):
  - "take out hold b to breathe and functionality"
  - "st elmo fire only rarely -- doesn't look the greatest"
  - "the scattering here is great and potential for the shared sky"
  - "we want the shared ToD slider in signal to have icons for the 5 times of day" replacing "the curent chvron dropdown for time of day"
  - "dim is vague and will go to the helper card"
  - "the shaade needs to sit in a groove in the window frame"
  - "the wing light is strange and follows the cursor"
  - "the storm clouds and the shader used here for the cloud cover is promisign and may need some tweaking and wiring out to be shared"
  - "we want some interactivty and a future revision of all apocalyptic easter eggs"
  - "the cozy flight lets off after a while -- it currently stays forever and even on reload"
  - "wing wobble occurs naturally too -- not just in big storms"
  - "the layered volumetri fog looks good for now -- so do low clouds on lit city parts" (keep)
  - "more accurate lighting for the vnaouver area"
  - "when we reach the boundary -- we will just kind of gently turn back towards the ocean"
  - "for the ToD we also want a accerelated real time" (answer: x20, slow TV)
  - "the storm slider needs to be redone -- we do want user control over storm" (answer: random, plus a tap)
  - "we want the storm lighting flahes to be redone"
  - Rocket "kind of disppears at the end of its anm" and "its smoke trail needs to be acurately lit for the ToD"
- Own findings:
  - Cozy saves storm 1 to localStorage and never resets stormTarget: the storm persists over reloads (window/src/main.ts:1082-1090).
  - The rocket's head and flame stop at ROCKET_T (75 s) and the trail is removed at 120 s: it vanishes mid-sky (window/src/main.ts:1256, 1345).
  - The rocket trail's sun colour is two fixed values (moon or not), not the hour's sun colour (window/src/main.ts:1320).
  - Turbulence comes only from the storm, the fog bank or Cozy; calm air has no flex (window/src/main.ts:1035-1047).
  - The flight wraps round a 360 km loop (map plus far country) instead of turning (window/src/van.ts, VAN.loop; main.ts:1579).
  - St Elmo's fire starts at storm 0.55 with fog 0.15 and strikes on its own (window/src/main.ts:903-911).
  - The Beacon beam is fixed in plane space (main.ts:587, 1789-1790); the cursor follow is not found in code yet, so check in the pane.
  - Breath removal also removes the cue element, its help row and the "draw in the fog" drag, which needs breath fog (main.ts:939-1000, 2075-2084, 2128).
  - Dev rows planned in docs/toys/window.md (head lean, track offset, event, time) are not built.
  - The Film trial (stimming-2hkl) is uncommitted work in main.ts; this pass edits around its film-trial lines.
  - UX: Sights sit in Settings as two choices with no value that fire on pick; a choice that stores nothing reads as broken and hides the sights (main.ts:2117-2119).
  - UX: three bar actions are vague: Dim (Tom: "vague"), Beacon (a landing light, not a beacon), Cozy (a joke label for the worst weather; no-quirky-copy rule).
  - UX: the Time stepper steps eight names one at a time; no sense of where in the day you are (main.ts:2100-2104).
  - UX: the Storm slider jumps cells in at once on a big rise and calms over 20 s; the result of a move is slow and unclear (main.ts:1094-1096, 2106).
  - UX: the key strip names click "flash a storm", but a click on clear sky does nothing visible; the plane's arrow controls are only in the key strip and help.
  - UX: help lists 14 rows, four of them for keys that go (B, D as an action, Q as a joke).
  - UX: Seat sits in Settings; changing seats is the biggest view change and is buried.
  - UX: no Dev rows for the toy's own test flags (?event, ?at, ?hold, ?peer, ?vy, ?van, ?ode, ?standin); planned in docs/toys/window.md, not built.
  - UX: the annex is stale: "Seven times of day" (there are eight), "Storm and Dim sit in the bottom corners" (the corners bar is gone), tech lists culori (not used in window/src).
  - UX: no edu on what the toy shows: the Vancouver route, the storm cell kinds, St Elmo's fire, the rocket's jellyfish.
  - UX: copy fails the plain-copy rule: the helpQuip and the og:description are quips.
  - UX: the stage cursor is the `grab` keyword; the Signal cursor tokens are on trial, so it waits for Tom's pick.
  - stimming-brui (r187 move) and stimming-1q7f (volumetric clouds) are open beans on this toy.

## Dev plan
Order (Tom, 2026-12-13): fixes, then UX, then small look work, then shared work and easter eggs.
Fixes
- [x] Cozy ends: storm target returns to the pre-Cozy value after the episode; Cozy never saves storm | S | toy-only | no
- [x] Rocket stays visible: engine cutoff, the head coasts and dims out of frame, the trail lingers and fades | S | toy-only | yes
- [x] Wing light: find and remove the cursor follow; a fixed, realistic beam | S | toy-only | yes
- [x] Remove hold B to breathe: key, cue, help row, breath fog and fog drawing | S | toy-only | no
UX
- [ ] Bar audit against DESIGN.md and the Order row in docs/plans/bar-v3.md (Tom, 2026-12-14: selectors and tray actions far left, Reset or Shuffle last before the //; the bar has no Reset today): one proposal for the bar's slots (Time, Storm, actions), shown to Tom as a screenshot before the edit | S | toy-only | yes
- [ ] Actions renamed in plain words: Dim off the bar to the help card (key D stays); Beacon and Cozy get plain labels or go | S | toy-only | yes
- [ ] Sights become real actions (a tray or bar actions), not empty Settings choices | M | toy-only (shared tray as is) | yes
- [ ] Seat moves up where it can be found (bar choice or tray) | S | toy-only | yes
- [ ] Storm control redo: random storms come and go, plus a tap to call one; the slider's effect reads at once | M | toy-only, weather.js use only | yes
- [ ] Click feedback: a click always answers (a nearby flash or a far one), matching the key strip | S | toy-only | yes
- [ ] Help card and key strip rewritten: one row per input that remains, plain sentences | S | toy-only | yes (exact strings)
- [ ] Dev rows: head lean, track offset, event, time, seat, plus one group per shared module in use (Sky, Glass rain, Film) per stimming-dagk presets | M | toy-only, shared rows as they exist | no
- [ ] Copy: helpQuip, og:description and stage aria-label in plain sentences | S | toy-only | yes (exact strings)
- [ ] Annex: notes and how brought up to date, culori removed, edu lines on the route, storm cells, St Elmo's fire and the rocket | S | toy-only | yes (exact strings)
- [ ] Intro check: name, Flemish name, motto, sound line, timing on the shared intro | S | toy-only | yes
Look (small)
- [ ] Rocket smoke lit by the hour: sun colour and sky ambient from the baked sky | S | toy-only | yes
- [x] St Elmo's fire rare: higher threshold, rare episodes only in deep storm cloud | S | toy-only | yes
- [ ] Wing wobble in calm air: a light baseline chop drives the flex | S | toy-only | yes
- [ ] Shade sits in a groove in the frame: modelled slot in the cabin shader | M | toy-only | yes
- [ ] Lightning flashes redo | M | toy-only (bolts3.ts) | yes
- [ ] Vancouver lighting: more accurate city and land light on the map | M | toy-only | yes
- [ ] Boundary turn: a gentle banked turn back toward the ocean, replacing the loop wrap | L | toy-only | yes
Shared and later
- [ ] Shared ToD slider in Signal with five icons (dawn, day, afternoon, dusk, night; golden and blue hour as sub-notches) | M | shared: new bean, Tom's yes; builds on stimming-uo2p | yes
- [ ] Accelerated real time x20 (slow TV) on the shared ToD clock; sky re-bakes as the sun moves | M | shared (with the ToD bean) | yes
- [ ] Toy takes daytime.js and the shared ToD slider; HOURS table goes | M | toy-only after shared lands | yes
- [ ] Share cloud cover, storm cells and sky scattering: spike against clouddeck.ts and sky.js, then a module bean | L | shared: new bean, Tom's yes | yes
- [ ] Apocalyptic easter eggs (Fireball, Impact) revised, with interactivity | L | toy-only | yes
- [ ] Toy doc updated for every change | S | toy-only | no

## Complexity
- Overall: XL in all, M for the fixes and UX block that comes first. The fixes and most UX steps are S, but the ToD slider, x20 time, storm redo, boundary turn and cloud sharing reach into shared modules and the 3,300-line shader.
- Risks: GPU cost of continuous sky re-bakes for x20 time; shader compile time (about 30 s cold on Direct3D); shared changes to Signal, daytime.js and clouddeck.ts; the boundary turn changes the view side and the map wrap; the uncommitted Film trial in the same file; the r187 move (stimming-brui) pending.
- Spike first? yes: can clouddeck.ts take Window seat's deck and storm cells without losing the look Tom likes, or does the deck move out as a second model?

## Open questions for Tom
1. Storm control: does "random, plus a tap" replace the Storm slider entirely, or keep a slider for the random rate?
2. Breath removal: does drawing in the fog go too, or stay on rain fog?
3. Vancouver lighting: what reads wrong now: city lights at night, sun on the land, or the colour of the map?
4. Boundary turn: turn at the map's east end only (back to the ocean), or at both ends?
5. Shared ToD slider: build it in Signal now with Window seat as the first user (S tier, main shelf), or wait for stimming-uo2p?
6. Bar slots: which three actions earn a place on the bar once Dim goes (candidates: Storm tap, Sights, Seat, Beacon)?

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-13: UX weighting added from Tom's note; DESIGN.md read; UX findings and steps added; plan reordered.

## Queue (2026-12-22)

Tom picked this toy for the next work. Do the beans in this order. Tick the row above when its bean closes.

1. `stimming-c7wb`: Cozy ends, and never saves the storm
2. `stimming-dqjy`: remove hold B to breathe
3. `stimming-v1wd`: the wing light holds a fixed beam
4. `stimming-utrv`: the rocket stays visible to its end
5. `stimming-a0j2`: one proposal for the bar
