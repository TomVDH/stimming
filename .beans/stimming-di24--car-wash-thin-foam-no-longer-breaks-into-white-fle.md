---
# stimming-di24
title: 'Car wash: thin foam no longer breaks into white flecks'
status: in-progress
type: bug
tags:
    - visible
created_at: 2026-12-24T19:39:50Z
updated_at: 2026-12-24T19:39:50Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect. The brushes were next; the worst thing on the glass there was this.

**Saw:** At 60 fps, from the cloth strips to the rinse, thin foam covered the glass in hard white flecks and dashes. After the brushes the whole pane was confetti.

**Cause:** The clear bubbles in `PANE_FS` (`carwash/src/post/pane.ts`). Each bubble drew at 0.9 cover wherever the froth was thin, also on a bare film, and kept most of the foam's white.

**Change:** A bubble needs froth round it: its strength follows the froth depth (0.1 to 0.3). Thin foam now shows only its lace.

Two trials did not help and are not in: a faster brush scrub in the sim, and an even film for thin foam.

- [x] Tom picks it
- [x] The change, alone
- [ ] A look in motion; Tom's verdict
- [x] Toy doc: no line changes
