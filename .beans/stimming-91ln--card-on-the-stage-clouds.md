---
# stimming-91ln
title: 'Card on the stage: Clouds'
status: in-progress
type: task
priority: low
tags:
    - lane:claude
    - score:10
    - strand:fx
created_at: 2026-12-08T05:06:23Z
updated_at: 2026-12-10T18:43:06Z
parent: stimming-cqs5
blocked_by:
    - stimming-cr34
---

Scene switch Standard or Own; Own keeps its frame (fxHash). Module bugs for this module get fixed here first. Tom looks.

- [x] Standard scene
- [x] Own unchanged
- [ ] Tom looks

## Build notes (2026-12-10)

The Clouds card has a Scene pick: Standard (default) or Own. Standard renders the stage with the dome hidden, then the card's own cloud march fills only the pixels at the far depth plane — the deck sits over the street, occluded by rooftops, with the full post chain. The camera aims up at 6 m so the sky shows. The stage render is shared with Daytime through drawStage(hour, hideDome, sw, sh, aimY); stage.js returns its dome. All other cards run with uStageOn = 0, so their frames are untouched.

Verified: Standard's fxHash deterministic (220d72c1 twice); Own bit-for-bit the pre-change scene (6e617d5d at 1880x1430, against the stashed old code); Daytime Standard unchanged after the refactor (9a1fd273); fxlab-cards tests 6 of 6; console clean. Awaiting Tom's look in the fxlab ?m=clouds tab.
