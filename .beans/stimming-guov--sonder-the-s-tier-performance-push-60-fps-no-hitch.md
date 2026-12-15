---
# stimming-guov
title: 'Sonder: the S-tier performance push (60 fps, no hitch, clean GPU load)'
status: todo
type: task
priority: high
created_at: 2026-12-15T20:31:08Z
updated_at: 2026-12-15T20:31:08Z
parent: stimming-msj1
---

Tom, 2026-12-15: make Sonder the S-tier showpiece, smooth and without a hitch on Mac and Windows. Plan from the day's profiles; nothing here is done unless ticked.

## Measured so far
- Metal pane, CPU profile: 20.5 of 22 s sat in gl.getParameter from the room book's copyTextureToTexture; fixed by a row write (stimming-7pqs). Frames 69 ms to 30 ms.
- Per frame today: about 190 draws, 55 program switches, 52 framebuffer binds, 6 MSAA resolves, 20 clears. About 7 M triangles.
- Upload per second: room book 1024x1024 RGBA (rows only now), TV canvas 512x256 about 17 a second with mipmaps, folk target 4096x3072 redrawn every 60 ms with a full mip rebuild.
- The sound files are 24 to 32 kHz at 48 to 64 kbps: the source is the limit, not the code.

## Work
- [ ] Windows: ?bench compile and frame numbers; confirm moire, stutter and black flashes are gone (stimming-z0oy, stimming-8aw6 checks)
- [ ] Room LoD by pixel size (release plan 1.1): drop small things, then furniture detail, then the far window as rooms shrink; one cache-key bump; Dev rows for the bands
- [ ] Post chain: 6 MSAA resolves a frame at half float. Try 2x MSAA or one resolve; compare edges with the Edges setting
- [ ] Folk figures: a smaller target or fewer mips, redraw only rows in view, instead of 4096x3072 at 60 ms
- [ ] TV: move the screens to video textures or draw them in one pass instead of eight drawImage calls and a mipped canvas upload
- [ ] Book: 1024x1024 holds about 500 used rows; pack tighter or use 512 columns
- [ ] City mirror cube: a 1024 half-float capture on each neighbour flip; 512 or an incremental face
- [ ] Egg cards compile when an event fires; warm them or pool them
- [ ] Idle work: gate the per-frame ticks (tv, air, eggs, creep, hands) when nothing changes
- [ ] Sound: re-encode from the originals at 44.1 kHz, about 96 kbps (size budget 5 MB; today 2.5 MB of sound); give the lowpass at height more headroom
- [ ] Frame pacing: a steady 60 fps on lively, an even film beat on film; no spike over 50 ms in a 60 s run (record rAF gaps in ?bench)
- [ ] Type check: six tsc errors in vancouver.js (and photon2d.js, Prism's)
