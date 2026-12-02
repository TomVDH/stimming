---
# stimming-bdd2
title: 'Access: place shelf move in Verdict and support to-slate'
status: in-progress
type: task
priority: normal
created_at: 2026-12-02T09:08:24Z
updated_at: 2026-12-02T09:15:06Z
---

## Goal
Move the Feedback shelf-move selector into the Verdict section and add `to-slate`.

## Acceptance criteria
- [x] Show None, To-main, To-lab and To-slate under Verdict.
- [x] Remove the shelf-move selector from Series & shelf.
- [x] Save and export the selected value as `feedback.meta.shelfMove`.
- [x] Keep the existing None default and prevent toggling the selected value off.
- [x] Update the inventory schema description.
- [ ] Check syntax and the rendered Feedback page.
