---
# stimming-tla0
title: 'Fidget: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:fidget
created_at: 2026-12-01T06:06:59Z
updated_at: 2026-12-14T20:08:05Z
parent: stimming-3s8z
---


Port all 53 Fidget JavaScript modules to strict TypeScript without changing behaviour.

- [x] Move the entry, kit, and every part to src/ and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

Verification:
- All 53 modules are TypeScript in `fidget/src/`; the old `kit.js` and 51 part modules are removed.
- The initial 2,128 strict errors are resolved without `any` or suppression comments.
- `npm run build` passes and writes `fidget/dist/main.js`.
- `npm run check` reports `ok fidget/tsconfig.json`. The root project has only the known unrelated `shared/wayback.js:40` error.
- DOM assertions rely on markup injected by each part. Audio assertions rely on the live-audio invariant. The approved `(board.fire as () => void)()` exception preserves the existing Keys launcher behaviour.

## Summary of Changes

Closed in the 2026-12-05 bean audit: fidget/src is on main. The frame check moved to stimming-wvhi.
