---
# stimming-ypcs
title: 'Dépanneur: remove the old stair, shop front, street objects and cars'
status: todo
type: task
priority: low
tags:
    - toy:depanneur
created_at: 2026-12-28T21:47:06Z
updated_at: 2026-12-28T21:47:06Z
---

The Blender parts are the normal look since 2026-12-28 (Tom: "Make it normal"). The old parts stay for some days, so that going back is easy, and they stand in when a file does not load.

- [ ] Tom is happy with the new look after some days
- [ ] Remove the old parts: `street.stairs`, `street.things`, `street.cars`, `shop.shell`, and the code only they use. The plates, the lamp bowls and the lights stay
- [ ] bake/stair/context.ts reads the old scene: keep what the bake needs
- [ ] When a file fails twice, show a clear message
