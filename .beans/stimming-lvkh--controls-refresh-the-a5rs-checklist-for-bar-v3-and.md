---
# stimming-lvkh
title: 'Controls: refresh the a5rs checklist for Bar v3 and pick the next toys'
status: todo
type: task
priority: normal
created_at: 2026-12-05T20:15:00Z
updated_at: 2026-12-06T07:23:56Z
parent: stimming-a5rs
---

The a5rs checklist names the Signal bar. Bar v3 replaced it (stimming-9x7u).

- [x] Rewrite the eight checks for Bar v3
- [x] List toys whose bar breaks a check (a5rs, Bar v3 check of 2026-12-05)
- [ ] Tom picks the next set of toys

Fix on the way: `tools/helpcheck.mjs` read its own path without a decode, so it failed under a folder name with a space. It now uses `fileURLToPath`.

Parked 2026-12-06, docs/plans/equalize.md. Every break group in the a5rs table is closed. Open: Tom picks the next toys for checks 1 and 4, which need a person.
