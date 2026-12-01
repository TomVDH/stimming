# TypeScript starter: new toys start in TypeScript

Status: proposed, waits for Tom · Bean: `stimming-k3u9`
Data: [inventory-stack.md](../inventory-stack.md).

## Today

| | State |
|---|---|
| TypeScript toys | 8 of 172: Railgun (pilot), Observatory, Fake cash, Beer pour, Soup cauldron, Flare stack, Salmon run, Train Ride. Die art left in the cuts of 2026-11-29. |
| Rule | "Moving to TypeScript one toy at a time" (Tom, 2026-11-16). No rule for new toys. |
| Build | `tools/build.mjs` finds every `<id>/src/main.ts` by itself. |
| Type check | `npm run check` runs `tools/check.mjs`: the site, then each `<id>/tsconfig.json`, found by itself. All four toys pass. The site fails on `shared/flare.js` (`stimming-5vem`). |
| Starter | None. Each new toy copies its setup from an older toy. |

## Proposal

1. **A new toy starts in TypeScript.** It uses the TypeScript layout from day one: `<id>/src/main.ts`, strict, its own `tsconfig.json`.
2. **One starter per toy type.** `tools/newtoy.mjs <id> <type>` writes a toy that meets the standard and runs on first load.
3. **Every TypeScript toy is type checked.** `npm run check` finds each `<id>/tsconfig.json` by itself, the same way the build finds `main.ts`.
4. **Old toys port only when a chat already works on them.** No porting sweep. Rule 5 still holds: one toy at a time.

## What the starter writes

| File | Holds |
|---|---|
| `<id>/index.html` | Lab page, the importmap for the type (copied from `docs/standards/code.md`), the shell CSS, a canvas, `<script type="module" src="./dist/main.js">` |
| `<id>/tsconfig.json` | The same as the four toys today |
| `<id>/src/main.ts` | `initPage`, `fitCanvas`, intro, `pageReady`, `whenVisible`, `reduced`, `onQuality`; a draw-on-change loop that sleeps when idle; audio muted |
| `<id>/src/glsl.d.ts` | WebGL types only: `.glsl` imports as text |
| `toys.json` entry | Lab tag, release stage, placeholder name. The script prints the entry; the toy's chat adds it with `--hunks`. |
| `docs/toys/<id>.md` | Empty toy doc with the headings |

Each type adds its own part:

| Type | Extra in `main.ts` |
|---|---|
| Canvas 2D | `getContext('2d')`, DPR scale |
| Raw WebGL2 | `gl.js`: `program`, `tri`, `TRI_VS`, `onContextLoss`; the `OUTPUT` bundle with `ouFilm` |
| Scene (three 0.170) | Renderer, camera, `webglcontextlost`, dispose on leave |
| Compute (three 0.186.1) | `WebGPURenderer`, the Galaxy importmap, the WebGL fallback |
| DOM | No canvas; the shell only |

## What changes, and who decides

| Change | Where | Needs |
|---|---|---|
| A rule line: "A new toy starts in TypeScript from `tools/newtoy.mjs`." | `docs/standards/code.md`, `AGENTS.md` intro line | Tom's own words (rule 9) |
| `npm run check` finds toys by itself | `package.json`, `tools/check.mjs` | Done: `stimming-0gt1` |
| `tools/newtoy.mjs` and its templates | `tools/` | A feature bean. No `shared/` file changes. |

## Build order

One step at a time, each shown to Tom.

1. Done: the check finds every TypeScript toy. Die art and Fake cash join it.
2. The Raw WebGL2 starter: the most common type. Make a throwaway toy from it, check it in the pane, then delete it.
3. Canvas 2D, Scene, Compute and DOM starters, one at a time.
4. The rule line, in Tom's words.

## Open for Tom

1. Must every new toy start in TypeScript, or only toys over a set size (for example more than one file)?
2. Which starter first? Proposal: Raw WebGL2.
3. Should the starter add the `toys.json` entry itself, or only print it?
4. The wording of the rule line.
