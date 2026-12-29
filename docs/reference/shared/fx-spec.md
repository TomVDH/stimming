# `fx-spec.ts`, `fxrows.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The front of a shared effect (stimming-fyw3; `docs/plans/fx-front.md`).
- `FxSpec` types `<NAME>_FX`: `id`, `group`, `defaults`, `neutral` (where a knob leaves the picture alone, when its default does not), `rows`, `sections`, `names` (a knob that counts choices), `backends`.
- `fxValues(FX, toy)` gives the defaults, then `FX_PRESETS`, then the stored Dev values; `fxRows(FX, values, onChange, opts)` builds the Dev rows, one group per section and a choice for a named knob, with `moduleRows()`'s options.
- `fxrows.ts` loads no effect.
- `FILM_FX` is the first front.
