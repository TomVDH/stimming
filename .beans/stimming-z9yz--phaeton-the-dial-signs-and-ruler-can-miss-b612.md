---
# stimming-z9yz
title: 'Phaeton: the dial, signs and ruler miss B612'
status: in-progress
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Seen on the live site, 2026-12-24.

`phaeton/index.html` paints B612 on canvas textures at lines 697, 709, 750, 755, 757 and 984. Each is painted once, and nothing in the toy waits for the font. B612 comes too late, so the text stays in a generic sans.

- [x] Reproduce it: with a warm cache, B612 was still not ready at 22 of 22 text paints, and PROVING, DANGER and HIGH VOLTAGE measured as the generic sans
- [x] Wait for B612 700 before the paint, or repaint and set `needsUpdate` when it arrives
- [x] Check that the first frame is not held up

## Summary of Changes

Tom, 2026-12-28, on a voice call: "Scan fonts and ISF Chiron, so fix those". `wordTex()` paints the dial, signs and ruler at once, then again when B612 arrives. Checked with a late font: PROVING goes from 249 px (sans) to 232.2 px (B612). `machines.js` serves only `looks.html`, a dev page, and is unchanged.
