---
# stimming-cj73
title: 'Toy: Mirror ball'
status: completed
type: feature
priority: normal
tags:
    - toy:mirrorball
created_at: 2026-12-13T10:24:08Z
updated_at: 2026-12-13T23:09:25Z
---

Idea 329, size S. Light spots wheel round a dark, smoky room.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

## Plan (draft, for Tom)

**Look.** A dark room in haze. One mirror ball hangs at the top. One or two pin spots hit it. Each facet throws a thin beam through the haze, so the beams show as rays, and each ray ends in a small spot on the walls and floor. As the ball turns, the spots sweep round the room. Practical light only: no wall-to-wall neon, bloom on the ball's glints only.

**The time-based idea.** The ball's motor sets the clock. Drag the ball to spin it faster, or let go and it drifts back to a slow, steady turn. Hold to cut the pin spot: the room goes dark and the spots fade. Let go and the spot snaps back on, the beams flash, and the spots sweep again.

**Technique.** Shader stack, raw WebGL2 on `shared/gl.js`. The room is a box seen from one fixed camera. Facets are analytic: one reflected direction per cell on a sphere grid. Rays through the haze are marched as thin cones. Spots on the box walls come from the same directions, so beams and spots always agree.

**Reuse.** Haze light: `shared/smoke.js` (`SMOKE`, `smLight`, `smPhase`), following the Fire smoke rule. Light shaft integration: Sunbeam dust's beam march (`sunbeam/index.html`, BEAM) as the model. Glow and grade: `shared/glow.js`, `shared/grade.js`. Flare on the pin spot: `shared/flare.js` if Tom wants it.

**Budget.** Code only, no assets: well under 1 MB, far under the 2.5 MB line. 30 fps at Standard; the room drifts at 30 fps and sleeps after 60 s. Reduced motion: a slow fixed turn, no flash.

**Risks.**
1. Hundreds of facets give hundreds of beams; a full march per beam is too slow. A screen-space beam sum or a low-res haze buffer may be needed.
2. A real ball has thousands of facets. Too few looks like a toy; too many turns to mush. Tune the count against a photo.
3. The haze must read as smoke, not as fog on the whole frame.
4. The in-app pane's GPU: the first full-cost run lost the context and blocked WebGL.

- [x] Ask Tom the opening questions (Tom, 2026-12-13: yes to the picks: spin and blackout, bare dark box, white light, muted hum)
- [x] Open reference photos (Commons: Disco Ball Club 64 Dresden, flumea, CC BY 2.0: dense soft oval spots in curved rows)
- [ ] MVP source in mirrorball/ (written, builds, type-checks; first run lost the GPU context, cost cut about 10x, not yet seen)
- [x] Build an MVP and show it early (renders in the pane, 2026-12-13)
- [ ] Tom reviews

## Stopped here (2026-12-13)

Tom paused all chats. The shader renders in the pane now; the cause was int literals in a vec3 constructor. Not yet checked: drag, blackout, mobile, reduced motion, idle stop. Look notes: wall dots read soft and faint; the ball is small in frame. Committed locally, not pushed.

## QA (2026-12-13, resumed)

Pane checks pass: drag spins, Space hold cuts the light, release relights; 375x812 and 812x375 render; the loop sleeps about 62 s after input and wakes on input. Reduced motion is checked in code only: no motor, no flash, and the loop now sleeps once the ball stops. The pane cannot emulate the media query.

## Summary of Changes

Tom, 2026-12-13: "remarkably unimpressive ... can this to lab forever and be done with it". The MVP stays in the Lab as it is, with no more work. It renders on D3D11, passed the pane QA, and has two local commits. Open look items are dropped: soft wall dots, a small ball, the faint ball in blackout, the hum.
