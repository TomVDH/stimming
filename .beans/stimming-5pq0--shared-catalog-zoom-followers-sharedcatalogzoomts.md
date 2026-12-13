---
# stimming-5pq0
title: 'Shared: catalog zoom followers (shared/catalog/zoom.ts)'
status: todo
type: task
priority: normal
created_at: 2026-12-13T09:58:38Z
updated_at: 2026-12-13T09:58:38Z
parent: stimming-f492
---

Star Chart's critically damped followers, glide, magnets and sticky stops are copied into planetarium/src/view/zoom.ts and deepfield/src/view/zoom.ts (follow, glide, clamp, ease repeat). Stops and frames stay per toy as options.

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [ ] Tom's yes
- [ ] shared/catalog/zoom.ts with tests from tests/*-zoom.test.mjs
- [ ] Adoption: Planetarium, Deep Field, Star Chart

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
