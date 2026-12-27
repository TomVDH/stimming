---
# stimming-rxek
title: 'Mechelen: the red high-speed train passes now and then'
status: completed
type: task
created_at: 2026-12-27T00:53:18Z
updated_at: 2026-12-27T00:53:18Z
parent: stimming-oz7v
---

Tom, 2026-12-26: "we'll get a uerostar or a thalys ride thru sometimes too".

- [x] The red train of 200 m takes turns with the white one and the local train on tracks 11 and 12
- [x] Its bodies stand on their own bogies, so the joints stay shut in the bends
- [x] Test, docs

The model comes from stimming-lrus. Tom has not accepted its look yet. The blue one comes when it is on main.

## Summary of Changes

`trains.ts` runs `hstRed` as every fourth train on tracks 11 and 12. `place()` reads the bogies of a body from the shared sizes.
