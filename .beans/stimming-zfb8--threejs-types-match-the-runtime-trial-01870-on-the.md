---
# stimming-zfb8
title: three.js types match the runtime; trial 0.187.0 on the TSL toys
status: todo
type: chore
priority: normal
created_at: 2026-12-13T09:58:41Z
updated_at: 2026-12-13T09:58:41Z
---

package.json pins three and @types/three at 0.170.0; the Compute toys run 0.186.1. 66 files in Planetarium and Deep Field carry @ts-nocheck, so npm run check checks nothing there. three 0.187.0 is out (30 October 2026).

A version change is a standard change: Tom's words first (hard rule 7 and 9).

- [ ] Tom's yes
- [ ] Dev types for the Compute tier at the runtime version
- [ ] Remove @ts-nocheck file by file; fix what tsc finds
- [ ] Separate trial: 0.187.0 on Planetarium and Deep Field, both backends

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
