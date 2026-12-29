---
# stimming-xc22
title: 'East Van: retire the bake pipeline'
status: completed
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-02T07:48:15Z
updated_at: 2026-12-14T20:06:14Z
---


Remove eastvan/bake locally and from the current Git tree, delete its archived raw LiDAR copy, and keep accurate source notes for the baked runtime data.

- [x] Remove the bake directory and archived LiDAR
- [x] Update East Van notes and credits
- [x] Verify and merge the cleanup

## Summary

Removed the East Van bake scripts and raw inputs while retaining `data/drive.json` and `data/lidar.json`. Deleted the archived 954 MiB raw LiDAR copy without touching the QA archive. Credits identify the retired sources and the toy documentation records the retained runtime data. `npm ci`, `npm run build`, and `npm run check` pass; all 24 TypeScript projects report zero errors.

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (PR 131). Any open live check moved to stimming-yg2v.
