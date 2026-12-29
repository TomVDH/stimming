# `megacity/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Megacity Procedural (three.js 0.170): a city of real 3D buildings on a street grid, built from code.
- `city.js` is the door: `makeMegacity(U, keep, options)` returns a group, its uniforms and `update(t)`.
- An optional `land(u, v)` test keeps blocks, streets and traffic on land (Albedo's island).
- Under it: the model kinds (`models.js` cranes and towers, `midrises.js`, `giants.js`, `lowrises.js`, `works.js`, `rigs.js`, `vehicles.js`, `atmos.js`), `vancouver.js` (finished Vancouver residential towers, not under construction: `VAN_TOWERS` point, slim, corner, pair, stepped on townhouse podiums; `makeVanTower` real boxes with a glass plane per face for `near/rooms.js`, `vanTowerFar` lean masses with an `aCell` attribute; Sonder is the first user), their kit (`parts.js`), the merger, the three LODs and the city shader (`protos.js`), the street grid (`roads.js`).
- Every model is under construction, repair or demolition.
- `near/` is the near kit, close-up parts at the hero's fidelity (Tom, 2026-12-06: "Near kit, not hero"): `block.js` (`makeBlock`, a wrapped neighbour block; `tarpFS`, the tarp's fragment shader), `wall.js` (`sideWall`; a room behind each window by interior mapping, with TV flicker in the screen rooms on `opts.clock`), `rooms.js` (rooms behind glass with their state in one data texture, the room book: `makeRoomBook`, `KIND`, `roomPatch`, `roomUniforms`, `ROOM_FAR` for far windows; Sonder is the first user, `wall.js` still has its own copy), `layout.js` (furnishes each room once in JS: `layRoom`, `makeLayouts`; `rooms.js` draws the result), `facade.js` (`makeFacade`, a wrapped tower with no cloth sim), `street.js` (`makeStreet`), `lot.js` (`makeLot`, a construction lot), `cones.js` (`makeCones`, road cones in one set of instances).
- `makeBlock` and `makeFacade` take the scene's uniform bag; their JSDoc names the uniforms.
- Its bench is `citylab/`; the Near kind shows the near kit.
- Tarp wrap is the reference: its own choices are in `tarpwrap/city.js`.
- The prop emitters in `atmos.js` are low quality and off in Tarp wrap.
- No `shaderbench/` card.
