---
# stimming-kbsi
title: 'Check: npm run check passes again'
status: completed
type: bug
created_at: 2026-11-30T10:53:34Z
updated_at: 2026-11-30T10:53:34Z
---

Tom (2026-11-30): "npm run check fails on shared/environment.js and the fakecash and railgun configs fix".

- [x] environment.js: the pass type names box and on
- [x] Fake cash and Railgun: seven stray, untracked shared/*.d.ts files from a manual tsc emit overrode the JSDoc types; moved out of the checkout
- [x] npm run check: 0 errors

## Summary of Changes

The passOf JSDoc now matches its own typedef. The stray .d.ts files made buildSteps' step argument required; without them the shell's JSDoc types apply.
