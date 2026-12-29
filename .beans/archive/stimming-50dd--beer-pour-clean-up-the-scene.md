---
# stimming-50dd
title: 'Beer pour: clean up the scene'
status: completed
type: task
priority: normal
tags:
    - toy:beer
created_at: 2026-11-30T07:55:16Z
updated_at: 2026-12-14T20:08:08Z
---


Tom, 2026-11-30: clean up the bottle cap, the beer in the bottles, the pour, the decapping, the mist (from the fire shader's smoke), a contact shadow and AO under the glass, and a still room when the glass tilts. One visual change at a time, each judged by Tom.

- [x] Bottle cap design (2026-11-30: a crown cap: domed top, round shoulder, a flared skirt in 21 flutes; Tom: 'Yes, next item')
- [x] Beer inside the bottles (2026-11-30: deep amber through the brown glass, brightest at the edges; a soft level with a thin foam band and a bright meniscus line; Tom: 'Yes, next item')
- [x] The pour stream, bottle to glass (2026-11-30: clear gold, thinner absorption, rounder at the lip, calmer ripples, no tail beside the neck; Tom moved on)
- [x] Decapping: opener and the cap pop (2026-11-30: a steel bar blade with a hole over the cap, levering about the far skirt; the cap hops a few cm into view and bounces on the bar; the opener holds a moment after the pop; Tom: 'Yes, next item')
- [x] Neck mist from the fire shader's smoke (2026-11-30: a wisp curls up from the neck, lit by Fire's smoke shading, K3: lamp taps, multiple scatter, powder edges; premultiplied, not additive; Tom: 'Yes, next item')
- [x] Contact shadow and AO under the glass (2026-11-30: a darker contact line and wider fall-off at the glass foot; the bottle and the resting cap get their own contact shade, which fades as the bottle lifts and tips; Tom: 'Yes, next item')
- [x] Room stays still when the glass tilts (2026-11-30: the room pass cast its rays from the glass frame; now from the room, so the lamp, shelves and far lights stay put as the glass tips or slides; waiting for Tom's verdict)
- [x] Tom: yes (2026-11-30): the jet on the inner wall spreads into a sheet that runs down into the beer (Tom: 'Yes, slide down': while canted the jet strikes the low wall and slides down; a golden sheet with streaming ripples; the head ends about 4 mm lower; waiting for Tom's verdict)
- [x] Filed as stimming-7src: a spill runs down the outside of the glass and pools on the bar
- [x] Filed as stimming-k00d: a drag past the rim pours beside the glass, onto the bar

- [x] Fix (Tom's screenshot, 2026-11-30): sips left a 9 cm plug of foam on an empty glass, which showed as a golden band and a stray patch; a sip now drinks the head in step with the beer

- [x] Fix (Tom: 'Look at the lens', 2026-11-30): the wall trace refracted out of the glass with the outward normal; an empty bowl was a strong magnifier with hard edges. The normal now faces the ray; thin glass bends the view only near its edge

## Summary of Changes

One change at a time, each judged by Tom (2026-11-30):
- Cap: a real crown cap, domed top, a skirt in 21 flutes.
- Bottle beer: deep amber through brown glass, a soft level with a foam band and a meniscus line.
- Stream: a clear golden rope, rounder at the lip, no tail beside the neck.
- Decapping: a steel bar blade with a hole over the cap; the cap hops into view and bounces on the bar.
- Neck mist: a wisp in Fire's smoke shading (K3).
- Contact shade for the glass foot, the bottle and the cap on the bar.
- The back wall stands in the room; it no longer turns with the glass.
- The canted pour slides down the inner wall, with a golden sheet; the head ends about 4 mm lower.
- Fixes: a reload no longer fails to start (renderer freed on pagehide); sips drink the head with the beer; the wall trace's exit normal faces the ray, so the empty bowl no longer magnifies.

Filed: stimming-c5rv (bottle in full PBR), stimming-7src (spills), stimming-k00d (pour beside), stimming-s35x (start-up timeout), stimming-dx1e (contact shade when tilted).
