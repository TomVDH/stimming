---
# stimming-ga5a
title: 'Shared: Weather Dev rows, and Dépanneur''s links for sky, haze and flakes'
status: in-progress
type: task
tags:
    - toy:depanneur
created_at: 2026-12-19T21:55:34Z
updated_at: 2026-12-19T21:55:34Z
parent: stimming-sayr
---

Tom, 2026-12-19: 'bring in the full film and weather module here -- also use our standard for interlinking please'.

The standard (`docs/standards/code.md`, `docs/standards/shared-fx.md`): `DEV_ROWS` lists a module's roots, `DEV_WIRES` a toy's links with one formula per driven root, `FX_PRESETS` the toy's values. This adds the Weather group that `stimming-c4o4` plans. The general links between modules stay in `stimming-49gz`.

- [x] `DEV_ROWS.weather`: storm and fog
- [x] `DEV_WIRES.sky.depanneur` (storm, fog) and `DEV_WIRES.precip.depanneur` (Film's shutter), tested
- [x] `FX_PRESETS.depanneur`
- [x] Weather drives the toy's sky, cloud, haze, fog, wind, flakes and settling snow; the toy's own fog, flat sky and wind share go
- [x] Film through `makeToyFilm()`: the Look choice, the frame cap, the finish, a lamp on the lens dirt, the Dev group
- [x] `shared/AGENTS.md` line, toy doc

FX lab lists calls for main-shelf and Slate toys only: Dépanneur joins the cards when Tom moves it there.
- [ ] Commit

Checked 2026-12-19: Film with every amount at 0 equals the plain frame; 30 frames a second held; under 1 ms on WebGPU; WebGL2 and the phone frame draw; reduced motion holds still.
