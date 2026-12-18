# Zena Wash on WebGPU Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md`

Tom, 2026-12-18:
- "move to WebGPU yes". Wash moves to three 0.186.1, WebGPURenderer and TSL, as Jet hover. The point is the shared 3D volume fluid (`shared/fire.js` family) for the jet's mist, tuned like Spark wheel's ice smoke: cold, white and sinking.
- "the building isn't comically dirty: make this a realistic cleaning job, windows especially dirty."
- "controls ... smooth, heavy, intentful, interpolated". Done before the port: commit "input glides through uneven pointer bursts".

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Architecture.** The pure modules stay as they are: layout, pilot, fan, input, patch, rivulets, tether maths. Every shader moves to TSL:
- **Map passes:** compute passes on StorageTextures, with ping-pong by copy, as `jethover/heat2d.js`.
- **Facade:** MeshPhysicalNodeMaterial with nodes in place of the onBeforeCompile patch.
- **Spray:** the splash drops become a TSL point or instanced sprite layer.
- **Mist:** `shared/jet.js` with a cold, sinking preset.
- **Post:** RenderPipeline with bloom.

There is no WebGPU on this machine. Each stage ships behind Tom's look. `?dev` shows an on-page panel that lists GPU and shader errors.

## Review Focus
1. No WebGPU: the page says so plainly (as Jet hover) and does not throw.
2. The sims are frame-rate free: fixed steps with an accumulator, capped.
3. Idle sleep: no compute runs while nothing is wet or moving.
4. The patch seams carry over from phase 2b (whole-texel moves, edge reads from the full maps).
5. Quality: grids and steps follow the shared quality ladder.

### W1: controls jitter (done)
### W2: the shell on WebGPU
- importmap 0.186.1 (`three` and `three/webgpu` to the WebGPU build; `three/tsl`; addons).
- WebGPURenderer with a WebGPU-only check, as Jet hover. Errors go to the dev panel.
- The sky in TSL from the shared palette; PMREM from a sky and street scene.
- Sun, shadows, ground, the airframe, the tether, chase camera, input, sound.
- RenderPipeline with bloom.
- The facade from the baked maps on MeshPhysicalNodeMaterial: glass F0, pane normals, the frame caps. No dirt and no water yet.
- Tom looks.
### W3: dirt and water as compute
- Grime full and patch maps with fill, stamp, regrow, deposit and write-back.
- Water full and patch maps with ledges, blast push, overspray, rivulets and write-back.
- **Realistic dirt (Tom).** Glass carries a heavy, milky traffic film, per pane, with:
  - run-off streaks from the transom above;
  - water spots;
  - more dirt toward each pane's lower edge.
  Concrete carries weathering streaks under the sills and a dirty band near the pavement. The frame carries light grime.
### W4: facade shading nodes
- The washer's water look: refraction, ripple normal on the coat, wet darkening, silt along the flow, tide line, foam, the jet's line.
- Dirty glass reads as a hazy, rough film that kills the reflection, not as dark paint.
### W5: jet
- Fan sheet in TSL; drops as a TSL sprite layer; bloom.
### W6: mist
- `shared/jet.js` volume in a box before the wall. A cold, sinking preset after Spark wheel's ice (lift -3.2, blue-white). Half-size pass, blur, depth stop, as Jet hover.
