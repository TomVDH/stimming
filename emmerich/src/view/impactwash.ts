// Impact wash: a blended flash that brightens the frame from the impact outward.
// It lifts exposure, veils the shadows warm, bleaches a little at the peak,
// and glows softly round the impact. The blast view sets the point and amounts.
import * as THREE from 'three/webgpu';
import { uniform, vec2, vec3, float, screenUV, exp, length, mix, luminance, color } from 'three/tsl';
import { knobs } from './knobs.ts';
import { fxLook as L } from './fxlook.ts';
import type { V3 } from './tsl.ts';

export function createImpactWash() {
  const u = {
    pos: uniform(new THREE.Vector2(0.5, 0.5)),
    // Wash and glow strength, 0 when idle.
    wash: uniform(0),
    glow: uniform(0),
    aspect: uniform(16 / 9),
    // Lens flare streak and ghost strengths, each on its own envelope.
    streak: uniform(0),
    ghost: uniform(0),
    // The impact's view z and its light colour, for the lens flare.
    srcZ: uniform(-1e4),
    colour: uniform(new THREE.Color(1, 1, 1)),
  };
  // Applies the wash to an HDR colour, before tone mapping.
  const apply = (rgb: V3) => {
    const d = screenUV.sub(u.pos);
    const ax = d.x.mul(u.aspect), ay = d.y;
    const r = length(vec2(ax, ay));
    // Glow squash below 1 spreads the glow sideways, like an anamorphic lens.
    const rw = length(vec2(ax.mul(L.glowAspect), ay));
    const near = exp(r.mul(-2.2));
    const w = u.wash.mul(knobs.wash);
    const warm = L.warmColour;
    // Exposure lift: the whole frame brightens, most near the impact.
    const lifted = rgb.mul(float(1).add(w.mul(near.mul(L.liftNear).add(L.liftBase))));
    // At the peak the colour bleaches toward warm white.
    const bleached = mix(lifted, warm.mul(luminance(lifted)), w.mul(L.bleach).clamp(0, L.bleachMax));
    // A warm veil lifts the shadows; a soft glow sits on the impact.
    const veil = warm.mul(w.mul(near.mul(L.veilNear).add(L.veilBase)));
    const glow = warm.mul(u.glow.mul(knobs.impactGlow).mul(exp(rw.mul(L.glowFalloff.negate()))).mul(L.glowGain));
    return bleached.add(veil).add(glow);
  };
  return { u, apply };
}

export type ImpactWash = ReturnType<typeof createImpactWash>;
