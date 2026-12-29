---
# stimming-56vl
title: 'Star Chart: portrait tests load the renderer and an HTTPS import'
status: completed
type: bug
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-09T00:49:05Z
updated_at: 2026-12-14T20:12:19Z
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

- [x] Move the shared CME count to a pure Star Chart model/constants module, or another no-renderer seam
- [x] Keep one source for the constant; do not duplicate it in the test
- [x] `node --test tests/starchart-portraits.test.mjs` runs and passes
- [x] `npm run check` passes after the Star Chart edit

Blocks the full-suite acceptance in `stimming-dhye` and `stimming-04og`.


## Summary of Changes

`MAX_CME` moved from `starchart/src/render.ts` to the pure model module `starchart/src/sun.ts`, beside `MAX_FLARES` (the same kind of uniform-array cap). One source, no duplication: `render.ts` and `main.ts` import it from `sun.ts`, and `portrait-frame.ts` no longer imports the renderer at all (its remaining `render.ts` import is `import type`, erased on build).

`tests/starchart-portraits.test.mjs` now runs under Node's default loader: 14 of 14 pass. `npm run build` and `npm run check` pass after the Star Chart edit.

With `stimming-2e6m` also fixed, the full `npm test` suite is green, which closes `stimming-dhye`'s last item.
