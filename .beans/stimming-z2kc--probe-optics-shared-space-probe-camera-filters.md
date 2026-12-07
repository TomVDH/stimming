---
# stimming-z2kc
title: 'Probe optics: shared space probe camera filters'
status: draft
type: feature
priority: normal
created_at: 2026-12-07T04:14:10Z
updated_at: 2026-12-07T04:28:31Z
parent: stimming-f492
---

Tom, 2026-12-06: "we want video filtres that are baesd on the optical insturmets carried by the great probes of the last 50-60 years -- poneer 11 -voyager 1 - cassine, galileo etc -- even the very early ones".
Then: "I am talking about the tv tube cameras -- or the ones tha tcarried fil and had it developed aboard -- soviet probes tec". Then: "no name them after the probe or the imaging equipment -- the CCDs are in". Scope: every era; each filter is named for its probe or camera.

A shared module of video filters for the space band: Star Chart (raw WebGL2), Planetarium and Deep Field (three.js WebGPURenderer).
Each filter makes the picture look as it would through one historic probe camera.

Plan: `docs/plans/probe-optics.md`.

## Checklist
- [x] Research the probe cameras, with sources
- [x] Pick a first set of filters
- [x] Design the module for both renderers
- [x] Write the plan
- [ ] Tom picks the filters and says yes
- [ ] Tom picks the first toy
- [ ] Build the module in `shared/` (GLSL and TSL twins, one look table)
- [ ] FX lab card with the parity check
- [ ] Dev rows in `shared/devrows.js`
- [ ] Wire into the first toy
- [ ] One filter at a time, each judged live by Tom
