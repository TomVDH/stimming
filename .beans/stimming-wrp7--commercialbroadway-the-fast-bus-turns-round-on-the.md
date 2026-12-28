---
# stimming-wrp7
title: 'Commercial–Broadway: the fast bus turns round on the road north of the trench'
status: completed
type: task
priority: normal
created_at: 2026-12-28T01:42:12Z
updated_at: 2026-12-28T01:48:58Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "Buses on that road"

After Street View (July 2024) and the map: the fast bus leaves the Drive, waits at the south kerb of the road, and comes back to Broadway over a short bridge.

- [x] One way from the Drive to Broadway, and one bus that drives all of it
- [x] The buses wait in a row, with their doors shut and nobody but the driver
- [x] The road joins the Drive and Broadway
- [x] The buses go when the strip sinks
- [x] Tests and docs

## Summary of Changes

lanes.ts has the way layover and the table NEXT: a bus goes over from ends to waits to starts, where the lines lie on each other. traffic.ts drives it, with 8 fast buses in place of 5. The strip has round kerbs at both ends, a junction with the Drive and a bridge to Broadway. A bus on the strip is hidden while the strip is sunk.

Found, not changed: from behind, the painted lines and the traffic of the Drive past the bridge stay in the air when its road sinks.
