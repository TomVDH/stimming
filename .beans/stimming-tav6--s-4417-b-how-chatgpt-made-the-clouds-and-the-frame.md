---
# stimming-tav6
title: 'S 4417 b: how ChatGPT made the clouds and the frame cheaper'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-27T07:18:02Z
updated_at: 2026-12-27T07:25:43Z
parent: stimming-xznd
---

Tom, 2026-12-27: "a deep analysis of how chatgpt made your performance and cloud marches better".

Read only: no toy code changes.

- [x] Sort the commits by author: ChatGPT, Claude, unsure
- [x] Old code, new code, cost and numbers for each real improvement
- [x] What did not help, what was reverted, what Claude had already built
- [x] Methods for this toy and the other marched toys; what is still slow
- [x] docs/plans/gasgiant-performance.md, linked from docs/toys/gasgiant.md

## Summary of Changes

docs/plans/gasgiant-performance.md. ChatGPT made the upper void cheaper: a ray cap, a bound before the fine noise, a smaller far cube and shipped cards (-18 km dive 36.8 to 20.4 ms, its own test). It made the lower layers look better at a higher cost. The Veil at -150 km is the slowest view on record. No test compares Claude's last build with HEAD.
