# Near kit: road cones (`shared/megacity/near/cones.js`)

Status: built; Tom, 2026-12-06: "Looks good" (design: "Approve it") · Bean: `stimming-323z`

Tom, 2026-12-06, on Leaky condo's street: "Too empty"; "Yes, start cones". Placement: "Hold the bay (Recommended)". Code home: "Near kit (Recommended)".

## Intent

The last of the street dressing. Cones hold the parking bay between the two parked cars, as a site keeps a bay free for deliveries. The near kit owns the part, so other toys can use it.

## Goals

- `makeCones(keep, places, opts)` builds every cone in one set of instances.
- A worn road cone, 0.75 m: a square black rubber base, a rounded muted orange body, two off-white bands, wet plastic, a soft contact shadow.
- A place gives `x`, `z`, `turn`, and `tipped`; a tipped cone lies on its base edge and its tip.
- Leaky condo: five cones in the parking lane between the sedan and the van, about 3 m apart; one tipped; some stand in the kerb-side puddles.
- City lab: a Cones variant in the Near kind.

## Non-goals

- Motion: a cone never rolls or blows over.
- Barriers, signs, lamps on cones.

## Anti-goals

- Neon orange (Tom, 2026-11-30: practical lamps, real materials).
- A cone that hides the block's lit bottom lift.
- Text or a brand on a cone (AGENTS.md rule 11).

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **Picked** | A near-kit part, instanced | Reusable, four draw calls for any count; a shared change on its own bean |
| | Inside `tarpwrap/main.js` | No shared change; no bench, no reuse |

## Left to the builder

The exact orange, the band widths, the spacing, which cone is tipped.

## Check

- `npm run check` passes; the console is clean.
- No per-frame work.
- Tom judges the opening shot live, on the plain URL.

## Build steps

One worker, in this session, in order. Tom looks once, at the end of step 3.

1. `cones.js`: `// @ts-check`; `makeCones(keep, places, { seed })` returns `{ group, count }`; exports `CONE_H`. Body, bands, base and shadow are four `InstancedMesh`es. A tipped cone's height comes from its lowest corner. Check: `npm run check`.
2. `tarpwrap/main.js`: `CONES`, five places; the group joins the load step "The street". `citylab/index.html`: a Cones variant. Check in the pane: console clean.
3. Tune in the pane from the opening camera and on the bench. Then Tom judges live.
4. Docs: `shared/AGENTS.md` (the megacity row), `citylab/AGENTS.md`, `docs/toys/tarpwrap.md` (Files, Shared modules, a Cones line). Bean lines. Commit through `tools/commit.sh`, push.
