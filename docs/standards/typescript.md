# TypeScript standard

How to port a toy to TypeScript, and the rules for a TypeScript toy. Terms follow `GLOSSARY.md`.
Policy: `docs/code-health.md` decisions 8 to 10 (Tom, 2026-11-16). Base code rules: `docs/standards/code.md`.
When this file and the shipped code disagree on a fact, the code wins: fix this file.

## Scope

- This standard applies to toys. Every toy moves to TypeScript, one toy at a time, in its own chat.
- The core shell, live menu and shared UI timing use strict TypeScript. Sibling `.js` files are generated at their existing URLs. Domino, Glass and Fruit icons and their kit/mount helpers also use TypeScript. Other icon implementations, renderer helpers, annex and legacy menus remain JavaScript until their separate ports.
- A new shared FX module is written in strict TypeScript (Tom, 2026-12-06; `docs/code-health.md` decision 15). It builds to a sibling `.js` at the same URL, as the shell does. The existing `.js` FX modules stay as they are. See Shared FX modules below.
- Port a toy when its chat does real work on it. Never port toys as a sweep.
- A new toy starts in TypeScript from its first commit (`docs/plans/release-ready.md`, check 3).

## Layout

| Path | What |
|---|---|
| `<id>/src/main.ts` | The entry. `tools/build.mjs` treats a folder with this file as a TypeScript toy. |
| `<id>/src/**/*.ts` | The other modules. |
| `<id>/tsconfig.json` | Copy `fakecash/tsconfig.json` as is: it extends the root config, sets `strict`, and includes `../shared/types/*.d.ts`. |
| `<id>/dist/main.js` | The bundle. Git-ignored (`/*/dist/`). The page loads it with `<script type="module" src="./dist/main.js">`. |
| `<id>/src/README.md` | Required when `src/` holds more than about 10 files. Model: `railgun/src/README.md`. |

- Bare imports (`three`, `gsap`, `culori`, `tone`, `simplex-noise`) stay on the page importmap. esbuild leaves them external.
- Imports from `shared/` stay separate files on the site. `tools/build.mjs` rewrites their paths to start from `dist/`.
- A CDN URL import needs a shim in `shared/types/cdn.d.ts`. A change there is a change in `shared/` (hard rule 3).

## Port checklist

Do the steps in this order. One commit holds the full port.

1. Move the inline module script to `<id>/src/main.ts`. Change no logic in this step.
2. Replace the inline script with `<script type="module" src="./dist/main.js"></script>`. Keep the importmap word for word.
3. Add `<id>/tsconfig.json` (copy of `fakecash/tsconfig.json`). `tools/check.mjs` finds the toy by `src/main.ts` and `tsconfig.json`. It needs no script entry.
4. Fix each strict error with a type, not with `any` (see Type rules).
5. Run `npm run build`, then `npm run check`. The check must report 0 errors for every project.
6. Check the toy in the in-app pane on Tom's dev server. The frame must be the same (decision 12: a shift of 1/255 on a few pixels counts as the same). The console must stay clean.
7. If the toy had a checked `<id>/main.js` (foghorn, eyes, rain, dijkstra), delete it and remove its folder from the root `tsconfig.json` `include`.
8. Update the toy's row in `docs/plans/ports.md` and its toy doc in the same commit.

## For the agent that does the port

Ports are mechanical work. Any agent can do them (Kimi included). These rules apply to each port.

1. Port one toy per bean and per commit. Find or create the bean first (`beans prime`). Name it "`<Toy>`: port to TypeScript".
2. Port only the toys Tom names (`docs/plans/ports.md`: one toy at a time, when Tom picks it). A TypeScript port is only the TypeScript step. Adopt no shared module in the same commit.
3. Touch only that toy's folder, its doc, its `ports.md` row, and the bean. Other chats share this checkout: leave their changes alone.
4. Commit only through `tools/commit.sh`. Message: `<Toy>: port to TypeScript (<bean-id>)`.
5. Never start a server or a browser. Tom's dev server on port 8000 rebuilds the toy.

Stop, and ask Tom, when:

- a type error can be fixed only with a change in logic or behaviour,
- the port needs a change in `shared/`, the menu, `toys.json` or the importmap,
- the toy holds guarded code (Railgun's clouds, any file that `tools/commit.sh` guards),
- the frame, the sound or the console changes after the port.

When you cannot do the frame check (step 6), commit the port. Leave the bean in-progress with the open item `- [ ] Frame check in the in-app pane`. A Claude chat or Tom does that check.

Report per toy: bean id, commit, file count in `src/`, strict errors fixed, any `as` or `!` added and why, and what is still open.

## Modules

- A small toy can stay one `main.ts`. Split it only when one file gets hard to read.
- Split by the part of the toy (Railgun: `sky/`, `gun/`, `fx/`, `post/`, `sound/`), not by kind of code.
- A module writes only its own variables. A value that more than one module writes lives on `state.ts`, with its type.
- When modules build scene parts at import, their load order is fixed. Chain them: each module's first import is the module before it. `main.ts` imports the last one.
- Put a plain GLSL chunk in a `.glsl` file next to its module. Copy `railgun/src/glsl.d.ts` into the toy's `src/`. A shader that splices chunks with `${}` stays in TypeScript.
- Test hooks (`window.__qa`) live in one `qa.ts`.
- The split recipe and its tools live in [../guides/split-toy.md](../guides/split-toy.md).

## Type rules

- `strict` stays on. Never turn off a strict flag in a toy's `tsconfig.json`.
- No `any`. Use `unknown` and narrow it.
- No `!` non-null assertion, except on a DOM lookup that the page's own HTML guarantees.
- Use `as` casts only at boundaries: DOM lookups, JSON, WebGL extension objects.
- The bar spec and shell calls get their types from `shared/stim.ts` through the existing `.js` import paths. Do not copy those types into the toy.
- Export a type from the module that owns the value. Other modules import it from there.
- Comments follow `.claude/rules/adjudant-code.md`.

## Not allowed

- New libraries or new versions. The library set and pins in `docs/standards/code.md` apply.
- Vite or any other bundler or dev server. `npm run dev` is the only dev server.
- A type check in CI. `npm run check` runs locally only (decision 10).
- Committed bundles or minified source.

## Live menu build

`shared/menu/{dial,loading,startup,icons-menu,wordmark,navigation}.ts` and `shared/ui-motion.ts` build without bundling. Their sibling `.js` outputs are ignored. Preserve module URLs and shared state identity. `shared/menu/tsconfig.json` checks this boundary strictly; `icons/all.d.ts` describes the existing JavaScript icon registry. The icon proof builds `shared/menu/icons/{domino,glass,fruit,kit,mount}.ts` to the same sibling JavaScript URLs. The menu config explicitly includes these sources and the compile-only API fixture, overriding the root icon exclusion. The remaining JavaScript icons continue using the same helpers. Run `npm run build` before serving a fresh checkout with Python. `npm run dev` watches both menu and toy sources.

## Core shell build

`shared/{stim,control-inspect,signal-core,signal,signal-tray,intro}.ts` build to sibling JavaScript modules without bundling. `shared/tsconfig.json` checks the shell and its API fixtures. `shell-types.ts` holds the shared toy-data and browser-global contracts; it has no runtime output. `stim.ts` owns the public bar spec and infers setting values from the supplied rows. Action lookups use verbs declared in that bar spec. Unknown ids still return null at runtime.

Keep the lazy Signal and Tone imports, shared toy-data promise, audio registry and control state at their current URLs. Toy imports and DOM/CSS hooks do not change for this port.

## Shared FX modules

A new shared FX module is a strict TypeScript source in `shared/`, built without bundling to a sibling `.js` (decision 15). Toys import the `.js` URL, as they do today.

1. Add the source to `menuEntries` in `tools/build.mjs`.
2. Add it to `include` in `shared/tsconfig.json`.
3. Add its generated `.js` to `exclude` in the root `tsconfig.json` and to `.gitignore`.
4. Keep GLSL in template strings: this build has no `.glsl` loader.
5. Take three.js classes as arguments, as `shared/fire.js` does. Use `import type` for three.js types only.

A change in `shared/` needs its own bean and Tom's yes (`AGENTS.md`, hard rule 3).
