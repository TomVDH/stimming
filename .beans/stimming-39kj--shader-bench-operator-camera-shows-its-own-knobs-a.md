---
# stimming-39kj
title: 'Shader bench: Operator camera shows its own knobs and links to Lens and Film'
status: completed
type: task
priority: normal
created_at: 2026-12-27T07:02:47Z
updated_at: 2026-12-27T08:09:07Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Own knobs only, link the rest'. Today the card has 96 knobs; 50 are Lens's and 33 are Film's. Toys' Dev sheets do not change.

- [x] The card shows the operator's own knobs only
- [x] Lens and Film show as links to their cards
- [x] Seen in the pane

## Summary of Changes

- The panel shows 16 knobs in five groups: Hand, Snap zoom, Follow, Focus, Test scene. The 80 Lens and Film knobs are hidden (`hide` in `shaderbench/operatorcard.js`); their figures, modes and marks are off the card.
- The Lens and the Film still run behind the operator. Their values stay on the card, so the Camera row still sets them and the picture is the same. Reset still knows them.
- The facts line has two links, Lens knobs and Film knobs (`more` on the card, `card:<id>` in `cardFacts`). A click opens that card.
- The Camera row's tip says where to tune one knob.
- Toys' Dev sheets do not change: no `shared/` file changed.
- Seen in the pane: the card on Albedo with the five groups, the read-outs (focal length, aperture, focus, shutter, exposure time), the two links; Lens knobs opens Lens.
- Limit: a value set on the Lens card does not carry to this card. Each card keeps its own values.
- Fonts: no type change.
