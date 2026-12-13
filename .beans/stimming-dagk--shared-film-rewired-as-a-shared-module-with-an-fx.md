---
# stimming-dagk
title: 'Shared: Film rewired as a shared module with an FX lab card; Planetarium first'
status: todo
type: feature
priority: normal
created_at: 2026-12-08T04:23:56Z
updated_at: 2026-12-13T21:10:25Z
---

Tom, 2026-12-07: 'the film mode will be rewired altogether and will be made into a shared card for the shader lab and we will later rewire it into the toys that already have it -- planetarium is the first with this new version'. Tom's request is the yes for the shared edit (rule 3).

Context: Film today is a Motion option (Lively/Film/Slow). Tom renamed Motion to Look (per toy, options Lively/Film; Slow retires into a battery-saver mode, stimming-8fes). Film = 30 fps cap + frame blend 0.15 + shutter (motion blur) 0.55.
Where it lives now:
- Planetarium: planetarium/src/view/post.ts (FILM_BLEND, SHUTTER near line 44; filmSrc/filmRT ping-pong near lines 177 to 221; the locked check near 248), planetarium/src/loop.ts (FILM 30 fps cap near line 11 and 42), Settings > Performance row 'motion' in planetarium/src/ui/bar.ts. TSL / three WebGPU.
- Star Chart: starchart/src/main.ts CINEMA (fpsCap 30, frameBlend 0.15, motionBlur 0.55) near line 787, fv() near 789; its own post. Deep Field: to come.
- FX lab (the shader lab): fxlab/ (read fxlab/AGENTS.md; bench.js cards, DEV_ROWS, DEV_WIRES, Compare), plan docs/plans/shared-shaders.md.

Build:
1 shared/film.ts (TS, built like the other shared .ts): the Film look as one module: frame cap, frame blend, shutter, plus room for grain/halation hooks later. API for a three WebGPU/TSL host first (Planetarium); keep the maths renderer-free so a WebGL2 host can follow. Pure helpers tested in tests/.
2 An FX lab card 'Film' (fxlab/bench.js): knobs for cap, blend, shutter; Compare against Planetarium's current values; labels and numbers only, no prose (fxlab rule).
3 Planetarium adopts it: post.ts and loop.ts call shared/film; the Settings row becomes 'look' (Lively/Film), stored value migrated from stimming.planetarium.motion ('film' stays film, 'slow' and 'lively' become lively). Probe cameras still step Film aside.
4 Later beans (create, do not build): Star Chart, Deep Field adopt shared/film.

- [x] Read AGENTS.md, docs/standards/code.md, docs/standards/typescript.md, fxlab/AGENTS.md, shared/AGENTS.md
- [x] shared/film.ts and tests
- [ ] FX lab Film card; Tom judges at http://localhost:8001/fxlab/?m=film
- [ ] Planetarium on shared/film; Look row; migration; Tom judges live
- [ ] Docs: docs/plans/shared-shaders.md, docs/toys/planetarium.md, fxlab/AGENTS.md
- [ ] Follow-up beans for Star Chart and Deep Field
- [ ] Committed and pushed

Rules: never start a server or Playwright (Tom's dev server: http://localhost:8001/). Commit only via tools/commit.sh with --hunks in files other chats edit (planetarium/src/ui/bar.ts, main.ts, shared/signal.ts have uncommitted work by others; Claude's Performance group in shared/signal.ts, shared/stim.ts, shared/signal-core.ts, shared/control-inspect.ts and bar.ts is also uncommitted: do not revert or commit it). No em dashes. One visible change at a time.


## 2026-12-07, team B

shared/film.ts, film-tsl.ts, tests/film.test.mjs (13 pass) and the FX lab card were uncommitted since 21:31; team B's lead committed them as found (Tom: 'I want the film / probe fitlers ported into FX tonight'). The card is now Film shutter (Tom: 'we'll call this one film shutter'). Open: Tom's look, Planetarium onto shared/film, docs, follow-up beans. Next-week additions: stimming-h0i6.

## 2026-12-13

Tom: Planetarium stays as it is, with its own copy of the blend and the shutter. The same look on WebGL2 is shared/film-gl.ts, bean stimming-9ria. Open items here: Tom's look on the cards, follow-up beans.
