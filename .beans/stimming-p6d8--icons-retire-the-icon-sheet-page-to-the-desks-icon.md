---
# stimming-p6d8
title: 'Icons: retire the icon sheet page to the desk''s Icon tab'
status: completed
type: task
created_at: 2026-12-13T07:31:43Z
updated_at: 2026-12-13T07:31:43Z
parent: stimming-0cau
---

Tom: retire the full sheet, it is old (2026-12-12).

- [x] Drop the Full sheet link (Icon tab) and Icon sheet (More)
- [x] sheet.html redirects to the desk's Icon tab; GALLERY stays as data
- [x] Docs: AGENTS.md, icons/AGENTS.md

## Summary of Changes

- The sheet page redirects to `accesslab/?tab=icons`. Its GALLERY stays: the Icon tab and tools/iconarchive.mjs fetch it as text.
- The bench has no link to the sheet. The icons guide points to the Icon tab.
