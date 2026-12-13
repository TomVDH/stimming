---
# stimming-b3lv
title: 'Shared: graceful loading for big apps (shared/catalog/load.ts)'
status: todo
type: feature
priority: high
created_at: 2026-12-13T09:58:39Z
updated_at: 2026-12-13T09:58:39Z
parent: stimming-f492
---

Seen: Planetarium fetches all 29 maps (13.7 MB) before its first frame; Deep Field on ?gl drew its first frame at 31 s while the intro left at its 15 s cap onto a black stage.

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [ ] Tom's yes
- [ ] The intro holds until the first real frame; past 8 s the load line names the step; past 30 s it offers WebGL2 or a still
- [ ] Two asset tiers: the picked object before the first frame, the rest in later() idle time, tray neighbours first
- [ ] A slow asset never blocks the frame (grey object and a small mark)
- [ ] Budget per toy in toys.json; a test checks the boot set
- [ ] Fits docs/plans/loading.md; update it

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
