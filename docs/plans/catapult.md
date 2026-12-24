# Night catapult (`catapult`) plan

Status: active · Bean: `stimming-8k5s`

Idea 220, group C. Epic `stimming-p0bu`. The toy starts in Slate.
A carrier deck at night in a swell. The jet runs up on the bow catapult, and the catapult throws it off the bow.
It stays apart from Jet hover (366) and Apron at night (219).

## Tom's decisions (2026-12-06)

| Question | Answer |
|---|---|
| The carrier | Tom's model, shipped compressed ("Ship it, compressed"). |
| The compressor | gltf-transform 4.5.1 through npx ("Yes, use it"). 15.97 MB to 2.56 MB: WebP textures at 2048 px, meshopt geometry. |
| The first step | A blockout with Jet hover's exhaust as it is now ("block ou with what we have on jet exhaust now"). |

The model page is CC-BY 4.0 on Sketchfab. Its credit goes in `CREDITS.md` with the scaffold commit.
Its hashed `.dds` material names suggest a game rip. Tom knows this risk.

## Stack

- Compute: three.js 0.186.1 WebGPU and TSL, TypeScript in `catapult/src/`.
- The exhaust and the steam run on `shared/jet.js` (2026-12-24). `catapult/fx.js` is a copy of Jet hover's file, from the blockout.
- `catapult/load.js` holds the glTF and meshopt loaders and the curl noise, in plain JS.

## Steps

One step is one thing Tom judges.

1. Blockout (built 2026-12-06; Tom: "Commit it"). The carrier model, a grey jet on the starboard bow catapult, Jet hover's exhaust in flight trim, a flat sea, slow ship motion, one fixed camera. Hold runs the engines up; let go at full power fires the shot. Tom judges the shot and the beat.
2. Steam on the catapult track (Tom, 2026-12-06: "Steam on the track"; built and committed 2026-12-07, `e79f71b72`). A second cold gas along the slot: a thin leak all the time, a burst behind the shuttle on the shot. The haze clears from 3 s after the shot (2026-12-24). Open: the frame rate is not measured, Tom's verdict.
3. The Su-57 takes the grey jet's place (Tom, 2026-12-24: "we'll use the su 57"). A copy of Jet hover's model, gear down.
4. From Tom's verdict.

## Proposals for Tom (not decided)

- The camera: on the deck, aft of abeam, island side. The shot runs left to right. Dev rows under `?dev` move the eye.
- The beat: about 2.5 s down the track at 3 g, a small sink off the bow, then the climb. The next jet comes after 12 s.