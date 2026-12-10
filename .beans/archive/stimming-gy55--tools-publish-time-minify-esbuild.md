---
# stimming-gy55
title: 'Tools: publish-time minify (esbuild)'
status: completed
type: task
priority: normal
created_at: 2026-12-01T02:13:16Z
updated_at: 2026-12-01T02:40:14Z
---

The Pages build minifies JS, CSS and inline HTML scripts/styles in _site and drops comments. Source stays untouched. Tom, 2026-11-30: publish only, inline JS/CSS only, no new library.

- [x] tools/minify.mjs
- [x] Workflow step and build.mjs minify
- [x] Test on a scratch _site
- [x] Docs
- [x] Live check after deploy

## Summary of Changes

tools/minify.mjs minifies JS, CSS and inline scripts and styles in _site with esbuild and removes comments. Pages runs it after assembly. build.mjs minifies TypeScript bundles outside --dev. First deploy: 1166 files, 33.75 MB to 23.62 MB. Menu, Railgun, Star Chart, Cauldron and Window seat load live with no console errors.

## Fix

keepNames added one-letter global helpers to classic scripts (255 pages). Classic scripts now minify without keepNames; modules keep it.

- [x] Sweep every toy live for console errors

Sweep 2026-11-30: 172 toys loaded live in frames, 5 s each. One error: Deep Vent draw() runs on resize before its programs exist (not a minify fault). A few 404s, sources not kept. postcard is in toys.json with no page.

## Elective
Tom, 2026-11-30: minify is elective, off for now; a fuller investigation comes later. Pages runs it only with repo variable MINIFY=on; build.mjs only with MINIFY=1.
