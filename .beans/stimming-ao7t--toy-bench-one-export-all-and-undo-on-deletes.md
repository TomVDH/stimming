---
# stimming-ao7t
title: 'Toy bench: one Export all and Undo on deletes'
status: todo
type: feature
priority: normal
created_at: 2026-12-08T19:48:43Z
updated_at: 2026-12-08T19:49:01Z
---

Plan step 6 (docs/plans/toybench.md). One save flow: a single Export all in More, and Undo wherever a row can be deleted.

Tom, 2026-12-08: one YAML bundle, stimmings-inventory.yaml, with a toys: list of the same full records Save toy JSON writes. The Feedback tab's own Export all JSON goes.


Built:
- accesslab/desk.js: the More menu's Export all now writes one stimmings-inventory.yaml bundle (project, date, toys: [...]) using the same full records Save toy JSON writes, fetched from Feedback through a new allRecords() panel hook. It works from any tab, even with Feedback unmounted; an empty desk says 'Nothing saved to export yet' instead of downloading an empty file.
- accesslab/panels/feedback.js: the panel's own Export all JSON button and its icon wiring are gone; allRecords() waits on a pending save, then finishes each started record. Deleting a bug/idea row or an annex song shows a toast with Undo that puts the row back in place.
- accesslab/index.html: the More button reads 'Export all'.

Checked in the pane: empty desk toast; export from Feedback and from the YAML tab (1 toy, 2.8 KB bundle); row delete → Undo restores. Type check 98 projects, 0 errors.
