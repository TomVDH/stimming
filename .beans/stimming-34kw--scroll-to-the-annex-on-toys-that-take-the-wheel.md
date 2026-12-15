---
# stimming-34kw
title: Scroll to the annex on toys that take the wheel
status: completed
type: feature
priority: normal
created_at: 2026-12-13T21:04:14Z
updated_at: 2026-12-14T08:11:17Z
---


Toys that use the wheel keep a visitor from scrolling down to the annex. One shared handler, pilot on one toy, then toy by toy on Tom's word.

## Survey (2026-12-13)
197 of 207 toys carry the annex. 31 of them listen for wheel on the stage.

- Always take it (25): canal contour crossroads deepfield deepvent drone eventhorizon ferro frietkot galaxy gasgiant motorway nvg observatory planetarium pool prism rosewindow scramble starchart stirbar trainride wafer window wingscales
- Sometimes (6): fakecash (inspector open), tesseract (slicing), tornado (over a funnel), scope (knot mode, tape), pins and tvtree (release at a zoom limit)
- eastvan takes the wheel and has no annex.

Headless Edge (contour, frietkot, gasgiant, stirbar; pop as a non-wheel control):
- Wheel over the stage: page does not move. Over the 8 px margin: reaches the annex. Trackpad sends the same wheel events.
- Keys, the scrollbar and the bar's About button still go down.
- Touch: every toy, not only wheel toys. shared/stim.css sets .stage touch-action:none, so a drag on the stage never scrolls. With pan-y it does.

## Proposal (waits for Tom)
shared/wheelpass.js: the toy reports whether it used the turn. At its limit, a new gesture (after a short pause) goes to the page. While scrollY > 0 the page owns the wheel. Touch stays as it is (About button).

## Checklist
- [x] Survey
- [x] Tom likes pass-at-limit and Ctrl-to-zoom (2026-12-13, not final)
- [x] Shared handler shared/wheelpass.js, both behaviours
- [x] Gas giant trial removed again on Tom's word (2026-12-13); it was never committed
- [x] Pilot is Wafer (2026-12-13), both behaviours, checked in headless Edge (uncommitted)
- [x] Tom picks one behaviour: Shift + wheel scrolls the page over any toy (2026-12-13)
- [x] One size fits all in shared/heavyscroll.js; no toy changes
- [x] Hint through the shared nudge (shared/annex.js)
- [x] Wafer trial reverted; shared/wheelpass.js stays local and unused

Tom (2026-12-13): Wafer looks decent; asked for a subtle bottom-edge nudge. Added to shared/wheelpass.js: one on first pointer move, one when a scroll hits the zoom limit. Uncommitted.

Tom (2026-12-13): keep the rim lit whenever a scroll down would leave the toy. Done in shared/wheelpass.js; checked in the Browser pane on Wafer. Uncommitted. Before shipping: merge into heavyscroll.js, and add its Dev sheet rows.

Tom (2026-12-13): no centre bar; a clearer, temporary rainbow footer glow instead (3.6 s, each time a scroll down would leave). Done in shared/wheelpass.js, CSS domes in the dial's hues. Uncommitted.

Tom (2026-12-13): convex glow in the two bottom corners, with a dark bed for bright toys. Ctrl-to-zoom mode dropped (Ctrl+scroll zooms on many devices); Ctrl and pinch turns stay with the toy.

## Toys whose wheel blocks the way to the annex (survey 2026-12-13)
- S: deepfield, gasgiant, observatory, planetarium, starchart, trainride, window; sometimes: scope, tornado, fakecash
- A: frietkot, galaxy, pool, rosewindow; sometimes: tvtree; deepvent (concept)
- B: contour
- No tier, main shelf: wafer (pilot), ferro, motorway, nvg, prism, stirbar; sometimes: pins
- No version (Lab or concept): canal, crossroads, drone, eventhorizon, scramble, tesseract, wingscales
Tom (2026-12-13): the glow looks nice but is not yet convinced the approach is easy; list first.

## One size fits all (Tom, 2026-12-13)
Too many toys to tune one by one. Shift + wheel now scrolls the page over any toy: a window capture listener in shared/heavyscroll.js stops the event before a toy hears it, then glides the page. Handles browsers that move Shift turns onto deltaX. Checked in the pane by script: Galaxy and Star Chart scroll to the annex and back. Uncommitted. Open: a visible hint for Shift + scroll; whether Wafer keeps wheelpass.js.

Hint (Tom, 2026-12-13: 'Yes, add the hint'): shared/annex.js shows the shared nudge line [Shift][scroll] 'for more' when a plain turn at the top leaves the page still. Once per visitor; a Shift turn marks it learnt. Checked on Galaxy in the pane. Uncommitted.

## Summary of Changes
- shared/heavyscroll.js: Shift + wheel scrolls the page over every toy; the window catches it before the toy.
- shared/annex.js: a plain turn that a toy keeps at the top shows the shared nudge [Shift][scroll] 'for more', once per visitor.
