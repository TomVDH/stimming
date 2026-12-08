---
# stimming-s7lz
title: 'Access: reliable review saves and working previews'
status: completed
type: feature
priority: normal
created_at: 2026-12-02T04:13:14Z
updated_at: 2026-12-05T20:15:00Z
---

Fix and clarify review persistence; add sticky toy preview, deletion markers for settings fields, and icon/bar previews in the Feedback desk.

## Checklist

- [x] Save directly to the per-toy source record and rebuild the master on the dev server.
- [x] Add a sticky toy-preview scroll lock.
- [x] Add reversible deletion markers for controls and help rows.
- [x] Put icon and live bar previews beside the review workflow.
- [ ] Verify persistence, preview controls, responsive layouts, syntax and type checks.

## Verification

Syntax, full Node suite (420 tests, including `tests/feedback-preview.test.mjs`), and TypeScript checks pass. Browser interaction and responsive visual checks still need Tom in the browser.

## Preview Eye & Live Patch Fix

Root causes fixed in `accesslab/feedback-preview.js`, `accesslab/panels/feedback-controls.js`, and `accesslab/panels/feedback.js`:
1. `previewEye()` called `document.createElement('svg')` instead of `document.createElementNS('http://www.w3.org/2000/svg', 'svg')`, so eye icons rendered blank.
2. Toy copy & accent fields and collapsed section headings lacked preview eyes, and control eyes only appeared after clicking Preview.
3. `shared/signal.ts` caches `toy` once from `__stimToys`, so `api.applyToy()` did not update live bar accent or Help pane 1 quip. Added accesslab-only `patchSignalDOM()` and `buildPreviewSpec()` to patch `.intro`, `.sg-ui` accent tokens, Bar/Settings labels and deletions, and Help pane 1 and 2 in both `#frame` and `#barFrame`.

## Persistence

`npm run dev` accepts local-only review writes. Save toy JSON writes `docs/inventory/<id>.json`, validates controls, and rebuilds `docs/inventory.json`. The endpoint passed a real write-and-collate check with a temporary record. Commit and push remain explicit.

## Bar Preview Fix & Layout Pass

Root causes found in `syncBarPreview()` inside `accesslab/panels/feedback.js`:
1. Injected CSS omitted `body > .wrap > main { height: 100% !important }`, causing `.stim-frame` and `.stage { height: 100% }` to collapse to 0 px and clip `.sg-ui` under `overflow: hidden`.
2. Hiding `.intro` with CSS kept it in the DOM, leaving `shared/signal.ts` stuck in `set({ off: true })` (`bar.inert = true`, `data-off`) until its 12 s timeout.
3. Without a keep-alive event while open, Signal Stim's 8 s idle timer hid the bar; and the 280 px iframe height cramped Settings and How to play sheets.

Fixed by sizing the full `html > body > .wrap > main > .stim-frame > .stage` chain to 100%, removing `.intro` from the iframe DOM so Signal Stim runs its native `arrive(true)`, raising the preview height to `clamp(360px, 46vh, 460px)`, keeping it awake only while open, and unloading cleanly (`about:blank`, clearing timers and observer) on close, toy switch, or unmount. Restored the full-width desktop stage with icons beside, stacked fields below, all headers collapsed by default with `Collapse all`, and Bar Preview moved up under Verdict & notes.

- [x] Add a temporary live viewport preview for edited toy copy, accent and Help intro.
- [x] Explain control type and location in plain language, including the toy surface.

- [x] Add loaded-preview eyes to the visible Settings rows and Help intro heading.

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (32 commits). Any open live check moved to stimming-yg2v.
