---
# stimming-3glm
title: APOAPSIS IV · A1 Far worlds vanish when their star crests just out of view
status: completed
type: bug
priority: normal
created_at: 2026-12-08T03:14:22Z
updated_at: 2026-12-08T03:45:55Z
parent: stimming-epwx
---

Tom: 'On some exoplanets, the objects are close to the star -- when cresting the star ever so slightly out of view, they disappear from the render fully'.

Files: main.ts (near/far block near camera.far = Math.max(2000, 2 * d)), view/view.ts (NEAR_GAP), world/far.ts, world/locked.ts, world/outflow.ts.
Suspects in order: 1 the near plane sized from the wrong body, so a world close to its star falls in front of it; 2 a wrong bounding sphere (egg axes, outflow mesh) culls the globe; 3 light or visibility tied to the star being on screen.
Steps: on WASP-12b and KELT-9b log camera.near, camera.far, eye-to-world distance and globe group visibility while turning the star out of frame. Fix the cause; no blanket frustumCulled = false.

- [x] Cause (Gemini trace): sun.ts hid the whole star once its centre passed a quarter frame off screen; far stars and coronae span 25 to 57 degrees, so they vanished while still in view. The globes were never culled.
- [x] Fix: a far star stays while its disc or corona (reachTan) can reach the frame's half-diagonal; Tom: 'its fixed for far worl'
- [ ] Jupiter intro (NEAR_GAP) and Callisto view (shellFade) still clean
- [ ] Test if the near-plane maths becomes a pure function
- [x] Committed and pushed

Rules for the session (Sonnet-operable): read AGENTS.md, docs/standards/code.md, docs/toys/planetarium.md first. Touch only the files named. Commit only via tools/commit.sh with --hunks for shared files (other chats have uncommitted work in main.ts, articles.ts, bar.ts, the toy doc). Never start a server or Playwright: Tom's dev server is http://localhost:8001/planetarium/; QA handle window.__planetarium. No em dashes. Visible changes: Tom judges live before commit. Fix any doc line this makes false in the same commit.
