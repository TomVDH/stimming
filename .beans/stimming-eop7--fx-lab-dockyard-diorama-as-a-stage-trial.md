---
# stimming-eop7
title: 'FX lab: dockyard diorama as a stage trial'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T03:11:53Z
updated_at: 2026-12-14T03:57:06Z
---

Tom, 2026-12-14: 'try the dock yard as a try out'. Export the wide dockyard diorama (E:\PROTON\My files\PROJECTS\3D\Assemblies\# Dioramas\fable\wide\dockyard_wide_fable.blend) to a compressed glb, load it in three 0.186.1 with the stage's shape (group, background, views, light), and show it on a trial page. Shared FX lab work; Tom's yes in thread.

- [x] Export the wide dockyard to glb from Blender 5.3, headless
- [x] Compress with gltf-transform (meshopt), check size
- [x] fxlab/diorama.js: loader with the stage shape
- [x] Trial page fxlab/spike-diorama.html on WebGPU and WebGL2
- [x] Check in the pane, no console errors
- [x] Hand over to Tom (trial)
- [x] Tom, 2026-12-14: make the dockyard the default stage. stagesky.js shared by both stages; diorama.js has the full stage shape; stages.js picks it (?stage=quay for the quay)
- [x] bench.js and postbench.js use standardStage; shadows on; redraw when the model loads
- [x] fxlab/AGENTS.md documents it
- [ ] Tom checks the cards on the dockyard

## Notes

- Raw export 6.2 MB; meshopt 1.38 MB. 106 meshes, 29k faces.
- glTF has no area lights or volumes: area lights become points, Sky_Fill becomes a hemisphere light in three, the fog box is dropped.
- The exporter writes watts as candela at 683 lm/W; diorama.js divides it back out, which matches the Cycles render.
- SSGI with SSR at once needs 40 bytes of colour targets; WebGPU's default cap is 32, so the trial runs one at a time. shared/screenlight-tsl.js would need to request the higher limit or pack targets (shared bean).
