---
# stimming-gvm4
title: 'Signal: Bar v4 style probe, five styles for the bar and the menu chip behind ?bar='
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T20:59:17Z
updated_at: 2026-12-15T07:44:30Z
---

Tom, 2026-12-14: five refreshed styles of Bar v3 (to become Bar v4) and the in-toy menu chip, switched the way the intro switches varieties. Probe only: shared/signal-v4.js and a hook in shared/signal.ts. Default look unchanged.

- [x] Probe file with five styles
- [x] Hook in signal.ts
- [ ] Tom picks a style
- [ ] Rename Bar v3 to Bar v4 in docs (after the pick)

## Status 2026-12-14

Tom picked fine plus the ink accent (?bar=v4); the name rail (stimming-bifv) loads with it. Fine takes the intro's label values. Five form redos added for a second round: line, tags, rest, poster, box. Tom has not picked among the redos. Nothing committed.

Tom, 2026-12-14: the five form redos (line, tags, rest, poster, box) are bad; removed. Base v4 = fine + ink accent + name rail.

Tom, 2026-12-14: 'Make v4 default'. The hook in signal.ts now loads v4 (fine + ink + name rail) with no parameter; ?bar=v3 gives the old bar. Round 2 in the probe: ?bar=redo, ends, strip, stack. Open: Tom's pick; DESIGN.md Bar section and docs/plans/bar-v3.md need the v4 values in the commit; fold the v4 sheet into signal.css once settled.

## Plan approved 2026-12-14 (bar study, then one system design)

- [x] Probe cleaned to the v4 finish (fine, ink)
- [x] Pressure cases read in the pane: Prism, Star Chart, Planetarium
- [x] Kitchen sink is the specimen: ?load=light|heavy, ?open=, ?bar=
- [x] Walk the findings with Tom: he picked Prism's many doors
- [ ] One system design behind ?bar=v5, on Prism first
- [ ] After the pick: fold in, DESIGN.md, bar-v3.md, rename, PR

v5 probe (shared/signal-v5.js, ?bar=v5): one open tray; pointing at another door swaps the ribbon in place; ink tab on the open door; other controls step back; all trays take the tallest height. signal.ts tags each door with its tray (sgTray). Checked on Prism: click, hover swap, Escape. Not checked: touch, keyboard between doors, the specimen, reduced motion.

Tom, 2026-12-14: the open door takes the full highlight, not a line; v5 is 'slightly better'; redo the look of Settings and the object tray slightly. Done in v5: door as a held pick (ink fill); tray about line in sentence case B612 15 px, 58ch; Settings docked right at 340 px on its own blurred ground, no glass on the stage (stages 720 px and wider).

Tom, 2026-12-14: go deeper on Settings. v5 Settings: 384 px docked panel with a hairline frame; title in the tray heading's voice on its own line; group names as small B612 labels with a rule; rows on one grid (name, control, value); names in B612 sentence case; sliders run the control column and show their value; options not picked step back. Checked on Prism at 1280 px only.

Tom, 2026-12-14: 'I liked the blurred settings menu that was part of the bar -- the look you just showed me could work for the dev mode menu'. Settings is back to the blurred sheet over the bar, untouched by v5. The panel look (frame, title voice, B612 row names, ink value on hover, 384 px) now styles the Dev menu in v5.

Tom, 2026-12-14: Settings width more efficient and fluid; darken or de-accent the bar while menu trays are open; spacing between the label rail and the trays. v5 now: Settings sheet is fit-content (300 to 560 px) with names and one control column on a subgrid; with a tray or sheet open the bar's accent goes grey and other controls drop to 35 %; trays and sheets stand 30 px over the bar (was 14); the rail (stimming-bifv) loads with v5.

Tom, 2026-12-14: re-explore the icons right of the //. v5 system group: square plates (no squircle); an open menu's button takes the ink fill, as an open door; glyphs larger (padding 3 px, stroke 1.5, ? at 15 px); 38 px pitch on fine pointers, 44 on touch; Sound set apart by 10 px; Sound off is grey. Settings Reset row now starts on the names' line.

Open on v5: object tray tile and long ribbons (53 and 130 tiles) not redone; Settings not checked long, narrow or on touch; How to play sheet untouched; keyboard between doors; reduced motion; nothing committed.

Tom, 2026-12-14: 'set a better oklch gradient for prism as accent gradient -- better accent flat too'. toys.json, prism accent: seven stops in spectrum order, violet to red, lightness 0.78 to 0.91, chroma 0.12 to 0.18. The flat ink is the first stop, oklch(0.78 0.16 300), was oklch(0.74 0.2 28). One line changed; ____reviews/prism.json still quotes the old value (a review record, left as is).

Tom, 2026-12-14: neighbour trays get an alternate entry; left to right wipes right, the reverse wipes left; 'classic outro remains'. v5: a move between doors next to each other sets data-v5-wipe (r or l) for 500 ms; the next tray wipes in over 0.3 s in 9 steps, with no box beat. A first open, a jump over a door and every close keep the classic beat. Also: the open door's fill is 32 px, as the hover highlight (was 20).

Tom, 2026-12-14: 'I am talking about the white flashing effect -- not how the cards populate -- let's darken / fade out the main bar when in one of the object trays'. v5: the neighbour wipe is now the white flash itself, one band at 70 % crossing the tray in the hand's direction; the tiles do not wipe. Bar under a tray: non-door controls and slashes 18 %, other doors 45 % (full on hover), open door full.

Tom, 2026-12-14: the added band was wrong ('doesn't even run the full length -- and turns out gray'); use the actual white entry flash. v5 now leaves .sg-box--sheet and its frames alone (--sg-split 0, 0, 0, 16, 34, 50 from SHEET_OPEN in signal-tray.ts) and only swaps its gradient: the white leaves from one side, full width, full white, difference blend. Gap found: DESIGN.md names the flash box but not how it is built (the --sg-split gradient and the frame tables). To add with the commit.

Tom, 2026-12-14: with the hand on the bar left of the //, every control there is white; the fade holds only off that part; the bar does not leave while a tray is open (busy() in signal.ts now counts an open tray). Five chip glyph trials behind ?glyph=1..5 in v5: Dial, Pulse, Gem, Shelf, Box; sheet at docs/qa/bar-v5/chip-glyphs.svg.

Tom, 2026-12-14: 'address the width of the user settings'; 'where are our access and performance dropdowns here for prism'. v5 Settings: one width, min(420px, stage less padding), in place of fit-content (was 307 px on Prism); sliders take the full control column. Finding, no change made: Prism's bar spec has no performance rows, so Quality sits under Site and no Performance head shows; toys.json a11y is partial, so Accessibility shows in Dev only. Neither is hidden by v5.

Tom, 2026-12-14: 'Yes, add Performance'. prism/src/main.ts: Beam sharpness moves from the Waves rows to a new performance list (wavePerf), so Settings shows the Performance head with Beam sharpness and Quality under it; the Site heading goes. Same row id, so the saved value holds. Accessibility flag left at partial for Tom.

Tom, 2026-12-14: redo the Settings look in line with bar v5 (headings, body text); Reset at the top right corner. v5 Settings: title Slab 800 16 px on a 44 px line with a hairline; group heads and the Performance head Slab 600 11 px, 0.14em, in the toy's flat ink; row names B612 400 13 px sentence case; controls Slab 600 12 px, 0.14em; Reset stands in the title line at the right (CSS position only, same button).

Tom, 2026-12-14: 'the dimming that happens -- lets make it only appear when in left of // menus'. v5: the bar dims and loses its accent only while a tray is open; Settings and How to play leave the bar as it is.

Tom, 2026-12-14: Settings wider; touch up the help section. v5: Settings and How to play are min(540px, stage less padding), was 420. How to play takes the Settings voice: Slab 800 title line with the page pips, the opening line in B612 15 px with 16 px side padding, input rows 40 px with the action in B612 13 px sentence case. Open: page two is one tall column of 16 rows on Prism; two columns would halve it.

Tom, 2026-12-14: 'we want to group controls by mouse, keyboard etc -- horizontally scrolling' (this replaced the two-column answer). v5 How to play page two: helpGroups() in signal-v5.js regroups the rows into Mouse (Touch on a coarse pointer) and Keyboard, each with a small ink head, six rows a column, side by side in one strip that scrolls sideways; the wheel moves it. Sheet 620 px. On Prism: Mouse 6, Keyboard 12, height 341 px (was about 700). Open: a label wraps at 264 px; no edge fade where the strip is cut.

Tom, 2026-12-14: 'for both settings we'd like more wide less tall setups'; then 'awkward vertical slider' on a still with a scrollbar under Settings and a white Performance head. v5: settingsGroups() puts each Settings group in its own 300 px column, side by side; sheet fits its columns (676 x 184 px on Prism, was 540 x about 300). How to play: four rows a column, sheet up to 900 px (261 px tall on Prism). Fixed: the scrollbar (the head was 20 px wider than its column) and the white head (base head rules match direct children of .sg-rows only; mirrored for .v5-sg). The strip scrolls only on stages under 900 px.

Tom, 2026-12-14: help redo. 'a click just is Interact'; controls per subject ('under Piece we'd have controls what to move'); 'we are taking off keyboard controls with cursor keys entirely for toys like these -- these are touch / mouse'; then 'the first page of help still shows controls -- lets clean up both pages and their interaction'.
- shared/stim.ts KeyEntry takes an optional third item, group; shared/signal.ts puts it on the row as data-group.
- prism/src/main.ts help: seven pointer rows in two groups, Piece (Move, Turn by its ring, Size, Remove: drag it off the table) and View (Move, Zoom, Reset). All key rows are out of the help. The key handlers in the toy are NOT removed.
- v5 helpGroups groups by data-group, else by device.
- v5 How to play is one page: the toy's line, then the groups; no pips; one press opens, the next closes (an observer moves data-step 1 to 2). Fault fixed: my flex rule had shown the inputs on page one.
- Read back on Prism: 596 x 293 px, step 2, second press closes. No still: the pane returned blank captures at the end.
- Found: a tray can open over an open help sheet.

Tom, 2026-12-14: rail flashes split at bar entry ('display it fully and have it fade out after a bit ... or hide it altogether'); help and settings the same size; does the object tray have a minimum size.
- Rail: cause is the teach show 6 frames after data-off drops, inside the bar's 9-frame arrival. Sent to the rail chat (local_aeb1f7d9, stimming-bifv) with both options; signal-row2.js not edited here.
- v5: Settings and How to play are both min(680px, stage less padding) wide and at least 270 px tall; columns share the width; help rows 34 px. Read back on Prism: 680 x 270 for both.
- Tray: no minimum width. Base: only the head with an about line has min-height 72 px. v5: min-height is the tallest tray opened so far in the visit (--v5-h).

Tom, 2026-12-14, on tray width: 'I'd like them to use similar architecture'. Read as: trays size by the stage, as the bar and sheets do. v5 adds the tray's tile steps (112 / 96 / 80 px), arrow place, padding and about size under @container stim at 1100 and 640 px, and scales the name line in cqi. Checked on the specimen with the window at 1501 px: stage 900 gives 96 px tiles, stage 600 gives 80 px. Tray width stays min(980px, stage less padding). To fold into signal-tray.css in place of the @media steps when v5 lands.

Tom, 2026-12-14: is it tested on mobile and watch sizes; could toys play on an Apple Watch; then 'We should redo the mobile look -- work with menus for items that are otherwise bare on the bar -- but that's a diff bean -- could we have a robust simple system in place before deep diving -- object tray looks good on mobile -- bar just stacked a bit tall -- can also make icons smaller -- and have different placements (e.g. corners)'.
- First test at 375 x 812 and 205 x 251 (emulated in the pane; no device). Before: phone bar 4 rows, 184 px; watch bar 230 px, 82 % of the stage. Settings columns were cut on the phone.
- v5 narrow system: under 720 px the Settings and help columns stack and no sheet or tray holds a fixed height. corner() marks the layer data-v5-narrow (phone under 560 px, watch under 300 px) and places the system group in the top right corner, 34 px icons, a column on a watch; bar buttons 38 px.
- After: phone bar 3 rows, 114 px; watch bar 152 px, 54 %.
- Not done, own bean: the mobile redo (menus for bare bar items).

Tom, 2026-12-14: 'have tallness of settings and help menu be determined by its need for the height'. v5: the shared 270 px minimum is gone; both sheets keep the 680 px width and take their content's height. Tom also asks for a restructuring idea for content-heavy toys (the charts, Prism); proposal given in chat: group tabs inside the tray.

Tom, 2026-12-14: 'try this out on prism first pls' (group doors inside a tray). v5: trayTabs() gives a tray with two or more .sgt-seg groups a row of group buttons over the ribbon; one group shows at a time; each open starts on the group that holds the pick; a change runs the tray's flash box once from the side of travel. Prism: only the Light tray has groups (White 1, Lasers 3, Flame lamps 7). Read back: ribbon 1340 px wide before, 980 of 980 now, no scroll. Not tried: keyboard, touch, phone width, Star Chart's 34 groups (the row wraps), Pieces and Glass in one door (needs a prism spec change).

Tom, 2026-12-14: 'chevrons on dropdowns can be restyled and also dont appear when hovering over them'. Cause: the hot-state rule gives span and svg the plate's ink and a z-index over the plate, but not .sg-caret; the light caret sat under the accent plate. v5: the caret is a thin open chevron (7 px, 1.5 px stroke), up while shut, down while open; it stands over the plate and takes --acc-on under the hand. Group heads in Settings: right while shut, down while open. Read back on Prism: hovered door caret oklch(0.16 0.012 275), same as its label; open door caret flipped.

Tom, 2026-12-14: 'small alignment fix for the text within the selection highlight bar -- always keep them white the highlights within object trays -- redo the icons for all of the prism toy things to be a bit thinner and more stylised like we have in planetarium and star chart -- planetarium has the better ones'.
- v5: a picked tile's name bar is white with ink text, 16 px tall with a 16 px line; the shown group tab is white too. The toy's ink stays on the bar. Read back: bar 16 px, text box 13 px, 1 px above.
- Group doors also work on Planetarium's Earth tray unchanged (Rocky, Giants, Ice giants, Dwarfs, Far worlds).
- Prism icons: see stimming-mu4k.

Tom, 2026-12-14: next, 'tweak the planetarium and starchart and deep field -- we'll just do star chart as the one which propagates out'. Star Chart is the v5 reference for the space band; the other two follow it.

Tom, 2026-12-14: 'when settings or help is open -- i can open object trays on barv5 -- that cannot happen'. v5: one menu at a time. A door press shuts Settings or How to play first; the button of either sheet shuts the trays; Dev stays apart. Checked on Star Chart: Settings then door gives 0 sheets, 1 tray; door then help gives 1 sheet, 0 trays.
Also: group doors now show only on a tray whose ribbon overflows its band. Star Chart's Optics tray (8 tiles, fits) had 5 doors, one named '1' for a single tile.

Tom, 2026-12-14: 'lets keep star chart icons coloured always for now -- in optics menus -- where we select a filter -- the 1 category houses the none or zero off state -- that looks a little clumsy'.
- starchart/chart.css (trial, one rule, uncommitted): the colour drawing shows on every tile, with no hover wipe.
- v5 trayTabs: a group with no name (the Off tile) is no door. It is pinned: always shown, first, split from the shown group by 26 px. Star Chart Optics: doors Visible, Ultraviolet, Corona, Magnetic; Off stays beside each. Applies to any toy's filter tray with a nameless first group.
- Seen once, not chased: in two stills the bar was not drawn while a tray stood open after a scripted click.

Tom, 2026-12-14: 'for the article and info card -- let's touch them up a bit more too -- take off the icon from the top of the article card here'. starchart/src/info.ts: artFigure is the sky mark only; the 2026-12-08 test (the black and white drawing on top) is off. Seen in the pane: the Sun's article starts at its name. Planetarium and Deep Field have their own copies of that test; not changed. Further touch-ups of the card and article: not named yet. The turn clock change has its own bean.

Tom, 2026-12-14: 'I think our refresh is looking very good', then 'Yes, make v5 default'.
- shared/signal.ts hook: the bar style with no ?bar is v5; ?bar=v4 and ?bar=v3 give the older bars. Uncommitted. Build and shared type check pass.
- Checked with no ?bar: Prism has data-v5 and its bar stays drawn 10 s with a tray open (the missing bar in earlier stills came from trays opened by script, past the door). Pendulum wave (a light toy: one choice, three actions, one tray) loads v5 with no errors.
- Still to do before a commit: fold signal-v4.js and signal-v5.js into signal.css, signal-tray.css and signal.ts; DESIGN.md (Bar, Tray, flash build, live nudge), docs/plans/bar-v3.md, the Bar v3 to v5 rename; worktree, PR, /code-review. Open with Tom: chip glyph, Prism's unlisted keys, turn line place, Star Chart colour trial.

Tom, 2026-12-14: 'Yes, start fold-in'.
- signal-v4.js and signal-v5.js are gone. Their rules are the Bar v5 section at the foot of shared/signal.css, keyed on data-v5, which signal.ts sets on every layer. The script is shared/signal-doors.js (doorsBar). The ?bar switch is gone.
- The fold is an append: where a v5 rule replaces an older rule in signal.css or signal-tray.css, the older rule is still there. Removing them is a follow-up.
- Docs: DESIGN.md (Bar v5, how the flash is built, Tray v5, group doors), docs/plans/bar-v3.md, shared/AGENTS.md Files, accesslab/AGENTS.md.
- Checked after the fold with no parameter: Prism (5 doors, group doors, white pick, Settings 680x184, one menu at a time), Star Chart (7 group doors, pinned Off, colour tiles, live turn line), Pendulum wave (v5, one door). Build and shared type check pass.
- Branch feature/stimming-gvm4 in .worktrees/stimming-gvm4, by PR.

PR https://github.com/TomVDH/stimming/pull/166 (two commits). Code review at medium: nine findings. Fixed: Sound shut an open tray; door press mid-swap; observers per bar draw; timer on a removed bar; live line under a sheet; duplicate CSS rules; probe comments. Checked, no change: Planetarium's turn line clears its zoom rail (line 948 to 992, rail at 1153 on a 1249 stage); a tray builds its groups once, so group doors do not go stale. Left: window.__v5Glyph and ?glyph stay until Tom picks the chip glyph; the two document listeners per layer stay.
After the merge: the main checkout holds the same edits uncommitted; restore those files to HEAD before the pull, or the pull stops.

Tom, 2026-12-14: 'the object tray subline jumps a little on planetary when going through the optics probes'. Cause: the Off tile has no about line, so the header was 72 px there and 89 px on the rest; the name moved 4 px and the group doors 9 px. Fix: under v5 a header with sublines keeps one line (min-height 1lh). Measured on Planetarium Optics, four group doors, four tiles each: one position for tray, name, subline and doors. On PR 166.

Tom, 2026-12-14: 'hover effect and shape of the right of // settings - lets touch those icons up - the menus look good for now'.
- The plate leans as the // leans and opens from one closed slash; it wears the toy's ink, as the doors do. How to play, Settings, Dev and Sound are redrawn as one set (shared/signal.ts, shared/stim.ts). 10 px of room after the //.
- Checked in the pane on Prism and Star Chart: hover, open Settings, Sound off. Not checked: phone and watch plates, keyboard focus, reduced motion.
Tom, same day: Prism's old live wave mode, 'an implementation that nicely smoothly blended it in'; 'if we cant find it rn then we move on'. A trial with Ray steps and Live in the View tray was built and taken out; Prism is as on the PR. The solver's live engine is still in shared/photon2d.ts (commit 258f17c99) with Live drag in Prism's Dev sheet.

Tom, 2026-12-14: 'a quick pass on the main menu chip and its interaction, efficiently'. The links wear the leaning ink plate; // stands for the vertical rule; the wordmark plays once a page, then a hover lands the links in 0.4 s (was 1.6 s); on a narrow stage the corner icons hide while the links are open. Seen on Star Chart at 1100 px.

Tom, 2026-12-14: 'lets use square backgrounds for right of // and chips above': both plates are square-cut; the lean is out. Tom, same day: 'merge'.
