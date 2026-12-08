# Code health: overview and decisions

One page for the code-health work (epic `stimming-3s8z`). Tom set every decision below on 2026-11-14.
The detail lives in the plans; this page links them and does not repeat them.

| Strand | Question it answers | Plan |
|---|---|---|
| Stack types | Which renderer and libraries does a toy use? | [stack-types.md](plans/stack-types.md), [stack.md](stack.md) |
| Shared modules | Which copied code moves into `shared/`? | [modularize.md](plans/modularize.md), [shared-shaders.md](plans/shared-shaders.md), [shared-modules.md](plans/shared-modules.md) |
| Toy docs | What does each toy's reference page hold? | [toy-docs.md](plans/toy-docs.md), [template](toys/_template.md) |
| TypeScript | How do we get type checks? | [typescript.md](plans/typescript.md) |
| Port complexity | How large are the remaining toy and icon ports? | [Complexity snapshot](plans/typescript-complexity.md) |
| Ports for shared FX | Which TypeScript ports and splits grow `shared/`? | [ts-shared-fx.md](plans/ts-shared-fx.md) |
| Port list | Which toys get ported, and what each one needs? Main shelf toys start at v1.5 | [ports.md](plans/ports.md) |
| Release readiness | What must a toy pass before Tom gives it the approved label? | [release-ready.md](plans/release-ready.md) |
| Inventory | How big is each toy, and which libraries, extensions and shared modules does it use? | [inventory-stack.md](inventory-stack.md), [modulelab.md](plans/modulelab.md) |
| Query flags | Which URL query parameters exist in the shell and toys? | [query-flags.md](query-flags.md) |
| Prod Pages | What gets published to GitHub Pages vs excluded from `_site`? | [pages-prod-strip.md](plans/pages-prod-strip.md) |

## The site today

Counts from the 2026-11-14 audit. `toys.json` is the live list.

| Renderer | Toys |
|---|---|
| three.js 0.170, WebGL | 42 |
| Raw WebGL2 (GLSL) | 36 |
| Canvas 2D | 6 |
| three.js 0.186, WebGPU | 3 at the audit; now Galaxy, Fire, Ink, Spark wheel, Cauldron |
| DOM / SVG | 1 |

About 2,900 lines are copied word for word across three or more toys. Many more are near copies.

## Decisions

| # | Topic | Decision |
|---|---|---|
| 1 | Stack types | Keep five: Sketch, Shader, Environment, Scene, Compute |
| 2 | Starters | Replaced 2026-11-16: `tools/new-toy.mjs` writes a new toy's start page (bean `stimming-wrxq`) |
| 3 | Flat three.js toys | Move all five to raw WebGL2, each after a same-frame check. Pop goes last |
| 4 | WebGPU fallback | A Compute toy without WebGPU goes to its `legacy.html` when one exists; otherwise its still and one line (2026-11-16) |
| 5 | Module order | Invisible steps first: audio kit, colour helper, tone curve |
| 6 | New modules | `gl.js`, `noise.js`, `voices.js`, and `pointer.js` built in `shared/`; `bloomPass` waits |
| 7 | Toy docs | About ten main shelf docs by hand, then a generator for the factual sections |
| 8 | TypeScript | Every toy moves to TypeScript: `.ts` in `<id>/src/`, bundled by esbuild to `<id>/dist/main.js`, built in the Pages workflow (Tom, 2026-11-16; replaces JSDoc-only, no build step). Railgun is the pilot. `shared/` keeps JSDoc types until it moves; a new shared FX module starts in TypeScript (decision 15) |
| 9 | Dev tools | A `package.json` with TypeScript, esbuild and library types is approved. `node_modules/` stays git-ignored. `npm run build` bundles the TypeScript toys; the Pages workflow runs it |
| 10 | Type check in CI | No. `npm run check` runs locally only; CI runs only the build |
| 11 | Bugs the audit found | One bean per toy now; each fix happens in that toy's own chat |
| 12 | Same frame | A shift of 1/255 on a few pixels counts as the same frame (2026-11-15, from Rain's `oklchLinear` proof). A larger change needs Tom's look |
| 13 | Fire and smoke | A key shared module (2026-11-16). Fire's flame and smoke (its K3 volume fluid, three.js WebGPU and TSL) become one module that other toys reuse. Ink copies it today. WebGPU only for now (Tom, 2026-11-16): `shared/fire.js` serves Compute toys; WebGL toys keep their noise plumes. A WebGL2 twin, grown from `cauldron`, only on demand. Plan: `docs/plans/fire-smoke.md` |
| 14 | Time of day | A shared module (Tom, 2026-11-16: "time of day should be a module too, seeing how often it returns; lots of toys use it."). `shared/daytime.js` sits beside `sky.js`, which does not change: hour presets, sun and moon, key light, lamps, an eased clock, the local clock. Plain numbers for raw WebGL2, three.js and Canvas 2D. Fog horn is the reference port. Plan: `docs/plans/daytime.md` |
| 15 | Shared FX in TypeScript | A new shared FX module is written in strict TypeScript and builds to a sibling `.js` at the same URL, as the shell does (Tom, 2026-12-06: "Yes, TypeScript"). The existing `.js` FX modules stay as they are. Bean `stimming-mao1`; plan `docs/plans/ts-shared-fx.md` |

## Stack types

A new toy picks one type in its bean, before its first line of code.

| Type | Renderer | Pick it for | Reference toy |
|---|---|---|---|
| Sketch | DOM, SVG or Canvas 2D | Shapes, type, a few thousand objects at most | `fidget` |
| Shader | Raw WebGL2, GLSL | Per-pixel maths seen flat | `vortex` |
| Environment | Raw WebGL2 on `shared/environment.js` | A place: sky, water, weather, glass | `foghorn` |
| Scene | three.js 0.170, WebGL | A camera that moves through lit 3D objects | `glass` |
| Compute | three.js 0.186, WebGPU and TSL | Over 100k agents, a fluid or a grid sim | `galaxy` |

Toys on the wrong type today: `morpher`, `ulam`, `prism`, `bubbles` and `pop` (three.js, should be Shader). Each moves in its own chat, when Tom picks it.

## Shared modules: order

One module at a time. One reference toy proves it first. Other toys adopt it in their own chats.

| Step | Module | Reference toy | Visible change |
|---|---|---|---|
| 1 | `audioKit()` for the hand copies | `eyes` | None |
| 2 | `oklchLinear` for the copied `lin` | `rain` | None |
| 3 | `output.js` for copied `aces` and `srgb` | `stone` | None |
| 4 | `shared/gl.js` (new) | `bismuth` | Must give the same frame |
| 5 | `detail()` with steps | `subway` | None |
| 6 | `fitRenderer` in `stim.js` | `pins` | None |
| 7 | `shared/voices.js` (built) | `fireworks` | None |
| 9 | `shared/noise.js` (built) | `frost` | Must give the same frame |
| 10 | `shared/pointer.js` (built) | Next picked toy | Feel check |

Step 8 (`bloomPass`) waits for Tom.

## Open bugs from the audit

| Bean | Toy | Bug |
|---|---|---|
| `stimming-gty9` | bismuth | The slow-frame step never fires |
| `stimming-3vjf` | bread | The slow-frame step never fires |
| `stimming-iizo` | windfarm | A quality change does not reset the slow-frame step |
| `stimming-8jxr` | harp | A quality change does not reset the slow-frame step |
| `stimming-x3eq` | zipper | A quality change does not reset the slow-frame step |
| `stimming-k8rj` | sand | A quality change does not reset the slow-frame step |
| `stimming-orpt` | phaeton | MSAA runs twice |
| `stimming-e0qw` | postcard | In `toys.json` with no folder |

## Still open

- `nvg/tube.js` into `shared/`: yes or no.
- Toy docs: the section list, and uniform tables for every shader or only the tuned ones.
- Which flat three.js toy moves first.
