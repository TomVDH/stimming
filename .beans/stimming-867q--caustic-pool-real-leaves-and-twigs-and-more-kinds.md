---
# stimming-867q
title: 'Caustic pool: real leaves and twigs, and more kinds of debris'
status: in-progress
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-26T23:07:30Z
parent: stimming-nrme
blocked_by:
    - stimming-wl49
    - stimming-zgev
---

Tom: "PBR leaves and twigs -- have more variety of debris". The floaters are flat shapes with one tint today.

- [x] Leaves and twigs with shape, roughness and a wet shine
- [x] Tom's look (2026-12-26: "Looks right")
- [x] More kinds of debris; Tom picks from a list (2026-12-26)
- [x] Blossom petals, in the shared Leaf litter; they replace the flat ones
- [x] Tom's look at the petals (2026-12-26: "Looks right")
- [x] Maple keys, in the shared Leaf litter
- [x] Tom's look at the maple keys (2026-12-26: "Looks right")
- [x] Bark chips; they replace the brown grit
- [x] Tom's look at the bark chips (2026-12-26: "Looks right")
- [x] A dead insect: a bee on its back
- [x] Tom's look at the insect (2026-12-26: "Looks right")
- [x] A pollen film that the ripples push about
- [ ] Tom's look at the pollen

## Result: leaves and twigs (2026-12-26)

- One beech, one willow, one maple leaf and two twigs from `shared/litter.ts` replace the flat ones. The petals and the grit stay the toy's own until Tom picks the next debris.
- They ride on the water, lean with it, and show their curl in a low view. The Dev sheet shows the Leaf litter rows; the values stand in `fx-presets.js`.
- GPU time of the view, laptop, 2016 x 1504, start view at 13:00, median of two runs each: 5.6 and 6.2 ms before, 5.7 and 6.4 ms after.

## Result: pollen (2026-12-26)

- `shared/pollen-fx.ts`, `pollen-tsl.ts` and `pollen.ts`, with the Pollen film card (`shaderbench/?m=pollen`).
- The pool keeps the film in the three free channels of its foam field, so it costs no extra pass. Splashes, waves, rain and Cut push it; it drifts back in about 25 s.
- GPU time: not settled. On a busy computer, 15 to 18 ms with the film and 15 to 16 ms without, six frames a run.
