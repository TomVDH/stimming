---
# stimming-bynk
title: 'Shared tray: tile hover flashes, then settles to a border; never inverts the preview'
status: completed
type: task
created_at: 2026-12-08T06:31:15Z
updated_at: 2026-12-08T06:31:15Z
---

Tom, 2026-12-07: "ensure that for the shared object tray -- the object icon displayed does not negative colour when the highlight is active on it -- we also will flash the highlight and instead have a selection border after -- vs making them stay full white forever".

The tile hover was a difference-blended white box held while the pointer rests: colour drawings (Star Chart, Deep Field) turned negative. Now the white flash opens from the centre in three film frames, holds two, and lets go to a hairline border; it sits behind the preview and the name, with no blend.

Files: shared/signal-tray.css, DESIGN.md, docs/plans/bar-v3.md. Shared change: worktree and PR.

- [x] Tile hover: flash behind the content, then a hairline border; the name in dark ink for the flash beat
- [x] Reduced motion: the border at once, no flash
- [x] DESIGN.md and bar-v3.md: the tile hover rows
- [ ] PR

Merged (Tom, 2026-12-08: "merge all so that we got all of what we done here online on gh -- go go"): PR #136.
