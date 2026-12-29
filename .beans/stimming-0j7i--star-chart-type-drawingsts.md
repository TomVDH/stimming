---
# stimming-0j7i
title: 'Star Chart: type drawings.ts'
status: todo
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-08T06:26:49Z
updated_at: 2026-12-14T20:06:59Z
---


drawings.ts ships with @ts-nocheck: it was ported from the preview sheet's JavaScript (stimming-dg4m). Give it strict types per docs/standards/typescript.md (no any), then drop the header. The preview sheet's copy stays JavaScript.

- [ ] Types for the kit: sphere, world spec, context, the sky kit helpers
- [ ] A typed record for the objects: note and draw(c, r)
- [ ] Drop @ts-nocheck; npm run check reports 0 errors
