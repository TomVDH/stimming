---
# stimming-zf1e
title: 'Shared: dropglass, Rain on glass''s simulated wet pane as a second wet-glass option'
status: scrapped
type: feature
priority: normal
created_at: 2026-12-14T00:06:06Z
updated_at: 2026-12-14T00:10:20Z
parent: stimming-e74b
---

Tom, 2026-12-13: B, a second shared option beside shared/wetglass.js. Rain on glass is the reference.

wetglass.js is analytic: beads and runs drawn per pixel. dropglass is simulated: CPU drops that land, merge and run, a fog grid that wipes and grows back, stamped to render targets, then one composite that refracts the view.

## Shape

- shared/dropglass.ts, raw WebGL2 on its own GL helpers (no three.js), strict TypeScript.
- createDropGlass(gl, { width, height, pr }) returns step(dt, { rain, mist, wind }), wipe(x, y, r), sweep(...), fog, render(viewSharp, viewSoft), events (drip and merge for sound), resize, dispose.
- The host keeps its view (Rain's street), its sound, its bar and slow TV.
- Rain moves onto it word for word: same frame, 1/255 on a few pixels at most.

## Checklist

- [ ] Tom's yes on the shape
- [ ] Extract glass, fog, wipe and the drop and composite passes from rain/src/main.ts into shared/dropglass.ts
- [ ] Rain imports it; frames match before and after (headless Edge)
- [ ] shared/AGENTS.md row; docs/toys/rain.md shared modules
- [ ] fxlab/ card: later, own bean

## Reasons for Scrapping

docs/standards/shared-fx.md already settles this (FX card merge: stimming-ulkz, stimming-6qeh, stimming-y9cy). glassrain.js is the one pane drops part; wetglass.js is the wet-pane bundle, not a second drops implementation. A second module breaks the standard.
