---
# stimming-izlx
title: 'Train Ride: TypeScript port and route-neutral engine'
status: in-progress
type: feature
priority: normal
tags:
    - toy:trainride
created_at: 2026-11-30T02:06:41Z
updated_at: 2026-12-14T20:12:14Z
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
- [x] Route pack: stretches, station kinds, stops, start, set pieces (trainride/ride.json); data loads relative to the page
- [x] Same frame against the reference captures (port and route pack)
- [ ] detail() replaces the slow-frame watch
- [ ] Docs: docs/toys/trainride.md, modularize.md, ports.md
- [ ] Tom rides it live

## Port proof, 2026-11-29

- A probe page fixes Math.random, the clock and rAF, then grabs two frames per view.
- Nine views: Enge noon, the lake by evening rain and clear night, the Linth plain in mist, the Walensee in drizzle, the first tunnel, Murg in night fog, a tablet and a phone size.
- Inline page against the 42-module bundle: 0 pixels differ in all 18 frames.
- Typing changed no JavaScript: each file compiles to the same output as before typing, and the bundle is byte-identical to the proven one.
- tsc on trainride/tsconfig.json: 0 errors; no any, no ts-ignore.

## Route pack, 2026-11-29

- trainride/ride.json holds every fact the engine used to name: short names, the terminus and the end, the start, station kinds, the stretches, the city lights, the light sectors, the motorway stretch, the ferry, the far-shore lights.
- The engine code names no place.
- Lake colours stay keyed to the stretch kinds (big lake, plain, mountain lake); a flat line needs its own kinds (Phase 4).
- Proof: 0 pixels differ in 18 frames against the inline-page references.

## Left, 2026-11-29

- detail() for the slow-frame watch: a perf change, judged live with Tom, one at a time.
- Tom rides the ported page live.
