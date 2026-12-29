---
# stimming-8ebb
title: 'Submarine lair: plan only, no build (idea 388, new)'
status: draft
type: feature
priority: deferred
tags:
    - toy:icebreach
created_at: 2026-12-25T02:01:25Z
updated_at: 2026-12-25T02:01:25Z
parent: stimming-1j4f
---

Planning only. No build. Parent rules apply (AGENTS.md hard rule 14).

## Source

- A new idea from Tom, 2026-12-24: "a nwe one Submarine lair -- underwater base with arrays of submarine docks -- james bond like".
- Idea 388 in `docs/toy-ideas.md`, group C. Size not set.
- "James Bond like" is Tom's reference for the register. The toy uses no name, logo, character or likeness from any film (rule 11).

Everything below this line is a proposal for Tom to judge.

## The scene (proposal)

- A secret base inside a flooded sea cave or a hollow island. The cavern is vast; a person on a gantry is a speck.
- Rows of submarine pens along both walls, each with a dark hull at rest, a gangway and a number.
- A central basin of black water, lit from below. Caustic light moves on the rock roof.
- Sixties spy-film engineering: raw rock, poured concrete, painted steel, a monorail, a glass control room high in the wall.
- A sea gate at the far end, shut. Beyond it, open water.
- Warm work lamps, cold underwater lamps, one colour of warning light. No wall-to-wall neon.

## The one action (proposal)

- Tap a pen. Its submarine casts off, backs into the basin, turns, and dives or leaves through the sea gate.
- Or the reverse: tap an empty pen and a boat surfaces in the basin and docks.
- The base keeps a slow life with no input: a monorail car, crew on the gantries, a crane, a boat that comes home.

## Why it stims (proposal)

- An array of the same thing, in order, that the hand fills and empties.
- Each move is slow, heavy and exact: a hull slides out, water closes over it.
- The water light on the roof never stops and never repeats.

## Beats of one sailing (proposal)

1. Pen lamps change. Lines drop.
2. The hull backs out. A slow wake crosses the basin.
3. It turns on the spot.
4. The sea gate opens, or the boat dives where it lies.
5. The water settles. The pen stands empty and lit.

## Shots (proposal)

| Shot | Lens and place |
|---|---|
| Control room | Through the glass, down the length of the cavern, pens on both sides |
| Gantry | Low over one pen, a hull under the feet |
| Under water | In the basin, looking up at hulls and lamps through the surface |

Scene toys expose the camera in the Dev sheet (`?dev`).

## Shared modules it would use (to check, no copies)

| Need | Shared module |
|---|---|
| Basin water and wakes | `shared/water.js` or the shared sea |
| Caustics on rock and hulls | `shared/caustics*.ts`, FX lab Caustics card |
| Under water haze and shafts | `shared/fogvolume*.ts`, Deep vent's look, to check |
| Bounced light in a closed room | Shared screen light (`stimming-jdd7`), ray GI as in Rose window, to check |
| Lamp glow and bokeh | Glow, `shared/bokeh*.ts` |
| Crew | `shared/figures.ts` |
| Film look, grade, output | `shared/film*.ts`, Grade, Output |

The scene is indoors, so sky, daytime and weather do not apply, except past the sea gate.

## Models and assets (open)

- Ice breach holds a cleared Akula model (`icebreach/akula.glb`). An array of real attack boats may be the wrong register; a smaller invented boat may fit better.
- The cavern: procedural rock, or a sculpted mesh. Size budget: rule 12.
- Pens, gantries, monorail: procedural, instanced.

## Sound (open, Tom names each layer)

No layer is proposed here. Tom names the sound layers; agents cannot judge sound.

## Keep apart from

- Ice breach (one submarine, the Arctic, outdoors).
- Sonar (idea S1: a console, a screen).
- Deep vent (the open deep sea).
- Robot car park (a machine that stores and fetches vehicles: the nearest twin in action).
- Aquarium (water behind glass).

## Risks

- The action is close to Robot car park: tap, fetch, store. The lair must feel unlike it.
- A closed cavern needs bounced light to look right; that is the costly part.
- Water seen from above and from below in one scene.
- The spy-film register can slip into parody or into a copy of a film set. Reference stays general.

## Open questions for Tom

- [ ] How many pens: 6, 12, or a wall of 30?
- [ ] One kind of boat, or several sizes?
- [ ] Is there any life beyond boats: a monorail, a crane, people?
- [ ] Does a strange or rare event exist (an alarm, a gate that opens on nothing)?
- [ ] Under water view: a shot of its own, or never?
- [ ] Which one shot is the home view?
- [ ] Size: XXL, or larger?
- [ ] A working name other than Submarine lair?

## Planning checklist (no build item)

- [ ] Tom answers the open questions
- [ ] Reference pictures gathered and named: sea caves, real submarine pens, sixties set design in general terms (public sources only)
- [ ] Shared-module check: each row in the table confirmed against `shared/AGENTS.md`
- [ ] Boat model: invented or cleared, licence settled
- [ ] Frame-cost estimate against `docs/stack.md`
- [ ] A staged plan in `docs/plans/sublair.md`, only on Tom's word
- [ ] Tom ends the planning in his own words
