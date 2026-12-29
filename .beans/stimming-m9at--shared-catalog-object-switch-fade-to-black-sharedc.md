---
# stimming-m9at
title: 'Shared: catalog object switch, fade to black (shared/catalog/switch.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T09:58:39Z
updated_at: 2026-12-27T21:35:59Z
parent: stimming-f492
---

Planetarium fades to black on a pick (0.4 s down, 1.1 s up, reversible mid-dip, instant under reduced motion). Deep Field cuts hard (from reading main.ts).

Hard rule 3: a shared/ change needs Tom's yes before the edit. A port changes no logic; each toy adopts in its own bean.

- [x] Tom's yes: 2026-12-27, 'Yes, build it'
- [x] shared/catalog/switch.ts from Planetarium's switch; the swap waits for the fade's own end, with a late limit; tests/catalog-switch.test.mjs, 7 tests
- [x] Adoption: Deep Field (tray pick and the [ ] keys)
- [ ] Tom's look at the fade's timing in Deep Field: the pane was hidden at 2 frames a second, so no timing was judged
- [ ] Adoption: Planetarium, then Star Chart, each on Tom's word

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
