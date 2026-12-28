---
# stimming-z3fv
title: 'Dev sheet tree, step 1: the tree maker and its test'
status: completed
type: task
priority: normal
created_at: 2026-12-28T21:58:39Z
updated_at: 2026-12-28T22:07:26Z
parent: stimming-xynf
---

Tom, 2026-12-28: 'Build step 1'. Plan: docs/plans/dev-sheet-tree.md. No change in look.

- [x] shared/devtree.ts: devTree(rows) gives the tree from a flat list
- [x] tests/devtree.test.mjs
- [x] The tree of three real toys, printed

## Summary of Changes

shared/devtree.ts: devTree(rows) sorts a toy's flat Dev rows into Scene, systems, modules, sections and More effects. Nothing calls it yet.
A pass in a system's order list counts as its module, so Glow and Bokeh stand under Picture chain.
tests/devtree.test.mjs: 9 tests. Printed trees: Albedo 12 lines to 2, Pool 14 to 3, Window seat 8 to 3.
The built files of the five system sources are now ignored and left out of the root type check; the root check passes.
