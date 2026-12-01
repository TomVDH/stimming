---
# stimming-ixuc
title: 'Menu: prove strict TypeScript on three complex icons'
status: in-progress
type: feature
created_at: 2026-12-01T19:31:30Z
updated_at: 2026-12-01T19:31:30Z
---

Port Domino, Glass and Fruit, the three highest executable AST-node counts after excluding Rupert at Tom’s feedback, without visual or behaviour changes. Stop after this proof. No code review requested.


- [x] Inventory complexity and choose the proof icons.
- [x] Port the three icons and shared kit/mount helpers to strict TypeScript.
- [x] Build and all 19 typecheck projects pass. Deterministic SVG/animation traces match the originals.
- [ ] Frame check in the in-app pane.

## Summary of Changes
Five modules use strict TypeScript and retain their JavaScript runtime URLs. No other icon or toy implementation changes. Domino uses separate loose-piece and completed-piece types; projection and physics formulas stay the same. Glass types shard geometry and motion. Fruit types fruit definitions and GSAP targets. The shared kit and mount helper have SVG, pointer and lifecycle contracts. No explicit any. DOM assertions identify generated markup and its data attributes; pointer-event casts stay at the DOM boundary.

The menu config previously inherited the root exclusion for all icons. Its local exclusion override brings the proof into the strict check. New API fixtures check SVG roots, points, gradients and pointer coordinates. Generated JavaScript stays ignored.

Validation: build and 19 TypeScript projects pass. One-off deterministic original-versus-port traces match 138 Domino, 9,628 Glass and 78 Fruit operations across enter, move, leave and settling. This uses DOM/GSAP doubles, not a rendered browser; Fruit timeline playback still needs Tom's look. No browser or code review launched.

NEXT: Tom checks Domino, Glass and Fruit in the worktree preview. Stop at three icons.
