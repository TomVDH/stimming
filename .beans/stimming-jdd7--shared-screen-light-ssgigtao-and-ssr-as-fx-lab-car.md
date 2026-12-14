---
# stimming-jdd7
title: 'Shared screen light: SSGI/GTAO and SSR as FX lab cards'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T02:30:18Z
updated_at: 2026-12-14T02:54:38Z
---

Tom 2026-12-14: 'lets get on GI and SSR' after the ben3d.ca AAA lighting post. Build only on released three 0.186.1 nodes (SSGINode, GTAONode, SSRNode, TAAUNode, TRAANode, LightProbeGrid). No code from the blog or forks.

Proposed module: shared/screenlight-tsl.ts (needs Tom's yes, rule 3).

- [x] Vet 0.186.1 against the post
- [x] Tom's yes on module and API (2026-12-14)
- [x] GI card (GTAO, SSGI, Off) on the quay stage, WebGPU with WebGL2 backend fallback
- [x] SSR card (Mirror, Stochastic, Off)
- [x] DEV_ROWS groups gi and ssr in shared/devrows.js
- [x] Docs: shared/AGENTS.md Files, shared-fx.md, fxlab/AGENTS.md
- [ ] Tom tunes the defaults on the cards
- [ ] Later: LightProbeGrid card (baked GI), a toy trial on an S or A toy
