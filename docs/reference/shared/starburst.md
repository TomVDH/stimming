# `starburst.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The diffraction pattern of an aperture, simulated (stimming-8iij; Tom, 2026-12-20: "Can we either sim the lens flares accurately, with beautiful integration and blending"): the opening as a bitmap, its Fourier transform, the visible spectrum summed, in a polar texture (half a turn by log radius, light times radius squared).
- Sources: aperture blades, cross-screen grooves, reflector vanes, hexagonal segments, woven mesh.
- Uneven blades and grooves, with dust and scratches (`DUST`), make uneven rays with fine threads between them; the vanes, the hexagons and the mesh stay exact.
- A star's area follows its light's `k` (`starGrow` in `lens.ts`).
- `starBank()` keeps six and works one out (about 0.2 s) when a light first asks.
- Film's stage loads it; a toy never does.
