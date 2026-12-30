---
# stimming-22az
title: 'Megacity: take in the Robot car park''s parts, the garages, trees and street'
status: todo
type: feature
tags:
    - toy:carpark
created_at: 2026-12-24T09:22:02Z
updated_at: 2026-12-24T09:22:02Z
blocked_by:
    - stimming-3d02
---

Tom, 2026-12-24, on Robot car park: "all of these things are exceellently made and can become art of the megacity packet we have made -- like the trees etc -- make a bean to merge that".

The packet is `shared/megacity/`; its bench is `citylab/`. The parts are in `carpark/src/`.

## Parts to move

- **Street:** trees (`scene/trees.ts`), lanes, kerbs and turntable (`scene/lanes.ts`), barrier (`scene/gate.ts`), entrance door with its signal (`scene/door.ts`), beacon (`scene/beacon.ts`), soil in layers (`scene/soil.ts`)
- **Garages:** Tower, Sunk shaft, Glass silo, Screw tower, as buildings that a city can place
- **Surfaces:** steel, concrete, paint (`scene/steel.ts`, `scene/cast.ts`)
- The cars are shared already (`shared/cars.js`, `shared/cars-tsl.ts`)

## What to settle first

- The Megacity runs on WebGL. The car park runs on WebGPU with TSL materials. The geometry can move as it is; the materials need a version for each renderer.
- The parts add themselves to the car park's scene when they load. In the packet, each one becomes a `make...` function that returns a group.
- A garage has far more triangles than a city lot can take. It needs the near kit's place for close views and lean far levels for the skyline.
- Robot car park must look the same after the move.

## Steps

- [ ] Plan: which part goes where (near kit, street, a building kind), and Tom's yes
- [ ] The trees first: the module, a citylab view, Robot car park as its first user
- [ ] The street parts
- [ ] The four garages as buildings, with far levels
- [ ] One megacity toy uses a part; Tom picks which toy
- [ ] `shared/AGENTS.md` lists the new parts
- [ ] Tom's verdict
