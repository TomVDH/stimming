---
# stimming-tgde
title: 'Lonely light: the signal tags ask for a font that never loads'
status: in-progress
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Seen on the live site, 2026-12-24.

`crossroads/src/head.ts:331` paints the tags in `"B612 Mono"`. No sheet or script loads that font, so the tags show the device's monospace.

- [x] See the tags on screen first
- [x] Use a house font (Iosevka Term Slab is the house mono); a new font needs Tom's yes
- [x] Load the font before the tag is painted, or repaint when it arrives
- [ ] Tom looks at the tags

## Summary of Changes

Tom, 2026-12-28, on a voice call: "Scan fonts and ISF Chiron, so fix those". The plates use Iosevka Term Slab 700. `main.ts` waits up to 2 s for it before it builds the light.
