---
# stimming-rh6k
title: 'Shared FX: the colour grading card, at the Lens card''s level'
status: todo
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

- [ ] One card (tone mapping is the model pick, grading stands round it), or the approved two, Grade then Tone mapping? Recommended: one card, since no grade can be judged without its curve.
- [ ] The card's scenes: the test chart first, then Albedo, the new default
- [ ] Which looks ship as presets

## Scope to plan

Order of the light: exposure, white balance, primaries, tone mapping, look, screen.

- [ ] Tone mapping: ACES (Narkowicz), ACES (Hill), AgX with its Base, Punchy and Golden looks, Khronos PBR Neutral, Reinhard extended, Hable; ACES 2.0 if its cost allows. Each with the true controls it has: white point, mid-grey, contrast, toe, shoulder
- [ ] White balance: temperature and tint, by chromatic adaptation
- [ ] Primaries: lift, gamma, gain and offset as colour wheels; contrast and pivot; saturation and vibrance
- [ ] Curves: luma, RGB, hue against saturation
- [ ] Split tone and the looks of `stimming-7pns` (bleach bypass, sepia)
- [ ] LUT: a baked 3D table runs any grade in one read. Files from others need Tom's yes (`stimming-8d2e`)
- [ ] Gamut: out-of-gamut colours compress and keep their hue; dither last
- [ ] Scopes as the card's figures: waveform, RGB parade, vectorscope with the skin line, histogram, false colour and clipping on the picture. Dragging a wheel or the curve sets the knob
- [ ] Today's numbers load with today's picture: the Grade and Output keys still work

## The bar

The seven card rules under "Lens is the pattern for every card" in `fxlab/AGENTS.md`, and:

- [ ] One front, `GRADE_FX`, in strict TypeScript, with two backends; Compare shows no seam between WebGL2 and WebGPU
- [ ] Neutral draws the input to the bit, and costs no pass
- [ ] Each curve checked against a published reference table, not by eye
- [ ] Chart patches keep their known sRGB values with no curve and a neutral grade
- [ ] Tests for neutral, each amount at 0, curve values, monotonic curves, backend parity
- [ ] An adversarial review before Tom signs the card
- [ ] Docs, credits, tips in standard technical terms
- [ ] Tom looks at the card

## Limits

- `output.js`, `grade.js` and `three-post.ts` keep their exports and pictures: 60 toys load them. No toy changes here.
- Sonder's lead chat waits for Tom's yes on `shared/three-post-tsl.ts` (`filmGrade` twin). Ask that chat before work on the same ground.
- The Lens session owns `shared/lens*`, `starburst.ts`, `filmcam-*` and the Lens and Film data in `fxlab/cards.js`.
- Beans that meet here: `stimming-ntro` (step 4), `stimming-agx1`, `stimming-7pns`, `stimming-8d2e`.
