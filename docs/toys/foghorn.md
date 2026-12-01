# Fog horn (`foghorn/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Misthoorn /ˈmɪstˌɦoːrn/ |
| Motto | For when the view needs subtitles. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | Beta |
| Series | Vistas (`vistas`, Vergezichten) |
| Accent | `oklch(0.78 0.07 225)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A harbour in fog, seen from 7 m over the water through the mouth of the breakwater. Sound the horn, and a ship answers out of the fog and creeps in through the mouth.

## Rules

- The ship is the KS Vlootzak, drawn from two flat renders: `vlootzak-side.webp` and `vlootzak-end.webp`.
- The model (Havoc's `bulker.glb`) never ships: its source licence is unknown. Draw from its measures.
- `npm run check` type-checks `foghorn/src/main.ts`.

## Direction

- Big things move at their real speed or slower. Never compress a slow event into a quick pass.
- Start from the real speed: a ship in harbour makes 2 to 3 m/s. The Vlootzak creeps in at under five knots.
- If the wait is too long, start the ship nearer. Do not speed it up.

## Controls

<!-- gen:bar -->
To write.
<!-- /gen:bar -->

## Renderer and libraries

<!-- gen:stack -->
To write.
<!-- /gen:stack -->

## Shared modules

<!-- gen:shared -->
To write.
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 73 | The page: markup, stage style, `<script type="module" src="./dist/main.js">` |
| `src/main.ts` | 586 | The toy's strict TypeScript module; `npm run check` type-checks it |
| `tsconfig.json` | 12 | The toy's strict TypeScript project |
<!-- /gen:files -->

## Render pipeline

To write.

## Sound

To write.

## Quality and performance

To write.

## State and storage

To write.

## Attributions

To write.

## Tests and QA

To write.

## Known issues

To write.

## Legacy build

None.

## History

To write.
