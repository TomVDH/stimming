---
# stimming-l7ne
title: 'Shared bloom: per-toy overrides in bloomPass (dirt, halation, knee)'
status: completed
type: task
priority: normal
created_at: 2026-12-14T00:53:09Z
updated_at: 2026-12-14T00:59:31Z
---

Tom, 2026-12-13: "we will use the FULL SHARED MODULE -- and have per toy overrides". bloomPass in shared/three-post.ts takes optional dirt, halation and knee. Defaults keep today's look for every caller.

- [x] Add dirt, halation and knee options with today's defaults
- [x] Prism passes its overrides as options, no patching after the call
- [x] shared/AGENTS.md three-post line names the options
- [x] Build, type check; Prism checked in the pane
- [x] Commit

## Summary of Changes

bloomPass takes dirt, halation and knee. Defaults keep every other caller's look. Prism passes knee 0.01 only, so its lens dirt and halation are on. The AGENTS.md line went out in commit 8cc33fd02.
