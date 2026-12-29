# `fx-presets.js`, `film-dev.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The one central table of per-toy shared-effect values (Tom, 2026-12-13: "ONE CENTRAL SPOT -- per toy tweaks in toy").
- `FX_PRESETS[toyId][module]` holds a toy's overrides, `fxPreset(toy, mod)` reads them, `fxStored()` reads the Dev rows' stored values (Dev only), `fxJson(toy, rows, mods)` builds the JSON that Dev's Copy FX copies and Save downloads (`<toy>-fx.json`).
- `film-dev.js`: `filmRows(film, toyId, onChange?)` gives the Film groups (`FILM_FX`); the film is an object or a getter; a row tunes the live Film (`film.tune()`, `film.setFinish()`, `film.setLens()`, `film.setMedium()`).
- `flareRows(flares, names, setting)` gives a group for each light in `FX_PRESETS[toyId].flares`; a new Style moves its other rows, and Copy FX keeps the style's name.
- Order: module default, then `FX_PRESETS`, then the Dev value.
- `makeFilm(gl, { toy })` starts from the same values.
- Rule: `docs/standards/shared-fx.md`.
- `tests/fx-presets.test.mjs`.
