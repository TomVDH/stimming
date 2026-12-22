# Dwaasheid der Wereld (`dwaasheid/`)

Local Lab prototype. Scene. No menu entry or sign-off. Bean: `stimming-5kxo`.

## Idea

Enter Bruegel's 1559 village. Pick a figure to see the proverb, its meaning and the source notes.

## Rules

Read the source TIFF in place. Never write to `_Source-Images/`. Keep `site-original/` as the reference.
Work in groups of five. Keep the supports on the background when the light moves.

## Direction

Soft shadows, painted relief and material response. The first five are `devil-pillow`, `pillar-biter`, `fire-water`, `brick-wall` and `sow-bung`. The other 94 use the handoff relief.

## Controls

Play, pause, sound and skip in the film. Point to lean. Click a figure or press Space. Drag to pan, wheel or pinch to zoom. Arrows step through scenes. Home returns. R resets. 1 and 2 choose daylight or candle. P opens the bilingual index, T the trails and A the archive.

## Renderer and libraries

WebGL2, Three.js 0.170.0, GSAP 3.13.0. No post passes.

## Shared modules

`stim` for the stage, load state, pixel ratio and visibility. Signal for the bar. Slow TV for sleep and Dev rows.

## Files

`src/main.ts` runs the camera, input and film. `panel.ts` projects the meshes. `gallery.ts` builds the frame and lighting. `reader.ts` reads the handoff texts.

`gallery.css` sets the reader and index in EB Garamond on `parchment.webp`. The paper has a transparent deckle edge. The inverted orb from the film separates each scene's proverbs from the commentary. The two Latin WOFF2 files are local to this toy. Licence: `dwaasheid/OFL.txt`.

The ignored `paint/` is required. Use Python 3.12 and the handoff requirements. Pin `torch==2.8.0` for `torch.jit.load` and `opencv-python-headless==4.11.0.86` for the writer flags. Follow `HANDOFF.md` to install the verified models and run the baseline. Use a separate detail work directory containing `dims.json`, `full.npy.raw`, `half.png`, `sam/` and `models/` from the baseline. Run from the worktree:

```sh
python -B dwaasheid/paint.py "$HANDOFF" "$DETAIL"
python -B dwaasheid/surfaces.py "$DETAIL"  # only to refit batch 1 after a recipe edit
npm run build
```

`film.py` uses FFmpeg, Pillow and the installed EB Garamond and Almendra faces on Tom's Mac. `python -B dwaasheid/film.py "$MASTER" "$WORK"` writes `wordmark.png` and `intro.mp4` to the existing work directory. Review the print before copying it to `dwaasheid/intro.mp4`.

## Render pipeline

The eye at z=22 defines the panel rays. A 4096 px ground gives way to 70 overlapping patches (10240 × 7280 total before padding). All use the same inpaint mask. The cutout limit is 3000 px. The blue cloak grew from 909 × 1370 to 1363 × 2054.

`surfaces.py` classifies bilateral-filtered Lab colour and position against hand-marked samples. It combines the silhouette, shape lobes, contact lines, creases and paint grain. Height deforms the mesh along the eye rays. Normal, occlusion, roughness, metal, coat and fibre maps drive physical materials. The material values are estimates. A filtered room reflection, key and moving spot light the surface. Variance shadow maps fall back to PCF without float render targets.

Selection dims the room before the warm cue. The light aims at the mean of opaque samples on the displaced mesh. A soft projector mask follows the samples in lamp space. Light spills past the perimeter. The five grounded figures receive shadows as well as casting them. A cool grazing light picks up ridges. The cue moves between figures without lifting them.

### Uniforms

Three.js materials only.

## Sound

Stereo AAC in the 60.53 s film. Muted by default. Pause on hidden, release on exit. The painting is silent.

## Quality and performance

Pixel ratio cap 2, budget 3.8 million pixels. Keep 8 or 16 close tiles and up to five physical finishes. About 41 MiB of local paint assets plus the 9.47 MB film. This exceeds the shelf budget. No slow-frame step. Slow TV stops the loop. Reduced motion skips the film and camera easing. Physical phone performance is unmeasured.

## State and storage

Local notes use `dw-note-<id>`. The tab holds drafts in `draft-dw-note-<id>`.

## Attributions

Tom supplied the scan of Pieter Bruegel the Elder's *Netherlandish Proverbs*, the handoff (SAM, LaMa, outlines, texts, sources and relief) and `Schiarazula Marazula_8.mp4`. Film title: EB Garamond and Almendra, SIL OFL, rendered into the film. Check scan, editorial and film rights before publication.

## Tests and QA

2026-12-22: the Mac rebuild had zero measured shift at 1600 px. Compared to `site-original/`, 105 of 108 file hashes changed. All 99 cutouts had pixel differences, 43 changed size. Mean absolute background error was 1.49/255. The atlas grew from 3884 to 4092 rows. JSON changed only in atlas placement (99), boxes (43), thickness (23) and depth (15). All 122 proverb entries, 10 chapters and 6 trails survived.

Inspected coverage and cutout sheets, front, side, candle, blue cloak and the first five. Checked all 99 headings at 1000 and 390 px. Checked layouts in browser frames at 1280 × 800, 375 × 812 and 812 × 375. Local review sheets: `paint/review/`. Test the toy with `node_modules/.bin/tsc --noEmit -p dwaasheid/tsconfig.json`.

Checked all 99 parchment entries for horizontal overflow at those three frame sizes. [Compare the first five readers](../qa/dwaasheid-parchment.jpg) with the same figures and lights.

## Known issues

The shared shell requests an absent prototype favicon. Occluded paint is reconstructed and softer than the scan. The four dark handoff scenes still have faded edges. The relief models are front projections. No rear surfaces.

## Legacy build

None.

## History

2026-12-22: first five and new opening film.
