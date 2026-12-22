---
# stimming-xznd
title: 'Gas giant dive: the deep dive, a cyclone pit, torment and signs of life'
status: in-progress
type: epic
priority: normal
created_at: 2026-11-25T07:13:11Z
updated_at: 2026-12-22T07:20:29Z
---

Tom, 2026-11-24: "a space a couple of layers tall where we descend upon a MASSIVE internal cyclone ... then a couple of layers with extram, unimaginable torment before we are DEAD"; "THE YCLONE IS A PIT -- AN ABYSSS"; "strange thigns suggestieg of alie nlife"; "cosmic horror".

Diagram: [gasgiant-deep-dive.svg](../docs/plans/gasgiant-deep-dive.svg) (orbit to crush, held-dive times, signs of life in pink).

## Plan

- Cyclone void -262 to -470 km in place of the gyre, salt deck, lightning nest and stairs. The cyclone is a pit: a turning ring round a funnel, 560 km across at the rim, 140 km at the throat, which runs on through the floor into the dark. The eye falls down the pit 40 km off its axis; the approach takes 98 s, followed by 51 s on the wall and a fall into the throat (188 s held at 1×).
- Bent lightning in the pit's walls, drawn over the march and the bake.
- Last deck and Abyss -470 to -540, Furnace -540 to -640. The hull fails about 5:38 after boarding at 1×.
- Signs of life by depth: light motes (mushball fall), a slick on the glass (water deck), gasbags (shelves), a vast manta among the columns (nave), shapes in the bolt light (pit).
- Tom's horror picks: wrong light (god rays rise from below), the murmuration, glyphs in the cracks.

## Checklist

- [x] Cyclone pit: distant approach, curved capture, lit spiral ridges and black throat (stimming-vvxj)
- [x] Nearer pit, straight approach and later capture (stimming-1s8d)
- [x] Thunderhead and cloud waterfall along the near wall (stimming-i3b4)
- [x] High rain curtains and satellite vortices (stimming-eoc3)
- [ ] Bent bolts in the pit's walls
- [ ] Shear layer
- [x] First Furnace and crush passes (stimming-c4mt, stimming-urrj)
- [ ] Rework the final descent after Tom’s review: “still feels tepid and weird to be fair.”
- [ ] Wrong light: shafts rise from the floor in the upper decks (Tom’s pick, stimming-ai1u)
- [x] The Furnace lights the deep gas from below (stimming-c4mt)
- [ ] Glyphs in the cracks during shear, past the cyclone
- [ ] The murmuration in the Shelves or Nave
- [ ] Signs of life: motes, slick, gasbags, manta, shapes

## Deep layers first

Tom prioritised the deep layers, then outside forces on the capsule. The longer pit in this epic matches the request recorded in stimming-ai1u. The diagram now shows the longer pit. The capsule starts 670 km from the axis. It falls towards the pit for 56 s before the current turns it at −306 km. The rim passes at −346 km. [First view](http://localhost:8000/gasgiant/?dev&alt=-262) · [Start of capture](http://localhost:8000/gasgiant/?dev&alt=-306).

The longer glide, overlapping cloud banks, embedded wall flashes and thunder inside the hull are in stimming-vsn1. The Furnace ends the dive in stimming-c4mt. The later heat and pressure pass is stimming-urrj.

## Claude handoff: start here

Tom wants a parade piece. His latest verdict on the ending: “still feels tepid and weird to be fair.” The current build is a starting point, not an approved look. Tom wants to feel the capsule crushing into the hottest depths. He asked for recorded sound suggestions rather than synthesis.

- [Last deck and first glow](http://localhost:8000/gasgiant/?dev&alt=-485). [Final descent](http://localhost:8000/gasgiant/?dev&alt=-575). Hold Space at 1× through the failure and return to orbit. [Sound lab](http://localhost:8000/gasgiant/sound.html).
- Local commits: e4a713e3a, f0e32a911 and b9cc9c39e cover the slow cyclone capture, cloud borders, shadowed pit and muffled thunder. 1ab44eed9 moves the first hairline to −70 km. 22c631a36 introduces the Furnace. 6e4f9c9e9 adds uneven heating, two buckles, a right-to-left breach and the plunge into whiteout. All are on local main. The checkout also contains unrelated work.
- Read docs/toys/gasgiant.md and docs/plans/gasgiant-deep-dive.svg. In gasgiant/src/, world.ts holds furnaceLoad and crushView, dive.ts drives temperature and motion, clouds.ts holds furnace, cabin.ts draws the loaded port and splinters, post.ts handles whiteout, sound.ts owns the mix. Regenerate gasgiant/gpu with gasgiant/src/compile-gpu.mjs after shader edits. Naga 27.0.0 is in $TMPDIR/opencode/gg-compiler/bin.
- Recording links and timing: `beans show stimming-urrj` and the Furnace sound proposal in docs/plans/gasgiant.md. The glass and two buckles now use licensed Motion Array cuts (stimming-jfh3). Both renderers, reduced motion, orbit reset and all 14 Gas Giant tests passed. Root type check still reports unrelated shared JavaScript errors.
- Pending separately: Shear winds, curved bolt channels and capsule inertia. The lost probe is a proposal in docs/plans/gasgiant.md. Performance work remains deferred.

## Current review: the chamber and the route to it (stimming-xu8f)

[Flight order](../docs/plans/gasgiant.md#flight-order-entry-to-the-cyclone) · [Chamber section](../docs/plans/gasgiant-cyclone.svg) · [All layers](../docs/plans/gasgiant-deep-dive.svg). The gold path and sights 1 to 4 and 7 are built. The other sights are proposals. Nominal height to the outer floor is 103 km. The 208 km descent includes the throat.

Review order: height landmark, rain and spilling crown, satellite vortices, curved bolt and silhouette, lost probe before its reply, then upper anomalies in flight order. Keep the Furnace rework open.

NEXT: Review [the whole cyclone from 1,050 km above the rim](../docs/plans/gasgiant-vertical.svg) (stimming-n9cq) before changing the live route. The nearly clear glass and single-tip fractures are built (stimming-ffv4). Tom rejected the first four-cut sound pass. Review the resampled mix (stimming-jfh3). Rain and vortices (stimming-eoc3) currently meet the old flight at −274, −316 and −329 km.
