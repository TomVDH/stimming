---
# stimming-tgde
title: 'Lonely light: the signal tags ask for a font that never loads'
status: todo
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Found in the source; not yet seen on screen.

`crossroads/src/head.ts:331` paints the tags in `"B612 Mono"`. No sheet or script loads that font, so the tags show the device's monospace.

- [ ] See the tags on screen first
- [ ] Use a house font (Iosevka Term Slab is the house mono); a new font needs Tom's yes
- [ ] Load the font before the tag is painted, or repaint when it arrives
- [ ] Tom looks at the tags
