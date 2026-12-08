---
# stimming-g1jb
title: 'Shell: align mobile entry notice and pre-play access gate to Signal house style'
status: scrapped
type: task
priority: normal
created_at: 2026-12-05T19:13:03Z
updated_at: 2026-12-05T19:58:33Z
---

Bring shared/mobile.* and the pre-play accessibility gate (shared/intro.*, shared/access.js, accesslab/panels/intro.js) into Stimmings' Signal / flash-box house style per DESIGN.md.

- [x] Redesign mobile entry notice (remove wireframe doodle and full-width SaaS button; use Signal kicker, hairline, B612 heading, and uppercase Slab flash-box CTA)
- [x] Redesign pre-play accessibility gate (opaque --bg ground, remove boxed cards and alien amber colours, replace native checkbox with Signal aria-pressed toggle, add Tab focus trap and Escape -> Calm)
- [x] Sync accesslab/panels/intro.js gate preview styles to match the live shell gate
- [x] Run npm run build, npm run check, and node --test tests/*.test.mjs (with new coverage for mobile notice and gate overlay)
- [x] Visually inspect screenshots of both overlays at desktop and phone viewports



## Reasons for Scrapping

Tom judged the redesign off-style on live review (2026-12-05); the existing pre-play access gate was closer to the house look. Reverted all 6 edited files back to HEAD and rebuilt. Next step: build a Signal Stim style kitchen sink in accesslab/ so future shell overlays are judged beside every real Signal Stim component.
