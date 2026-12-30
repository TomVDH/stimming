// Live look setters: each one keeps the pick and moves its uniform.
import { sea, setSea } from '../view/seapalette.ts';
import { toyUniforms, SHADE_TINTS } from '../view/materials.ts';
import { uEdge } from '../view/edge.ts';
import type { App } from './state.ts';

const TINTS: Record<string, string | undefined> = SHADE_TINTS;

type Controls = Pick<App, 'setCam' | 'setSea' | 'setShadowDepth' | 'setShadowColour' | 'setEdge' | 'setEdgeWidth' | 'setWaterLook' | 'setSeaState' | 'setAqua' | 'setCameraMode'>;

export function lookControls(app: App): Controls {
  return {
    setCam(name) { app.rig.jump(app.rig.named(name)); },
    // Sea palette and water look switch live; no rebuild.
    setSea(name) { app.look.sea = name; setSea(name); },
    // Shade: the sky light left in shadows, as a level and a tint.
    setShadowDepth(v) { app.look.shadowDepth = v; toyUniforms.shadeLift.value = 1 - 0.85 * v; },
    setShadowColour(name) { app.look.shadowColour = name; toyUniforms.shade.value.set(TINTS[name] ?? SHADE_TINTS.neutral); },
    // Edge: Slab keeps the walls and cut faces; Fade dissolves the border and hides the walls.
    setEdge(v) {
      app.look.edge = v;
      uEdge.on.value = v === 'fade' ? 1 : 0;
      // Walls are hidden, not removed; their shaders stay compiled.
      for (const view of app.views) if (view.walls) view.walls.visible = v !== 'fade';
      // Walls cast shadows, so the held map redraws.
      app.sky.dirtyShadow();
    },
    setEdgeWidth(v) { app.look.edgeWidth = v; uEdge.width.value = v; },
    setWaterLook(look) { app.look.waterLook = look; sea.glass.value = look === 'glass' ? 1 : 0; },
    // Sea state: calm to soup; only the Aqua water has one. It morphs live.
    setSeaState(name) { app.look.seaState = name; return app.waterView.setSeaState?.(name); },
    // One Aqua row; the live sea takes it at once.
    setAqua(id, v) { app.aqua[id] = v; app.aquaVersion++; app.waterView?.setLook?.(app.aqua); },
    // Camera modes: default (no blur), tilt-shift, isometric with an optional square crop.
    setCameraMode(mode) {
      app.look.mode = mode;
      app.rig.setMode(mode);
      app.pipeline.setDof(mode === 'tiltshift');
    },
  };
}
