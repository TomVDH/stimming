---
# stimming-zf1e
title: 'Wet pane: a Simulated model from Rain on glass'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T00:06:06Z
updated_at: 2026-12-14T01:57:06Z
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

Superseded by the checklist below.

## Reasons for Scrapping

docs/standards/shared-fx.md already settles this (FX card merge: stimming-ulkz, stimming-6qeh, stimming-y9cy). glassrain.js is the one pane drops part; wetglass.js is the wet-pane bundle, not a second drops implementation. A second module breaks the standard.

Naming note (docs/standards/shared-fx.md): the right ask is a second Model of the Wet pane effect, picked by a Pane model row, not a new module. If Tom wants it, a new bean says that.

## Tom, 2026-12-13

"the effect we're discussing is at base, better than what we have for the train and window seat -- we need to tweak it -- bring this as a variant". Reopened: the scrap above was wrong on the words, not the idea.

## Shape (docs/standards/shared-fx.md words)

- Effect: Wet pane. Today one model, Analytic: the bundle wetglass.js on the part glassrain.js.
- New model, Simulated: Rain on glass's pane. CPU drops land, merge and run; a fog grid wipes and grows back; instanced stamps on render targets; one composite pass refracts the host's view.
- Module: shared/wetglass-sim.ts, raw WebGL2, strict TypeScript. The host gives the view (a sharp and a soft texture) and keeps its sound.
- Reference toy: Rain on glass, move only, same frame.
- Card: FX lab Glass rain gets a Pane model row: Analytic, Simulated.

## Checklist

- [x] Extract Rain's pane into shared/wetglass-sim.ts; Rain imports it; no visible change
- [x] Glass rain card: Pane model row, Analytic or Simulated, over the standard stage
- [ ] Tweaks with Tom on the card
- [ ] Surface resistance map: grease and dirt pin drops; clean lanes run fast
- [ ] Wet trails lower resistance; later drops follow them
- [ ] Wind as direction and speed; small drops ride it, big drops sag; curved paths
- [ ] Forking: a drop splits at a sticky patch under strong wind or speed
- [ ] Glass rain card and Rain Dev rows: wind direction and resistance knobs
- [x] shared/AGENTS.md row, shared-fx.md map, docs/toys/rain.md shared modules
- [ ] Train Ride and Window seat adopt in their own chats, if Tom wants
