---
# stimming-bhfd
title: 'Toy bench: Save falls back on a plain server; Font Forge sandbox error'
status: completed
type: bug
priority: normal
created_at: 2026-12-06T21:31:03Z
updated_at: 2026-12-06T21:31:43Z
parent: stimming-ls6f
---

Tom, 2026-12-06: "I am more interested now in ensuring we hav a fucking functional total toy bench / lab", then "Yes, fix both".

- [ ] Feedback Save: a server that refuses the PUT (501, 405) falls back to the file picker or a download, as 404 does
- [ ] Font Forge sandbox (accesslab/type-sandbox.html): mountAnnexPost is not defined
- [ ] Pane check
- [x] Commit

## Summary of Changes

- feedback.js save(): 404, 405 and 501 fall through to the file picker, then a download. Before, the Python server's 501 stopped Save with "Save failed", so no record reached docs/inventory.
- type-sandbox.html: removed the leftover mountAnnexPost() call; 68792795 deleted the function.
- Checked in the pane: Font Forge loads with no errors; Save on Pop field reaches the picker (stubbed, no file written). Keys restored.
