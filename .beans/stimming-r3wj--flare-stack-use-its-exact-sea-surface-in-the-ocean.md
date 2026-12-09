---
# stimming-r3wj
title: 'Flare stack: use its exact sea surface in the Ocean FX card'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-09T23:05:24Z
updated_at: 2026-12-09T23:06:06Z
---

Correct the Ocean FX card to use the exact Flare Stack surface shader bundle, not a separately invented plane shader or simplified seaAt(). Move the actual sea shader definitions/recipe into a shared API, have Flare Stack and the FX Lab card use that same API, and preserve the reference frame.

## Scope guard

- Use the actual Flare Stack shader definitions and sea recipe from `flarestack/src/sea/sea.ts` / `spectrum.ts`.
- Do not write another water plane shader or simplified `seaAt()`.
- The card must render the same surface bundle that Flare Stack imports.
- Factor only the Flare Stack-specific foam/rig inputs that cannot be used in the lab; document those explicitly.
- Tom explicitly corrected this scope on 2026-12-09. Shared/visible changes are authorized; use a worktree and PR.
