# `burnin.ts`, `burnin-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Burnt-in titles on WebGPURenderer (Tom, 2026-12-23: "standardize this -- this will be an ew shared module of architecture for intro cut / vignettes"; bean `stimming-v7nd`): text that looks photographed with its picture.
- `burnin.ts` has the letters: `titleStrip(GPU, lines, style)` draws one title on a canvas, `titlePlace()` gives its place, `typing(lines)` the time of each letter.
- `drawnStrip(GPU, wide, tall, parts)` makes a strip from a drawing, such as text in many faces or a chart (a spike for Star Chart's card, bean `stimming-bhuc`); each part has its turn, its box and its drawing in white.
- `burnin-tsl.ts` has the pass: `makeBurnIn(TSL, GPU, renderer, { layers })` gives `{ input, size(w, h), set(values), layer(i, strip, place, light, typed, soft, shade), render(out, now, reduced) }`.
- Draw the finished picture, in display colour, into `input`; Film goes after.
- The letters take the picture's colour, its noise and its lines, and get blur, lateral colour, halation and grain; Halation colour (`halo`) gives the halation the picture's deep colour while the letters stay pale; a bright picture goes dark behind them.
- Render at Film's rate, not at a slow camera's, so the letters type smoothly.
- Front: `BURNIN_FX` in `burnin-fx.ts`.
- S 4417 b is the reference.
- Its `shaderbench/` card is Burnt-in titles.
- No GLSL twin.
