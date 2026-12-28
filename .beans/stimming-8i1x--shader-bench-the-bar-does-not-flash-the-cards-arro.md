---
# stimming-8i1x
title: 'Shader bench: the bar does not flash the card''s arrows and tabs while the home loads'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T03:12:15Z
updated_at: 2026-12-28T03:16:33Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Load flash in the bar'. While the home loads, the bar shows the card's arrows and tabs, and the page shows the empty picture and panel, until the page's script picks the view.

- [x] The arrows and tabs start hidden; the page takes the home layout before its script runs
- [x] Check in the pane: home and a card
- [x] Tests, commit, push

## Summary of Changes

shaderbench/index.html: the two step buttons and the tabs start hidden; bar() shows them for a card. A small script after the body tag gives the page the home layout when the address names no card and the stored view is not All checks.
Pane: before the page's script runs, the home has the home layout and no arrows or tabs; ?m=film shows them when the card opens. Tests: 2842 pass, 1 fail (docs/query-flags.md, known).
