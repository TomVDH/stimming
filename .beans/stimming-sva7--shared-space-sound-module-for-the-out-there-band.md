---
# stimming-sva7
title: 'Shared: space-sound module for the Out there band'
status: in-progress
type: task
priority: high
created_at: 2026-12-13T09:58:38Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-f492
---

Star Chart's choir and space rumble move to shared/space-sound.ts. Planetarium imports Star Chart's build; Deep Field keeps its own copy (deepfield/src/sound.ts).

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [x] Tom's yes (2026-12-23, for the choir's move only)
- [x] shared/space-sound.ts from starchart/src/choir.ts and the rumble, no logic change
- [x] Adoption: Star Chart, Planetarium (`stimming-ak75`), Deep Field
- [ ] Gas giant dive still imports Star Chart's build for `renderBed` (`gasgiant/src/sound.ts`); it is in active work, and Star Chart re-exports the engine until it moves
- [ ] Tom's ear: Star Chart, Planetarium and Deep Field with sound on

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.

2026-12-23: Star Chart's presets and measured levels stay in `starchart/src/choir.ts`. Offline renders of the rumble, the far hum and six voices with taps match main within 1e-6, the same as two runs of main.
