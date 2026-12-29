---
# stimming-vabu
title: 'Caustic pool: use the shared caustics'
status: in-progress
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-24T05:50:25Z
parent: stimming-nrme
blocked_by:
    - stimming-pqkv
---

Pool is the reference, so its picture stays the same.

- [x] Pool calls the shared module; `CAUS_VS` and `CAUS_FS` leave `pool/src/main.ts`
- [x] The picture is the same by day and by night in all three pools
- [x] The Dev sheet shows the module's rows
- [ ] Tom's look

- [x] Take `'caustics'` off `OWED.toys` in `tests/fx-standard.test.mjs`, and run `node tools/stackaudit.mjs --write`

## Check (2026-12-23)

The old and the new build drew the same frame from the same random seed, in all three pools, by day and by night. At most 0.04% of the values differ by more than 3 of 255: single dots at the edges of bright lines.
