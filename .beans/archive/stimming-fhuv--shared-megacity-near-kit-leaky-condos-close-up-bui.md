---
# stimming-fhuv
title: 'Shared: Megacity near kit, Leaky condo''s close-up buildings as a module'
status: completed
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-06T22:20:33Z
updated_at: 2026-12-14T20:13:42Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "go back into the procedural buildigns part of this place -- and we need to make those into shared modules as well"; scope "Near kit, not hero"; home "megacity/near". On the bench: "Yes, both" (the near kinds on the bench, and the bench in its own workbench folder).

## Design (short)

Three changes, in this order. Each one commits on its own.

### Change 1: the near kit moves to shared (pure move)

Leaky condo draws the same frame.

| From | To | Door |
|---|---|---|
| tarpwrap/block.js | shared/megacity/near/block.js | makeBlock(U, keep, opts); opts.fs is the toy's tarp shader |
| tarpwrap/wall.js | shared/megacity/near/wall.js | sideWall, ROOF, DEEP |
| tarpwrap/facade.js | shared/megacity/near/facade.js | makeFacade(U, keep, opts) |
| tarpwrap/street.js | shared/megacity/near/street.js | makeStreet(keep, sodium), STREET_LAMP |
| tarpwrap/lot.js | shared/megacity/near/lot.js | makeLot(keep, opts) |

- Names, options and defaults stay the same. Only import paths change.
- JavaScript with // @ts-check and JSDoc on exports; npm run check passes.
- U must carry: uSky, uFogC, uFogD, uCam, uKeyD, uKeyC, uStreetC, uStreetP (JSDoc says so).
- Docs: shared/AGENTS.md megacity row, docs/toys/tarpwrap.md Files and Shared modules, docs/plans/tarpwrap-lot.md path line.

### Change 2: the bench moves to its own workbench (pure move)

- tarpwrap/lab.html moves to citylab/index.html (noindex), with a short citylab/AGENTS.md. Same page, same rows.
- Docs: AGENTS.md layout row, GLOSSARY.md workbench list, shared/AGENTS.md, docs/toys/tarpwrap.md.
- The desk's More list (accesslab/desk.config.js) gets a City lab link only on Tom's yes.

### Change 3: the near kinds on the bench (visible; Tom judges)

- New kinds: Block, Side wall, Facade, Street, Lot. Each builds from shared/megacity/near/ alone.
- The bench builds the uniform bag U that the kit needs, lit by its night or studio light.
- The block's tarp shader moves from tarpwrap/main.js to near/block.js as tarpFS(lamps), with Leaky condo's values. makeBlock uses it when opts.fs is not given. Leaky condo imports it: one copy, the same frame.
- No LODs for the near kinds: they are close-up only.

## Checklist

- [x] Tom approves the design (2026-12-06: "Go, all three"; folder "citylab/"; desk link "Yes, add it")
- [x] C1: git mv the five files; fix imports in main.js and between kit files (and the four modulepreload links in tarpwrap/index.html; lot.js added)
- [x] C1: @ts-check and JSDoc; npm run check
- [x] C1: same frame in the pane, plain URL; console clean
- [x] C1: docs; commit and push
- [x] C2: git mv the bench to citylab/index.html; fix its import paths; citylab/AGENTS.md (paths unchanged: same depth; title City lab)
- [x] C2: same bench in the pane; console clean; docs; desk More link; tools/query-flags.mjs skips citylab; commit and push
- [x] C3: tarpFS into near/block.js; Leaky condo imports it; same frame (shader text byte-equal for 5 and 8 lamps)
- [x] C3: the five near kinds on the bench; Tom judges live (2026-12-06: "Looks good")
- [x] C3: docs; commit and push

## Summary of Changes

Three changes, each its own commit. 1: Leaky condo's near parts (block, wall, facade, street, lot) moved to shared/megacity/near/ with @ts-check; same frame. 2: the Megacity bench moved from tarpwrap/lab.html to citylab/ (City lab), linked from the desk's More list. 3: the tarp fragment shader moved to near/block.js as tarpFS (byte-equal text); the bench has a Near kind with Block, Side wall, Facade, Street and Lot. Tom: "Looks good".
