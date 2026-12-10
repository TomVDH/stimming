---
# stimming-ndm7
title: 'Toy bench: ? opens a keys sheet'
status: completed
type: task
priority: normal
created_at: 2026-12-08T19:14:13Z
updated_at: 2026-12-08T19:17:47Z
parent: stimming-ls6f
---

Add a ? key handler that opens a keys sheet listing all desk keyboard shortcuts (←/→, /, Alt+J/K, Esc, ?). Part of toybench plan step 7.


Built:
- accesslab/index.html: a .pop.keys popover (Keys head, five rows, the no-key-in-a-field note).
- accesslab/desk.css: .pop.keys styled on the bench kit (slab caps head, keycaps in var(--well), two-column grid so keys and descriptions align, phone-safe width).
- accesslab/desk.js: `?` (e.key '?' or Shift+Slash) toggles the sheet; Esc closes it natively.

Verified in the pane: opens, aligns, Esc closes. Keypress via the automation tool normalises Shift+/ to '/', so the live key path is Tom's to confirm.


## Summary of Changes
- `accesslab/index.html`: a `.pop.keys` popover: a Keys head, five rows (←/→, /, Alt+J/Alt+K, ?, Esc), and a note that no key fires in a text field.
- `accesslab/desk.css`: styled on the bench kit — slab-caps head, keycaps at `--h-key` on `var(--well)`, a two-column grid so keys and descriptions align, width clamped for phones.
- `accesslab/desk.js`: `?` (`e.key === '?'` or Shift+Slash) toggles the sheet; Esc closes it natively.
- Checked in the pane and styled; type check 98 projects, 0 errors. The live `?` keypress is Tom's to confirm (the automation tool normalises Shift+/ to /).
