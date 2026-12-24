---
# stimming-z9yz
title: 'Phaeton: the dial, signs and ruler can miss B612'
status: todo
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Found in the source; not yet seen on screen.

`phaeton/index.html` paints B612 on canvas textures at lines 697, 709, 750, 755, 757 and 984. Each is painted once, and nothing in the toy waits for the font. If B612 is late, the text stays in a generic sans.

- [ ] Reproduce it with a cold cache or a slow network
- [ ] Wait for B612 700 before the paint, or repaint and set `needsUpdate` when it arrives
- [ ] Check that the first frame is not held up
