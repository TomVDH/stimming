---
# stimming-frmi
title: 'Volcano: Krakatoa, the mountain splits open'
status: in-progress
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T11:01:35Z
updated_at: 2026-12-25T11:31:59Z
parent: stimming-xexs
---

Tom, 2026-12-25: 'IS it possible to have a krakatoa mode here -- like insane -- the fucking mountain splits open --'.

An idea to weigh; nothing is built before Tom's yes.

- [x] Tom's yes to a test: 'Yes, test the split' (2026-12-25)
- [x] How far it goes: 'Yes, swallow it' (2026-12-25): the ash cloud takes the village
- [x] A throwaway test: the cone splits in the real picture
- [x] A short design, approved by Tom (2026-12-25)

## First idea, 2026-12-25

No mode and no button: it is where the hands lead. Three long holds in a row, then a fourth to 12 s, and the mountain goes.

What the code gives: the old scar already faces the village, so the cone can open along it. The ground is one mesh from `cone.bin`; a second baked cone (the broken one) can be blended in the vertex shader. `height()` must follow, for bombs, lava and lamps. Hard parts: the inside walls and their light, the falling half (blocks and dust), and a gas box that ends 2 km from the vent. The falling ash cloud is the same work as step 6 of `docs/plans/volcano-hands.md`.

## The test, 2026-12-25

Open `/volcano/?split` on the dev server; a full hold (2.5 s) breaks the mountain, Reset heals it. The code is `volcano/dev/split.js`, which is not published; `main.js`, `plume.js` and `clouds.js` have small hooks that do nothing without the flag (`?split` is not in `docs/query-flags.md`).

Tom, on the first idea: 'wasnt krakatoa more massive? -- like insnae? insnae billows?' So the test has a second, giant gas box: 12 x 14 x 12 km in cells of 190 m, against 3.4 x 5 x 3.4 km. The ash passes the clouds, tears the deck open and spreads over the sky in some 90 s.

Cost of the cloud pass at 756 x 564, lower quartile: 4.7 ms at rest, 5.3 at 18 s, 9.7 at 60 s.

Rough or missing: the front half does not fall, the crack's walls are plain, bombs and lava still know the old ground, no ash cloud runs down, and small blasts look coarse in the giant box. Its fire sheets are one-off code; the real thing needs shared modules.

Tom, 2026-12-25: 'Yes, design it'. Design: docs/plans/volcano-krakatoa.md. Open in it: whether the ash cloud swallows the village.
