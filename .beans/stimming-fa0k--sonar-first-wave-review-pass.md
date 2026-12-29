---
# stimming-fa0k
title: 'Sonar: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:sonar
created_at: 2026-12-14T03:24:01Z
updated_at: 2026-12-14T20:11:12Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/sonar.json. Tom: "the sonar ping needs to be normalized as to not be so loud", "match toy accent colour to the display which is red", "the top left text is way too small", "the game point of this toy is a little lost", "a realistic kind of depiction", "a little creepy", "we need better sounds", "a military sub style -- like ours right now -- a science sub -- and a steampunk machine in an alternate universe", "a two-panel screen -- one page -- and attempt to integrate the circular with the band sonar", "loud noise access noise warning".
- Master bean: stimming-e74b, section Sonar. Answers: game = find a sunken wreck by ping and bearing, with an occasional creepy contact; styles military, then science, then steampunk; circular sweep left, depth band right; creepy, no jump scares; softer normalised ping with real echo returns. Duplicates resolved: none. "Sonar wreck" is listed as not yet verified; checked here: a wreck contact exists (sonar/index.html:601), but no game is built on it.
- Toy doc: none (docs/toys/sonar.md does not exist).

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | Raw WebGL2. Red phosphor CRT behind flat glass: excite and decay passes (flash and slow glow), frame, ghost, own downsample and two-round blur bloom, tube pass (barrel warp, fringe, mask, scanlines, roll band, halation, smudges, dust), glass pass. HUD on a 2D canvas uploaded as a texture. Fixed 30 Hz refresh. Russian boot sequence. | sonar/index.html:162-486, 1544-1830 |
| Controls / bar / Dev rows | Bar v3: Display choice (Active, Listen), Range slider, Ping and Shuffle actions, Settings (Afterglow, Scanlines, Grid), quality. Keycaps drawn on the console. Click, hold, drag, double-click, arrows, Space. No Dev rows. | sonar/index.html:83-102, 1394-1440, 1935-2043 |
| Sound | Tone.js voices through one reverb: recorded ping (ping.mp3), synth ping fallback, echo PolySynth, ring noise, sea hiss, whale song, prop chug, hum, knock, Auntie rumble, dolphin clicks and whistles, sounder tick, charge whine. No limiter, no loudness levelling. | sonar/index.html:977-1236, sonar/ping.mp3 |
| Content (scenes, kinds, presets) | Contacts: wreck, fish schools, whale (dives, sings), ships with tonals, dolphin pod, stalking sub (counter-pings), toy duck, unknown masses, the Cranky Auntie. Displays: Active scope, Listen (bearing strip plus waterfall), Sounder (depth band, built but parked: SOUNDER = false). One military style only. | sonar/index.html:570-728, 105, 1447-1492 |
| Edu / annex / easter eggs | Annex empty ({}). Eggs: the Cranky Auntie (one in five odd contacts), the toy duck (6 percent of seas). No edu card. | sonar/annex.json, sonar/index.html:624, 657 |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| stim.js (shell, audioKit, quality) | yes | no | n/a | keep |
| intro.js | yes | no | n/a | keep |
| flashguard.js | yes (blur write) | no | n/a | keep |
| glow.js (bloom) | no | yes: own DOWN and BLUR chain, sonar/index.html:342-363 | no | move to glow.js with its Dev rows; Tom's look |
| CRT tube (none shared yet) | no | yes: tube shader copied from Oscilloscope, sonar/index.html:365-439 | no | propose a shared CRT module with the Scope chat (own bean, Tom's yes); Sonar then calls it |
| Loud-sound warning (Scope's, to become shared) | no | no | n/a | adopt once the Scope chat makes it shared (stimming-e74b, Oscilloscope answer 5) |
| Loudness levelling (Scope's LOUD_RMS, scope/src/main.ts:1180) | no | no | n/a | candidate shared audio module; ask Tom before extracting |
| devrows.js, fx-presets.js | no | no | no | add the Glow group once the bloom moves; per-toy values in FX_PRESETS, after Film's pattern (stimming-dagk) |

## Findings
- Tom's asks:
  - "the sonar ping needs to be normalized as to not be so loud"
  - "match toy accent colour to the display which is red"
  - "the top left text is way too small and not super usable"
  - "the game point of this toy is a little lost so we need to come up with something here"
  - "make it a realistic kind of depiction"
  - "ensure its a little creepy"
  - "we need better sounds"
  - "different styles ... a military sub style -- like ours right now -- a science sub -- and a steampunk machine in an alternate universe"
  - "a two-panel screen -- one page -- and attempt to integrate the circular with the band sonar"
  - "loud noise access noise warning"
- Own findings:
  - Loudness: ping.mp3 peaks at -10.9 dBFS (mean -24.4); it plays at gain up to 1.19 (sonar/index.html:1137) on top of ring noise, reverb and up to eight echoes, with no limiter on kit.out.
  - The Auntie wake blinks a red ВНИМАНИЕ, beeps, glitches the raster and plays a half-rate ping at gain 1 (sonar/index.html:1204-1221): this reads as a jump scare.
  - Text sizes: readouts 12 px (sonar/index.html:1550), keycaps 10.5 px (1411), boot 13 px (1315).
  - Accent oklch(0.85 0.2 150) is green (toys.json sonar); the phosphor is red, PHOS.flash oklch(0.66 0.24 27) (sonar/index.html:141).
  - The depth band exists as the parked Sounder display (sonar/index.html:105, 1447-1492, 2052): the right panel starts from it.
  - The wreck is a still contact with its own echo (sonar/index.html:601, 877, 1158) but has no goal, find state or reveal.
  - idle() is always false (sonar/index.html:1820): the console draws at 30 Hz whenever it is visible. Rule 10 asks for no per-frame work on idle pages.
  - No Dev rows (no dev key in initPage, sonar/index.html:83).
  - Tier is null; Sonar is a main-shelf toy (version 1.5). Size: 195 KB.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [x] Loudness: lower the ping and echo gains, cap the stack, add a limiter on the toy's output; match the shelf's level | S | toy-only | yes (listen)
- [ ] Loud-noise access warning: adopt the shared warning from the Scope pass | S | shared (Scope chat's bean, when it exists) | yes
- [x] Accent red: sonar's accent in toys.json to oklch(0.66 0.24 27), the phosphor red (Tom, 2026-12-13) | S | toy-only (sonar's line in toys.json, by hunk) | yes
- [x] Bigger top-left text: readouts, keycaps and boot lines up one step, checked on narrow screens | S | toy-only | yes
- [x] Auntie without the jump scare: she stays a rare egg; no blink, no alarm beep, no raster glitch; slow, huge and wrong (Tom, 2026-12-13) | S | toy-only | yes
- [ ] Bloom onto glow.js with its Dev rows; values in FX_PRESETS | M | shared use (no module change); after stimming-dagk's pattern | yes
- [ ] Shared CRT tube: build one module with the Scope chat after the Sonar fixes, before the style work (Tom, 2026-12-13); Sonar calls it | L | shared (stimming-x4ee, Tom's yes) | yes
- [x] Bar order (Tom, 2026-12-14): Shuffle moves after the Range slider, just left of the //; Display stays far left | S | toy-only, Sonnet step | yes
- [ ] Better sounds: a softer ping, real echo returns (bottom bounce, multipath, range delay), a quieter bed | M | toy-only | yes (listen)
- [ ] Two panels on one page: circular sweep left, depth band right (unpark the Sounder), one layout for wide and narrow | L | toy-only | yes
- [ ] Game: find the sunken wreck by ping and bearing; a find state, a depth-band profile of the wreck, a new wreck on Shuffle; an occasional creepy contact | M | toy-only | yes
- [ ] Style 1, military: the current console, tidied as the reference style | S | toy-only | yes
- [ ] Style 2, science sub: a cool cyan research display, English labels, calm tones, a clean boot (Tom, 2026-12-13) | M | toy-only | yes
- [ ] Style 3, retro LCD: a 1980s segment LCD handheld fish finder, grey-green pixels and chunky digits. Steampunk is out (Tom, 2026-12-13: "we need a diff type of digital interface -- lets not do steampunk") | M | toy-only | yes
- [ ] Idle: decide whether the console may stop drawing when nothing moves | S | toy-only | no
- [ ] Toy doc docs/toys/sonar.md | S | toy-only | no

## Complexity
- Overall: XL. The fixes are small, but two panels, the wreck game and three styles (the LCD has no CRT tube) together make a large pass on a 2,074-line single file.
- Risks: GPU cost of a second panel at 30 Hz on the red tube passes; shared changes (CRT tube, warning, glow) wait on other chats and Tom's yes; the LCD style needs its own render path without the tube passes; one large index.html file makes the layout change risky.
- Spike first? No. Steampunk is out; the retro LCD is a known look.

## Open questions for Tom
None. Answered 2026-12-13: accent phosphor red; the Auntie stays without the scare; science is cyan research; style 3 is a retro LCD, not steampunk; the shared CRT module comes after the Sonar fixes.

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-13: Tom answered the five questions; steampunk replaced by a retro LCD style.
- 2026-12-13: fixes done: ping chain about 18 dB softer (Tom: "Soft enough"), red accent, larger text, the Auntie without the scare. The loud-noise warning waits on the Scope chat's shared one.

- 2026-12-14: bar order done with the shared afterSlider flag (stimming-vz2h): Display, Range, Ping, Shuffle.
