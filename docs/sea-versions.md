# Sea versions

Internal log of the shared sea: `shared/ocean*.ts`, `shared/waterscape.ts`, `shared/stormspray.ts`, `shared/seasplash.ts` and the sea on the Shader bench Water card (Tom, 2026-12-14: "START VERSIONING EVERY SIGNIFICANT UPDATE TO THIS SEA -- JUST INTERNALLY").

Rules:
1. Every significant change to the sea gets the next number here, in the same commit.
2. `SEA_VERSION` in `shared/waterscape.ts` matches the top row.
3. A local git tag `sea-v<N>` marks the commit. Tags are not pushed.
4. To go back to a version: `git diff sea-v<N> -- <sea files>` shows what to undo.

| Version | Commit | Change | Tom's verdict |
|---|---|---|---|
| v35b | (local spike) | Water card, Ours → Wind waves. Keep v34’s rollers, waves over 7 m and spray. Steer the 1.2 to 7 m chop and finer ripples downwind. Gusts travel across the crests and change whitecaps and reflections. The ripple transform runs on WebGPU or WebGL2. [Swash](https://github.com/Zicore/swash/tree/339d120/src/ocean) informed the wind bands and filtering. `stimming-86jo` | Awaiting comparison. v34 remains the default. |
| v34 | (next commit) | The Shader bench card only: the short waves' push is turned, so crests pinch and their fold foam sits on top, not in the troughs. `createWaterscape` option `pinch`; the toys keep the old push until Tom sees each one (stimming-d5o6) | Picked on a before and after: "Turn it, on the ocean card first" |
| v33 | (next commit) | Revert: v28 to v32 are out (spectrum long waves, slope-map normals, layered bands, turned shift). The sea is v27 with the dotted-line fix (4c620ab8c). The old seas stay in the card's version switch | "your latest switches have all objectively been worse -- revert back to where we found the cause and the first fix of the seams" |
| v32 | 14e712b60 | Seam fix: the slope maps' mip came from screen derivatives, which step at each triangle edge of the displaced mesh, so the mesh showed (since v29). The footprint now comes from the view slope | "THE SEAM IS BACK" |
| v31 | a84b64a3e | Spectrum mode turns the sideways shift: it ran off the crests, so crests were round and the fold (foam, spray) sat in the troughs. Crests now pinch and fold. Rollers mode keeps the old sign | "OK" (step 4, foam) |
| v30 | 20da4050f | Spectrum mode layers its bands: the mid band reads the point the swell moved it to, and the short band the point after both; the slope maps and the spray's cells read the same points. The foam memory stays unlayered | "ok" |
| v29 | 82d27b263 | Spectrum mode reads its normals and fold from slope maps the transform bakes, with the mip set by the pixel's footprint; nine wave reads a pixel become four. Rollers mode keeps the old normals | "ok" |
| v28 | a34a884be | Long waves from the spectrum: a fourth wave system (long-crested, down the rollers' heading) carries the rollers' height, and no roller stands; the long cascade reads as a cubic B-spline; roller foam off in this mode. A card switch, Long waves: Spectrum or Rollers. Toys keep Rollers | "Give it a try for full fidelity" |
| v27 | fd9218025 | Card only: foam parts become brightness sliders (0 to 2, 0 is off); a Top down view | "we also want intensity sliders for ALL foam types" |
| v26 | d1d1f417c | Roller lulls switch (uNoLulls): off gives every roller full height along its crest; a test for the drifting seams | "seams are back stronger than ever" |
| v25 | 1a2d0c1a6 | Sea mesh: a Square mode beside the Disc (nested squares that follow the eye, each twice as coarse); a Horizon curve switch drops the far water by the earth's curve | "why do we have a spherical sea -- can't it be a curved massive square" / "lets keep both modes" |
| v24 | 28a146f5c | Head old foam off by default (Tom found the milk in it); card layout: on/off rows as checkboxes, two to a line, Foam parts with the foam groups | "we got him -- it was head old foam" |
| v23 | fb52d3ca9 | Crest foam above 1 caps more crests white instead of brightening the faint foam round them; the far fold wash stops at 1 (no milk at max) | "crest foam seems to control two different textures ... the sea looks like milk" |
| v22 | 5cd6e23e7 | Drawn foam off by default: roller caps, spume, lace holes; only foam from the simulated sea shows | "IF IT AINT A TEXTURE RESPONDING TO THE DYNAMICS OF THE OCEAN WE DONT WANT IT" |
| v21 | 789290d3e | Foam parts: ten checkboxes on the card turn each foam source on or off | "GIVE ME CHECKBOXES SO I CAN DISABLE THEM MYSELF" |
| v20 | b878aeb8a | Roller caps break only where the FFT sea's peaks ride the crest, so Foam draws no straight bars | "the FOAM slider is STILL THOSE STRAIGHT BARS" |
| v19 | c34de5e38 | The rollers draw no trail at all; Field's laid foam shows only where the FFT sea has foam | "lull foam still does your straight line wave fronts" |
| v18 | 19b62efd3 | Foam detail: one row scales every foam distance (lace, fine noise, crest heads, roller breaking range) | "lets get them behind an LOD slider" |
| v17 | 89f5a1af5 | The fold's soft, milky wash moves under Lull foam; Crest foam keeps the crisp crest heads and the roller caps | "THIS FOAM IS THE MILKY __ IT IS STILL LINKED TO CRESTS" |
| v16 | b35f35ee4 | Roller trails and code-red spume show only where the FFT sea has foam (fold or memory), so no straight swathes | "those straight waves dont make sense ... have them follow the simulation" |
| v15 | 8d2fe5029 | Crest foam takes all breaking foam (roller caps, whitecaps, crest heads); Lull foam takes what stays behind (roller trails, Field foam, old foam, spume) | "the lull foam takes the whitecaps too" |
| v14 | 378c93d3f | Foam splits into Crest foam and Lull foam (shares of Foam), in Analytic and Field | "the foam slider needs to be split up with sub sliders -- crest foam, lull foam" |
| v13 | 19af3cbd6 | Shader bench card: a still frame runs the FFT, so no seams before Play | "weird artefact and seaming ... goes away once we start playing" |
| v12 | b5e233fba | Roller lulls back (the crest lines are gone), with their shader error fixed | "THE LINES ARE BACK" |
| v11 | af3d4d56f | Milky at full Weather: the four rollers' foam joins as a union, not a sum | "MILKY SURFACE ... FIX THAT" |
| v10 | bd45a7b78 | Storm Passage's spray copied verbatim for the crest plumes | "JUST FOLLOW THE VERBATIM IMPLEMENTATION" |
| v9 | 02531acb5 | Shader bench card: the camera rides over tall rollers | "sharp wave glitches" |
| v8 | 66ad34274 | Crest lean after Buoy Business, a card row, default Off | "4 would like to try" |
| v7 | 992799acf | Crest plumes show: roller crests throw them | "WE STILL DONT" |
| v6 | 6ae8012e3 | Six sea palettes after Buoy Business, default Lab | "7 YES" |
| v5 | 6dd02cc53 | Back to v1: reverts v2 to v4 (this also lost v3's lulls, restored in v12) | "you actually regressed on our ocean shader" |
| v4 | 0e4152616, df422b15a, b08ee44b3 | Buoy Business pass: palettes, seabed, wind and swells, glint rows | Rejected: regressed |
| v3 | 9b43987c1 | Roller lulls: crests swell and fade on noise along their length | "we need lulls in between" |
| v2 | 2d458e13d | Milky pass: lace holes, harder squeeze, lighter veil | Reverted in v5 |
| v1 | 64b959ba7 | Approved base: crest spray follows Storm Passage's breakers number for number | Approved |
