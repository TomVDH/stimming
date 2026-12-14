# Sonder: design

Date: 2026-12-13. Status: approved by Tom on 2026-12-13.

## Intent

Sonder is a calm desk toy: a field of Vancouver glass towers at night, from near to far.
Every window is a home with its own light and its own habit.
The visitor pokes at the lights, the blinds and the balconies, and watches the towers live.
The feeling is the word itself: every window is someone's whole life.

## Goals

- The towers in the background are the main subject (Tom, 2026-12-13): a deep field of realistic residential towers that recedes into the haze, every one with living windows.
- Realistic towers only: no mega blocks and no giants. The `giant` district of `makeMegacity` stays out.
- A few near towers frame the field, built to Leaky condo's fidelity: real boxes for slabs, rails and frames, painted canvases, bloom, film grain, LODs.
- The far towers keep the same window life at lower cost: lit windows in the shader, no furniture, the change of lights still visible.
- The Vancouver look: slim point towers on two- or three-storey podiums, green-blue glass, white slab edges, glass balcony rails.
- Low-rises come later, in a second pass.
- Fake rooms behind every window, by interior mapping, so a room shifts as the view moves.
- Each window has a state: dark, warm lamp, cool kitchen white, TV flicker, blind down, curtain drawn.
- Balconies carry accents: plants, laundry, a bike, string lights, a chair, now and then a figure that steps out.
- The far city behind the towers, soft in the haze.
- Slow idle life: lights change on their own, a few at a time.

## Non-goals

- No score, goal or text on the stage.
- No models or textures from Cities: Skylines II or its mods. Every tower is our own.
- No weather in the first pass. Rain can come later from `shared/weather.js`.

## Anti-goals

- A grid of identical lit squares that reads as an office block.
- Flashing: the TV flicker stays under the flash guard (`shared/flashguard-three.js`).
- A frame rate on phones that is worse than Leaky condo's.

## Constraints

- The Stimming page shell: `shared/stim.js` (`initPage`, `buildSteps`, quality and reduced-motion hooks), the intro, the control bar standard, the content zone under the stage.
- Phones: checked at 375 × 812 and 812 × 375.
- three.js 0.170, as in Leaky condo.

## Approaches

| Approach | Trade-off |
|---|---|
| A. 3D towers with interior-mapped rooms | Real depth behind the glass. More shader work, phones need care. |
| B. Flat 2D facades | Light and quick. No depth in the rooms. |
| C. 2.5D layered facades | Cheaper than A. The towers never turn. |

Tom picked A on 2026-12-13: the depth behind the glass is what makes a window a home.

## How it reuses Leaky condo

| Part | Source | Change |
|---|---|---|
| Rooms behind glass | `shared/megacity/near/wall.js` (`ROOM_FS`, `rmRoom`, `rmFurniture`) | Lift the room shader into its own module. Move the per-room state from uniforms (16 floors at most) to a data texture, so a 35-floor tower fits. More furniture kinds. |
| Tower field | `shared/megacity/city.js` (`makeMegacity`), `models.js` (`TOWERS`) | New Vancouver residential tower models (point tower on podium, slab balconies). Districts of towers only, no `giant`. Per-window life in the instanced shader. A clear zone round the near towers. |
| Sky, sun and dusk | `shared/atmosphere.js`, `shared/sunmoon.js` (`PLACES.vancouver`) | None. |
| Post: bloom, film, grain | Leaky condo's composer chain | None. |
| Page, intro, controls | `shared/stim.js`, `shared/intro.js` | None. |

## What the visitor does (Claude's calls, Tom to check)

- Tap a window: its light goes on or off.
- Tap a lit window again: the blind comes down, then goes up.
- Drag along a floor: the lights on that floor go in a wave.
- Tap a balcony: its string lights or its figure.
- Drag on the sky: the view turns a little round the towers, then eases back.
- Keyboard: arrows move a window cursor, Space taps.
- The control bar: time of night (dusk to 3 a.m., fewer lights as it gets late), and how busy the life is.

## What is left to the builder

- The tower count and their placement, inside a view that frames them on desktop and on phones.
- The furniture kinds and the balcony props, inside the look above.
- The LOD distances and the phone quality tiers.
- The Dutch name for the README row.
