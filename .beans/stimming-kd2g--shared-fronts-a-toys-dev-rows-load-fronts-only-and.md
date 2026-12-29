---
# stimming-kd2g
title: 'Shared fronts: a toy''s Dev rows load fronts only, and the toy lists count real use'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T04:25:45Z
updated_at: 2026-12-28T04:36:01Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Fix the fronts'. shared/devrows.js imports every front, and four fronts import their effect file for its default values (smoke-fx, crt-fx, fog-fx, precip-fx). A toy with Dev rows then downloads smoke.js, crtscreen.js, flashguard.js, fogvolume.js and precipfield.js, and shaderbench/data.json lists it as a user of those cards, and of Weather, Film and Operator camera.

- [x] The four fronts hold their default values; the effect files take them from the front
- [x] devrows.js imports no effect file
- [x] tools/stackaudit.mjs: a file reached only through devrows.js is not a use
- [x] A test holds the rule
- [x] Build, tests, write shaderbench/data.json again
- [x] Check in the pane, commit, push

## Summary of Changes

smoke-fx, crt-fx, fog-fx and precip-fx hold SM_FIRE, CRT, RUSH, BODY and PF_SNOW. smoke.js, crtscreen.ts, fogvolume.js and precipfield.js import them from the front and export them as before, so no caller changes. devrows.js imports no effect file: it reaches fronts, fxrows.js, fx-presets.js, and the small maths of film.js, operatorcam.js, weather.js and vehicles/springs.js. A test in tests/fx-standard.test.mjs holds that list.

tools/stackaudit.mjs: a use is a file the toy reaches outside devrows.js (shared.used). Toy counts in shaderbench/data.json: Smoke 36 to 16, World precipitation 28 to 9, Fog 26 to 6, CRT 24 to 1, Weather 33 to 14, Film 31 to 17, Colour grade 74 to 61, Operator camera 24 to 0 (it joins the owed list: no toy uses it).

Checked in the pane: Sonar with ?dev loads no smoke.js, precipfield.js or fogvolume.js; the Smoke and CRT cards draw. Tests: 2 fail, both known and from other work.
