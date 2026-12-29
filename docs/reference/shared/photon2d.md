# `photon2d.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Photon2D: light as waves (Tom, 2026-12-13: "call it photon2d"), a 2D FDTD (Yee grid, TM or TE by `params.pol`) on raw WebGL2 and `gl.js`, on its own canvas.
- `createPhoton2D(canvas, { width, height })` gives `medium(canvas)` (glass, mirror and absorber as colours), `glass(um => n)`, `sources()` (width, amp, focus), `spectrum(lines, { white })`, `restart()`, `change()` (a new medium or beam flows through the running waves), `step(n)` (false once `settled`), `progress`, `params` and `dispose()`; null without float render targets.
- Four wavelengths run at once, one per texture channel, so it runs live (Tom, 2026-12-13: "Yes, all three"); a running mean gives the glow, and white light adds batches of four once the table is still.
- `params.show` 1 draws the moving crests, `params.pulse` 1 sends pulses; both keep it running.
- `PHOTON2D_DEFAULTS` and `DEV_ROWS.photon2d` hold its values.
- Strict TypeScript; the build writes `photon2d.js`.
- Prism's Waves view is the reference.
- Its `shaderbench/` card is Photon2D.
- Bean `stimming-wl8s`, plan `docs/plans/wave-mode.md`.
- Front: `photon2d-fx.ts`.
