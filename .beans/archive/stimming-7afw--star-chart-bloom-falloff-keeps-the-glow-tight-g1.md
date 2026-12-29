---
# stimming-7afw
title: 'Star Chart: bloom falloff keeps the glow tight (G1)'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:00:04Z
updated_at: 2026-12-14T20:07:06Z
parent: stimming-e35i
---


Item G1 of stimming-sl8z. The bloom chain adds every level at full weight, so the wide levels carry most of the light: a broad fog. Use the opt-in falloff of bloomChain (898ca8c3, stimming-dkhz) in starchart/render.js. Tom (2026-12-06): "the glow is fierce and the bloom etc is a little too unrefined". No knee here (G3).

## Checklist

- [x] Pass a falloff to bloom.render; one Dev row, Bloom falloff
- [x] Look: Sun long lens, full view, far out; Betelgeuse up close
- [x] Tom judges live (Tom, 2026-12-06: "Yes, commit G1")
- [x] Commit; doc line

## Summary of Changes

- `starchart/render.js`: `bloom.render` takes `falloff: v.bloomFall ?? 0.4`. Tight levels weigh more; wide levels fade; total light holds.
- `starchart/main.js`: Dev row Bloom falloff (`fxBloomFall`, 0 to 1, default 0.4) feeds `f.bloomFall`.
- `docs/toys/starchart.md`: the Post row list names Bloom falloff.
- Seen: far out, the wide fog disc round the Sun goes; Betelgeuse up close keeps a close glow on hot cells with more contrast. No mix change.
