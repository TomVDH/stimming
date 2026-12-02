---
# stimming-fmqk
title: 'Cleanup: reclaim local and repository storage'
status: completed
type: task
priority: normal
created_at: 2026-12-02T07:38:12Z
updated_at: 2026-12-02T07:45:56Z
---

Reduce storage without losing evidence or changing toys.

- [x] Remove clean merged worktrees
- [x] Verify Benelux and East Van bake rebuilds
- [x] Preserve and archive unused QA captures
- [x] Run verification and review final sizes
- [x] Commit and merge repository cleanup

Benelux stays because no rebuild script is present. East Van drive matches byte-for-byte; LiDAR matches after tree sorting.

## Summary of Changes

Removed three clean merged worktrees. Archived obsolete QA captures and East Van raw LiDAR in ../stimming-archive. Preserved active QA workflows and Benelux output. Build and all 24 TypeScript projects passed. PR #130 merged.
