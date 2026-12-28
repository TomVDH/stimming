// Edge fade: the slice dissolves over its last stretch instead of ending at a wall.
import { uniform, float, min, mix, smoothstep, positionWorld, interleavedGradientNoise, screenCoordinate } from 'three/tsl';
import { HALF } from '../sim/grid.js';
import { organicNoise } from './noisetex.js';

// on: 0 keeps the slab and its walls; 1 fades the edges. width: the fade in metres.
export const uEdge = { on: uniform(0), width: uniform(90) };

// 1 inside the slice, falling to 0 at the border.
// A noise wobble keeps the faded edge from running straight.
// Ground below sea level stays: the sea and its cut faces need their floor.
export function edgeFade(ground = positionWorld.y) {
  const d = min(float(HALF).sub(positionWorld.x.abs()), float(HALF).sub(positionWorld.z.abs()));
  const wob = organicNoise(positionWorld.xz, 140).sub(0.5).mul(uEdge.width.mul(0.9));
  const m = smoothstep(0, uEdge.width, d.add(wob).sub(uEdge.width.mul(0.15)));
  const kept = mix(m, float(1), smoothstep(0.5, -1.5, ground));
  return mix(float(1), kept, uEdge.on);
}

// Opaque surfaces dissolve in a fine stipple; tilt-shift blur softens it.
export function edgeMask() {
  return interleavedGradientNoise(screenCoordinate.xy).lessThan(edgeFade());
}
