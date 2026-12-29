# `gobo-boat.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Gobo extension: a boat's rail and high gulls as sun shadows (Tom, 2026-12-13: "conditionally invoked for the toys that require it").
- `gobo.js` never imports it; a toy imports it only when it needs it.
- No render target: `GOBO_BOAT` goes into the lit pass and `goboBoat(p)` multiplies the sun term.
- `boatGobo({ roll, pitch, rollT, pitchT, railH, gap, inset, gulls, sun, depth, test })` holds the toy's settings; `place(corners, L)` sets the rail past the view on the sun side; `setBoat(gl, prog, boat, L, t)` rolls and pitches the sun by the swell each frame.
- The Pressure washer's Boat deck is the reference.
