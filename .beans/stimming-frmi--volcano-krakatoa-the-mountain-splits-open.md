---
# stimming-frmi
title: 'Volcano: Krakatoa, the mountain splits open'
status: draft
type: task
priority: normal
created_at: 2026-12-25T11:01:35Z
updated_at: 2026-12-25T11:01:44Z
parent: stimming-xexs
---

Tom, 2026-12-25: 'IS it possible to have a krakatoa mode here -- like insane -- the fucking mountain splits open --'.

An idea to weigh; nothing is built before Tom's yes.

- [ ] Tom's yes, and how far it goes
- [ ] A throwaway test: the cone splits in the real picture
- [ ] A short design, approved by Tom

## First idea, 2026-12-25

No mode and no button: it is where the hands lead. Three long holds in a row, then a fourth to 12 s, and the mountain goes.

What the code gives: the old scar already faces the village, so the cone can open along it. The ground is one mesh from `cone.bin`; a second baked cone (the broken one) can be blended in the vertex shader. `height()` must follow, for bombs, lava and lamps. Hard parts: the inside walls and their light, the falling half (blocks and dust), and a gas box that ends 2 km from the vent. The falling ash cloud is the same work as step 6 of `docs/plans/volcano-hands.md`.
