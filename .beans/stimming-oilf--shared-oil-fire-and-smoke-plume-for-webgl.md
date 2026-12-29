---
# stimming-oilf
title: 'Shared: oil fire and smoke plume for WebGL'
status: in-progress
type: feature
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-13T06:30:00Z
updated_at: 2026-12-14T20:13:33Z
---


Tom, 2026-12-12: "Okay let's do it," on the four lifts in the FX catalogue doc (https://claude.ai/artifact/XrSwQZpbq2p7Z7yfozb2TZ). Flare stack's oil fire and plume were written as free modules, marked to move to shared/oilfire.ts after Tom's yes.

## Checklist

- [x] shared/oilfire.ts: OIL_BODY, OIL_FIRE and PLUME, the GLSL word for word from flarestack/src/fx
- [x] Flare stack imports them from shared; its src/fx files are gone (same strings, same frame)
- [x] Build, type check (98 projects, 0 errors) and a GLSL ES 3.00 compile
- [x] Docs: shared/AGENTS.md, shared-fx.md, docs/toys/flarestack.md
- [ ] FX lab card (needs a three.js canvas with volTex): after Tom's look
- [ ] Tom checks Flare stack's fire and plume look unchanged
