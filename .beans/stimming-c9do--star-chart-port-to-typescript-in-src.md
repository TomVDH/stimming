---
# stimming-c9do
title: 'Star Chart: port to TypeScript in src/'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-07T10:11:17Z
updated_at: 2026-12-07T10:11:52Z
parent: stimming-3s8z
---

Tom (2026-12-07): 'why is that a port rule? make this typescript?? port it'.

Outside users of starchart/*.js: accesslab/type-sandbox.html, starchart/lab.html, starchart/spike-*.html, tests/starchart-*.test.mjs, and other code (grep). They move with the port.

- [ ] Step 1: tools/build.mjs: add starchart to the existing `extras` map, one entry per file that a page outside main.js imports
- [ ] Step 2: all starchart/*.js to starchart/src/*.ts word for word (git mv), local imports './x.ts', shared imports one more ../; import.meta.url CSS and base paths one more ../
- [ ] Step 3: index.html loads ./dist/main.js; pages import ../starchart/dist/<x>.js; tests import starchart/src/<x>.ts
- [ ] Step 4: types (strict, 0 errors), compare each file to HEAD after type stripping
- [ ] Step 5: Claude: live check (first frame, sound, an egg, the article, lab, type sandbox), npm test, commit and push
