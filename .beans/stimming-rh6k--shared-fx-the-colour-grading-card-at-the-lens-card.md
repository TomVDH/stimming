---
# stimming-rh6k
title: 'Shared FX: the colour grading card, at the Lens card''s level'
status: in-progress
type: feature
priority: high
created_at: 2026-12-20T11:37:03Z
updated_at: 2026-12-20T11:37:03Z
parent: stimming-vmj5
---

Tom, 2026-12-20: "spawn off a subsession to get colur grading back in as well - -we had aces agx etc -- plan the bean for it -- we will be doing it at same lab card fx card fidetiy as Lens which i THE DE FACTO STADNARD".

One colour grading card at the Lens card's level. It takes the light from the Film card in scene-linear values and gives the screen its picture.

## Today

- `shared/grade.js`: a lift in three channels, a vignette and grain. Lens has vignetting and Film has grain.
- `shared/output.js`: exposure and five curves: ACES (Narkowicz), ACES (Hill), AgX, a knee, none. WebGL2 only. The curve is a pick on the Output card and is in no Dev row.
- `filmGrade` in `shared/three-post.ts`: split tone and contrast. Sonder and Observatory use it.
- Film's medium (`stock.ts` `toneCurve()`) sets the tone when Film is on. It must never stack on a second curve.
- 137 toy folders name a tone curve: the shared one, three.js's or their own. They keep their picture: adoption is toy by toy, later.
- Lab cards: Grade and Output, both on the shared bench.

## Questions for Tom, before code

- [x] One card (tone mapping is the model pick, grading stands round it), or the approved two, Grade then Tone mapping? Recommended: one card, since no grade can be judged without its curve. Tom: yes.
- [x] The card's scenes: the test chart first, then Albedo, the new default Tom: yes.
- [x] Which looks ship as presets Tom: yes.

## The plan (Tom, 2026-12-20: "Build it")

1. One card, Grade. Tone mapping is the model pick; the grading stands round it. `?m=output` opens it too.
2. Scenes: a grading chart first (24 patches, skin tones, a grey ramp from -8 to +8 stops, hues that get brighter), then the dockyard, then Albedo when its stage is in the lab.
3. Tone mapping: None, ACES (Narkowicz), ACES (Hill), ACES 2.0, AgX, Khronos PBR Neutral, Reinhard, Hable, and today's knee.
4. Looks: AgX Punchy and Golden, bleach bypass, sepia, teal and orange, day for night, Observatory's grade.
5. Vignette and grain leave this card: Lens and Film have them. `grade.js` stays as it is.
6. Grade runs before Lens and Film, as every toy does today: those two work on the finished picture. A new order needs scene light in Film, and that is a later job with the Lens session. With a film stock on, the tone curve is None.

### How it works

- One set of colour maths in TypeScript bakes the grade into one 3D table: 49 steps a side, scene-linear in through a log2 shaper, display sRGB out, half float. Both backends read it with four taps (tetrahedral).
- Exposure multiplies the light before the table, so it is exact and never bakes again.
- The table keeps values past the screen's range and the shader clips after the read. Measured against the exact maths, 99 colours of 100 are within 1.3 steps of 255 on every curve; the worst saturated colour is 5.5 steps out.
- A neutral grade builds no table and draws no pass.
- `ouAgx()` in `output.js` has its inset and outset matrices transposed: 18 % grey comes out (109, 115, 157). The card follows three.js, (128, 128, 128), so AgX is the one curve that does not match `output.js`. The fix has its own bean.

- Before the curve (`gradecolour.ts`): white balance by Bradford, in mired along the blackbody line and Duv across it; wheels and contrast on ACEScct, as OpenColorIO's GradingPrimary; chroma in Oklab. 18 % grey keeps its luminance under white balance and every tint.
- No step there leaves sRGB. A hard clamp at the edge put errors of up to 118 steps of 255 in the table; easing toward the edge brings 99 colours of 100 within 2.5 under a whole grade.

- Curves: five points at black, -3, 0, +3 and +6 stops, each a shift in stops, with a monotone cubic through them. The amount is 0 at first, with a useful shape waiting under it: an S for luma, a cross-process set for the channels. A drag starts from a straight line instead.
- The luma curve scales light, so chromaticity holds, and it lifts black as grey. Split tone adds chroma in Oklab by the share of shadow or highlight, and holds luminance.

- Scopes: one of four stands pinned over the groups. It measures a 256 by 144 copy of the light, read back once a scene, and the CPU grades that through the same table. Overlays are one uniform (`check`), outside the table; both shaders build from the bands in `gradecheck.ts`.

### Not done yet (closed out 2026-12-20, Tom: "record whatever isn't done yet in a bean")

Step 4, left to check:

- [ ] Overlays: WebGPU against WebGL2 pixel by pixel, and both against `gradeCheck()`. Steps 1 to 3 have this check; step 4 was looked at only
- [ ] Scopes on the dockyard, under Compare, and while a knob moves; the pinned box on a short window and on a phone
- [ ] False colour under a tone curve: AgX puts 18 % grey at 50 % luma, outside the green band (44 to 48 %). Keep the band fixed, or move it with the curve? Tom's pick
- [ ] Tom looks at steps 1 to 4. He started each next step ("Start step 2", "Start step 3", "Start step 4") but gave no verdict on a picture

Step 5:

- [ ] Looks as presets: AgX Punchy and Golden, bleach bypass, sepia, teal and orange, day for night, Observatory's grade (`filmGrade`)
- [ ] Gamut compression that keeps hue
- [ ] The Albedo scene, when its stage is in the lab
- [ ] The adversarial review, then the last pass on docs, credits and tips
- [ ] LUT files: the grade already runs from one baked table, but the card loads no `.cube` file. Files from others need Tom's yes (`stimming-8d2e`)
- [ ] Pilots: no toy uses `grade-gl.ts` or `grade-tsl.ts` yet. One main-shelf toy of S or A tier first, with Tom's pick, in a bean of its own
- [ ] Table error: hue against saturation at its extremes leaves 1 colour in 100 up to 8 steps of 255 off. 57 steps a side lowers it by about a quarter

Waits for others:

- [ ] The Lens session ("Shared fx cards modularization") merges `claude/fxlab-grade-f9f630` into `main`. Steps 3 and 4 are in `bec14e1ab`, which also fixes a division by zero on an exact grey, which `b0df1627b` has
- [ ] `stimming-skru`: AgX in `output.js` tints grey blue. Needs Tom's yes

### Steps, each with Tom's look

- [x] 1. Tone mapping on the grading chart and the dockyard, both backends, Compare
- [x] 2. White balance, primaries as wheels, contrast, saturation, vibrance (Tom: "Start step 3")
- [x] 3. Curves and split tone (Tom: "Start step 4")
- [ ] 4. Scopes, false colour, clipping. Built; waits for the checks under "Not done yet" and Tom's look
- [ ] 5. Looks, gamut, the review, docs and credits

## Scope to plan

Order of the light: exposure, white balance, primaries, tone mapping, look, screen.

- [ ] Tone mapping: ACES (Narkowicz), ACES (Hill), AgX with its Base, Punchy and Golden looks, Khronos PBR Neutral, Reinhard extended, Hable; ACES 2.0 if its cost allows. Each with the true controls it has: white point, mid-grey, contrast, toe, shoulder
- [x] White balance: temperature and tint, by chromatic adaptation
- [x] Primaries: lift, gamma, gain and offset as colour wheels; contrast and pivot; saturation and vibrance
- [x] Curves: luma, RGB, hue against saturation
- [ ] Split tone (done) and the looks of `stimming-7pns` (bleach bypass, sepia)
- [ ] LUT: a baked 3D table runs any grade in one read. Files from others need Tom's yes (`stimming-8d2e`)
- [ ] Gamut: out-of-gamut colours compress and keep their hue; dither last
- [x] Scopes as the card's figures: waveform, RGB parade, vectorscope with the skin line, histogram, false colour and clipping on the picture. Dragging a wheel or the curve sets the knob
- [ ] Today's numbers load with today's picture: the Grade and Output keys still work

## The bar

The seven card rules under "Lens is the pattern for every card" in `fxlab/AGENTS.md`, and:

- [x] One front, `GRADE_FX`, in strict TypeScript, with two backends; Compare shows no seam between WebGL2 and WebGPU
- [x] Neutral draws the input to the bit, and costs no pass
- [x] Each curve checked against a published reference table, not by eye
- [x] Chart patches keep their known sRGB values with no curve and a neutral grade
- [ ] Tests for neutral, each amount at 0, curve values and monotonic curves are in `tests/grade.test.mjs`. Backend parity is a check in the browser, open for the overlays
- [ ] An adversarial review before Tom signs the card
- [ ] Docs, credits, tips in standard technical terms
- [ ] Tom looks at the card

## Limits

- `output.js`, `grade.js` and `three-post.ts` keep their exports and pictures: 60 toys load them. No toy changes here.
- Sonder's lead chat waits for Tom's yes on `shared/three-post-tsl.ts` (`filmGrade` twin). Ask that chat before work on the same ground.
- The Lens session owns `shared/lens*`, `starburst.ts`, `filmcam-*` and the Lens and Film data in `fxlab/cards.js`.
- Beans that meet here: `stimming-ntro` (step 4), `stimming-agx1`, `stimming-7pns`, `stimming-8d2e`, `stimming-skru` (AgX in `output.js`).
