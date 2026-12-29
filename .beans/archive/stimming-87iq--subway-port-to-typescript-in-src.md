---
# stimming-87iq
title: 'Subway: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:subway
created_at: 2026-12-07T18:32:34Z
updated_at: 2026-12-14T20:06:44Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in subway/index.html to subway/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in subway
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs subway`: `SAME 1036 lines`, 0 diffs.
- `npx tsc -p subway/tsconfig.json --noEmit`: exit 0, 0 errors.
- `subway/src/main.ts:14`: definite assignment for `markReady`, assigned by the promise executor before use.
- `subway/src/main.ts:26`: two `as string` casts narrow the stored shot at the settings boundary.
- `subway/src/main.ts:27`: `as string` narrows the stored speed after the null check.
- `subway/src/main.ts:440`: `as Triple` supplies the three component contract at the Three color boundary.
- `subway/src/main.ts:873`: non-null assertion for the stage element guaranteed by the page HTML.
- `subway/src/main.ts:877`: definite assignment for the renderer assigned in setup or thrown before use.
- `subway/src/main.ts:881`: `as HTMLElement` narrows the guaranteed failure element for its `hidden` property.
- `subway/src/main.ts:958`: `as AudioBuffer` narrows audio-kit noise on the initialized voices path.
- `subway/src/main.ts:961`: `as GainNode` narrows the audio-kit output at the Web Audio boundary.
- `subway/src/main.ts:962`: `as AudioBuffer` narrows audio-kit noise on the initialized voices path.
- `subway/src/main.ts:972`: `as AudioBuffer` narrows audio-kit noise for a sound burst.
- `subway/src/main.ts:978`: `as GainNode` narrows the audio-kit output at the Web Audio boundary.
- `subway/src/main.ts:979`: `as AudioBuffer` narrows audio-kit noise for a sound burst.
- `subway/src/main.ts:987`: `as GainNode` narrows the audio-kit output at the Web Audio boundary.
- `subway/src/main.ts:993`: `as AudioContext` narrows the live audio context after `voices()` succeeds.
- `subway/src/main.ts:1006`: `as AudioContext` narrows the context after the existing guard.
- `subway/src/main.ts:1014`: `as string` narrows the URL setting before numeric conversion, with the original fallback preserved.
- `subway/src/main.ts:1086`: `as HTMLElement` narrows the guaranteed failure element for its `hidden` property.
- No guards added.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
