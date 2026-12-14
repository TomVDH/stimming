---
# stimming-dagk
title: 'Film: a look toys switch on, from Star Chart (shutter and finish)'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T04:23:56Z
updated_at: 2026-12-14T08:23:54Z
---

Film is a look that any toy switches on. It is not a Planetarium feature (Tom, 2026-12-13: "THE FILM MODE IS A FILTER FOR THE TOYs -- NOT A PLANETARIUM FEATURE COMING OUT -- STAR CHART HAD THE FIRST IMPLEMENTATION").

## Decisions (Tom, 2026-12-13 Q&A)

| Question | Answer |
|---|---|
| What Film turns on | Star Chart's whole look: 30 fps, frame blend, shutter blur, and the finish (grain, halation, colour split, lens dirt, roll-off). "We will start from Star Chart." |
| Values per toy | Star Chart's values first. Each toy may get its own defaults later ("need to tweak defaults still"). |
| Who sets the default | Tom, per toy, in code, after testing. A toy may start in Film. |
| Who switches it | The visitor, per toy: Settings > Performance > Look (Lively, Film). |
| Tuning | Dev mode shows every shared module's rows in the toy (Film and lens rows too). Values are per toy and follow the module's fields. |
| Planetarium | On shared Film since 2026-12-13. |

## Parts

- shared/film.ts: values and maths. shared/film-tsl.ts: WebGPU shutter (makeFilm) and finish (makeFinish). shared/film-gl.ts: WebGL2 shutter (stimming-9ria).
- FX lab: Camera card (stimming-h0i6, shutter, lens, film, sensor), Film finish card (stimming-flmf), Film WebGL card (stimming-9ria).

## Checklist

- [x] shared/film.ts and tests
- [x] WebGL2 shutter: shared/film-gl.ts, FX lab card, tests (stimming-9ria)
- [x] WebGL2 finish: makeFinish on raw WebGL2, so Film is the whole look on WebGL2 toys (a867e62ec)
- [x] One call for a toy: shutter and finish together, with a per-toy preset over Star Chart's values (makeFilm on WebGL2, makeToyFilm on WebGPU)
- [x] Film rows in the module Dev rows (DEV_ROWS.film, filmRows() in shared/film-dev.js), per toy; wired in the five trials
- [x] Central per-toy table: shared/fx-presets.js (FX_PRESETS, fxPreset); makeFilm({ toy }) starts from it
- [x] Copy FX and Save in the Dev sheet (fxJson), JSON for FX_PRESETS
- [x] filmClock: a phase-keeping frame cap, exact on 60 to 240 Hz; the five trials use it
- [ ] Check in the Browser pane (Tom): fps, blend and shutter feel; Copy FX output
- [ ] Trials, uncommitted until Tom looks: Flare stack, Tarp wrap, Whiteout, Window seat, Railgun
- [ ] Tom picks the next toys

Five trials committed (Tom, 2026-12-13: "commit all the film work"): Flare stack, Tarp wrap, Whiteout, Window seat, Railgun. Each marks its lines film-trial. Window seat starts from Tom's preset in fx-presets.js.

Rain on glass joins the trials (Tom, 2026-12-14: "we want rain on glass as well"): cap, blend and finish; no blur, as the view holds still.
