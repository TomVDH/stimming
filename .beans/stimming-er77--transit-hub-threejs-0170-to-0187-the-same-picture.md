---
# stimming-er77
title: 'Transit hub: three.js 0.170 to 0.187, the same picture'
status: in-progress
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T22:18:18Z
updated_at: 2026-12-28T23:00:45Z
parent: stimming-wvxe
---

Step 2 of `stimming-wvxe`. Tom, 2026-12-28: "The whole toy". All the places of Transit hub load one importmap, so they move together, still on WebGLRenderer.

- [x] Stills of each place on 0.170, by day and at night. Classic in rain too
- [x] The importmap block of `docs/standards/code.md` in `transit/index.html`
- [x] The shared kit runs on 0.170 and on 0.187, because other pages still load 0.170
- [x] Stills on 0.187 against those on 0.170
- [x] No console error and no warning of three.js
- [ ] Tom's look

## What broke, and the fix

- Three.js changed one line of `MeshNormalMaterial`. The small pictures replace that line by its text, so the contact shade and the reflections went out without an error. `writes()` in `shared/vehicles/pass.ts` knows both lines, and throws when neither is there.
- The metal paint of `car.ts` sets the colours of the material by name. Those names changed.
- Bevelled car sides need `capped()`, as on WebGPU.
- `RoomEnvironment` stands 3.5 m lower in 0.187. `plainRoom()` puts it back, so the highlights on paint stay in place.

## Result

One bundle, two versions, the same clock and the same chance, 1200 x 800:

| Place | Mean difference of 255 |
|---|---|
| Cmml-Bdwy | 1.5 to 2.4 |
| Brussels | 1.4 to 2.5 |
| Mechelen | 1.1 to 2.3 |
| Waterfront | 0.3 to 0.8 |
| The Drive | 0.6 to 1.1 |
| Antwerp | 0.3 to 1.4 |
| Cologne | 0.4 to 1.2 |
| Rotterdam | 0.8 to 2.0 |
| Montréal | 0.4 to 1.6 |

At most 0.4 % of the pixels differ by more than 24. The picture is about 1 % darker. The streets of Classic match too, but its people walked other ways in the two runs, so it has no number.
Shadow edges from the shadow map have a finer grain at Medium and Low.
Not measured: the frame time, and a phone.
