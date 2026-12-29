---
# stimming-lrq6
title: 'Car wash: mirror shows the tunnel behind: the door, the lamps passed, the wet rear glass'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T11:47:31Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The mirror holds one still dark-blue picture for the whole run. Only the Headlights moment changes it.

**Change:** Draw the view behind in the mirror: the lit door that falls back, each lamp after the car passes it, the night at the exit.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "The mirror")
- [x] The change, alone: the mirror shows the lit door, which gets smaller as the car goes on, and one bar for each lamp the car has passed (`carwash/src/post/pane.ts`). The night at the exit is not drawn.
- [x] A look in motion; Tom's verdict: keep, all four changes (2026-12-25)
- [x] Toy doc updated: checked at the close

Looked in the app pane at foam, rinse and blowers, Strange None: the door is a warm square that gets smaller; the passed lamps stack above it as a ladder of pale bars. No console errors; tsc clean. Not looked at: the entry, the exit and the desert, and the Headlights moment.

Second change (Tom, 2026-12-25: "Keep, shape the door"): the mirror draws the tunnel's walls, wet floor and roof back to the end wall; the door is an opening in a dark frame, with the warm lot behind it and dark ground low in it. Looked at two places in the wash: the tunnel shows as bands that step back to the door. The bands have hard edges. No console errors; tsc clean.

Third change (Tom, 2026-12-25: "Keep, soften the bands"): the light on the tunnel shell rises and falls smoothly along its length. Looked at the mitters and one later stop: the hard frames are gone; soft steps stay near the door. No console errors; tsc clean.

Fourth change (Tom, 2026-12-25: "Keep, exit night next"): past the exit the mirror shows the building as a dim wall in the night, its door lit with the tunnel and lamps inside, and the apron that takes the door's light. Looked at the exit and the desert stops: at the exit the wall fills the mirror and the door is large; in the desert the building is small with a bright door. No console errors; tsc clean. Not looked at: the Headlights moment, the entry.

## Summary of Changes

The mirror shows the view behind: the tunnel with soft light, a framed door with the warm lot behind it, one bar for each lamp passed, and past the exit the building in the night with its lit door.
