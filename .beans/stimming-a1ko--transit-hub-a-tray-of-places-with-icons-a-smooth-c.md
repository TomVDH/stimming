---
# stimming-a1ko
title: 'Transit hub: a tray of places with icons, a smooth change, and one clean bar'
status: in-progress
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T01:15:49Z
updated_at: 2026-12-28T02:36:36Z
parent: stimming-vjj3
---

Step 1. Tom, 2026-12-27: "smoothly select between the worlds, and they graceful load in -- we want icons for all of them in an object tray -- clean up settings menu".

- [x] `tray.ts`: the shared ribbon tray in the bar, key P, one tile for each place
- [x] `icons.ts`: one bold icon each, with a small move under the pointer
- [x] The change: the picture and the bar fade out, a card with the icon and a load line stands over the reload, the new picture fades in. No intro on a change
- [x] The bundles load ahead when the tray opens; a lost connection gets two more tries
- [x] `bar.ts`: one bar for all places. Settings in groups: Scene, Picture, Site. The Place row is gone
- [ ] Tom's look

- 2026-12-27: Tom named Commercial–Broadway "Cmml-Bdwy" in the tray. Its id stays `vancouver`.
