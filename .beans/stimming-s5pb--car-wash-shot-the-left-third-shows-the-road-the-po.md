---
# stimming-s5pb
title: 'Car wash: shot: the left third shows the road, the poles and the wires'
status: in-progress
type: task
priority: normal
tags:
    - visible
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T10:34:19Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** On 16:9 the left third of the shot is black. The road and the telephone poles from the doc do not read; two poles show as thin lines.

**Change:** Let a little sky light and the sign's spill show the road edge, the poles and the sagging wires.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Keep, next shot"; Claude took this one)
- [x] The change, alone: the neon sign's spill on the lot is four times as strong (the lamp loop in `carwash/src/scene/outside.ts`)
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated

Looked in the app pane at 1280 x 720: a faint red-violet pool lies on the concrete left of the booth. The road, the far poles and the wires are still dark: the road is tar under starlight only. tsc clean.

Next option: more starlight on the road and the desert left of the lot, or a pale sand verge and the centre line.

Tom, 2026-12-25: "Yes, add starlight". Second change: the ground left of the lot gets four times the starlight (`sfShade` sky term, a blend over 3 m at the lot's edge). Looked at 1280 x 720: the road, its centre line, the desert past it and the poles show. The wires still do not show. The road's near edge reads as a hard line. tsc clean.
