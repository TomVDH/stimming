---
# stimming-mw5x
title: 'Pin art: adopt the shared nudge and the keyboard intro line'
status: draft
type: task
priority: normal
tags:
    - toy:pins
created_at: 2026-12-14T02:02:19Z
updated_at: 2026-12-14T20:08:01Z
parent: stimming-e74b
blocked_by:
    - stimming-fbak
---

After Tom signs off the nudge on Balloons (stimming-fbak).
Pin art's keyboard play (typed letters press into the pins) does not exist yet; access.motor is []. When it lands: add 'keys' to its motor, an inputNote in toys.json, and one nudge('type', ..., { glyph: 'keys', when: 'idle' }) in pins/index.html.

- [ ] Keyboard play exists (its own bean)
- [ ] motor 'keys' and inputNote in toys.json
- [ ] nudge call; done() on a typed letter
- [ ] Tom checks
