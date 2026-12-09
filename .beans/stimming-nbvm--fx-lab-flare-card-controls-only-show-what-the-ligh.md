---
# stimming-nbvm
title: 'FX lab: Flare card controls only show what the light uses'
status: completed
type: task
priority: normal
created_at: 2026-12-09T23:48:34Z
updated_at: 2026-12-09T23:53:20Z
---

Tom, 2026-12-09: too many dead controls on the Flare card. Lens rows hide per Light (Radius, Length, Angle, Gap, Beat), Aperture drops its dead stops, Spikes and Star merge into one source plus strength. flarelens.js was also missing from the dev build (404); rebuilt.

- [x] Rebuild shared/flarelens.js
- [x] Rows hide by Light, source and aperture
- [x] Every visible control changes the picture (checked by pixel)
- [x] flFlare and flBuoy unchanged (their rows and uniforms untouched)
