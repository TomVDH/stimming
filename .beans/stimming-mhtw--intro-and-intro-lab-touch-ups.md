---
# stimming-mhtw
title: 'Intro and intro lab: touch-ups'
status: in-progress
type: task
priority: normal
created_at: 2026-12-05T20:15:00Z
updated_at: 2026-12-15T00:55:25Z
parent: stimming-0cau
---


Tom, 2026-12-05: "we need small touch ups to the intro as well as the relevant aspects in the toy bench (intro lab etc)".

- [ ] Tom lists the touch-ups
- [ ] One visual change at a time, shown to Tom

## Pass 2026-12-14: Signal Stim consolidation

Tom, 2026-12-14: one last iteration pass on the intro, in the consolidated Signal Stim style.

- [x] Stock-take and proposal to Tom
- [x] Tom picks the changes: 1 to 3 in order (lines land in the flash beat, unbox tags and stage word, exit parts in three)
- [x] 1. Lines land in the bar's flash beat (Signal variety)
- [x] Layout trials: 14 built; Tom cut Stairs, Askew and Rule
- [x] Layout roll: Signal rolls one of 11 layouts a load until the end of 2026-12-19, then the old centred column returns (Tom: 'randomly roll ... for the next 5 days -- before we go back to our old default')
- [x] Phone fix for Line and Frame; S tier rolls Signal too; tag v1.8
- [x] Line layout scrapped; Flemish name, IPA and Dutch motto back in the ten layouts; three groups: highlight, off centre, centre (Tom, 2026-12-14)
- [ ] Phone width check with the Dutch lines
- [ ] After the roll: Tom picks; remove the roll and the unused layouts
- [ ] One visual change at a time, shown to Tom, committed on his yes

- [x] Layout batches 2 to 4: 24 static layouts and 7 animated ones (live, flap, lens, scanner, slice, teletype, trail), open by ?introlayout only; none joins ROLL without Tom's word
- [x] Test strip on ?introlayout pages: steps full-label toys and layouts, Bare (?introbare) drops the Dutch lines, holds the intro until Start
- [ ] Tom lists the keepers; remove the cut layouts
- [ ] Reduced motion check on the animated layouts
- [ ] DESIGN.md: the trad and fabled groups, the URL-only layouts, the test strip

- [x] Entry flash trials (Tom, 2026-12-14: the icon flash lost its motion): five URL-only flashes, ?introflash=slam|shutter|strobe|slats|burst, in ENTRY in shared/intro.ts; the test strip steps them (F, Shift+F) and replays (R); ?introslow=<n> slows the intro for checks
- [x] Tom picks an entry flash: Shutter; the others stay by address (Tom, 2026-12-14: 'I like them all', 'shutter for sure')

- [x] Line flashes matched to the entry flashes (Tom, 2026-12-14): slam, shutter, strobe, slats, burst in REVEAL; ?introflash plays the pair, ?introtext=<name|base> picks the lines alone; the strip's Text toggle (T) switches the match off

- [x] Test strip: the layout name opens a picker (L) with a live thumb of every layout, by group; thumb() builds each from a copy of the lines (shape, dress, fitIntro, placeBlock) at 960 by 600 and draws it at a sixth
- [ ] Tom tests Shutter across the layouts in the tester (Tom, 2026-12-14: 'I really like shutter, but it has to be tested across layouts')

- [x] Backgrounds (Tom, 2026-12-14): five ink presets behind the lines, ?introbg=wash|floor|spot|corner|steps, as .intro[data-bg]::after; the strip has menus for flash and background (G); BASE in shared/intro.ts names the base flash, text flash and background for pages with no parameter (all empty now, so public pages are unchanged)
- [x] Base: Shutter, no background
- [ ] Tom names a base background, if any

- [x] Shutter is the base flash (BASE.flash); no icon flash bumps the logo as it settles (Tom, 2026-12-14)

- [x] Line flashes Slam and Burst land at size with no bounce or overshoot (Tom, 2026-12-14: 'Yes, lines too')
- [x] Grain trial (?intrograin, strip button Grain, N): still noise in the background's mask, so the ink's fade is grain (Tom: 'grain blending in the gradient itself'). Not committed
- [x] Film trial (?introfilm, strip button Film, M): Shutter's bars blur along their path (SVG blur, down then across). Not committed
- [x] A negative name is black and white only, in Crash, Straddle, Pillars and Overlap: grey copies (saturation, then burn and dodge twice) sit on the name (Tom: 'not monotone, b/w', 'everywhere'). Not committed
- [ ] Tom judges Grain, Film and the black and white negative
- [x] Keepers (Tom, 2026-12-14): plate, bleed, flood, foot, monument, crash, eave, counter, starboard, seal, plus the old column. They are the public roll (ROLL) and the tester's only layouts (KEEP); the rest are archived and open by address only
- [x] Public pages roll a background: none, wash or corner alike, steps one load in ten (rollBg). Shutter stays the effect
- [x] Tester: X cuts a layout, Copy cuts copies the list; L, Shift+L and P step and open the chosen control
- [ ] Flood needs a tweak (Tom: 'flood (needs tweak)'); ask Tom what
- [x] Test strip menus split into Shortlist and Archive for layout, flash and background; steps stands under Rare (Tom, 2026-12-14: 'segment our shortlist in the dropdowns')
- [x] Flood is off for now; the other nine rotate one a day by the visitor's date, plate on 14 December, no end date (Tom, 2026-12-14: 'take flood off for now, then rotate through the other variants once per day')
