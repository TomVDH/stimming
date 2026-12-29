---
# stimming-ngzr
title: 'Dépanneur: snow glints and icicles'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-20T08:03:40Z
updated_at: 2026-12-28T23:19:10Z
parent: stimming-sayr
---

Tom, 2026-12-20: "we'd like some faint small crystalline emission of snow glints and crystals off of roof of cars -- some patches on the sidewalk -- edges of building -- could use some realistic distribution of icicles on the building roof edges as well."

Tom also asked for "particle dusting of snow off of roofs of cars and patches on sthe streetside".

- [x] Study icicles on cornices and glints in snow.
- [x] Give each roof edge clusters with gaps, a lip and tapered tips.
- [x] Place glints on undisturbed snow under the scene lights.
- [x] Let gusts lift crystals from car roofs, sidewalks and cornices.
- [x] Add Dev controls for brightness, size, count and spread.
- [x] Run the pure tests and the type check.
- [x] Fix the dark specks: a glint erased the snow's colour and normal for the bounce light.
- [x] Update the toy doc.
- [x] Check all seven views, console and frame cost in the pane.
- [x] Show Tom the before and after pictures.
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom judges.

References for shape only: [Québec City eaves](https://commons.wikimedia.org/wiki/File:Icicles_on_the_eaves_of_a_house_in_Quebec_City.jpg) and [sunlit snow crystals](https://commons.wikimedia.org/wiki/File:Snow_crystals_glittering_in_strong_direct_sunlight_45_-_tight_crop_-_high_contrast.jpg). No assets shipped.

The shared snow look stays a later bean: stimming-bwlb.

Seen live in all seven views on 2026-12-20. Glints now default to brightness 2.2, radius 0.011 m, density 0.8, spread 0.1. Frame cost is not measured.

Tom, 2026-12-22: crystals missing or too faint, even at Brightness 3.
- [x] Bring glints back at street distances with Film on.

2026-12-22: Checked all seven views. Roof with Film shows highlights on the cars, bank edges and pavement. The crystal field has 3,429 sites in one instanced draw. Six-frame Lively samples after cuts varied from 18 to 765 ms per frame, including stalls. A separate on/off timing run timed out. Only the known favicon 404 in the console. NEXT: Tom judges the glints.

## Summary of Changes

Built and live. Closed when Tom signed the toy off on 2026-12-28.
