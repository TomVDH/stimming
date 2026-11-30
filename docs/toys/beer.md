# Beer pour (`beer`)

Lab toy, series Belgium. Dutch name draft: Schuimkraag. Bean `stimming-fvs3` (feature); the refinement pass is `stimming-tptn`, the depth and table pass `stimming-kq75`. Plan: `docs/plans/beer.md`.

A macro shot of one glass on a dark bar, backlit by a warm lamp. The bottle stands out of focus at the right. Hold to pour: the bottle lifts, tips and pours a beaded jet; the head climbs, swells and settles. The cold beer fogs the glass, beads grow on it and run. Each sip leaves a lacing ring.

## Play

| Input | Act |
|---|---|
| Hold + drag up | Pop the cap: a new bottle is capped. The bottle and the glass swap places (the bottle round the front), the camera rises to the neck, and a steel opener hooks on. Drag up to lever the cap; let go early and it springs back. Past the end it snaps off with a pop and a hiss, flies, bounces and lies on the bar, and a cold mist puffs. After a beat they swap back and the pour goes on. P and Space open it by themselves. |
| Hold | Pour: the bottle lifts, swings over the glass and tips. The glass cants to the beer's ritual angle and rights itself as it fills. |
| Hold and drag | Move the pour: sideways along the rim; up for a longer drop and a bigger head. |
| Drag the glass | Swirl: the glass slides on the table and springs home; the beer sloshes and can spill. |
| Tap the glass | It rings, lower when full, and frees a burst of bubbles. |
| Move the mouse | The camera leans round the glass. |
| Keys | Space holds a pour; P pours the beer's ritual; S sips; C clears to a fresh glass and a full bottle; I shows the beer's card, a second I its article; Escape closes it. |
| Info (I) | After Star Chart (Tom, 2026-11-29), in Duvel's look: the red wordmark, cream Gabarito type on a soft dark shade at the right, each line wipes on 70 ms apart (whole under reduced motion). The card: the type in English with a Dutch line, five fact rows (strength, colour, bitterness, brewery, since); it holds 9 s. The article adds four sections (the beer, the pour, the glass, the brewery), the two Wikipedia sources and the trademark note; it scrolls; I or Escape closes it. Each beer has its own look: Westmalle's card shows its diamond logo in full colour with gold headings, and five rows (strength, colour, brewery, since, bottle). Text and facts in `beer/info.js`, checked against English and Dutch Wikipedia; the pour section describes this toy's ritual, not the brewery's advice, which could not be checked. |

## Bar v3

Choice Beer: the detailed beers in `FIVE` (Tom, 2026-11-29): Duvel, Westmalle Tripel, Chimay Blue, Pauwel Kwak and Lindemans Kriek. With five, the bar folds the choice into a menu. The other beers stay in `catalogue.js`. Actions Pour (P), Sip (S), Clear (C). Slider Fizz. Settings: Light (Warm, White, Neon), Foam time (Fast, Real), Cold glass (on by default), Quality, Reset. Dev (`?dev`): Glass rows for the shell and foot materials (bend, lens, see-through, frost, Fresnel, reflections, dispersion, tint, studio turn), and Copy for the values. Liquid rows: colour depth, haze, backlight, shimmer, creamy band, side darkening (1 keeps the tuned look).

## How it works

three.js 0.170, WebGL2, custom shaders. Shader strings and vessel maths are modules (`room.js`, `body.js`, `glass.js`, `vessel.js`, `util.js`); the pour model is `model.js`, the plume `plume.js`; the scene is in `index.html`. The refactor of 2026-11-28 is bean `stimming-d4j8`. One lamp (`LAMP_POS` in `room.js`, behind the glass and left) feeds the room, the beer, the bottle, the table, the rim light and the glass's reflections. The lamp is a frosted globe: a hot core inside the broad glow, and only the core blooms (sheet r83). The broad glow stays: with a narrow glow, the beer's lens showed a bright disc with black sides. Three layers: the room behind, the inside of the glass (beer, fizz, head, stream), then the glass over it. The room has depth of field (`DOF_FS`): drawn sharp and blurred, mixed per pixel by the table point's distance from the glass; sharp within 2 cm, fully soft past 12 cm; the room above the table stays soft.

| Part | Source | Method |
|---|---|---|
| Beer | `body.js`, `BEER_FS` | A lathe of the inner wall. Each pixel refracts in, marches to the wall, refracts out and reads the blurred room. Beer-Lambert along the true path, with a depth gain for pale beers; haze scatters the lamp forward. Soft caustic streaks run through the body, and the sides fall to a deeper gold where the bowl bends the view off the backlight. |
| Head | `body.js`, `FOAM_FS` | Bubbles pressed on the glass: round grey faces with bright rims and a key glint, finer below. The lamp light through the head uses Fire's smoke shading, copied as a marked `K3 lighting` section from `cloudbottle/scene.js`. |
| Fizz | `body.js`, `FIZZ_VS`, `FIZZ_FS` | Instanced sprites placed from time alone: nucleation trains (height grows as age cubed), wall bubbles, the surge, pops and spray. Each bubble is a gas lens: a dark rim, a bright core, a key glint. |
| Stream | `updateStream()` | A tube swept along the jet's parabola each frame, with three's physical transmission material. Capillary ripples run down it and grow into beads as it falls. |
| Glass | `glass.js`, `glassMaterials()` | three's physical transmission, after Snow globe's dome: values from Tom's Dev tuning (2026-11-29): IOR 2, dispersion 0 (no colour fringes), roughness 0.055, specular 0.36, reflections 1.15, a bowl shell and a solid foot and stem. It reflects a dark bar built in the toy (`buildBarEnv()`): black, lit from behind by the lamp panel, a dim back-wall band, a warm strip overhead and a faint key, as in Tom's bar photos (dark-field: clear faces, lit edges, lip and foot). The metal print still reflects Poly Haven's Studio Small 09 HDRI (`beer/tex/`, CC0, credit in `beer/CREDITS.md`). The outline is resampled every 0.5 mm and Gaussian-smoothed (`smoothOutline()`), so no bump creases the reflections. In three.js `thickness` is the lens strength, not the wall: the shell's is 0.1, the foot's 2; a shell above about 1.5 looks waxy. The glass is one closed solid, cut at the bowl floor into the shell and the foot meshes; the rim is a half circle as wide as the wall (0.18 cm). The real wall (`traceWall()`): three's one-step transmission ray is replaced. Each view ray enters the outer face, steps through the glass profile (`uGP`), bends again where it leaves, and runs on to the far wall or `Depth behind` cm. All colours leave at one angle. The rim is local: at grazing angles the studio reflection stays full only where it faces the key softbox or the lamp, and falls to 20% elsewhere (Dev row Local rim). A dark bar: the glass reflects only the studio's bright lights, not its grey walls, which lay a veil over the beer (Dev row Dark room, 0.6). Real wall 0.48 blends it with three's ray. Cost on Tom's Mac at 2x: about +6 ms a frame on average, +10 ms at p95. A dark line sits inside each silhouette. The hand-made studio (`buildEnv()`) now lights only the table and the rest of the room. The additive rim shell is off (`glassRim`); the painted far wall is on (`glassBack`): a fine line across the back of the rim and faint far-wall highlights. Tom, 2026-11-29: better, still far off; more glass work later. Duvel's print is the brewery's own wordmark (`beer/tex/duvel-logo.png`), 5 cm wide: lacquered rose gold on its own mesh (`glassBadge`, `badgeMaterial()`), a three.js physical metal with a clear coat that reflects the studio map; bright reflections keep the hue. The print stands slightly proud: a blurred read of its mask is a height, so its edges bend the normal and the lacquer (Dev row Logo bump, 0.008). A thin dark border rings the letters: the mask grown by 0.05 cm, 12% of the letter colour, rougher, with no lacquer (Dev rows Logo border, Border shade). The print and the gold rim band are a layer on the outer wall; the lacing is a layer on the inner wall. The wet wall is injected into the material (`wetWall()`): drops bend the normal, fog raises the roughness. |
| Plume | `plume.js`, `body.js` (`PLUME_FS`) | The pour under the surface, after Ink Water. A 2-D grid fluid on the GPU in the jet's plane (96 cells wide; the gas grid is twice as fine): gas as dye, buoyancy, a curl-noise seed, vorticity, a pressure solve bounded by the glass wall, the bowl floor and the tilted surface. The jet drives gas down; it billows, rises and leaves into the head. A tap or a swirl seeds gas through the body. The bubbles rise slowly on their own, so the cloud clears from the floor up. It runs at 60% pace (`PLUME_PACE`). The gas rises along true up (`uUp`), not the glass's axis, so a leaning glass adds no side push. A card in the jet's plane draws it as golden smoke with Fire's smoke shading (a marked `K3 lighting` section): never opaque, with a soft glow. An etched glass (Duvel, Gulden Draak) keeps a thick swaying column of gas rising from its dimple, fed by the beer's CO2; its floor bubble trains sit in the centre and twist round the axis, and its wall sources sit low on the bell (Tom, 2026-11-29). It runs while the jet is on and for 9 s after; its programs compile behind the intro. |
| Wet glass | `shared/glassrain.js`, `shared/wetglass.js` | The shared wet pane, wrapped round the outer wall in arc and height. Cold beer chills the wall below its level: fog first, then beads, then runs that slip down and wipe tracks (about 40 s). |
| Table | `index.html` (`tableMaterial()`), `room.js` (`TABLE_HEAD`, `TABLE_TAIL`) | Raw oak, no varnish: a three.js standard material with Poly Haven's Oak Veneer 01 maps (colour, normal, roughness; `beer/tex/`, credit in `beer/CREDITS.md`). Injected on top: the lamp's falloff, ambient shade only (Tom, 2026-11-29: no cast shadows): a dark line where the foot's rim meets the wood, a soft fall-off, light still through the clear foot, and a wide pool round the glass (up to 32%, 44% full), then the soft horizon. |
| Bottle labels | `index.html`, `drawLabel()`, `LABEL_ART` | Duvel wears its real labels (`beer/tex/duvel-label-front.jpg`, `-back.jpg`, credit in `beer/CREDITS.md`): the front faces the camera, the back sits opposite, sized to the bottle's circumference. Westmalle Tripel wears its gold label (`beer/tex/westmalle-label-front.webp`, Tom's scan, cleaned and enlarged three times); it has no back label and no neck band (`neck: false`). Chimay Blue wears its arched blue label (`beer/tex/chimay-label-front.webp`), unrolled flat from a Commons photo with the photo's light evened out; no neck band. Pauwel Kwak wears its oval label (`beer/tex/kwak-label-front.webp`, two Commons photos joined) on a dark red ground (`bg`), and its neck label as a picture (`neck` as a path, `neckU` its share of the turn). Lindemans Kriek wears its red-to-black label (`beer/tex/kriek-label-front.webp`) on a two-colour fade (`bg` as a pair), and red foil on the neck (`foil`). Other beers keep a generated stand-in label. |
| Lacing | `glass.js`, `LACE` | A sip records the foam line. The glass draws a net of bubble walls there, with scallops and drips below; the films burst with age. Up to six rings. |
| Finish | `shared/output.js`, `shared/grade.js`, `shared/flare.js` | A light bloom (three's UnrealBloomPass: strength 0.13, threshold 1.4), vignette, the lens flare at gain 0 (Tom, 2026-11-29), `ouAces`, an S-curve and grain from `gdHash`. |
| Fill model | `model.js`, `index.html`, `vessel.js` | `model.js` is the pour as formulas, and it conserves liquid. Foam comes from air the jet entrains (Biń) and from CO2 that turbulence frees; a film down the canted wall makes little. The freed gas is a cloud that rises and clears from the floor up. The head is gas plus liquid: it drains back into the beer and its gas halves each half-life. A CO2 store thins the bubble trains as the beer goes flat. A steep bottle glugs. `index.html` keeps the levels in the tipped glass (circular segments per slice) and the weir flow. Test: `node beer/model.test.mjs`. |

## Sound

`beer/sound.js`, raw Web Audio on the shared kit, muted by default. A stream hiss that rises in pitch as the glass fills, with a low splash; glugs at four to seven a second whose note falls as the bottle empties; fizz ticks that follow the head's age; a glass ring on a tap (lower and shorter when full); a sip; a clink on Clear; the cap's metal snap, thump and hiss, and a tin tick each time it lands. A hidden tab stops every voice.

## Performance

| Check | Result (2026-11-23, Edge headless, D3D11, RTX 3070, 1280 x 800, dpr 1) |
|---|---|
| Frame interval while pouring | median 7.7 ms, p90 15 ms; 7.8 ms after the depth and table pass |
| Drifting (settling head) | 30 fps |
| Asleep (60 s after input) | 0 frames |
| Console | clean at load and in play |

## Speed

The scene is bound by its pixel count: about a dozen full-screen passes (the room, its blurs and depth of field, two 4x anti-aliased layers, the glass's transmission, bloom). An A/B test on 2026-11-29 (a pour running, each part off and on three times) found the wall trace costs almost nothing, the whole glass about 8 ms, and pixel ratio 2 against 1.3 about doubles the frame. On High quality the shell gives the screen's own ratio with no budget. The room layer draws at a pixel ratio of 1.25 at most (`roomDpr`): on High it costs about 39% of what it did. The slow-frame step (`slowStep()`) drops one rung after 4 s if moving frames stay slower than 1/38 s for 2 s; it never steps up and never writes the Quality setting.

## Dev frame recorder

Open the toy with `?rec`. In the console, `beerRec.start(0.5, 36)` records the glass every 0.5 s of the toy's own clock, so a slow or hidden tab still gives a true timeline. `beerRec.show(0)` lays the first sheet of twelve frames over the page; `beerRec.hide()` removes it. Use it to judge motion: a single still hid two faults for a whole evening (2026-11-29).

Lessons from that review:
- The plume card stays in its own plane after the pour. Tied to the jet's landing point, it jumped behind the glass when the bottle swung home, and the cloud was clipped away in one step.
- While the jet pours, thin gas fades fast, so the cloud is a tight plume and not a veil over the whole body. Once the jet stops, what is left fades slowly: the golden smoke that lingers for 15 s and more. Tom approved this on 2026-11-29 ("Yes, that's it"); keep it.
- The particle solver for the surface line (`fluid.js`) cost about 9 ms of CPU a frame and is removed.

## QA captures

`docs/qa/beer/`: r00 before the pass; r01 mid-pour; r02 the full head; r03 wet glass and lacing after a sip; r04 375 x 812; r05 812 x 375; r06 reduced motion; r07 Kwak in its stand. Depth and table pass: r08 beer depth before and after; r09 the full glass with the table caustic; r10 after a sip; r11 375 x 812; r12 812 x 375; r13 reduced motion; r14 Kwak.

Refactor (2026-11-28), before and after sheets: r15 rim shell; r16 print and lacing; r17 wet glass; r18 the pour model; r19 to r22 the slice solver and the plume; r23 pour, r24 after a sip, r25 375 x 812. Glass (2026-11-29): r34 the PBR glass; r35 the bowl bends the room, no flare, light bloom. r36 a thin-wall edge (dropped); r37 rim lip, wall line, clear base; r38 edge lights; r39 lens strength 2.3 against 5.5. r40 the bottle grab and pour; r41 the studio HDRI; r42 the cold glass over 52 s; r43 the studio turned. r44 three-point light; r45 the glass as one closed solid with a round rim. r46 the real wall; r47 no colour fringes. r48 the rose gold Duvel wordmark; r49 smaller, lacquered. r50 the print as PBR metal. r51 the raised print. r52 to r54 the dark border, its dark reflection and a softer bump. r55 Duvel's bubble column. r56 the foot's contact shadow. r57 the table's depth of field. r58 the local rim. r59 the foam's foot hangs into the beer and thins; r60 dark-room reflections, no grey edges. r61 smoothed outline and soft reflections; r62 the dark bar, lit from behind. r63 brighter edge lines and a subtle sheen (rolled back to r62, Tom, 2026-11-29). r64 the far lip and wall drawn. r65 a soft-edged key highlight. r66 a two-wall bend (dropped: a glass in a glass); r67 Duvel's real labels on the bottle. r68 one lamp, behind-left, peeking past the bowl's shoulder. r69 round bloom (input capped at 3). r70 shadows from the real lights (dropped); r71 ambient shade only, then a darker pool. r72 to r74 the cap game: the opener, the camera, the real swap. r75 Duvel's glass 7% shorter (15.35 cm, 53.5 cl to the rim): a 33 cl pour and a 4.5 cm head reach the rim. r76 Duvel's head to the rim: head factor 1.7 (`headK`), foam stability 1.9, half-life 160 s. Duvel's head bubbles are fine: cell 0.045 cm (was 0.14). r77 the back bar: shelves of glass glints right of the lamp, a cooler far wall, the bar top ends in a lit edge. r78 the stream swells with each glug and reflects the dark bar. r79 a creamy head: the bubble pattern softens with bubble size, the head is brighter and glows from the lamp behind. r80 the info mode, card and article. r81 Westmalle Tripel: its label, the red crest printed in full colour on the chalice, its card and article. r82 Westmalle's gold label on the bottle, from Tom's scan. r84 Chimay Blue: its blue label, the gold shield on the chalice, its card and article. r85 Pauwel Kwak: its labels, the real signature on the glass, its card and article. r86 Lindemans Kriek: its label and foil, the white wordmark on the tulip, its card and article.

## Open

- Brand names: Tom keeps the real beer names, prints and labels (2026-11-23).
- The menu icon is thin: for the icon pass.
- Not checked: a real phone, real touch, the sound by ear.
- Not checked since the refactor: frame time (the table above is from before it), reduced motion, 812 x 375, idle sleep, beers other than Duvel, the gold rim band, the late runs on the wet glass.
- The glass tilt is capped at 28°; the ritual angle is 45°. For Tom.
- `beer/tracer.html`, the old ray tracer, is linked from nowhere. Delete it on Tom's word.

## TypeScript build (`stimming-gew1`)

Beer pour is ported to TypeScript and three.js 0.186.1, so it runs on Windows and other platforms (Tom, 2026-11-29). Plan: `docs/plans/beer-ts.md`.

| | |
|---|---|
| Page | `beer/next.html` (`noindex`); `beer/index.html` stays until Tom swaps them |
| Source | TypeScript in `beer/src/`, built to `beer/dist/main.js` |
| Backend | WebGPU; WebGL2 on Firefox-based browsers (`backend.ts`); `?gl` and `?gpu` force one |
| Has | The room, its blur and depth of field, the grade (no bloom yet); the oak table; the bottle at rest with its labels; the glass (shell, foot, far wall) on three's physical node material; the prints (ink, full colour, the lacquered metal badge with its border and raised edge), the rim band and the lacing |
| Not yet | Bloom, the Kwak stand, wet glass, the beer, head, fizz, stream, plume, the pour and every gesture, sound, info, Dev rows |

The glass's real wall is its own pass (`scene/trace.ts`): it draws the shell and the foot into two float targets (front faces, back faces) with the traced exit point and the length inside the glass. The glass material reads one texel; it has no loops. The loop ends are uniforms, so a compiler cannot unroll them. Three's refraction step is replaced in a subclass of its physical lighting model (`scene/glass.ts`).

Checks: `?compile` logs each program's build time (`console.info`, and `window.__beerTimes`). `window.__beer` holds the renderer, the trace uniforms and the glass meshes. The WebGL2 backend waits for compiles on `requestAnimationFrame`, so a hidden tab stalls it: time it in a visible tab.
