---
# stimming-izlx
title: 'Train Ride: TypeScript port and route-neutral engine'
status: in-progress
type: feature
priority: normal
created_at: 2026-11-30T02:06:41Z
updated_at: 2026-11-30T02:30:48Z
blocking:
    - stimming-qvct
---

Tom, 2026-11-29: Train Ride gets modules and proper scaffolding before a second ride (Schiphol to Brussel Zuid) is built on the same engine.

Plan: port the 7,722-line inline script to strict TypeScript in trainride/src/ (as Railgun), with no visible change. Move every Swiss fact into one route pack, trainride/routes/zurich.ts.

## Checklist

- [x] Capture reference frames before any edit (fixed position, hour, weather, seed; three sizes)
- [x] Scaffold: tsconfig.json, src/main.ts, src/README.md; the page loads dist/main.js
- [x] Move the script into modules (route, world, sky, ride, cabin, sound, view)
- [x] Strict types; npm run check shows 0 errors
- [ ] Route pack: stretches, station kinds, stops, start, lake colours, set pieces, file paths
- [ ] Same frame against the reference captures
- [ ] detail() replaces the slow-frame watch
- [ ] Docs: docs/toys/trainride.md, modularize.md, ports.md
- [ ] Tom rides it live

## Port proof, 2026-11-29

- A probe page fixes Math.random, the clock and rAF, then grabs two frames per view.
- Nine views: Enge noon, the lake by evening rain and clear night, the Linth plain in mist, the Walensee in drizzle, the first tunnel, Murg in night fog, a tablet and a phone size.
- Inline page against the 42-module bundle: 0 pixels differ in all 18 frames.
- Typing changed no JavaScript: each file compiles to the same output as before typing, and the bundle is byte-identical to the proven one.
- tsc on trainride/tsconfig.json: 0 errors; no any, no ts-ignore.
