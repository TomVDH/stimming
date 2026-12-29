---
# stimming-stbf
title: 'Fruit: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:fruit
created_at: 2026-12-07T00:06:50Z
updated_at: 2026-12-14T20:11:33Z
parent: stimming-3s8z
---


Tom, 2026-12-06: Fruit is the port for Kimi 1 (crew tmux, pane kimi-1). Port only: no shared module, no logic change. Standard: docs/standards/typescript.md.

- [x] Move the 28 modules to fruit/src/*.ts; index.html loads ./dist/main.js
- [x] fruit/tsconfig.json and fruit/src/README.md
- [x] Asset URLs from dist/ (tray.css, previews/)
- [x] Tests import fruit/src/*.ts and pass
- [x] npm run build and npm run check: 0 errors for fruit
- [x] docs/toys/fruit.md
- [x] Frame check in the in-app pane (Claude): clean boot, no 404, tray assets load; a slice matches main's Fruit block for block (hidden pane)
- [x] Logic check (Claude): esbuild-stripped src matches HEAD in 21 of 28 files; the rest are guards on paths that cannot happen
- [x] Review (Gemini), then commit (Claude)

## Report

- Source count: 28 TypeScript modules in fruit/src/. fruit/index.html loads ./dist/main.js. The importmap is unchanged.
- Strict errors fixed: 731 initial diagnostics reduced to 0. No explicit any added.
- Casts: one as in fruit/src/tray.ts adds the optional Navigator.connection browser field. No other as casts added.
- Assertions: DOM non-null assertions on stage and .fail in fruit/src/main.ts, both guaranteed by fruit/index.html. Definite-assignment markers on renderer, scene, camera, post, fuzz, juice, puddle, mirror, bits, root, floor and sky record their existing asynchronous setup lifecycle. No non-null expressions added for other values.
- Asset fix: tray.ts uses new URL('../tray.css', import.meta.url) and new URL(`../previews/${id}.webp`, import.meta.url). The extra ../ reaches fruit/tray.css and fruit/previews/ from fruit/dist/main.js.
- Verification: npm run build passed. npm run check reports ok fruit/tsconfig.json and 0 Fruit errors. node --test tests/fruit-*.test.mjs passed 13 of 13. git diff --check passed.
- Outside Fruit: the full check has one error at shared/edgecity/models.js:201: TS2322, number is not assignable to 0 | 1. Left untouched.
- Open: frame check in the in-app pane (Claude), review (Gemini), then commit (Claude). Bean remains in progress.

## Report 2

- cloneNode restores uniform remapping and onBeforeRender for every Mesh and InstancedMesh. A typed ShaderMaterial local supplies uniforms.
- build restores geometry and material disposal for every Mesh. A Material cast types the existing single-material path.
- dropPiece restores disposal for every object with a material. The existing in-operator narrows the object and a Material cast types disposal.
- pick0 falls back to FRUITS[0].id again. A guard handles the empty-registry type without changing valid runtime behavior.
- These fixes add three material casts in main.ts.
- npm run build passed. npm run check reports ok fruit/tsconfig.json and 0 Fruit errors. The sole failure remains outside Fruit: shared/edgecity/models.js:201 TS2322, number is not assignable to 0 | 1.
- node --test tests/fruit-*.test.mjs passed 13 of 13. git diff --check passed.

## Report 3

Removed the 19 stale fruit/*.js modulepreload lines; kept the shared and three.js preloads and added no dist preload.

## Report 4

- Restored null-material skipping in dropPiece with the requested material truthiness check.
- fruitSound now derives AudioKit from shared stim.js audioKit; all required fields exist.
- docs/toys/fruit.md now says Main shelf toy, includes mango and avocado stones, and includes papaya seeds. The Fruitsnee draft line is unchanged.
- npm run build passed. npm run check reports ok fruit/tsconfig.json and 0 Fruit errors. The only failure remains shared/edgecity/models.js:201 TS2322, outside this bean.
- node --test tests/fruit-*.test.mjs passed 13 of 13. git diff --check passed.

## Summary of Changes

- 28 modules move from fruit/*.js to fruit/src/*.ts; esbuild bundles fruit/dist/main.js. Strict: 731 errors to 0.
- Kept: definite-assignment markers on 12 setup values (null becomes undefined before setup; only ?qa reads them), three material casts and instanceof checks that keep HEAD's behaviour, guards on paths that cannot happen.
- tray.ts reaches tray.css and previews/ from dist/. index.html drops 19 stale module preloads.
- Tests import fruit/src/*.ts: 13 pass. docs/toys/fruit.md: src paths, main shelf, mango and avocado stones, papaya seeds.
- Crew: Kimi 1 ported; Claude checked logic (esbuild-stripped compare) and the frame; Gemini reviewed.
