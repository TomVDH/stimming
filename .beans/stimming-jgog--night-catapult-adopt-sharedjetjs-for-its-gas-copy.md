---
# stimming-jgog
title: 'Night catapult: adopt shared/jet.js for its gas copy'
status: completed
type: task
priority: low
tags:
    - strand:fx
    - lane:claude
    - toy:catapult
created_at: 2026-12-08T08:12:57Z
updated_at: 2026-12-24T09:21:41Z
parent: stimming-4axw
---

Its own chat. catapult/gas.js is an older copy of Jet hover's gas (no air stream, no box march). Swap it for shared/jet.js; the look may shift, so Tom looks.

## Summary of Changes

Night catapult runs its exhaust and its deck steam on shared/jet.js (createJet); catapult/gas.js is gone. The Jet exhaust rows (shared/jet-fx.ts, 26 rows) stand in its Dev sheet. Start values: the module defaults with the toy's trim (length 9, nozzle radius 0.66, spread 0.15, soot density 0.25), so the look holds. Checked in the in-app pane: boot, run-up, one launch, no script error. Tom looks. catapult/fx.js (ribbons and post chain) is still a copy of Jet hover's file.
