---
# stimming-6zrd
title: 'Night terminal: plan only, no build (idea 205)'
status: draft
type: feature
priority: deferred
created_at: 2026-12-25T02:01:25Z
updated_at: 2026-12-25T02:01:25Z
parent: stimming-1j4f
---

Planning only. No build. Parent rules apply (AGENTS.md hard rule 14).

## Source

- Idea 205, group C, batch 10, size XXL (a guess; `docs/toy-shortlist.md`).
- The pool's words: "A container port in drizzle. Tap a crane to lift a box; floodlights cut the rain, straddle carriers wheel below."
- The pool's short line: "Port cranes in drizzle; tap one to lift a box."
- The pool also says: "Container terminal was also proposed; it is Night terminal (205)."
- Tom marked it on 2026-11-23 ("cool -- mark these") and named it again on 2026-12-24.

Everything below this line is a proposal for Tom to judge.

## The scene (proposal)

- A deep-sea container quay at night in steady drizzle. One ship alongside, stacked eight high.
- Four to six ship-to-shore cranes, 70 m to the boom, on rails along the quay.
- High-mast floodlights in sodium and cool white. The rain shows only in the light cones.
- Straddle carriers wheel under the cranes and take boxes to the stack.
- Wet concrete with long lamp reflections. Believable lamps, no neon.
- A Belgian reading is possible (Antwerp, Zeebrugge) with no company names or liveries (rule 11).

## The one action (proposal)

- Tap a crane. Its spreader drops, locks a box with a clunk, hoists, trolleys over the quay and sets it down.
- A straddle carrier takes the box away. The next box is ready.
- Several cranes can run at one time. The quay keeps a slow life with no input.

## Why it stims (proposal)

- A short job with a clear start, a heavy middle and a clean end, repeated at will.
- Each crane keeps its own pace, so taps layer into a rhythm.
- The stack fills and empties in order. The eye can follow one box from ship to stack.

## Beats of one lift (proposal)

1. Spreader down, slight swing.
2. Twist locks. Cables go taut.
3. Hoist: the box clears the stack, rain streams off it.
4. Trolley run along the boom.
5. Lower and set. The carrier closes over the box and leaves.

## Shots (proposal)

| Shot | Lens and place |
|---|---|
| Quay, long | A long lens along the quay; cranes stack up behind each other |
| Crane cab | Straight down from the operator's cab, past the spreader |
| From the water | Across the dock at the lit ship and cranes |

Scene toys expose the camera in the Dev sheet (`?dev`).

## Shared modules it would use (to check, no copies)

| Need | Shared module |
|---|---|
| Rain in the lamp cones | `shared/precip.js`, `shared/weather.js`, `docs/guides/weather.md` |
| Night sky and time of day | `shared/sky.js`, `shared/daytime.js` |
| Haze and lamp glow | `shared/atmosphere-*.ts`, Glow |
| Dock water | `shared/water.js` or the shared sea |
| Wet ground reflections | Shared screen light (`stimming-jdd7`), to check |
| Straddle carriers, trucks | `shared/vehicles`, as an extension with Tom's yes |
| Lamp bokeh on a long lens | `shared/bokeh*.ts` |
| Film look, grade, output | `shared/film*.ts`, Grade, Output |

## Models and assets (open)

- Cranes, spreader, straddle carrier, ship: procedural, or cleared models. Licence check first.
- Containers: instanced boxes in plain colours, no logos.
- Megacity and Robot car park share street parts; check for reuse before any new part.

## Sound (open, Tom names each layer)

No layer is proposed here. Tom names the sound layers; agents cannot judge sound.

## Keep apart from

- Parcel sorter (boxes on belts, indoors).
- Robot car park (a machine that stores vehicles).
- Ten seconds and Steelworks (one big event, heavy industry).
- Transit hub (street and rail traffic).

## Risks

- Many lamps, rain and wet reflections in one frame: frame cost.
- Cable and swing physics that looks wrong is worse than none. A simple pendulum may do.
- A port can read as a management game. It has no score, no queue and no failure.

## Open questions for Tom

- [ ] Tap one crane per lift, or hold to work the hoist by hand?
- [ ] Does the ship ever leave and a new one arrive?
- [ ] Drizzle only, or the shared weather with wind and fog?
- [ ] A named place (Antwerp), or no place?
- [ ] Which one shot is the home view?
- [ ] Size: XXL as guessed, or smaller?

## Planning checklist (no build item)

- [ ] Tom answers the open questions
- [ ] Reference pictures gathered and named (public sources only)
- [ ] Shared-module check: each row in the table confirmed against `shared/AGENTS.md`
- [ ] Vehicle extension scoped as its own bean, for Tom's yes
- [ ] Model source and licence settled
- [ ] Frame-cost estimate against `docs/stack.md`
- [ ] A staged plan in `docs/plans/nightterminal.md`, only on Tom's word
- [ ] Tom ends the planning in his own words
