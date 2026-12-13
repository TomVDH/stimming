---
# stimming-z4k3
title: 'FX lab Ocean: Storm Passage style splashes for Spindrift, legs and rig impact'
status: completed
type: task
priority: normal
created_at: 2026-12-13T12:01:28Z
updated_at: 2026-12-13T12:50:44Z
---


Tom, 2026-12-13: take the foam splashes from heldeneye/storm-passage (MIT) as our Spindrift, and add leg and geometry impact.

- [x] shared/splash.ts: GPU ring-buffer spray (plumes and drops), lifted from Storm Passage spray.ts and spindrift shaders; procedural plume mask in place of spray.jpg
- [x] seascape.ts: Spindrift on splash.ts (breaking crests near the eye, gale spindrift); legs throw impact spray
- [x] Ocean card wiring and tips; CREDITS.md line; docs
- [x] Check in headless Edge: calm, rough, gale, legs; no console errors

## Summary of Changes

- `shared/splash.ts`: GPU ring-buffer spray, after Storm Passage (MIT). Torn plumes and fine drops; drag, wind, gravity, growth and fade run on the GPU. The plume mask is procedural streaked noise; `spray.jpg` is not used.
- `shared/seasplash.ts`: crest spray near the eye, gale spindrift, and impact spray on posts. A slam sends a sheet up a leg; a washing crest or a fast sea heaps white at its foot.
- `shared/seascape.ts`: Spindrift runs on seasplash; legs in the fluid splash with Spindrift on or off. New legs no longer warm the fluid, so the wake builds up while Play runs (Tom, 2026-12-13).
- Ocean card tip, `fxlab/AGENTS.md`, `shared/AGENTS.md`, CREDITS.md and the credits page. `shared/crestspray.ts` stays, unused.
- The sea surface shader is unchanged.
