# Volcano: hands on the mountain

Status: approved (Tom, 2026-12-25: "Yes, start with rings"); steps 1 and 2 done; steps 3 and 4 built, wait for Tom's look · Bean: `stimming-9i7b` · Parent: `stimming-xexs`

Tom, 2026-12-25: "We need better and more dramatic / apolcayptic interaction and UX for how to contro the volcano -- dont forget the nuke researhc on billows and concentri rings etc". Then he picked "Hands on the mountain".

## Goal

You wake something terrible with your hand, and you live with what you did. The blast reaches you in steps: light, rings, dark village, boom.

Not wanted: a control panel, new buttons, modes, a score, a strobe, sped-up motion.

## What you do

| Hand | The mountain |
|---|---|
| Click | A small burst, as now |
| Hold up to 2.5 s | Pressure, as now: a full blast is ready |
| Go on holding, up to 12 s | Overpressure, 0 to 1. The ground shakes in slow, stronger waves. Red cracks open round the crater. The clouds above turn red. The village lamps sink and come back. At 12 s it blows by itself |
| Let go | The blast. Overpressure makes the rings, the head and the dark village |
| Press and move, while a column stands | You hold the column. A press that moves 24 px in its first 0.4 s drags; any other press builds pressure |
| Drag up | More heat: the column climbs and billows harder |
| Drag sideways | The column leans that way. Let go, and the wind takes it back |
| Drag down past the crater | The column falls. A hot cloud of ash runs down the side that you dragged to |

Space is the hold. The arrow keys drag. The bar stays as it is; Help gets one line for each new gesture.

## What you see after a big blast

The village is 8.5 km from the vent. Sound needs about 25 s. All rings run on that one clock.

| Time | Event |
|---|---|
| 0 s | One flash, no sound |
| 0 to 5 s | A clear shell of pressed air leaves the vent and bends the view behind it |
| 1 to 14 s | A dust ring runs down the slopes and dies at the foot |
| 2 to 6 s | A white ring of mist stands behind the shell, in the damp air at the summit cloud. It lasts some 3 s |
| 5 to 25 s | The shell meets the cloud deck. A round gap opens and runs outward over your head; it closes again in about 20 s |
| 25 s | The shock crosses the village: the lamps go out row by row. The boom lands and the picture shakes |
| 45 s on | The lamps come back, one house at a time |

The head of the ash climbs as a rolling ring, as in the blast papers. Thin rings of mist form where it lifts damp air. Its climb keeps the pace that Tom approved.

**It remembers.** Each full blast adds to a dread level from 0 to 1. Dread reddens the low sky, thickens the haze and lets fine ash fall before the camera. It fades over about 4 quiet minutes. Reset clears it. It is not stored.

## How it is made

- **Approaches.** Hands on the stage: physical, but you must find it (Tom's pick). A control panel: clear, but cold and in the way. Both: two ways to do one thing, more to learn.
- **From the shared Explosion:** the shell (`SHOCK_GLSL`) replaces the toy's screen ripple; the mist rings are its `moist` knob.
- **A shared change, needs Tom's yes:** the module's dust ring runs on flat ground only. It must follow a slope. This is built in `shared/explosion.ts`, with its own bean, and shows on the Explosion card.
- **The toy's own:** the gap in the deck goes in `clouds.js`, beside the deck that Tom kept. The shared deck has no gap until it gets one of its own.
- **The falling ash cloud** is the big unknown: the gas box ends 2 km from the vent. A throwaway test comes first, and then its own short design.

## Rules

- The falling ash stops at the foot, some 3 km before the village. Tom, on destroying the village: "Not yet".
- One flash for each blast. Lamps sink and rise over a second or more.
- No new sounds. The tremor follows the longer hold; the boom and thunder stay as they are.
- Reduced motion: no shake, no lamp waves, no moving shell. The dark village and the dread stay.
- At most 3 ms more for each frame in the pane, measured before and after each step.

## Order

One step at a time; Tom judges each one.

1. **The rings:** shell, dust, mist and the gap in the clouds. Until step 2, a full hold makes them at full strength.
2. **The long hold:** overpressure, cracks, red clouds.
3. **The dark village.**
4. **Dread.** It is also step 1 of [volcano-krakatoa.md](volcano-krakatoa.md).
5. **Drag up and sideways.**
6. **Drag down:** test, short design, then build. The falling ash is step 5 of the Krakatoa design.

## Calls made here, for Tom to correct

- At 12 s the mountain blows by itself.
- A normal full blast (2.5 s) keeps weaker rings after step 2, and the lamps only flicker.
- Dread is not stored between visits.
