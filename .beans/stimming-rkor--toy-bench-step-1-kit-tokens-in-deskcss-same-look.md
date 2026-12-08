---
# stimming-rkor
title: 'Toy bench step 1: kit tokens in desk.css, same look'
status: completed
type: task
priority: normal
created_at: 2026-12-06T05:34:26Z
updated_at: 2026-12-06T05:35:24Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 1. Tom, 2026-12-05: "Yes, start step 1".

- [x] Add spacing, type, height and radius scales to accesslab/desk.css
- [x] Use the tokens in desk.css where the value is the same; no visual change
- [x] Computed styles on the desk and fxlab match before and after
- [x] Commit

## Summary of Changes

desk.css now holds the bench kit tokens: type sizes, control heights, spacing steps and radii by role, plus --surface, --well and the three tracking tokens. Its own rules read the tokens. The colours stay copies of shared/stim.css: loading stim.css would bring the shell's rules (no text selection, body padding). Checked in the pane: computed font, spacing, height, radius and colour match before and after on every header, facts, pop-over, toast and YAML element of the desk (587) and on every element of fxlab (144). Spacing steps are defined, not yet used.
