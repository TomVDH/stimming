---
# stimming-dagk
title: 'Film: a look toys switch on, from Star Chart (shutter and finish)'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-08T04:23:56Z
updated_at: 2026-12-13T21:48:14Z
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
| Planetarium | Stays as it is, with its own copy. |

## Parts

- shared/film.ts: values and maths. shared/film-tsl.ts: WebGPU shutter (makeFilm) and finish (makeFinish). shared/film-gl.ts: WebGL2 shutter (stimming-9ria).
- FX lab: Camera card (stimming-h0i6, shutter, lens, film, sensor), Film finish card (stimming-flmf), Film WebGL card (stimming-9ria).

## Checklist

- [x] shared/film.ts and tests
- [x] WebGL2 shutter: shared/film-gl.ts, FX lab card, tests (stimming-9ria)
- [ ] WebGL2 finish: makeFinish on raw WebGL2, so Film is the whole look on WebGL2 toys
- [ ] One call for a toy: shutter and finish together, with a per-toy preset over Star Chart's values
- [ ] Film rows in the module Dev rows (shared/devrows.js), per toy
- [ ] Trials, uncommitted until Tom looks: Flare stack, Tarp wrap, Whiteout, Window seat, Railgun
- [ ] Tom picks the next toys
