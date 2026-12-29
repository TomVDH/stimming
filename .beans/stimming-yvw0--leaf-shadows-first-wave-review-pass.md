---
# stimming-yvw0
title: 'Leaf shadows: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:leafshadows
created_at: 2026-12-13T23:55:27Z
updated_at: 2026-12-14T20:11:34Z
parent: stimming-e74b
---

Tom's first-wave asks for Leaf shadows (stimming-e74b, 2026-12-13).

Exists today: 16 casters in src/casters.ts; Breeze slider; Gust; wind rustle sound (muted by default); asleep after 60 s.
Tree, leaves and wind live in shared/gobo.js (also used by fxlab/bench.js): leaf remodel needs its own shared bean and Tom's yes.

## Checklist
- [x] Slow TV: 10-minute timeout instead of 60 s
- [x] Sound tapers to a low volume unless the scene is touched
- [x] Hold: the wind follows the cursor, most visible in the blurriest gobo layer
- [x] Shared time of day (shared/daytime.js) drives the sun
- [ ] Remodel branches and leaves; kinds oak, maple, birch, palm frond, fern, blossom twig (shared/gobo.js: own bean, ask Tom)
- [x] Scenes: bedroom wall morning, cafe table noon, studio dusk, street lamp at night (East Van pole, sways in wind)
- [ ] Doc docs/toys/leafshadows.md follows each change
