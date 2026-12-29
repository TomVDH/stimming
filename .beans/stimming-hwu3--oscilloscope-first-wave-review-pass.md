---
# stimming-hwu3
title: 'Oscilloscope: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:scope
created_at: 2026-12-14T03:22:47Z
updated_at: 2026-12-23T21:41:18Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/scope.json. Tom's words that decide: "the controls don't quite make sense so either we go diagetic for this one or we re-do what the bar offers"; "current teal is standard"; "this one also get epilsepsy access".
- Master bean: stimming-e74b, section Oscilloscope; Duplicates resolved: none (line "Oscilloscope channel and trigger (audio internals)" is checked, not a duplicate).
- Toy doc: none.

## Stock (what the toy has today)
| Area | What exists | Files |
|---|---|---|
| Look / render | Raw WebGL2. Phosphor accumulation (fast and slow decay), a ghost pass (GHOST_K 0.35), a Gaussian beam, its own bloom (DOWN and BLUR, 9 taps), a screen pass with barrel warp, colour fringe, aperture grille, scanlines, halation, corner fall-off and one fixed sheen, and a glass pass with dust and smudges baked once per layout. Ten phosphors; P2 Teal is the default. No glitches, no ambient motion, no glare that moves. | scope/src/main.ts:1744-1990 |
| Controls / bar / Dev rows | Bar: Mode (Knot, Pen), a Pitch slider, Shuffle, Clear, Reset. Settings: Phosphor. Dev: one toy row (Hide idle minis). Screen tags: spin, phosphor, full mix, wave, stop. Wheel: pitch and grid in Knot mode; volume per mini and main in a song. Hints are drawn on the canvas, one per gesture until used. | scope/src/main.ts:72-92, 2088-2110, 2706-2730; scope/index.html |
| Sound | Web Audio through `audioKit`: the shape is the stereo signal (X-Y). The hidden synth plays songs from MIDI with sample kits; loudness levelling per path toward LOUD_RMS 0.08, gain 0.15x to 3x. No idle duck, no loud or high-pitch warning, no solo on shift and scroll. | scope/src/main.ts:274-356, 1180-1300 |
| Content (scenes, kinds, presets) | Knot mode (Lissajous ratios on a picker grid), Pen mode (draw a shape), shape presets on S, spin. Hidden synth: 22 songs typed as words, each with mini scopes per part. | scope/src/main.ts:227-260, 359-960, 2882-2891 |
| Edu / annex / easter eggs | About section (X-Y mode, Pen, Knot) with an SVG figure. Annex: scope/annex.json (Tom's songs). Eggs: the typed song words, the "hint" word. | scope/index.html, scope/annex.json |

## Shared modules
| Module | Used now? | Copy in toy? (debt) | Dev rows? | Action |
|---|---|---|---|---|
| stim.js (shell, audioKit) | yes | no | n/a | Keep. |
| intro.js | yes | no | n/a | Keep. |
| flashguard.js | yes | no | n/a | Keep. |
| glow.js (`bloomChain`) | no | yes: own DOWN and BLUR bloom chain, scope/src/main.ts:1832-1864 | no | Swap to `bloomChain`, show the Glow group from devrows.js. Own step, Tom's look. |
| fx-presets.js, devrows.js | no | no | no | Per-toy Glow values into FX_PRESETS once Film's API (stimming-dagk) lands. |
| access.js (flash gate) | unknown | no | n/a | Epilepsy access for the hidden synth: check the access kit first. |
| Loud-sound warning | none exists in shared/ | no | n/a | Master answer 5 says shared. Needs its own shared bean and Tom's yes. |
| CRT / phosphor screen | not yet: shared/crt.ts is coming (stimming-x4ee, built by the Sonar chat; the Oscilloscope is the reference) | yes: DECAY, GHOST, SCREEN, GLASS, scope/src/main.ts:1775-1980 | not yet (a crt group comes with x4ee) | Switch the scope to shared/crt.ts when x4ee lands. CRT refresh, dust, glare and glitch go into the module. |

## Findings
- Tom's asks (from the review):
  - "move hint text to left side of viewport"
  - "a bit more oscciloscope default abilities -- realistic to what it can do" (answer: timebase, volts per division, trigger level, X-Y mode, two channels)
  - "have the sound auto-lower to almost mute on 5s of inactivity (unless in hidden synth mode) - slowly fade in after activity" (answer: 5% after 5 s)
  - "reduce ghosting on some crt filter colours -- current teal is standard"
  - "this one also get epilsepsy access"
  - "when holding shift and scroll / volume setting you will lower all volumes down except for the one we're hovering on"
  - "have a faint glare on the screen -- or some very rare ambient motion going on -- we'd love some glitches or shorts in the screen" (answer: about once every few minutes)
  - "we'd like it a bit more dusty"
  - "we'd like an elegant warning for high pitched noises and wobbly approximations of music"
  - "let's normalize volume and have volume warnings"
  - "a small refresh on the crt shader"
  - "the controls don't quite make sense so either we go diagetic for this one or we re-do what the bar offers" (answer: diegetic knobs on the scope front)
- Own findings:
  - Size: scope/ is 32 MB on disk, 31 MB of it in 22 song MP3s (largest 4.1 MB each). The cap is 10 MB even for S tier (AGENTS.md rule 12). The kits load only when a song starts, but the folder ships whole.
  - Tier mismatch in the review: snapshot says S, meta says A (____reviews/scope.json).
  - Bloom is a copy of glow.js `bloomChain`: scope/src/main.ts:1832-1864.
  - Ghosting: P7 Radar (ts 1.5), P19 Orange (ts 2), P39 Long (ts 2.5) and Teal (ts 1.2) carry the longest slow tails, plus GHOST_K 0.35 on every phosphor: scope/src/main.ts:1747-1760, 2413.
  - No Dev rows for any shared module; one toy-only Dev row.
  - No toy doc (docs/toys/scope.md).
  - Help rows list "drag" twice for two modes; with diegetic knobs the help list is rewritten anyway: scope/src/main.ts:90.
  - Loudness levelling already exists (LOUD_RMS); "normalise" extends it rather than adding a second leveller: scope/src/main.ts:1180-1197.

## Dev plan
Order: fixes, then fidelity and PBR, then new content, then edu and easter eggs.
- [x] Bar order (Tom, 2026-12-14; docs/plans/bar-v3.md Order row): Mode first, Shuffle, Clear and Reset last before the //; Reset shows the arrow icon | S | toy-only | no
- [x] Hint text to the left side of the viewport | S | toy-only | yes
- [x] Ghosting: shorter slow tails on P7, P19, P39; per-phosphor ghost share; Teal stays | S | toy-only | yes
- [x] Idle duck: master down to 5% after 5 s without input (not in a song), fades back on input | S | toy-only | no
- [x] Normalise volume: one target level across Knot, Pen and songs, on the existing leveller | S | toy-only | no
- [x] Option and scroll in a song (Tom, 2026-12-23: Option, not Shift): every voice down except the hovered one | S | toy-only | no
- [ ] Size: bring scope/ under budget (re-encode song kits at a lower bitrate, or move them) | M | toy-only | no (Tom picks the route)
- [ ] Switch the tube to shared/crtscreen.ts and show the crt Dev group; output must match today within 1/255 | M | toy-only (adopts stimming-x4ee) | yes
- [ ] Bloom onto glow.js `bloomChain`; Glow group in Dev; values into FX_PRESETS after stimming-dagk | M | toy-only (adopts shared) | yes
- [ ] CRT refresh: more dust, a faint glare that drifts slowly | M | toy-only, or shared if Tom wants a CRT module | yes
- [ ] Rare glitch or short, about once every few minutes; off for reduced motion and under the flash gate | S | toy-only | yes
- [ ] Epilepsy access for the hidden synth (flash gate from the access kit) | S | shared check first | yes
- [ ] Loud and high-pitch warning, elegant, the shared one | M | shared (new bean, Tom's yes) | yes
- [ ] Realistic scope abilities: timebase (Y-T mode), volts per division, trigger level, X-Y mode, two channels | L | toy-only | yes
- [ ] Diegetic knobs on the scope front replace the toy's bar controls; help list rewritten | L | toy-only | yes
- [ ] Toy doc docs/toys/scope.md | S | toy-only | no

## Complexity
- Overall: L. The fixes are small; the realistic Y-T mode and the diegetic front panel are a new layout and a second render path.
- Risks: size budget (31 MB of audio today); a shared loud warning and maybe a shared CRT need beans and Tom's yes; the knob panel changes the whole screen layout; new glare and glitch must stay calm and flash-safe.
- Spike first? yes: how the knob panel and Y-T mode share the screen with the hidden synth's mini scopes.

## Open questions for Tom
1. Size: re-encode the 22 song kits smaller, or move them out of the toy folder?
2. CRT: answered. Tom gave the shared CRT module to the Sonar chat (stimming-x4ee, 2026-12-13).
3. Tier: S or A? The review has both.
4. Loud warning: may I open the shared bean now (Sonar asks for the same)?

## Log
- 2026-12-13: stock taken, plan written.
- 2026-12-13: the Sonar chat builds shared/crt.ts (stimming-x4ee). The scope's CRT steps move into the module. Toy-only: the beam, the HUD, the phosphor presets; the module exports the CPU warp and unwarp.

## Queue (2026-12-22)

Tom picked this toy for the next work. Do the beans in this order. Tick the row above when its bean closes.

1. `stimming-m8tc`: bar order
2. `stimming-1ccq`: hint text on the left of the viewport
3. `stimming-serc`: less ghosting on P7, P19 and P39
4. `stimming-rqhy`: even volume, and an idle duck
5. `stimming-nymq`: Shift and scroll lowers the other voices
