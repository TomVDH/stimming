---
# stimming-m49n
title: 'Shared: Dev sheet gets a Reset for all its values'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T06:29:43Z
updated_at: 2026-12-20T06:39:33Z
---

Tom, 2026-12-19: "why does this dev menu not have a total reset option -- this is a new mandate for dev toys".

The shared Dev sheet (`shared/signal.ts`) draws the row, so every toy with Dev rows gets it. No toy draws its own.

- [x] Reset row in the sheet's footer, shown when the toy has a Dev row with a value
- [x] A second press confirms: one slip must not clear tuned values
- [x] It removes the stored values of the Dev rows alone, then reloads. Settings stay
- [x] Tests; seen live on Dépanneur
- [x] Standard: the mandate in `docs/standards/shared-fx.md`
- [ ] Merged to `main`, so all toys get it
