---
# stimming-blo0
title: 'Checks that fail on main: three tests and the root type check'
status: todo
type: bug
priority: normal
created_at: 2026-12-20T14:27:03Z
updated_at: 2026-12-20T14:27:03Z
---

Found again at the merge of 2026-12-20. None comes from that merge.

- [ ] `docs/query-flags.md matches scanner output and uses no em dashes`
- [ ] `each call fixes, drives or frees every root of its module`: `glow.neon fixes an unknown root falloff` (tests/devwires.test.mjs; see stimming-b7xn)
- [ ] `the leaf tree keeps its shape`
- [ ] The root `tsconfig.json` in `npm run check`: built `.js` files lose the types of their `.ts` source (`flare-tsl.js`, `photon2d.js`, `three-post-tsl.js`), and `shared/megacity/` has errors of its own
- [ ] `shared/favicons/depanneur.png` is missing: the page asks for it and gets a 404
