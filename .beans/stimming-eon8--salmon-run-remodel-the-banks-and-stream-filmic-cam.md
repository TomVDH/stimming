---
# stimming-eon8
title: 'Salmon run: remodel the banks and stream, filmic camera, plant models'
status: todo
type: task
priority: normal
tags:
    - toy:salmonrun
created_at: 2026-11-29T23:15:22Z
updated_at: 2026-12-14T20:07:40Z
parent: stimming-re1y
---


Tom, 2026-11-29: "I want a better remodel of the scene side of the stream and the stream itself -- camera needs a bit more filmic -- can we pull in plant models? perhaps best done on my other computer."

State on main: the toy is one still view of the lower step log's weir (bean stimming-3ueq). Dev is always on. Read docs/toys/salmonrun.md first: it holds the view (CAM in src/setup.ts), the flow solve, the pour sheet (src/water/pour.ts), the light (src/view/light.ts) and the fish.

Rules that bind this work:
- One visual change at a time; Tom judges each live, in motion. No bundled rebuilds.
- Any asset download needs Tom's yes first: name the file, source, licence and size. CC0 sources only (Poly Haven, ambientCG and the like); credit in CREDITS.md.
- GLTFLoader comes from three/addons at the pinned three version; no new library without Tom's yes.
- Size budget: S-tier piece, up to 7.5 to 10 MB in all (AGENTS.md rule 12).
- No Playwright, no Chrome: check in the in-app pane on Tom's dev server.

Order, each its own change:
- [ ] Filmic camera: lens and framing first (longer lens, lower eye), then depth of field, then grade (contrast curve, slight bloom on the pour's white). One at a time.
- [ ] Stream remodel: the bed and water near the weir: plunge pool shape, riffle stones, the water's reflection of the real banks (it mirrors a made-up sky now).
- [ ] Bank remodel: the near and far bank in frame: wet stone, moss, roots, a cut bank; ground detail at the waterline.
- [ ] Plant models: propose a short list (sword fern, skunk cabbage, salal, moss clumps) with sources and sizes; download only after Tom's yes; place them on the banks in frame.
