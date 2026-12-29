---
# stimming-6ym9
title: 'Star Chart: adopt the shared catalog kit'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-14T20:08:37Z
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
- [x] Rail: extend shared/catalog/rail.ts with the deep stretch, ticks and hover hold (Tom: yes, 2026-12-13), then swap

## Summary of Changes

Card, article, clock and rail all come from shared/catalog. starchart/src/clock.ts and rail.ts are now re-exports kept for the desk's type sandbox; starchart/clock.css and rail.css are gone. Deep stretch checked on the dev server; console clean.
