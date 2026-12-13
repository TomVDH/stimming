---
# stimming-sva7
title: 'Shared: space-sound module for the Out there band'
status: todo
type: task
priority: high
created_at: 2026-12-13T09:58:38Z
updated_at: 2026-12-13T09:58:38Z
parent: stimming-f492
---

Star Chart's choir and space rumble move to shared/space-sound.ts. Planetarium imports Star Chart's build; Deep Field keeps its own copy (deepfield/src/sound.ts).

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [ ] Tom's yes
- [ ] shared/space-sound.ts from starchart/src/choir.ts and the rumble, no logic change
- [ ] Adoption beans: Star Chart, Planetarium (fixes the cross-toy import), Deep Field

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
