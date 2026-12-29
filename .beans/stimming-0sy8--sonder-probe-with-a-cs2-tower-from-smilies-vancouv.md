---
# stimming-0sy8
title: 'Sonder: probe with a CS2 tower from Smilies'' Vancouver Condos Pack and Sonder''s rooms'
status: in-progress
type: task
priority: normal
tags:
    - sonder
    - toy:sonder
created_at: 2026-12-17T21:06:03Z
updated_at: 2026-12-20T06:18:56Z
parent: stimming-msj1
---

A local probe page (sonder/van-build-probe.html) shows the High001 L5 5x4 tower from Smilies' Vancouver Condos Pack (Paradox Mods 140938) with Sonder's room shader behind its 1,324 panes.

Tom says Smilies gave approval for the use.
The tower data is baked locally by sonder/bake/cs2/probe.py into sonder/bake/raw/cs2/, which git ignores. Nothing of the pack is committed.
The bake chains panes on one floor that meet edge to edge, then splits each chain into rooms: living rooms span two panes, narrow rooms are kitchens or studies, the street floor holds shops. One chain start keeps one split on every floor, so flats stack.

Before it ships: a credits row and the credits page (what, by Smilies, the permission, link), the baked data in the repo, and three from the importmap CDN, not node_modules.
Open: one corner pane shows a white strip; rooms on faceted bends use each pane's own frame.

## Progress, 2026-12-17

- [x] Floor plan (Tom: 'Start with the floor plan'): seven hand-drawn flats round a core in `sonder/van-build-plan.js`, 34 floors, a step back from floor 30
- [x] One mesh per window column: about 110 meshes in place of 1,324; 3 to 5 ms a frame at 1024x768
- [x] White strip gone at the corner pane where it stood
- [ ] Street floor and the north windows of the roof floor still use the chained rooms
- [ ] Pack the model data
- [ ] Balcony furniture
- [ ] Written approval from Smilies, CREDITS.md and the credits page
- [x] The tower stands in Sonder as the one main tower, our own towers round it (Tom: 'our vancouver tower as sole main tower and retain our own made ones as the other primary towers'); local only, `?main=own` shows ours, and a machine without the data falls back to ours
- [x] One pair of curtains a room, not one a pane (Tom: 'a lot of slats')
- [x] Hallways and rooms behind doors differ (Tom: 'every hallway now has the same wall art')
- [x] The bedside lamp has a shade, not a white box (Tom: 'so many white squares everywhere')
- [x] The building takes our concrete and metal (Tom: 'the PBR of the building is different')
- [x] The wall and the night no longer fight at a corner window
- [ ] The impossible rooms, moving day and the balcony party do not show on this tower yet

## Floor plan, second version (2026-12-17)

Six flats replace the seven. Reference: the published floor plate of Ethos Metrotown, Burnaby, floors 11 to 33 (mikestewart.ca/presale/ethos-metrotown-presale-condos). It has the same stepped outline.
Tom: one living room and kitchen on the whole south curve; kitchens must not split the room; interior doors must make sense.

- [x] Each flat walks from its front door to every room; no main room opens from a bedroom or a bath
- [x] The plan sets the kitchen's wall and every doorway; the room shader draws doors on all three walls
- [x] Every living room has a kitchen, a table and a sofa (tested)
- [x] The top four floors: the south flat has a table and a sofa behind the step
- [x] The last floor has its own plan: four flats and a lounge by the lifts
- [x] The last curve window on the high floors faces out
- [x] Flicker (Tom: 'serious z fighting on some of the wallpaper'): a ray starts inside its own room; wall patterns fade at pixel size
- [x] Sliding balcony doors: a leaf proud of the glass, a head, a track, a pull; some stand open, and furniture keeps the way out free

- [x] Our own tower stands round this floor plan: sonder/van-bay-shape.js makes walls, slabs and balconies from the flats, vancouver.js draws it (Tom: 'Merge, then build'); it is the hero now, `?main=model` shows the borrowed one
- [ ] Check the bay tower close up: street, roof, doors, balconies

- [x] The south front is a flat wall, one smooth turn inward, flat again; round glass at three corners and on the north bay (Tom: 'curved glass paneling', then 'a flat wall with a curved slant inwards which will continue straight again')
- [x] Wider panes, no bar down the middle of a pane, on every near tower (Tom: 'less vertical slats in the windows')

- [x] South glass on one long sweep with a wider slab crescent in front; concrete strips up the tower between rooms and at sharp corners, placed as on the borrowed model (13 solid stretches of 1.1 to 2.9 m a floor there), built as our own boxes (Tom: 'the sweeping arc was better', 'stretches of concrete strips in between apartments')
- [x] Each floor has its own mix of flats: studios, offices, dining rooms (stimming-yl9h)

- [x] The front Tom picked: the first stepped version, its steps drawn as slanted flat panes on the borrowed tower's line (flat, then 5 degrees more a pane, flat again), the sweeping slab arc in front (Tom: 'the first stepped version of ours is the geometry I'd like to improve on', 'have that slanted curved geometry inform our own procedural tower'); the viewer keeps all four fronts and the model

- [x] The borrowed tower's panes cover the bars between them, so its glass reads as sheets (Tom: 'less vertical cross bars on the vancouver tower')

- [x] The plan is 2.4 m wider: a stair shaft in the north wall with a concrete strip and lit landings; the podium has four floors (shops, three office floors); the tower no longer steps back near the top (Tom: 'widen the building slightly', 'concrete strip, fire escape / stairhouse', '1-2 more floors of offices', 'lets not make it stepped')

- [x] A live top-down plan page, sonder/plan.html, one floor at a time, with wall numbers and a metre grid; the tower is named Vancouver combo MOD (Tom, 2026-12-18)
- [ ] Gaffes the plan shows: south room rectangles cross the slanted glass; the widening left an empty strip 2.4 m wide from the core to the north wall; corner glass is drawn as a chord

- [x] Deeper balconies (north west 1.5 m more, south 0.9 m more at the middle); wider concrete between two homes on every side, a concrete blade between homes on the south front; the plan page draws the stair and the walls between homes (Tom: 'more generous balconies', 'structural concrete separating and making the apartments breathe')

- [x] Concrete between homes up to 2.6 m wide and 1.4 m between rooms on the north, east and west sides; the north west balcony wraps the corner as an L (1.7 m deep, 4.6 m down the west side); flat A's bedroom block has windows set in concrete (Tom: 'thicker concrete separators', 'corner balconies wrap around like an L', 'just windows on concrete')
- [ ] Tom reports z fighting inside the flats; a two-frame check in the viewer with time stopped found none; with time running the only change is TV light on board-marked ceilings and beams, in blocks. Needs Tom's wall number and floor, or a change to the shared room shader

- [x] Bedroom walls on the north, east and west are flush concrete with one framed window a bay, sized from the borrowed tower (window 1.4 by 1.8 m, 0.9 m of concrete between floors); the full-height strips between rooms of one home are gone (Tom: 'rip this out of vancouver and apply to ours', 'looks like twin towers')

- [x] Bedroom bays are 3.1 m wide with one window of 1.1 to 1.6 m, so 1.5 m of concrete stands between two windows; strips between rooms are back (Tom: 'almost contiguous windows', 'so narrow', 'we need strips of concrete')

- [x] White nibs: the concrete now stands past the slab corners and wraps each outer corner; a wall under 2 m between two bedroom walls is solid (Tom: 'white nibs')

- [x] A concrete wall one window wide is solid: walls 4, 5, 7, 19, 22, 25, 28 (Tom chose 'Solid strip, no windows'). Bedrooms behind walls 4, 22 and 25 and the room behind wall 19 now have no window

- [x] Windows back on walls 4, 19, 22, 25 and 28; only walls 5 and 7 stay solid, because that bedroom has wall 6 (Tom: 'Give windows back')

- [x] The viewer has a Storeys slider (6 to 60 plain floors under the penthouses) for our tower (Tom: 'add a slider to add the amount of stories')

- [x] Punched bedroom windows larger (up to 2.4 m wide, sill 0.5 m); one more mullion on each rounded glass corner (Tom, 2026-12-19)

- [x] Slab swings from the south west round bay to the sweep in one curve; roof strips cut to the round glass corners (Tom, 2026-12-19)
