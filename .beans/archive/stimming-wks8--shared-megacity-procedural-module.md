---
# stimming-wks8
title: 'Shared: Megacity Procedural module'
status: completed
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-11-30T09:01:57Z
updated_at: 2026-12-14T20:13:24Z
---


Tom, 2026-11-30, in the Tarp wrap chat (passed on by that session): "close out with a new module for that tarp shader -- and a module for these 'Megacity Proceduarl'". Tom, to the far-city session, on the move into shared/megacity: "Yes, move it".

Move the reusable far-city code from tarpwrap/ to shared/megacity/. Tarp wrap is the reference toy and must draw the same city. History: stimming-wcjr.

- [x] Move models, mid-rises, giants, low-rises, works, parts, rigs, vehicles, atmos, protos, roads to shared/megacity/
- [x] A general city builder in shared/megacity/city.js; tarpwrap/city.js is the toy's thin setup
- [x] // @ts-check and JSDoc on exports; npm run check stays clean
- [x] The bench (tarpwrap/lab.html) still works
- [x] Tarp wrap draws the same city
- [x] A row in shared/AGENTS.md; docs/toys/tarpwrap.md file table

## Notes

- The city is the same after the move: 2,508 parts, 1,933 vehicles, 1,952,164 triangles, 49 draw calls, the same as before it.
- All 135 bench variants build.
- `npm run check`: no error in shared/megacity. The root config still fails on two lines of shared/environment.js, and fakecash and railgun fail in their own configs; none of those is from this change.
- Not done: a look at the toy on screen (the pane was Tom's); only a load and the counts.

## Summary of Changes

- Twelve files moved from tarpwrap/ to shared/megacity/ (commit 45a7c7d2): models, midrises, giants, lowrises, works, parts, rigs, vehicles, atmos, protos, roads, city.
- shared/megacity/city.js exports makeMegacity(U, keep, { districts, props, seed, clear }). tarpwrap/city.js keeps makeCity(U, keep) and holds Tarp wrap's own choices.
- Each moved file has // @ts-check; JSDoc types were widened where the check asked.
- shared/AGENTS.md has a megacity/ row; docs/toys/tarpwrap.md lists the new paths.
- Follow-ups, not done: redo the prop emitters (Tom found them low quality); make the far vehicles lighter; a look at the toy on screen.
