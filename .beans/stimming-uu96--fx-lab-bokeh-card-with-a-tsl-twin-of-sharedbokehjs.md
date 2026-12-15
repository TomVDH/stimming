---
# stimming-uu96
title: 'FX lab: Bokeh card, with a TSL twin of shared/bokeh.js'
status: completed
type: task
priority: normal
created_at: 2026-12-15T02:22:26Z
updated_at: 2026-12-15T04:26:07Z
---

Tom, 2026-12-15: 'do it' (a lens bokeh card in the FX lab, taken from Buoy Business, which had a good implementation). Goes with stimming-ulkz (a test card per shared module).

- [x] shared/bokeh-tsl.ts: the TSL twin of BOKEH (same taps, blades, hot weight, rim), radius from depth, half-res gather
- [x] DEV_ROWS.bokeh in shared/devrows.js
- [x] fxlab/bokehbench.js on the dockyard at night, three 0.186.1, WebGPU first, WebGL2 backend fallback
- [x] cards.js entry, index.html wiring, build entry
- [x] Docs: shared/AGENTS.md, shared-fx.md, fxlab/AGENTS.md
- [x] Pane check: no console errors on WebGPU and ?gl

## Summary of Changes

- shared/bokeh-tsl.ts: bokehGather (the TSL twin of BOKEH: 48 golden-angle taps, blades, hot weight, rim) and makeBokeh (disc size from depth, half-res gather, depth-edge weights).
- DEV_ROWS.bokeh: Disc size, Focus, Range, Blades, Hot point, Hot weight, Rim, Edges, Resolution.
- fxlab/bokehbench.js and the Bokeh card (Post group): the dockyard at Hour 21; Hour, Lamps, View, Show; Compare Without.
- Checked in the pane on WebGPU and on ?gl: it draws, no console errors.

## Grain pass (Tom, 2026-12-15: 'the bokeh is grainy -- BB had beautiful bokeh')

- The gather reads a half-size, box-filtered, mipmapped frame; the mip widens with the tap gap, and the tap pattern holds still: no grain.
- Hot point and Hot weight brighten lights in that frame; a heavy tap weight frayed the disc edges.
- Edges starts at 0; Resolution starts at 1; a tent hides the blur buffer's pixels.
