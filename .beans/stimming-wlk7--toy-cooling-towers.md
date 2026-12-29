---
# stimming-wlk7
title: 'Toy: Cooling towers'
status: todo
type: feature
priority: normal
tags:
    - toy:cooling
created_at: 2026-12-13T10:25:16Z
updated_at: 2026-12-13T20:31:11Z
---

Idea 206, size M. Steam plumes at dawn; a slider sets the wind. Reuses smoke.js.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (2026-12-13, not built)

**Look.** Dawn over flat land. A row of towers reads dark against pink and blue bands.
Their plumes catch the low sun: warm on the sun side, blue-grey in shadow.
Foreground: black treeline, a few sodium lamps, one stack with red lights.

**Time idea.** The wind is written into the plume.
A new slider value enters at the tower mouth first.
Older steam keeps its old lean and drifts off.
So the plume shows the last half minute of the slider.

**Interaction.** One Wind slider in the bar (calm to gale, both directions).
Calm: a tall column with a mushroom head. Gale: flat, torn, low.
Arrow keys move the wind. R resets. Sound is off by default (low wind, falling water).

**Technique.** Stack type Environment or Shader: raw WebGL2, `src/main.ts`.
- Towers: ray-traced hyperboloids, lit by `dayAt(HOURS.dawn)`.
- Plume: analytic bent centreline, radius grows with age, eroded by 3D noise. No fluid sim.
- Wind history: a small 1D texture, sampled at each puff's age.
- March at half resolution; a few taps toward the sun.
- Light: `SMOKE` and `smConsts()` from `shared/smoke.js` (Fire's smoke light).

**Reuse.** `smoke.js`, `daytime.js`, `sky.js`, `gl.js`; `environment.js` if it fits. No `shared/` edit.

**Budget.** No assets. Own files under 100 KB. 30 fps drifting, asleep after 60 s.
Reduced motion: no drift; the slider still reshapes the plume.

**Risks.**
- Several plumes overlap: march cost. Bound each plume; drop steps on slow frames.
- An analytic plume can read as a textured tube. Judge the noise first, on one tower.
- Sky-scale steam is larger than the Fire smoke rule covers; its look may need more multi-scatter.
- Head-on or strong-wind angles can show march banding.

**References** (Wikimedia Commons, Ratcliffe-on-Soar; look only, no assets):
- `Early morning over Ratcliffe power station - geograph.org.uk - 668586.jpg`: the framing and palette.
- `Ratcliffe plume at sunset - geograph.org.uk - 1717861.jpg`: tall merged column, pink side light.
- `Cooling towers at East Midlands Parkway station - geograph.org.uk - 8181436.jpg`: waisted shape, rim band, leg ring.

## Tom (2026-12-13)

"Yes, all three": wind written into the plume, distant row framing, dawn held still.
Next: build the MVP on Tom's word.

## Build log (2026-12-13)

- MVP 1 runs at cooling/ (raw WebGL2 on environment.js): sky, towers, analytic tube plumes, wind history. Caps read as flat discs in a gale.
- Tom: "we have our fluid smoke shader etc.." Next: move the plume onto the shared fluid.
- Tom: "not jet hover -- more like the foam implementation in flare stack". That is shared/foamfluid.js: a flat 2D stable fluid. Plan: a 2D fluid in the tower plane, steam and heat as dye, lit with smoke.js. Shared 2D fluid plan: docs/plans/fluid2d.md (stimming-3h78, draft).
- Tom: "Build fluid2d first". shared/fluid2d.ts written (raw WebGL2 runner on gl.js, bean stimming-3h78). Cooling now runs its steam on it: 320 x 160 cells over 1.6 x 0.8 km, heat lifts, air eases to the wind, mouths blow up. Smoke light from smoke.js. Wind swing shows: new steam sweeps low, old columns keep standing and drift.

## Stopped here (2026-12-13, Tom: stop all chats)
- Spikes in `cooling/`: `spike-fluid2d.html` (best per Tom), `spike-puffs.html`, `spike-fire3d.html`, `spike-analytic.html` (broken: facets, plumes start mid-air; drop or rebuild, Tom to choose).
- `scene.ts` holds the shared scene and an 8-source test rig (`SOURCES`): towers at mixed loads, tall stack, flue, stub. Each source has fine, churn, soot, surge.
- Last change, not yet seen: a second dye pair marks each smoke; eddies, puffs, billows and soot per source. Light softened back toward Tom's first screenshot.
- Depends on `shared/fluid2d.ts` (bean stimming-3h78), still untracked: it needs its worktree, wiring and PR. Not committed here.
- The toy page uses the rig for now; it returns to five equal towers before review.
- Next: Tom looks at spike 1, then tune; then toys.json entry, toy doc, fluid2d PR.

## Lab (2026-12-13)

Tom: 'move this toy to lab and keep it there'. The toy stays in the Lab as is, the eight-source rig included. Its steam moved to shared/smoke2d.ts (stimming-yk25, PR 161). The page loads once PR 161 merges.
