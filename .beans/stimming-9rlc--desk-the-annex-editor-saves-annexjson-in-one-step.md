---
# stimming-9rlc
title: 'Desk: the Annex editor saves annex.json in one step'
status: completed
type: task
priority: normal
created_at: 2026-12-23T06:46:53Z
updated_at: 2026-12-23T07:04:40Z
parent: stimming-xqd8
---

The Annex editor saves to the review record, so the live page needs a second step (`apply-inventory`).

- [x] `tools/annex-save.mjs`: write one toy's `annex.json`, with a test
- [x] `PUT /__annex/<id>` in `tools/build.mjs`
- [x] `Save annex.json` in the Annex editor; the desk says it needs a commit
- [x] Fields the editor does not own stay
- [x] Docs match
- [x] Checked in the pane after Tom restarts `npm run dev`

## Summary of Changes

- `tools/annex-save.mjs` writes one toy's `annex.json` through a temp file. It refuses an unknown id, a toy with no page, a bad payload and a file that changed on disk.
- `PUT /__annex/<id>` in the dev server calls it. The review record, `toys.json` and the master stay as they are.
- **Save annex.json** in the Annex editor. After a save the desk says the file needs a commit.
- `buildAnnexJson` passes unknown fields through, so the `dummy` draft mark stays. `apply-inventory` gets the same.
- Tests: `tests/annex-save.test.mjs`. Checked in the pane with a real save on Pop field; the file is back as it was.
