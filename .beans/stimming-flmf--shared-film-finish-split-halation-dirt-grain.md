---
# stimming-flmf
title: 'Shared: film finish (split, halation, dirt, grain)'
status: in-progress
type: feature
created_at: 2026-12-13T06:45:00Z
updated_at: 2026-12-13T12:00:00Z
---

Tom, 2026-12-12: "Okay let's do it," on the four lifts in the FX catalogue doc (https://claude.ai/artifact/XrSwQZpbq2p7Z7yfozb2TZ). Star Chart's final pass, as Planetarium's src/view/post.ts ports it, moves into the shared Film module.

## Checklist

- [x] FINISH values in shared/film.ts; makeFinish() in shared/film-tsl.ts, the TSL word for word from Planetarium's post.ts
- [x] Planetarium-only parts stay out: its wavelength band runs through the mid hook
- [x] Test: FINISH holds Star Chart's values; the node graph builds with three's TSL in node
- [x] FX lab card Film finish (fxlab/finishbench.js), drawn on WebGPU
- [ ] Tom's look on the card
- [ ] Planetarium adopts in its own chat (its post.ts also copies makeFilm's frame blend)
