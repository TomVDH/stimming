---
# stimming-t6a3
title: 'Shared gobo: leaf kinds and a branch remodel'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-13T23:59:49Z
updated_at: 2026-12-14T02:09:57Z
parent: stimming-e74b
blocking:
    - stimming-yvw0
---

Tom's yes, 2026-12-13 (Leaf shadows chat). shared/gobo.js grows the tree and draws the leaf and stick shapes for Leaf shadows and fxlab/bench.js.

Goal: more realistic branches and leaves, and leaf kinds: oak, maple, birch, palm frond, fern, blossom twig.
Rule: the kind is opt-in; the default stays the current look, so fxlab/bench.js does not change.

## Checklist
- [x] Leaf shape per kind in the leaf pass (oak, maple, birch, palm frond, fern, blossom twig)
- [x] Branch and twig growth per kind (angles, rosettes, compound fronds)
- [ ] Leaf shadows picks a kind (one per load, ?kind=)
- [x] shared/AGENTS.md and docs/toys/leafshadows.md follow

## Progress
- Oak, maple, birch shapes and LEAF_KINDS in shared/gobo.js; kinds 0 and 1 unchanged. Leaf shadows takes ?kind=.

- Fix: outside the blade the edge strip drew a line past every leaf tip (old leaf too, so FX lab's gobo changes). Oak lobes alternate side to side.

- Near sprig rebuilt as a real twig: curved, tapered, nodes with kinks, buds, stalked leaves, three side twigs. Flat-ended stick pieces (kind 1.2) stop dark beads at the joints.

- Maple twig: opposite pairs, long visible stalks, stout twig, broad toothed lobes (Norway maple). LEAF_KINDS gains pair, stalk, node, thick.

Sway (Tom, 2026-12-13: yes): render({ lean }) moves each layer by its distance times lean. Leaf shadows' night lamp uses it.
