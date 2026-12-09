---
# stimming-0plv
title: 'QA: admin closures and TypeScript port frame checks'
status: completed
type: task
priority: normal
created_at: 2026-12-09T00:32:08Z
updated_at: 2026-12-09T00:35:32Z
---

Close the five evidence-ready admin beans, then run the cheap TypeScript port QA sweep and close ports that pass.

## Summary of Changes

Closed the five admin beans: stimming-ztl7, jin6, 0u78, t46p, e4d7. Ran npm run build and the in-app pane frame-check sweep across 29 TypeScript ports. Closed 21 ports with clean console and rendered canvas. Left 8 ports open with a QA note: stale modulepreload links cause 404s (epicycles, leafshadows, doubleslit, opal, moire, wavemachine, dichroic, tide). Step 4 clarification: 1nhe and z71j are QA-only; k9c0 still needs Tom's hover-loop decision.
