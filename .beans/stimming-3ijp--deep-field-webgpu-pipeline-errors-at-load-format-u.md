---
# stimming-3ijp
title: 'Deep Field: WebGPU pipeline errors at load (''format'' undefined)'
status: in-progress
type: bug
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-14T05:41:24Z
updated_at: 2026-12-14T05:56:37Z
parent: stimming-f492
---

On ?dev and ?dev&gpu the console shows 13+ 'Async render pipeline creation failed (renderPipeline_...) ... format ... Required member is undefined' and one CopyExternalImageToTexture warning; ?gl is clean. Found in ____reviews/outthere/deepfield.md section 8. Inferred cause: bakeOf(st.id) in main.ts calls setRenderTarget while post.compile() (post.ts:155) yields inside compileAsync; a ResizeObserver resize during compile is a second candidate.

- [x] Reproduce on a visible pane tab at ?dev&gpu; note first-frame time
- [x] Find the cause
- [x] Fix: serialize bake and compile (or the real cause)
- [ ] ?dev, ?dev&gpu, ?dev&gl load with a clean console and reach first-frame
- [x] npm run check passes for deepfield

## Notes 2026-12-13

- Cause: a canvas resize during post.compile() ran hdr.setSize, which disposed the target that compileAsync holds. The bake draws all run before the compile. Fix: view.resize() waits for the compile (view.ts).
- Second fix: the desk threshold's copy canvas had no context at upload (desk.ts).
- ?dev and ?dev&gpu: clean console, first-frame about 10 s; 38 forced resizes during load gave no errors.
- Open: ?dev&gl has a clean console but no first-frame after 4 minutes. It stalls the same way with the resize guard removed from the bundle. Cause unknown.
