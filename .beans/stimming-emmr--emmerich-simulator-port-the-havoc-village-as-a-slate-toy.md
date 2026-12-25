---
# stimming-emmr
title: 'Emmerich Simulator: port the Havoc village as a Slate toy'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-24T20:27:27Z
updated_at: 2026-12-24T21:00:00Z
---

Tom, 2026-12-24: "Let's allow ourselves the three seas still -- well choose later -- this will have to be ported in as a new slate toy called "Emmerich Simulator"".
Source: the private Havoc repo, branch `claude/project-thread-uywa76`, commit e62d882. Stack type: Compute (WebGPU and TSL, with a WebGL 2 fallback).

- [x] The village in `emmerich/`, on the live shell, with all three seas
- [x] Off the public site: `LOCAL_ONLY` in `tools/assemble-site.mjs`
- [x] The same seed gives the same village and the same hit as Havoc
- [x] Strict TypeScript: `npm run check` gives 0 errors for `emmerich/`
- [ ] All three seas on WebGPU, from this folder
- [ ] Tom picks the sea; the others go
- [ ] Tom settles hosting, the Dutch name, the tier and an icon

## Notes

- Left behind in Havoc: the benches, the labs, Buoy Business, and every model and recording. The toy loads no outside asset.
- New Lite plays baked waves (768 MB). They stay out of git, in `emmerich/bakes/`. Without them New Lite runs as New and says so.
- `havocSince` and `beginHavoc` keep their names: they describe the game, not the old project.
- `stimming-7y05` was a second, untyped port of the same source that reached `main` first (941990abf). This one replaces it.
