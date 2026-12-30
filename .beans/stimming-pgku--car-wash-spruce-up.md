---
# stimming-pgku
title: 'Car wash: spruce-up'
status: todo
type: feature
tags:
    - toy:carwash
created_at: 2026-12-24T11:43:09Z
updated_at: 2026-12-24T11:43:09Z
---

Tom, 2026-12-24: "lets get car wash spruced the fuck up -- we should have AMPLE beans".

One change per child bean. Tom picks; each change gets a real look in motion and his verdict before the next one starts.
A look Tom approved does not change without his yes.
Children commit on `main` through `tools/commit.sh`: the toy's sessions share one checkout.

## How the list was made

Read: `docs/toys/carwash.md`, the 12 completed beans and `stimming-1xsq` (scrapped: folded into `stimming-81l4`), Tom's first-wave answers (`stimming-e74b`, 2026-12-13).
Played: the shot, one whole run at Pace 1, each stop from Dev Jump, six strange moments forced from Dev. Console clean, sound on with no error.
Not done: the pane was hidden, so motion came as bursts of stills. Sound by ear. Frame times. A phone.

## The toy's own effects

| Effect | Where | Shared module |
|---|---|---|
| Grain, exposure, final pass | `post/shaders.ts` | Film (`film-gl.ts`): a copy, see its child bean |
| Galaxy band, ranges, town glow, heat lightning | `scene/outside.ts` | None yet: a proposal, see its child bean |
| Mist, moths and dust in lamp light | `scene/` | `fogvolume.js` holds fog; the moths and dust have no shared twin |
| The sedan in the shot | `scene/lot.ts` | `vehicles/` is three.js; it cannot draw in this raw WebGL2 pass |
| Wet glass, drops, bokeh, bloom, grade, output, sky, snow | shared | Already shared |

## Checklist

- [ ] Tom picks the first bean
