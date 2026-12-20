---
# stimming-vu0e
title: 'Water: whitewater rules from FLIP Fluids; a baked splash'
status: todo
type: task
created_at: 2026-12-20T07:15:29Z
updated_at: 2026-12-20T07:15:29Z
parent: stimming-hhw0
---

Tom, 2026-12-19: "What a bout flip fluids -- light wrangler -- gobos etc"; he answered "ok" to this proposal.

FLIP Fluids 1.8.8 (GPL-3; methods only, credited) is too heavy to run live. Its whitewater model is worth a port:
- emitters: wave crest, turbulence, dust near a boundary
- foam, spray, bubbles and dust, each with lifespan, drag and buoyancy
- foam: layer depth, advection, preservation

Own modules to extend: `foamfield.ts`, `foamfluid.ts`, `crestspray.ts`, `splash.ts`, `spray.ts`.

- [ ] Emission and lifespan rules in the foam and spray modules
- [ ] Spike: one short splash baked in Blender, played from a small texture
- [ ] Tom looks
