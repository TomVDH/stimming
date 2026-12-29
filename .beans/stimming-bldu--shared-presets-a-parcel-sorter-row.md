---
# stimming-bldu
title: 'Shared presets: a Parcel sorter row'
status: completed
type: task
priority: normal
created_at: 2026-12-24T06:12:55Z
updated_at: 2026-12-24T06:15:54Z
parent: stimming-e74b
---

Tom, 2026-12-23: 'Add the row' (asked: a Parcel sorter row in the shared presets file, with the glow values moved there).

- [x] `FX_PRESETS.sorter` in shared/fx-presets.js: post3 (the lamp glow) and an empty film entry
- [x] sorter/src/hub/glow.ts reads the row and keeps no numbers of its own
- [x] The picture is the same as before
- [x] Docs: docs/toys/sorter.md, the Film line in shared/AGENTS.md

## Summary of Changes

- `FX_PRESETS.sorter`: `post3` has strength 0.25, radius 0.2, threshold 0 and lens dirt 0; `film` is empty, so Film runs at its defaults.
- `glow.ts` starts from the module defaults and lays the row over them. The bloom shader gets the same five numbers as before.
- Parcel sorter now shows in the toy lists of the Three post, Film and Smoke cards.
- `smoke` in the row: the landing dust's ambient 0.12, powder 0.3 and g 0.2 (Tom, 2026-12-23: 'Do both'). `dust.ts` reads them; the merged look is equal to the old one.
