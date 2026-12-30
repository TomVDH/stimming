---
# stimming-9moe
title: 'Car wash: Film: grain, exposure and bloom come from the shared Film, not the toy''s Look rows'
status: todo
type: task
tags:
    - visible
    - copy
    - toy:carwash
created_at: 2026-12-24T11:43:14Z
updated_at: 2026-12-24T11:43:14Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The toy has its own Look rows (Exposure, Bloom, Grain) and its own final pass. `shared/film-gl.ts` gives Film on raw WebGL2.

**Change:** Run the frame through the shared Film. Keep Tom's Look values (1.12, 1.07, 0.12) as the toy's preset.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no (an extension needs Tom's yes) | yes: the toy's own grain and final pass |

Read `docs/standards/shared-fx.md` and the Film card first.

- [ ] Tom picks it
- [ ] The change, alone
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated
