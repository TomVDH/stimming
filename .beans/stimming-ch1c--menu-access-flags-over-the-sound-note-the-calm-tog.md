---
# stimming-ch1c
title: 'Menu: access flags over the sound note; the Calm toggle shows 1/0'
status: completed
type: task
priority: normal
created_at: 2026-11-30T22:31:44Z
updated_at: 2026-11-30T22:36:36Z
---

Tom, 2026-11-30: 'move the access info on top of the best with sound on the bottom of the dial'; 'the bottom footer reduced motion toggle -- pls make a 1/0'.

- [x] Access flags move into the dial's foot, over Best with sound
- [x] Calm toggle shows 1/0, the lit digit is the state

## Summary of Changes

shared/menu/dial.js and dial.css: one foot holds #sm-acc then #sm-snd. shared/motion.js: a 1/0 switch after Calm. docs/menu.md updated. Checked: DOM order and the footer reading CALM 1/0; the filled dial foot not seen live.

- 2026-11-30: motto holds two lines; more air over the sound note; the Calm glyph is a settling wave, larger.
