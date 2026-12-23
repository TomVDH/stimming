# Glasshouse glow (`glasshouse/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Serregloed /ˈsɛrəˌɣlut/ |
| Motto | None |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | concept |
| Series | None |
| Accent | `oklch(0.78 0.15 350)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Switch the grow lights in five greenhouse sections at blue hour.
Turn the village to see the rows between the church and the canal.

## Rules

None.

## Direction

A fictional Belgian town inspired by Sint-Katelijne-Waver.
Judge the high miniature view first, then the canal bank.

## Controls

Click a greenhouse or press 1 to 5 with stage focus. Lights (L) switches
the whole site. Drag to orbit. Miniature adjusts the lens blur.
Settings has Quality and Reset. Dev has Glow and Bokeh.

## Renderer and libraries

Scene, three.js 0.170, WebGL 2.

## Shared modules

Signal shell and intro, three-post, flashguard-three and devrows.

## Files

`index.html` holds the stage. `src/main.ts` sets up the page, camera,
controls and render passes. `src/town.ts` builds the instanced model.

## Render pipeline

Scene with depth, optional disc bokeh, bloom, output.

### Uniforms

None owned by the toy.

## Sound

None.

## Quality and performance

Shell pixel ratio. Draw on changes only.

## State and storage

The scene resets on reload. The shell stores quality and Dev settings.

## Attributions

Original procedural geometry. Three.js and its addons: MIT, see `CREDITS.md`.

## Tests and QA

Switch each roof, turn the town, set Miniature to zero and reset.

## Known issues

The canal is a placeholder for the bank view. No favicon yet.

## Legacy build

None.

## History

Idea 208. Elevated prototype: `stimming-04ud`.
