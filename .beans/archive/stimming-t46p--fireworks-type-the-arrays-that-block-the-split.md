---
# stimming-t46p
title: 'Fireworks: type the arrays that block the split'
status: completed
type: task
priority: normal
tags:
    - toy:fireworks
created_at: 2026-12-07T08:23:24Z
updated_at: 2026-12-14T20:08:04Z
parent: stimming-3s8z
blocking:
    - stimming-k9wn
---


Tom (2026-12-07): 'keep passing on small tasks to kimi'. The split trial (stimming-k9wn) stops after step 1 with tsc errors at main.ts:716 and :718 (number not assignable to never): an array whose type comes from `[]` loses its evolving type when its declaration moves.

- [x] Find the arrays in fireworks/src/main.ts that the trial errors point at
- [x] Give each one an explicit type; no logic change
- [x] splitcmp fireworks clean; tsc 0 errors; trial splitplan passes

## Report

Changed `fireworks/src/main.ts:1188`:

```ts
const crowdPos: number[] = [], crowdSeed: number[] = [];
```

No logic changed. `splitcmp fireworks` printed `clean`. TypeScript reported 0 errors.

Final splitplan output:

```text
19 parts go to values.ts: other files read them at load.
splitplan fireworks: 285 parts go to 27 files.
Step 1 (phase 1): 186 parts to 24 files.
clean
tsc: 0 errors
Step 2 (state): 43 lets to the state object.
clean
tsc: 0 errors
Step 3 (phase 2): 99 parts to 22 files.
clean
tsc: 0 errors
Done. Next: npm run build, then the checks in docs/guides/split-toy.md.
```

## Summary of Changes

Closed after triage verification: typed arrays committed, splitcmp clean, tsc 0 errors, splitplan passes. This unblocks stimming-k9wn.
