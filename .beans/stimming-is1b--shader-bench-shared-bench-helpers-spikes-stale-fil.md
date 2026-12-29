---
# stimming-is1b
title: 'Shader bench: shared bench helpers, spikes, stale files'
status: todo
type: task
created_at: 2026-12-25T02:29:07Z
updated_at: 2026-12-25T02:29:07Z
parent: stimming-sluc
---

Audit 2026-12-24.

- [ ] One pointer-drag helper (8 benches copy it)
- [ ] One seeded random (8 copies)
- [ ] One ACES import (nukebench, raygibench, billowsbench write their own)
- [ ] One clock formatter (cards.js clockOf, operatorcard.js fmt.hour)
- [x] spike-*.html into shaderbench/spikes/ (four have no reference)
- [ ] Stale comment above fluid3d (cards.js 607)
- [x] Remove shared/seascape.js after an import check
- [x] One card list: CARDS in index.html goes

## Check, 2026-12-26

- Done in the code: the spikes folder, no `shared/seascape.js`, no `CARDS` in the page.
- Not done: `drag.js` has 8 users, but 10 bench files still hold a pointer drag of their own; 5 bench files hold an ACES curve of their own; the clock formatter stands twice (`cards.js` clockOf, `operatorcard.js` fmt.hour).
