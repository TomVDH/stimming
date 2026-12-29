# `handles.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- On-stage selection handles in the Signal Stim look (Tom, 2026-12-13): a ring, a turn knob, 15-degree snap ticks with an angle readout, a size grip and arc sliders, on a 2D canvas in CSS pixels.
- `createHandles({ ink, coarse })` returns `ring`, `ticks`, `knob`, `grip` and `arc` draws; `onRing`, `arcHit`, `arcValue`, `arcAngle` and `ringPoint` hit-test and map a drag to a value.
- White marks with a dark edge; only the arc fill takes the toy's ink.
- Strict TypeScript; the build writes `handles.js`.
- Prism is the reference; Wind tunnel adopts it in its own chat.
- See `DESIGN.md`, Handles.
