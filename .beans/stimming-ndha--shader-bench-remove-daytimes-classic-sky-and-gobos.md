---
# stimming-ndha
title: 'Shader bench: remove Daytime''s Classic sky and Gobo''s Original filter look'
status: completed
type: task
priority: normal
tags:
    - toy:leafshadows
created_at: 2026-12-27T07:02:47Z
updated_at: 2026-12-27T08:11:11Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Remove both'. Check first that no toy uses the old path; tell Tom if one does.

- [x] Check which toys use the Classic sky or the v1 gobo filter
- [x] Daytime card shows Scattering only
- [x] Gobo card loses the Original filter look

## Summary of Changes

- Check first: no toy uses either old path. The Classic sky was the bench's own gradient, only on the Daytime card's Field scene. Leaf shadows, the one toy that draws the gobo, asks for the clean filter (`leafshadows/src/render.ts`).
- Daytime: the Sky pick is gone. The Field scene always draws the scattering sky. Test scene holds Haze and Clouds.
- Gobo: the Original filter look is gone, so Compare offers no old side. The card draws the clean filter.
- Left as it is: the gradient sky code in `shaderbench/bench.js`, because the other cards that draw on that test scene use it; the first filter in `shared/gobo.js`, where it is still the default when a caller names none. Removing it there is a `shared/` change.
- Seen in the pane: Daytime on Field with the scattering sky and no Sky row; Gobo with the mask and no look to compare.
- Fonts: no type change.
