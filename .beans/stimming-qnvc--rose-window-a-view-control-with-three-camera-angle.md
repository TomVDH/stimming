---
# stimming-qnvc
title: 'Rose window: a View control with three camera angles'
status: completed
type: task
priority: normal
tags:
    - toy:rosewindow
created_at: 2026-12-23T06:45:06Z
updated_at: 2026-12-23T22:18:17Z
parent: stimming-gkdu
---

One step from the first-wave review. Parent: `stimming-gkdu`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom asked for three camera angles per theme. This bean does the cathedral.
- The bar today has a day run, Now and the Sun slider (`rosewindow/main.js:85-88`).

## Checklist

- [x] Three angles: gallery, nave floor, side aisle
- [x] A View control in the bar
- [x] Dev rows for the camera point of view (`?dev`)
- [x] Checked at 1280 px, 375 x 812 and 812 x 375
- [x] `docs/toys/rosewindow.md` follows the change
- [x] Tom's look (2026-12-23: "ok")

## Notes

- The views are in `rosewindow/views.js`. The gallery gives the same camera numbers as before.
- From the side aisle, a pier always cuts part of the rose: the piers stand too close for a clear view.

## Summary of Changes

Three views: Gallery, Nave floor and Side aisle. The camera icon and V take the next one; Settings has the row; Dev has the camera offsets.
