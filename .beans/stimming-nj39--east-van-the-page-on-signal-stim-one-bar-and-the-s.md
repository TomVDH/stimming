---
# stimming-nj39
title: 'East Van: the page on Signal Stim: one bar, and the shared Dev sheet'
status: completed
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-28T01:01:50Z
updated_at: 2026-12-28T01:24:00Z
parent: stimming-fyt4
---

Tom, 2026-12-27: "lets make dwntown realistic size - let's also clean up the scene nad bring it inside signal stimming ui incl dev menu -- lots of tweaking to do -- is this using shared shader ards?"

- [x] Downtown at its true size and place
- [x] One Signal Stim bar for all six stops: Place, Solo, Time, Hour, Weather, Settings, How to play
- [x] The shared Dev sheet: a group for each module, values that stay, Copy FX, Reset
- [x] A short credit line on the picture; the full lines under the stage and on the Credits page
- [x] Clean up the scene: switches in Dev, and a calmer start
- [x] Tests, docs

## Summary of Changes

- Downtown stands at its true place and size. The far shore is still composed.
- `index.html`: Signal Stim's bar for all six stops, the shared Dev sheet, the stage and the page under it. The old buttons, readout and credit box are gone.
- `view-dev.js`: every tunable value and its row. The rows of shared modules come from their fronts.
- `pack.py` names eleven sets of parts; the Scene group shows or hides them. Petals on the lane, asphalt patches and wires to the houses start hidden.
- Roofs past 115 m have rows of uneven tone and a pale ridge.
- The local server drops files when many load at once. The page loads again by itself twice, then says so.
- Not done: no intro (`toyLoad`), and the exposure, the traffic and the scene are the toy's own rows, not shared cards.
