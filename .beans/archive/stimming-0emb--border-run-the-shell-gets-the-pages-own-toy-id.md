---
# stimming-0emb
title: 'Border Run: the shell gets the page''s own toy id'
status: completed
type: bug
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T10:02:03Z
updated_at: 2026-12-14T20:12:51Z
---


Tom, 2026-11-30: Border Run's page shows its own favicon; he chose the whole id fix. trainride/src/bar.ts passes id 'trainride' to initPage, so the page shows Train Ride's favicon, bar name and sheet, and shares its sound switch.

- [x] bar.ts passes TOY to initPage
- [x] docs/toys/benelux.md names the id rule
- [x] Type check, build, check both pages in the in-app pane, commit and push

## Summary of Changes

initPage gets TOY. Checked in the in-app pane: Border Run shows its own favicon and bar name, its sound switch starts muted; Train Ride is unchanged. trainride type check passes.

Open: Border Run has no emblem, so the sheet's emblem spot is blank.
