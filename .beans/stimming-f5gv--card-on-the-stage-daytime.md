---
# stimming-f5gv
title: 'Card on the stage: Daytime'
status: scrapped
type: task
priority: normal
tags:
    - lane:claude
    - score:12
    - strand:fx
created_at: 2026-12-08T05:06:22Z
updated_at: 2026-12-19T11:46:14Z
parent: stimming-cqs5
blocked_by:
    - stimming-cr34
---


Scene switch Standard or Own; Own keeps its frame (fxHash). Module bugs for this module get fixed here first. Tom looks.

- [x] Standard scene
- [x] Own unchanged
- [ ] Tom looks

## Build notes (2026-12-10)

The Daytime card has a Scene pick: Standard (default) or Own. Standard renders stage.js with three 0.170 on the bench's own GL context into a half-float target; the existing raw post chain (bloom, grade, output) reads its colour. Sky, Haze, Clouds and Cover hide in Standard. stage.js gained setHour(hour): sun, ambient, street lamp and its bulb, window glow, neon, the dome palette, fog and the environment all follow dayAt() live, with no rebuild.

Verified: the spike page still passes 7 of 7; Standard's fxHash is deterministic (9a1fd273 twice) and responds to the hour (noon 1b641242); Own is bit-for-bit the pre-change scene (c88215ef at 1880x1430, checked against the stashed old code at the same viewport); console clean. Awaiting Tom's look in the fxlab ?m=daytime tab.

## Reasons for Scrapping

The Standard scene was built, but Tom's look never came and the stage is now the dockyard. The look on the dockyard is in stimming-eop7. Tom, 2026-12-19: the FX lab strand resumes as docs/plans/fx-front.md, bean stimming-fyw3.
