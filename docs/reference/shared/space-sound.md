# `space-sound.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Space sound for the Out there band (stimming-sva7; Tom, 2026-12-23: yes), from Star Chart.
- `choir(ac, { t, base, p, out })` sings one voice from a `VoicePreset`; `SUN` is the house voice, `PROGRESSIONS` the songs; `tapBus`, `blast` and `glow` are the taps.
- `renderBed(ac, root)` is the space rumble and `renderFar(ac, root)` the far hum: 24 s seamless loops (`LOOP`).
- `zoomAt(near)` is the zoom mix, `echoHall(ac, out)` the hall, `ease()` an equal-power fade.
- Raw Web Audio, no shell import: the toy keeps its voices, its chain, its levels and its idle cut.
- Strict TypeScript; the build writes `space-sound.js`.
- Star Chart is the reference; Planetarium, Deep Field and S 4417 b take the rumble.
