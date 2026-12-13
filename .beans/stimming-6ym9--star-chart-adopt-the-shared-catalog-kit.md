---
# stimming-6ym9
title: 'Star Chart: adopt the shared catalog kit'
status: in-progress
type: task
priority: normal
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-13T11:09:30Z
parent: stimming-f492
blocked_by:
    - stimming-aenj
---


In Star Chart's own session, on the main checkout.
Swap `card.js`, `article.js`, `rail.js` and `clock.js` for `shared/catalog/`. `sky.js` goes in the card's figure slot.
The frame and the card stay the same: 1/255 on a few pixels at most. Tom looks before the commit.

## Progress

- [x] Card and article on the kit (done earlier, bean stimming-0gb2)
- [x] Clock: starchart/src/clock.ts re-exports shared/catalog/clock; starchart/clock.css removed. Build and tsc clean; clock checked on the dev server, clean console. Tom: yes, 2026-12-13
- [ ] Rail: extend shared/catalog/rail.ts with the deep stretch, ticks and hover hold (Tom: yes, 2026-12-13), then swap
