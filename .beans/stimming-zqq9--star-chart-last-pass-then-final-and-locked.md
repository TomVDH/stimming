---
# stimming-zqq9
title: 'Star Chart: last pass, then final and locked'
status: in-progress
type: feature
tags:
    - toy:starchart
created_at: 2026-12-20T07:13:17Z
updated_at: 2026-12-20T07:13:17Z
---

Tom, 2026-12-19: 'star chart otherwise looks good; bean up one to refresh our choirs and soundtracks, and finally clean up the articles, the display and the interactivity, ordaining it for final and locked status'; 'we may want to think about cuts here as well'.

- [x] Audit to Tom (2026-12-20): sound, articles, display, interactivity, cuts
- [ ] Choirs and soundtracks: refresh (related: stimming-sva7, stimming-ak75)
  - [x] Five four-chord songs; 21 borrowed bodies take their own song, some a new instrument; NORM measured again
  - [ ] Tom judges them by ear in the toy and the choir lab
  - [x] New spin, first five (Tom, 2026-12-20): Zeta Ophiuchi, Vega, Betelgeuse, Sagittarius A*, 3C 273; old voices kept as a lab version
  - [x] Tom judged the first voices (2026-12-20): Zeta Ophiuchi approved, Sagittarius A* and Betelgeuse good, Vega discordant (fixed), 3C 273 back to its old voice, crackle fixed by dropping the slowed choir
  - [x] The spin on every other body (Tom, 2026-12-20: "just push through all of them"); NORM measured again
  - [ ] REVIEW STILL OPEN: Tom has not heard 45 of the 49 new voices. Review each in the choir lab (starchart/lab.html); a rejected one goes back with Load > Before 20 December (PREV in choir.ts)
  - [x] Far hum (Tom, 2026-12-20): a hum on the star's key from the full star outward, its own zoom line, Settings slider and lab switch
  - [ ] Tom judges the far hum by ear: its level (0.045) and its zoom line
  - [ ] Volume: Tom finds some bodies a little loud; three measures agree with the levels, so Tom names the loud ones
  - [ ] The Sun: decide whether it takes the spin (every level is measured against it)
  - [x] Choir lab: New marks; four side panels folded
  - [ ] TAPNORM and GLOWNORM for the changed bodies (not measured again)
  - [ ] stimming-sva7: the zoom mix and rumble to shared/ (needs Tom's yes)
- [ ] Articles: clean up
  - [x] Errors fixed (2026-12-20): WR 124's clump size, WISE 0855's temperature, WR 140's shell spacing (650 billion km, the Webb paper's 4,380 AU), Stephenson 2-18's volume, Eta Carinae's closest pass and its card's Discovered row, Polaris's rank, Fomalhaut's partners, Gaia BH1's orbit moved off the Rotation row
  - [x] Tone: the nine "Here the toy" endings out; quips, "you", reassurance and drama rewritten as facts; the egg Not yet is Supernova watch
  - [x] Style: one percent form, km each second, disc, AU, Wolf-Rayet, towards, curly apostrophes
  - [ ] Card against article: ages and distances that differ (Betelgeuse, Epsilon Eridani, Zeta Ophiuchi, Beta Lyrae, Sirius and Sirius B, the pulsar); each needs its source read
  - [ ] The ten short articles (20 to 33 percent under the median) and the five with one fun fact: new text needs Tom's yes
  - [ ] Claims dated 2026 in six articles: not verified
  - [ ] Left as the sources have them: the Einstein Cross at 8 billion light years (NASA, Wikipedia), Messier and Halley's Comet (NASA)
- [ ] Display: clean up
  - [x] Page text (2026-12-20): the stage's label no longer says seventeen stars; the fail line names WebGPU; the help line is a plain fact
  - [x] Help sheet: F, Space and the zoom keys are listed; S is the Star tray
  - [x] The Sun's card: radius, distance and mass in real units, not 1 R, 1 AU, 1 M
  - [x] Optics tray no longer blurs the stage: the shared tray has a clear glass option (Tom: 'Yes, fix the blur')
  - [ ] Menu tag, share line and the annex opening are quips: new wording needs Tom
  - [ ] Tray names cut short: not looked at
- [ ] Interactivity: clean up
  - [x] Digit keys (2026-12-20): 1 to 0 pick one body per class, hot to cold (O B A F G K M, L and T, Y, white dwarf); before, they picked the tray's first ten, so Przybylski's star had moved them
  - [x] BUG fixed (2026-12-20): WebGPU shader error 'nodeUniform0 not found' on a star switch. starfield, lensFlare, kern and bend had a TSL layout and read uniforms; three.js builds a layout function once for all materials, so the next final material got wrong uniform slots and did not draw its grade. The four are inline now.
  - [ ] Other layout functions (gpu/bakes.ts, nebbake.ts, volume.ts): not checked for uniforms; no error seen
  - [ ] Optics on a body that is not a star: Tom decides (hide the button, or leave it)
  - [ ] Optics is not stored between visits: the code says so on purpose; Tom decides
- [ ] Cuts: propose what to remove; Tom decides
  - [x] Tom's picks (2026-12-20): spike pages, preview pages, ?legacy and ?fluid. The three thin bodies stay.
  - [x] Six side pages cut: spike-codex, spike-codex-2, spike-identity, drawings-preview, icons-preview, space-sheet
  - [x] ?legacy and ?fluid cut: render.ts (the raw WebGL2 renderer), fluid.ts and the GL film path in main.ts are gone; the tables the WebGPU renderer reads moved to frame.ts; the QA snapshot reads a 2D copy of the canvas (not tried with the tray bake)
  - [x] identity.css, identity.ts, scene-portrait.ts, portrait-frame.ts, portrait-hover.ts and tests/starchart-portraits.test.mjs cut: they drew with the old renderer and only the cut identity page used them
- [ ] Tom signs it off; final slate memory
