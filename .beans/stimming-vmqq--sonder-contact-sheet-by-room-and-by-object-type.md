---
# stimming-vmqq
title: 'Sonder: contact sheet by room and by object type'
status: completed
type: task
tags:
    - toy:sonder
created_at: 2026-12-19T22:00:31Z
updated_at: 2026-12-19T22:00:31Z
parent: stimming-yl9h
---

Tom, 2026-12-19: reorganise the sheet by room type and object type.

- [x] Each item has one room and one object type (`sonder/sheet-order.js`)
- [x] Room and Object views, with a page for each room and each type
- [x] One program for all home items, so a new page needs no new compile

## Summary of Changes

`ORDER` tags every item. `sectionsOf` builds a page. A test checks that both views show every item. The sheet compiles three programs (home, street, office) instead of five groups' own.
