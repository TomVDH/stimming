---
# stimming-teqb
title: 'Shader bench: rename fxlab/ to shaderbench/, with a redirect'
status: completed
type: task
created_at: 2026-12-25T02:05:39Z
updated_at: 2026-12-25T02:05:39Z
parent: stimming-sluc
---

Step 1 of the Shader bench plan (stimming-sluc). Tom, 2026-12-24: full rename with a redirect.

- [x] Move the folder; fxlab/ keeps a redirect that passes the query on
- [x] Tools, build, check, tests and links follow
- [x] Stored bench values move to stimming.shaderbench.* once
- [x] Living docs say Shader bench; old beans and done plans keep the old name

## Summary of Changes
fxlab/ is shaderbench/. fxlab/index.html redirects and keeps ?m=. tools/scenewas.mjs and tools/seasnap.mjs read the old folder from old commits and tags. The five tests/fxlab-*.test.mjs are tests/shaderbench-*.test.mjs. Checked in the pane: fxlab/?m=film lands on shaderbench/?m=film, the Film and Weather cards draw, the stored groups moved, the console is clean. 119 tests pass. npm run check: only the known shared/seascape.js error.
