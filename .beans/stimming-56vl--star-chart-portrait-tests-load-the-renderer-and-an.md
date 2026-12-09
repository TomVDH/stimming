---
# stimming-56vl
title: 'Star Chart: portrait tests load the renderer and an HTTPS import'
status: todo
type: bug
created_at: 2026-12-09T00:49:05Z
updated_at: 2026-12-09T00:49:05Z
parent: stimming-e35i
---

Found by the first full `npm test` run (`stimming-04og`), 2026-12-09.

`tests/starchart-portraits.test.mjs` fails before its first test: Node's default ESM loader rejects an HTTPS import.

Import chain:

1. The test imports `starchart/src/portrait-frame.ts` for pure framing maths.
2. `portrait-frame.ts` imports `MAX_CME` from `starchart/src/render.ts`.
3. The renderer imports `shared/stim.js`.
4. `shared/stim.ts` imports culori by its pinned HTTPS URL.

The browser importmap is correct. The pure portrait test should not need to load the renderer or the shell.

- [ ] Move the shared CME count to a pure Star Chart model/constants module, or another no-renderer seam
- [ ] Keep one source for the constant; do not duplicate it in the test
- [ ] `node --test tests/starchart-portraits.test.mjs` runs and passes
- [ ] `npm run check` passes after the Star Chart edit

Blocks the full-suite acceptance in `stimming-dhye` and `stimming-04og`.
