---
# stimming-e7tj
title: 'Planetarium: tidy the How to play keycaps and add its help quip'
status: in-progress
type: task
created_at: 2026-12-08T09:37:22Z
updated_at: 2026-12-08T09:37:22Z
---

Tom, 2026-12-08: 'fix and clean up the settings keycaps for planetary -- also were missing 1/2 helper quip'. How to play page 2 has 14 rows; the Optics and Card rows wrap to 2 and 3 lines, [ and ] and - and = take two rows each, W and M do the same. Page 1 (the quip) is missing because helpQuip is null in toys.json.

- [x] Merge W/M, [/] and -/= into one row each
- [x] Shorten the Optics and card rows to one line
- [x] Write helpQuip for Planetarium (toys.json)
- [x] Fix docs/toys/planetarium.md How to play line (it lists P, which is gone)
- [ ] Check 1280, 375x812, 812x375
