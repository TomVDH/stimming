---
# stimming-ljyv
title: 'Signal Stim: a design system artifact from the repo'
status: completed
type: task
priority: normal
created_at: 2026-12-18T07:58:17Z
updated_at: 2026-12-18T08:13:53Z
parent: stimming-wr49
---

Tom, 2026-12-17, from the Design System template: "This is for Stimming -- see what we got already -- and let's establish it".

A claude.ai Design System artifact records Signal Stim as it is at `main@aea532e60`. It is private to Tom. It is not the retired site artifact (hard rule 8).
Link: https://claude.ai/artifact/BN2DHnrasLyp7a1texwXyH

- [x] Read `DESIGN.md`, `PRODUCT.md` and the shell CSS in `shared/`
- [x] Tokens: colour, type, spacing, radius, shadow, tracking, opacity
- [x] Fonts (B612, Iosevka Term Slab) with their licences
- [x] Icons and emblems for the S and A tier toys
- [x] A cover and 17 component cards, with markup from the live Galaxy and Star Chart pages
- [x] Check each card in the Browser pane; fix the Segments and Tray card heights

## Summary of Changes

No file in the repo changed. This bean is the only record here.

The artifact holds a copy of the shell CSS (`stim.css`, `signal.css`, `signal-tray.css`, `keycaps.css`, `type.css`, `reading.css`, `nudge.css`). It does not follow the repo. Copy the CSS again after a change to Signal Stim.

Drift found. The artifact README records it. This bean does not fix it:
- `sheet` is 0.98 in the code and 0.97 in `DESIGN.md`.
- The wordmark has 9 letters. `DESIGN.md` lists 8.
- `series.json` has 12 series. `DESIGN.md` lists 11.

Not in the artifact yet: the intro, cursors, handles, the series divider and Hex ring, the Dev sheet, the Signal Dial and the onnozelaer mark.

## Extension, 2026-12-18

Tom: "keep extending this design systen pls".

- [x] Handles card: runs the drawing code of `shared/handles.ts`, Prism's ink and arc span
- [x] Cursors card: the 17 `--cur-*` tokens from `shared/cursors.css`, marked on trial
- [x] SeriesDivider card and a Series asset group with the twelve Hex ring icons
- [x] DevSheet card: Neon Hum's live Dev sheet
- [x] Source reference moved to `origin/main@28ee8b050`: the copied shell CSS matches it
- [x] Reading roles marked as uncommitted work (bean `stimming-0smy`, `shared/reading.css` not in git)

Still not in the artifact: the intro, the Signal Dial, the onnozelaer mark, the dormant series badges, and icons outside the S and A tiers.
