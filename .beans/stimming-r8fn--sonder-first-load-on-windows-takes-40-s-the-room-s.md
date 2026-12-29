---
# stimming-r8fn
title: 'Sonder: first load on Windows takes 40 s; the room shader compiles twice'
status: completed
type: bug
priority: critical
tags:
    - toy:sonder
created_at: 2026-12-17T09:04:23Z
updated_at: 2026-12-17T09:43:03Z
parent: stimming-msj1
---

Measured 2026-12-17 in the Browser pane: Windows 11, RTX 3070, ANGLE D3D11, shader cache cold.

| Build | First frame | Tower step |
|---|---|---|
| Today | 40.8 s | 37.1 s |
| Trial: compile against the composer's target | 21.3 s | 18.5 s |
| Today, shader cache warm | 3.6 s | 0.5 s |

## Causes
- compileAsync runs with no render target, so three.js builds an sRGB program. The composer draws to a linear target and needs a second program. The second compile blocks the page.
- The room shader itself costs about 18 s in D3D11.
- `loadWatch` marks a load that the visitor left as a crash. The next visit then starts on the low tier. Seen: the next bench ran as `low`.

## Work
- [x] Set the composer's target before every compileAsync in sonder/main.js (proven in a trial, reverted)
- [x] Check that the room program count is 1
- [x] Leaving a slow load is not a crash (shared/loadwatch.js: needs Tom's yes)
- [x] Record cold and warm numbers in docs/toys/sonder.md

## Summary of Changes
- compileFor in sonder/main.js sets the composer's target before each compile. One rooms-near program, read from renderer.info.programs.
- Cold first frame 40.8 s before, 26.1 to 26.5 s after. Warm 3.1 s. The remaining 20 s is the room shader itself: stimming-nb95.
- loadwatch.js clears its mark on pagehide. Test: tests/loadwatch.test.mjs.
