---
# stimming-pbaq
title: 'Robot car park: a kit that holds more than one garage'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T22:23:21Z
updated_at: 2026-12-23T22:39:18Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "keep going on the other garage designs pls". Order: docs/plans/carpark-models.md. The first step splits the toy into a shared kit and one folder for each garage.

- [x] Kit and tower folder, no change on screen
- [x] Tests and types pass, checked on the page, doc updated

## Summary of Changes

carpark/src holds the kit; carpark/src/tower holds the slide-puzzle tower. A garage gives the kit its numbers, its light and its parts through site.ts. street.ts holds the door, turntable, barrier and street for every garage. The page loads one garage.
