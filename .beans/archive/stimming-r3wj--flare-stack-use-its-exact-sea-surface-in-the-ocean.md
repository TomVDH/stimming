---
# stimming-r3wj
title: 'Flare stack: use its exact sea surface in the Ocean FX card'
status: completed
type: feature
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-09T23:05:24Z
updated_at: 2026-12-14T20:07:52Z
---


Correct the Ocean FX card to use the exact Flare Stack surface shader bundle, not a separately invented plane shader or simplified seaAt(). Move the actual sea shader definitions/recipe into a shared API, have Flare Stack and the FX Lab card use that same API, and preserve the reference frame.

## Scope guard

- Use the actual Flare Stack shader definitions and sea recipe from `flarestack/src/sea/sea.ts` / `spectrum.ts`.
- Do not write another water plane shader or simplified `seaAt()`.
- The card must render the same surface bundle that Flare Stack imports.
- Factor only the Flare Stack-specific foam/rig inputs that cannot be used in the lab; document those explicitly.
- Tom explicitly corrected this scope on 2026-12-09. Shared/visible changes are authorized; use a worktree and PR.

## Summary of Changes

- The Ocean card now renders Flare stack's own sea surface (`shared/ocean-surface.ts`) and recipe (`ocean-recipe.ts`, `ocean-sky.ts`) through a new bundle, `shared/seascape.ts`. The invented plane shader and simplified `seaAt()` are gone.
- Optional layers, both Flare stack's own code: Rig legs (the foam fluid, now configurable: domain 64 to 1024 m, grid 256 to 1024 cells, solver steps, eddies, foam life, drift, leg radius) and Spindrift (`crestspray.ts`).
- The card has an orbit camera: Yaw, Pitch, Distance, drag and wheel on the picture, double click to reset.
- Moved to `shared/`: `foamfluid.ts`, `spray.ts`; new: `crestspray.ts`. Flare stack imports them and keeps its behaviour (parity test on the roller maths; the toy loads clean in calm and in a storm).
- Names follow `docs/standards/shared-fx.md`: no toy name in a file name.
- Left out of the lab, on purpose: the rogue wave and the rig's flame, bolt and haze light.
- Follow-ups: `stimming-orvy` (Flare stack onto the bundle), `stimming-wnc7` (one flare engine).
