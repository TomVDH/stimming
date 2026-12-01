---
# stimming-oh1w
title: 'Menu: All toys view keeps the dial''s gutters'
status: completed
type: task
created_at: 2026-12-01T04:07:13Z
updated_at: 2026-12-01T04:07:13Z
---

Tom, 2026-11-30: the All toys tab obeys the same gutters as the main menu dial.

- [x] Header row: --pad at the top and the sides; caps top on the gutter line
- [x] Grid and header lose their 1460 px cap, so cards span gutter to gutter
- [x] Measured at 808 px: text top 23 vs dial 22, left edges 24 = pad

## Summary of Changes

shared/menu/dial.css: three rules.
