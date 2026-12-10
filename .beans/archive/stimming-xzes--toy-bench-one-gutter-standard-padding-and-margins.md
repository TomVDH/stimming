---
# stimming-xzes
title: 'Toy bench: one gutter, standard padding and margins'
status: completed
type: feature
priority: normal
created_at: 2026-12-08T19:22:49Z
updated_at: 2026-12-08T19:29:59Z
---

Tom, 2026-12-08: 'we need proper gutter and padding and standard margins throughout for the ui in the bench' — with a crop of the Feedback stage bar where the selected DESKTOP word's white box is clipped and its text jammed at the left edge.

One desk gutter token (--gutter) for body, popovers and aligned rows; spacing snapped to the 4/8 scale; scroll rows that pull their first word left by 11px get matching padding so the flash box never clips.


Built:
- accesslab/desk.css: --gutter (clamp(16px, 2.5vw, 48px)) names the page gutter; body, popovers and the picker read it. Main gap 16px, facts 8/24, header 0/24, popovers pad 16 and sit 8px under the header (--top-h). Strip, toast and YAML on the scale. Scroll rows that pull the first word left 11px now pad the same amount, so the flash box is never clipped.
- accesslab/panels/feedback.js: the invHead first word keeps its 11px box; review dock, split layout, sticky offsets and field grids snapped to the 4/8 scale (14/28/22/18/10/6 -> 16/32/24/16/12/8).
- accesslab/panels/icons.js and intro.js: same scale pass on the panel layouts.

Checked in the pane: DESKTOP box shows its left padding, box edge on the gutter, popovers 8px under the header, no horizontal overflow. Type check 98 projects, 0 errors.


## Summary of Changes
- One --gutter (clamp(16px, 2.5vw, 48px)) for body, popovers and aligned rows; popovers pad 16 and sit 8px under the sticky header.
- Main gap 16; facts 8/24; header 0/24; strip, toast and YAML on the 4/8 scale.
- The Feedback stage bar's first word keeps its 11px flash box inside the scroll row, fixing the clipped DESKTOP box Tom flagged.
- Feedback, Icons and Intro panel grids snapped to the scale (14/28/22/18/10/6 -> 16/32/24/16/12/8); optical 11px word padding kept.
- Checked in the pane at wide and a 360px-wide desk; no horizontal overflow; type check 98 projects, 0 errors. Committed e60eed188.
