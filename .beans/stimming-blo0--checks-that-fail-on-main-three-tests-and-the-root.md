---
# stimming-blo0
title: 'Checks that fail on main: three tests and the root type check'
status: in-progress
type: bug
priority: normal
created_at: 2026-12-20T14:27:03Z
updated_at: 2026-12-24T11:29:49Z
---

Found again at the merge of 2026-12-20. None comes from that merge.

- [x] `docs/query-flags.md matches scanner output and uses no em dashes`
- [x] `each call fixes, drives or frees every root of its module`: `glow.neon fixes an unknown root falloff` (tests/devwires.test.mjs; see stimming-b7xn)
- [x] `the leaf tree keeps its shape`
- [x] The root `tsconfig.json` in `npm run check`: built `.js` files lose the types of their `.ts` source (`flare-tsl.js`, `photon2d.js`, `three-post-tsl.js`), and `shared/megacity/` has errors of its own
- [x] `shared/favicons/depanneur.png` is missing: the page asks for it and gets a 404

## Notes, 2026-12-22

- Leaf tree: e1c67af67 rebuilt the near sprig as a real twig (stimming-t6a3), so its layer went from 22 pieces to 168. The test kept the old count.
- Query flags: the doc was not regenerated after new flags. The tool also held an old Star Chart note that the doc had corrected by hand; the tool has it now.
- `each call` (devwires) passes on main since the FX lab merges, and the Dépanneur favicon exists since #217.
- Root type check: 0 errors on 2026-12-23. Built `airframe.js`, `flare-tsl.js` and `three-post-tsl.js` left the root check; their `.ts` sources are checked elsewhere. `shared/megacity/` got type annotations only.

## Notes, 2026-12-24

- [x] `@webgpu/types` 0.1.74 is a development package (Tom: "Add the package"). The 0.187 three.js types no longer bring it in, so `pool`, `shared` and the root failed. The root `tsconfig.json` turns it on for every project.
- [x] `catapult/src/navlights.ts` and `sorter/src/hub/glow.ts` name their types for 0.187 (Tom: "Fix both"). The built files are the same, byte for byte.
