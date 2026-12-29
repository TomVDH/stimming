---
# stimming-1x27
title: 'Planetarium: load the picked world''s maps first'
status: todo
type: task
priority: high
tags:
    - toy:planetarium
created_at: 2026-12-13T09:58:40Z
updated_at: 2026-12-14T20:12:06Z
parent: stimming-f492
blocked_by:
    - stimming-b3lv
---


All 29 maps (13.7 MB) load at boot; the toy doc names about 720 MB GPU memory with mipmaps. First frame took 18 s in a hidden pane.

- [ ] Adopt shared/catalog/load.ts
- [ ] The picked world's maps before the first frame; the rest in idle time
- [ ] Measure first frame and memory before and after

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
