---
# stimming-9p7d
title: 'Shared Surfaces: far tower windows with rooms, blinds and points of light'
status: completed
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-27T08:19:40Z
updated_at: 2026-12-27T08:24:32Z
parent: stimming-fyt4
---

Tom, 2026-12-27: "we need to apply far better far skyscraper window shaders take a look at tarp wrap sonder etc".

- [x] `towerWall` in `shared/surfaces-outdoor.ts` takes over what Sonder's far towers (`sonder/gpu/far.js`) and horizon city (`farcity.js`) do: rooms that run over some windows, lamp tints, levels, blinds, a lamp spot, a lit slab edge, glass tint per tower, and points of light that keep their brightness far away
- [x] The Shader bench card Surfaces shows it
- [x] East Van's skyline uses it

## Summary of Changes

`towerWall` draws rooms over one to three windows, each with a lamp colour, a level and a blind; office floors with dark zones; a slab edge lit from below; its own glass for each tower; panes that lean a little. Windows under a pixel become points of light with the same mean brightness, in cells that double with distance. The options stay the same. The card shows Relief for the tower wall too.
