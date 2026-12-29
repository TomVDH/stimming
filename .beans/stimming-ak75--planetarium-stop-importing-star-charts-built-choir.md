---
# stimming-ak75
title: 'Planetarium: stop importing Star Chart''s built choir'
status: in-progress
type: bug
priority: high
tags:
    - toy:planetarium
created_at: 2026-12-13T09:58:37Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-f492
blocked_by:
    - stimming-sva7
---

planetarium/src/sound.ts imports ../../starchart/dist/choir.js and its types from starchart/src/choir.ts. A toy never imports from another toy. Planetarium's sound then breaks when Star Chart's build changes.

- [x] Switch to shared/space-sound.ts once it lands
- [x] Toy doc: Sound row says yes (it says No today)
- [ ] Check ?gl and ?gpu; console clean

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
