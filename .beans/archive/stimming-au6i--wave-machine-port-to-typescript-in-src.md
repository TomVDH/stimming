---
# stimming-au6i
title: 'Wave machine: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:wavemachine
created_at: 2026-12-07T22:09:24Z
updated_at: 2026-12-14T20:10:09Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] wavemachine/*.js moved to wavemachine/src/*.ts; wavemachine/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in wavemachine
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `node tools/portcmp.mjs wavemachine`: 4 of 4 files the same, clean.
- `npx tsc -p wavemachine/tsconfig.json --noEmit`: exit 0, 0 errors.
- `wavemachine/src/main.ts:3`: `stage as mark` is the existing import alias.
- `wavemachine/src/main.ts:4`: `intro as playIntro` is the existing import alias.
- `wavemachine/src/main.ts:54`: `as HTMLElement` types the stage element guaranteed by the page.
- `wavemachine/src/main.ts:62`: `as HTMLElement` types the failure element guaranteed by the page.
- `wavemachine/src/main.ts:128`: `as EventListener` crosses the DOM event listener boundary for shared pointer events.
- `wavemachine/src/main.ts:208`: `as HTMLElement` types the failure element guaranteed by the page.
- `wavemachine/src/main.ts:58`: `null!` preserves the scene's null initial value before asynchronous setup.
- `wavemachine/src/main.ts:123`: `pointer.side!` is set during pointer down before a press can release.
- `wavemachine/src/scene.ts:3`: `* as THREE` is the existing namespace import.
- `wavemachine/src/scene.ts:233`: `rods.instanceColor!` is assigned during scene setup before rod updates.
- `wavemachine/src/sound.ts:88`: `null!` preserves the voices' null initial value before audio setup.
- `wavemachine/src/sound.ts:114`: `kit.out!` is checked by `voices()` before any shot can play.
- Definite assignment declarations `let x!: T`: none.
- Guards added: none.

DONE stimming-au6i

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (wavemachine/sim.js, scene.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
