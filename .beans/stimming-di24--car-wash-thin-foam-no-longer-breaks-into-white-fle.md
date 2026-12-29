---
# stimming-di24
title: 'Car wash: thin foam no longer breaks into white flecks'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T19:39:50Z
updated_at: 2026-12-24T20:16:20Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect. The brushes were next; the worst thing on the glass there was this.

**Saw:** At 60 fps, from the cloth strips to the rinse, thin foam covered the glass in hard white flecks and dashes. After the brushes the whole pane was confetti.

**Cause:** The clear bubbles in `PANE_FS` (`carwash/src/post/pane.ts`). Each bubble drew at 0.9 cover wherever the froth was thin, also on a bare film, and kept most of the foam's white.

**Change:** A bubble needs froth round it: its strength follows the froth depth (0.1 to 0.3). Thin foam now shows only its lace.

Two trials did not help and are not in: a faster brush scrub in the sim, and an even film for thin foam.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

Bubbles in `PANE_FS` follow the froth depth. Tom kept it on 2026-12-24.
