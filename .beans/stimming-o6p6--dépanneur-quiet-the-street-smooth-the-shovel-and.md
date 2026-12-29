---
# stimming-o6p6
title: 'Dépanneur: quiet the street, smooth the shovel and add play hints'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T22:34:37Z
updated_at: 2026-12-22T22:56:55Z
parent: stimming-sayr
---

Tom wants the passing car off for now, a last performance and shovel pass, and a few nudges.

- [x] Remove the car pass, moving lights and engine
- [x] Reduce idle snow work and smooth shovel input and release
- [ ] Check the nudges and interaction in the pane
- [x] Verify and update PR #217

Tom asks for shorter controls and says the window condensation is missing.

- [x] Cut the control labels to one or two words and quiet the hints
- [x] Bring out the shop condensation from the street

Tom: “the haze needs to be fiercer and thicker on the wndows -- fogging what we see inside”. Thicken the veil over the centre of each pane as well.

Tom asked for a little less fog now and for wet areas to read clear. Reduced the central mist and kept highlights and rims on the clear beads.

## Summary of Changes

Disabled the passing car, its lights and engine. A tap scoops, a flick throws and the shovel goes away after release. Drags track the first hit and stop at fixtures. Only visible snow pieces draw. Still blades reuse their shadows. Slow WebGL2 has a further resolution step. Shortened How to play, added four fading hints and rebaked the Wet pane with a misted centre and clear runs.

Checked the street and glass in the pane, tap, flick, arrows, sound loads, the help at three sizes and the Nudge rows. The review build, TypeScript, syntax and 60 toy tests pass.

NEXT: Tom reviews PR #217.
