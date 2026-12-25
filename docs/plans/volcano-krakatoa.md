# Volcano: Krakatoa, the mountain splits open

Status: design, waits for Tom's yes · Bean: `stimming-frmi` · Parent: `stimming-xexs` · Joins: [volcano-hands.md](volcano-hands.md)

Tom, 2026-12-25: "IS it possible to have a krakatoa mode here -- like insane -- the fucking mountain splits open --", then "wasnt krakatoa more massive? -- like insnae? insnae billows?", and on the test (`/volcano/?split`): "Yes, design it".

## Goal

The end of the story that your hand tells. You pushed the mountain too far, it breaks, and you sit in the village and watch.

Not wanted: a button or a mode, a cartoon, sped-up motion, a strobe, or a blast that comes by accident.

## How you get there

1. Each long hold, past the full 2.5 s, adds a third to the dread. Dread fades over 4 quiet minutes. This is step 4 of the hands plan: a redder sky, thicker haze, fine ash in the air.
2. At full dread the cracks no longer heal. One glowing line stands down the old scar. This is the warning.
3. The next hold that reaches 12 s breaks the mountain. Let go earlier, and it is only a big blast.

So it takes three long holds and then a fourth to the end: about a minute at the fastest.

## What you see

| Time | Event |
|---|---|
| 0 to 4 s | The first blast. The crack runs from the summit down the scar |
| 3 to 15 s | The halves grind apart. White-hot rock and layered walls stand inside. Fire stands in the crack |
| 5 to 25 s | The front half breaks into slabs and slides, each at its own time, under a wall of dust. The summit falls in |
| 7 s | The great blast, up and out of the side: one flash, the strongest rings |
| 8 to 90 s | The giant column. It tears the deck open, passes 5 km and spreads over the sky, with lightning inside |
| 20 to 120 s | An ash cloud runs down over the slide and out on the plain, 200 to 500 m high |
| 25 and 32 s | The two booms. The village goes dark and stays dark |
| 2 to 5 min | The column sinks. Ash falls. A blood-red sky, and a broken mountain with a glowing heart |

The broken mountain stays. Small blasts, holds and lava work on it, from the new, lower vent. Reset brings the old mountain back, and so does a new visit.

## The village

**Open: Tom decides.** He first asked for the village to be lost (2026-12-24); on the lava he said "Not yet".

- **Swallowed (proposed):** the ash cloud reaches the eye at about 2 min. The picture goes dark, with a dull red glow and sparks, for some 10 s. It clears slowly to a grey village, roofs under ash, no lamps. No people are shown.
- **Spared:** the cloud stops on the plain, 1 km before the houses. Only fine ash falls on them.

## Approaches

| Part | Picked | Not picked, and why |
|---|---|---|
| The broken ground | A second baked mountain, made by `dev/bake.mjs` from the first: the split, the fallen top, the slide's rubble on the plain. Only the difference is stored | The test's formula in the shader: the bombs, the lava and the lamps do not know that ground, and its walls stay plain |
| The fall | Slabs cut from the old ground; each slides down its own path, and the new ground shows behind it. Dust hides the seams | A film of many baked grounds: megabytes. A true rock simulation: slow, and hard to steer |
| The giant column | The shared Explosion a second time, with cells of 190 m, as in the test. The big flash and the dust hide the change from the small one | One box for all sizes: small blasts look coarse, as the test shows |
| The ash cloud on the ground | A new shared module, Surge: a map of when the front reaches each place, worked out once from the slopes; the shader marches billows over the ground behind it | The gas box: its floor is flat and it ends 6 km from the vent |

## Shared work, needs Tom's yes

- **Surge** is new in `shared/`, with a front, a Shader bench card and a code sample. It also makes "drag down" (step 6 of the hands plan), and any toy with a dust or snow avalanche can use it. WebGPU first, then WebGL2, as the rule says.
- **Fire along a crack:** the test's sheets are one-off code. The real ones come from the shared fire, or from the giant column's own heat.
- **Explosion:** a preset for the giant column, so the card can show it.

## Limits

- Real speeds or slower: the crack at 1 km/s, the slabs at up to 80 m/s, the column at up to 250 m/s, the ash cloud at up to 100 m/s.
- Size: at most 300 KB more. The toy's own files are 0.5 MB now.
- Frame rate: the test's cloud pass takes twice the time at the peak (9.7 ms against 4.7). Goal: no worse than that with everything on; the quality steps go down when a computer cannot hold 30 fps. The giant gas is made only at full dread, so normal play pays nothing.
- No new sounds. The boom, the roar and the thunder play at their strongest.
- Two flashes, 7 s apart, never more. Lightning at most once in two seconds.
- Reduced motion: no shaking, no sliding. The picture fades from the whole mountain to the broken one, with the column standing.

## Order

One step at a time; Tom judges each one. Each step works without the next.

1. **Dread:** the red sky, the haze, the ash in the air, and the warning line.
2. **The broken mountain:** baked, with real walls; bombs, lava and lamps know it. It appears in the flash, without the slide.
3. **The split and the slide:** the crack, the slabs, the dust.
4. **The giant column:** the change of size, lightning, the torn deck.
5. **Surge:** the shared module and its card, then the ash cloud, and drag down.
6. **The village's end,** as Tom decides.
7. **All of it together:** the trigger, the timing, Reset, reduced motion, frame rate. The test and `?split` go.

## Calls made here, for Tom to correct

- Three long holds, then a fourth to 12 s.
- The broken mountain stays until Reset or a new visit, and is not stored.
- The camera does not move. It may shake.
- The front half falls toward the village, a little to the right, along the old scar.
