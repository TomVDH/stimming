---
# stimming-um9j
title: 'Sonder WebGPU: picture chain on the shared TSL twins, Dev rows, parity, default flip'
status: in-progress
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-18T21:55:17Z
updated_at: 2026-12-19T12:40:16Z
parent: stimming-46nv
---


Slices E and F of docs/plans/sonder-webgpu.md. After A to D.
- [ ] Film, bokeh, flare, grade from the shared TSL twins
- [ ] Dev rows for every shared module
- [ ] Names and lives, Slow TV, eggs, PSX look
- [ ] Parity pictures against the WebGL toy
- [ ] Tom decides the default

## Picture chain (2026-12-19)

- sonder/gpu/post.js: pass, bloom (three BloomNode), ACES and sRGB, SMAA. Lab: sonder/gpu/lab-post.html.
- Lab, same stages as WebGL: mean 0.81/255 (WebGPU), 0.80 (?gl). Whole WebGL chain: 13.05/255, 24% darker.
- Missing: three-post's bokehPass, bloomPass look and filmGrade have no TSL twin. Asked the lead for shared/three-post-tsl.ts.
- WebGL toy has no shadow maps, screen AO or GI; only the room shader's analytic AO.

- post.js compiles for the pass target, and redraws when two draws share a screen frame.
- Rain (lab ?m=rain): adds 15.75 of 255 vs 15.59 on the same WebGL stages; whole WebGL chain 10.37 (dof and grade missing). ?gl adds 14.12.
- Draw time at 1407x1065, hidden pane, noisy: chain about 33 ms, direct about 27 ms.
- ?gl first frame 79 s with the chain; the page without it had none after 150 s.

- post.js now: shared Bokeh (on) and Film (?film) twins, then three's bloom. Bokeh values follow the WebGL lens (range = 190 m).
- sonder/gpu/lab-post-twins.js: lab-only TSL bokehPass, bloomPass, filmGrade with three-post names.
- Lab whole chain vs WebGL: mean 0.57/255 (WebGPU), 1.62 (?gl). Rain adds 10.41 vs 10.37; with no grade 15.73 vs 15.59. ?gl 9.28 vs 10.37.
- shared/three-post-tsl.ts waits for Tom's yes.

- Fixed: compile() held the pass target during its wait, and one rooms pipeline failed. No console errors now.

- Tried bokehGather() in the lab bokehPass: at aperture 0.06 it differs 1.90/255 and grains; own gather 0.53/255. Kept own gather.

2026-12-19: Tom said yes. post.js now uses shared/three-post-tsl.ts (stimming-kf4e): bokehPass with the lens's own blur (makeBokeh is out), bloom with dirt, film grade. NaN scrub and output dither are still not ported.

2026-12-19 correction: the draw times and ?gl first-frame figures above came from checks at sonder/?... URLs; index.html is the WebGL toy, so treat them as unverified for the WebGPU page (sonder/next.html).
