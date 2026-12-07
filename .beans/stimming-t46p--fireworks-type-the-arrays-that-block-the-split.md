---
# stimming-t46p
title: 'Fireworks: type the arrays that block the split'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T08:23:24Z
updated_at: 2026-12-07T08:26:13Z
parent: stimming-3s8z
blocking:
    - stimming-k9wn
---

Tom (2026-12-07): 'keep passing on small tasks to kimi'. The split trial (stimming-k9wn) stops after step 1 with tsc errors at main.ts:716 and :718 (number not assignable to never): an array whose type comes from `[]` loses its evolving type when its declaration moves.

- [x] Find the arrays in fireworks/src/main.ts that the trial errors point at
- [ ] Give each one an explicit type; no logic change
- [ ] splitcmp fireworks clean; tsc 0 errors; trial splitplan passes
