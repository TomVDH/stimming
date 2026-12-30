---
# stimming-siye
title: 'Shader bench: retire the old harbour scene (the dockyard)'
status: completed
type: task
priority: normal
created_at: 2026-12-25T02:39:15Z
updated_at: 2026-12-26T08:04:11Z
parent: stimming-sluc
---

Tom, 2026-12-24 (voice): "Albedo is a standard scene for all of them, like the one that we currently have for clouds and whatnot. We are retiring that old low poly harbor scene completely. Some of the shader cards will have their own individual little like scene, and that's okay."

Where it still stands (grep, 2026-12-24):
- [x] The fallback of every card on Albedo: onAlbedo() in cards.js (fallbackName 'Dockyard'). A new fallback is needed for when Albedo does not load: the card's own scene, or a plain notice.
- [x] A Scene pick on the cards that withScene() builds (Albedo, own, Dockyard): Glow, Bloom grade and depth of field, Smoke, Pane drops, World precipitation, Flash guard
- [x] Daytime: Scene pick Albedo, Field, Dockyard
- [x] Bokeh: Scene pick Albedo, Dockyard (bokehbench.js)
- [x] Clouds, Cloud light model: its Standard scene is the harbour stage. It needs Albedo or a small scene of its own.
- [x] All together: Scene Harbour and Open sea (index.html, shared/environment.js). It retires with the Systems view (plan step 7).
- [x] Files: stage.js, stages.js, diorama.js, and the harbour parts of bench.js, filmbench.js, gradebench.js; tools/diorama-export.py
- [x] Docs: shaderbench/AGENTS.md lines on the dockyard fallback; docs/standards/shared-fx.md
- [x] Check first: does any toy load the dockyard files

2026-12-24: the Dockyard pick is off the Daytime card. It stays on Bokeh, Grade, Film, Glow and the cards made by withScene, and as the onAlbedo fallback.

2026-12-24: the Dockyard pick is off World precipitation. withScene({ dock: false }) is the switch for the other five cards.

2026-12-24: the Dockyard pick is off Lens and Film. Left: Bokeh, Grade, Glow, Flash guard, Smoke, post3, and the onAlbedo fallback.

2026-12-24: Bokeh has no Dockyard pick. bokehbench.js still draws the harbour as Bokeh's fallback when Albedo does not load: it needs a plain scene of its own, or no fallback, before the harbour can go.

2026-12-24: the Dockyard pick is off Glow. Left: Grade, Flash guard, Smoke, post3, Bokeh's hidden fallback, and the onAlbedo fallback.

2026-12-24: the Dockyard pick is off Grade. Left: Flash guard, Smoke, post3 (withScene dock), Bokeh's hidden fallback, the onAlbedo fallback, and then the harbour's files.

2026-12-25 (Tom: "Retire Dockyard"): the Dockyard pick is off Flash guard and Bloom, grade and depth of field. withScene() has no dock option; the card's own scene is its fallback. No card offers the Dockyard now. Left: Bokeh's hidden fallback (bokehbench.js draws only the harbour; it needs a plain scene), the dead stage code in bench.js, postbench.js, gradebench.js and filmbench.js, the dead 'dock' View rows on Film, Grade and Bokeh, then the files (stage.js, stages.js, diorama.js, diorama/dockyard.glb, spike-diorama.html, tools/diorama-export.py). All together retires with plan step 7.

2026-12-25 (Tom: "Build lamp scene"): Bokeh falls back on a plain lamp scene (bokehbench.js: two rows of lamp posts on dark ground, no stage import). onAlbedo() holds no Dockyard fallback. Seen in the pane on WebGL2 through a direct import; not seen through the card's own fallback path, and not on WebGPU. Left: the dead stage code in bench.js, postbench.js, gradebench.js and filmbench.js, the dead 'dock' View rows on Film and Grade, then the files.

2026-12-25 (Tom: "Remove them"): the harbour's code and files are gone. bench.js draws a stage only from its host (Albedo); postbench.js, gradebench.js and filmbench.js hold only their own scene (Night yard, the grading chart, the test chart). Deleted: stage.js, stages.js, diorama.js, stagesky.js, diorama/dockyard.glb (1.4 MB), spike-stage.html, spike-diorama.html, tools/diorama-export.py; the ?stage=quay flag. Found while cutting: the Clouds card's Cloud light model still drew the harbour as its Standard scene. It now has its own sky only, and no Scene row. Also gone: the Lens card's Light source row and the View rows of the harbour on Film, Lens and Grade (they showed only on the harbour). Seen in the pane: Grade on its chart, Film on its chart, Cloud light, Flash guard on its card and on Albedo, the bundle on Night yard, Smoke on Gradient and on Albedo, World precipitation on Albedo. Not seen: Glow, Pane drops, Daytime, Lens, WebGL2 backends. Left: All together's own harbour (index.html, shared/environment.js); it retires with the Systems view (plan step 7).

## Summary of Changes

No card offers or falls back on the Dockyard. Bokeh falls back on a plain lamp scene. The harbour code and files are gone (stage.js, stages.js, diorama.js, stagesky.js, the glb, the spikes, the export tool). All together is retired with the Systems view (stimming-5kr3). One GLSL harbour scene stays in index.html as the glass check's hidden frame; no page shows it.
