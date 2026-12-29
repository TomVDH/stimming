---
# stimming-0j7i
title: 'Star Chart: type drawings.ts'
status: in-progress
type: task
tags:
    - toy:starchart
created_at: 2026-12-08T06:26:49Z
updated_at: 2026-12-23T07:00:00Z
---

drawings.ts ships with @ts-nocheck: it was ported from the preview sheet's JavaScript (stimming-dg4m). Give it strict types per docs/standards/typescript.md (no any), then drop the header. The preview sheet's copy stays JavaScript.

- [x] Types for the kit: sphere, world spec, context, the sky kit helpers
- [x] A typed record for the objects: note and draw(c, r)
- [x] Drop @ts-nocheck; npm run check reports 0 errors

2026-12-23: types only. All 51 drawings match main byte for byte at 20, 64 and 200 px, in colour and in black and white.
R Leporis passed `fill-rule` where the opacity goes, so it never reached the page; the dead argument is gone.
Planetarium and Deep Field keep their untyped copies of the kit.

- [ ] Tom's look
