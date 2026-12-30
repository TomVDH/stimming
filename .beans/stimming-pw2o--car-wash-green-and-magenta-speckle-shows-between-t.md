---
# stimming-pw2o
title: 'Car wash: green and magenta speckle shows between the brush bristles'
status: scrapped
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T12:50:17Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Brushes stop the dark gaps between the white bristle fans hold fine green and magenta noise.

**Change:** Find the source (the foam lace over the brush, or an aliased pattern) and remove the colour noise.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Yes, brush speckle")
- [x] The change, alone: none made
- [x] A look in motion; Tom's verdict: "Keep tint, close bean" (2026-12-25)
- [x] Toy doc updated: no line is made false

2026-12-25: looked again at 60 fps, 1079 x 1018, three crops of the brush gaps under the foam. No green or magenta noise showed. Not looked at 1024 x 768, where it was first seen.

2026-12-25, second look, at 1024 x 768 (device pixel ratio 2), Standard quality: no fine green and magenta noise shows at the mitters or at the start of the brushes. One source of colour found: the soap film's shimmer (`irid` in `carwash/src/post/pane.ts`) tints the thin lace lines pink and yellow-green. Its hue already turns slowly; the comment there says so. No code changed. Not looked at: the brushes in full spin on the glass.

## Reasons for Scrapping

The noise did not show in two looks, one at the size where it was first seen. The colour that stays is the soap film's shimmer on the lace lines, and Tom keeps it.

Correction, 2026-12-25: the crop with pink and yellow-green lace was taken at the Wax stop, not at the Brushes stop; the Dev jump had landed one stop off. The colour in it is the wax foam, a look Tom chose, not the soap film's shimmer.
