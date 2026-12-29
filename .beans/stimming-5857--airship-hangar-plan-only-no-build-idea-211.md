---
# stimming-5857
title: 'Airship hangar: plan only, no build (idea 211)'
status: draft
type: feature
priority: deferred
created_at: 2026-12-25T02:01:25Z
updated_at: 2026-12-25T02:01:25Z
parent: stimming-1j4f
---

Planning only. No build. Parent rules apply (AGENTS.md hard rule 14).

## Source

- Idea 211, group C, batch 10, size XXL (a guess; `docs/toy-shortlist.md`).
- The pool's words: "Dawn. The doors part; an airship noses out into ground fog, the crew on its lines."
- The pool's short line: "The doors part; an airship noses out, very slowly."
- Tom marked it on 2026-11-23 ("cool -- mark these") and named it again on 2026-12-24.

Everything below this line is a proposal for Tom to judge.

## The scene (proposal)

- A giant airship shed on a flat airfield, before sunrise. The shed is the largest thing in the frame; the people are specks.
- Ground fog lies knee to waist deep and drifts. The sky goes from deep blue to a thin warm band.
- Two clamshell or sliding doors, each as tall as a cathedral, on rails. Work lamps inside throw a warm wedge onto the apron.
- A rigid airship, about 240 m, silver doped fabric, no markings and no real ship's name (rule 11).
- A ground crew in lines of 20 to 40 on the handling ropes, and a mooring mast or a rail tractor at the nose.

## The one action (proposal)

- Hold to open the doors. Release and they stop. The mass is felt: a slow start, a long run, a heavy stop.
- A second hold walks the ship out. The crew leans on the lines; the nose leaves the shed into the fog.
- Nothing is timed. Nothing can fail. The ship can go back in.

## Why it stims (proposal)

- One very heavy thing answers the hand, slowly and exactly.
- The fog parts and closes round the hull. The lamp wedge widens as the doors go.
- The repeat is the door run and the walk-out; each is long, calm and the same.

## Beats (proposal)

1. Dark shed, doors shut, a line of light under them.
2. Doors run. Light spills. Fog rolls in over the sill.
3. The nose shows. The crew walks.
4. Half out: the sun band catches the top of the hull.
5. Clear of the shed: the ship weathervanes a little on the mast.

## Shots (proposal)

| Shot | Lens and place |
|---|---|
| Apron, low | Long lens from the grass, fog in front, the door edge fills the frame |
| Inside | From the shed floor under the hull, looking out at the dawn |
| Far | From 1 km out: the shed as a dark block, the ship as a pale shape |

Scene toys expose the camera in the Dev sheet (`?dev`).

## Shared modules it would use (to check, no copies)

| Need | Shared module |
|---|---|
| Dawn sky, sun and key light | `shared/sky.js`, `shared/daytime.js` |
| Haze with distance | `shared/atmosphere-*.ts` |
| Ground fog as a volume | `shared/fogvolume*.ts`, FX lab Fog card |
| Light shafts from the doors | to check: a shared light-shaft module, or an extension with Tom's yes |
| Crew | `shared/figures.ts` |
| Film look, grade, output | `shared/film*.ts`, Grade, Output |
| Weather state | `docs/guides/weather.md` |

## Models and assets (open)

- The airship hull, fins and gondolas: procedural, or a cleared model. A licence check comes first; the repo is public.
- The shed: procedural lattice and cladding.
- Size budget: rule 12, up to 7.5 to 10 MB for a statement piece.

## Sound (open, Tom names each layer)

No layer is proposed here. Tom names the sound layers; agents cannot judge sound.

## Keep apart from

- Ten seconds (a hull leaves a slip into water).
- Night catapult and Jet hover (aircraft, heat, steam).
- Window seat and Train Ride (the viewer travels).

## Risks

- Fog volume plus light shafts plus a 240 m hull: frame cost on integrated GPUs.
- A crowd of 40 to 80 figures that reads as people at speck size.
- A long, slow action can read as nothing happening. The first two seconds must show motion.

## Open questions for Tom

- [ ] Rigid airship of the 1930s, or a modern blimp?
- [ ] Is the action two holds (doors, then walk-out), or one?
- [ ] Does the ship ever lift off, or does the toy end on the mast?
- [ ] Dawn only, or the shared time of day?
- [ ] Which one shot is the home view?
- [ ] Size: XXL as guessed, or smaller?

## Planning checklist (no build item)

- [ ] Tom answers the open questions
- [ ] Reference pictures gathered and named (public sources only)
- [ ] Shared-module check: each row in the table confirmed against `shared/AGENTS.md`
- [ ] Model source and licence settled
- [ ] Frame-cost estimate against `docs/stack.md`
- [ ] A staged plan in `docs/plans/airshiphangar.md`, only on Tom's word
- [ ] Tom ends the planning in his own words
