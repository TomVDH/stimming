---
# stimming-k6aj
title: 'Shell: a block on phones for every toy until the Stimming 1.3 mobile pass'
status: completed
type: feature
priority: normal
created_at: 2026-11-30T03:30:24Z
updated_at: 2026-11-30T05:00:48Z
---

Tom, 2026-11-29: "I want a project wide block for mobile screen devices on all toys -- saying that mobile optimizations are under way and are expected for Stimming 1.3".

- [ ] Block in shared/stim.js and shared/stim.css, shown from initPage on a phone
- [ ] Tom sees it live
- [ ] Docs
- [x] Commit and push

## Summary of Changes

Phones (touch, short side under 600 px) see a block on every toy that calls initPage: "Not on phones yet", the 1.3 line, and Back to Stimming. ?phone forces it. Postcard and East Van do not call initPage and show no block. The toy still loads behind it.
