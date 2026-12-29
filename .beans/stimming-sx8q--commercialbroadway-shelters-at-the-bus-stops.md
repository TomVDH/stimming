---
# stimming-sx8q
title: 'Commercial–Broadway: shelters at the bus stops'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T23:35:06Z
updated_at: 2026-12-27T23:39:05Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "lets add the bus stops"

Seen in Street View (July 2024). Looked at only; nothing is copied. No names, numbers or adverts.

- [x] Two shelters on the Drive to the north, beside the brick house
- [x] A double shelter on the Drive to the south, beside the glass bank
- [x] A long canopy on posts on Broadway to the west
- [x] People wait under the roofs, and nobody walks through the glass to a bus
- [x] A lamp under each roof, and dry ground in the rain

## Summary of Changes

The places stand in transit/src/broadway/shelters.ts and the shapes in scene/shelters.ts. The stops to the east, on the Drive's bridge and on Broadway's bridge have a sign alone, as in Street View. A person who waits goes straight to a door, so clearToDoor in people.ts lets nobody wait where the glass is in the way.
