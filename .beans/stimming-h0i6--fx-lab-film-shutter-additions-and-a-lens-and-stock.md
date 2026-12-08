---
# stimming-h0i6
title: 'FX lab: the Camera card (Film shutter, lens, film and sensor in one)'
status: todo
type: feature
priority: normal
tags:
    - strand:fx
created_at: 2026-12-08T06:40:29Z
updated_at: 2026-12-08T07:32:05Z
parent: stimming-vmj5
---

Tom, 2026-12-07: "what other possible settings coudl we get here that three js can do -- we'll call this one film shutter"; then "Do it" (next week). Parts checked in three 0.186.1's examples/jsm/tsl/display.

Film shutter stays about time; lens and film stock get their own WebGPU card. Each part is a three.js TSL node, so several are three vs ours pairs (stimming-lbzd).


## 2026-12-08

Tom, 2026-12-08: "why not merge? can't we have a toggle between digital / analog -- optics are the same for either no??"; then "do it". Film shutter and the Lens and stock card become one Camera card. Looks (bleach bypass, sepia, LUTs) go to the Grade card.
