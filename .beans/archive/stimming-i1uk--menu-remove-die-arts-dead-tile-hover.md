---
# stimming-i1uk
title: 'Menu: remove Die art''s dead tile hover'
status: completed
type: task
priority: normal
created_at: 2026-11-30T22:25:47Z
updated_at: 2026-11-30T22:26:24Z
---

Die art left the Lab in the cuts of 2026-11-29 (stimming-kiv1). Its tile hover stayed in `index.html` and runs only if the tile exists. Tom: 'fix it outright' (2026-11-30).

- [x] Remove the Die art hover block from `index.html`
- [x] Fix the TypeScript toy count in `docs/plans/ts-starter.md`
- [x] Check the menu loads with no errors

## Summary of Changes

- `index.html` loses the 18-line Die art hover block.
- `docs/plans/ts-starter.md` lists the 8 TypeScript toys of 172; Die art is gone.
- `?lab` and `?all` load with no console errors.
