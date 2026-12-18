---
# stimming-4jra
title: 'Shared: one environment driver keeps time, sky, clouds, precipitation and weather in step'
status: draft
type: feature
created_at: 2026-12-18T07:41:57Z
updated_at: 2026-12-18T07:41:57Z
parent: stimming-vqjw
---

Needs Tom's yes: a change in shared/. Draft until then.

One driver takes the hour (or a date and place), the storm amount and the fog, and gives each module its values: sun, moon and palette; sky and haze; cloud cover and light; precipitation kind and count; wind. It composes the existing modules and leaves their own APIs alone (docs/standards/shared-fx.md: a facade needs two callers and a reference toy).

- [ ] Tom's yes
- [ ] Pick the time path: daytime.js clock, the physics (sunmoon.js + atmosphere.js), or one over the other (see stimming-uo2p)
- [ ] Table of inputs to module values, with a test
- [ ] Reference toy and a second caller
- [ ] FX lab card and Dev rows
