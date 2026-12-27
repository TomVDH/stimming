---
# stimming-xfne
title: 'Shader bench: the needs flag is true on cards that run both backends'
status: todo
type: task
created_at: 2026-12-27T07:02:47Z
updated_at: 2026-12-27T07:02:47Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Correct it'. Grade, Lens, Film, Clouds and Fluid 3D say needs WebGL2 in cards.js but run on both. Read what the frame does with the flag before the change; no look changes.

- [ ] Read frame.js: what needs decides
- [ ] Correct the five cards
- [ ] A test rule: needs agrees with the front's backends
