// Wet streets: a thin film of water on every road, and puddles in the low spots.
// The ground shader and the light glints share one puddle map.
import { Color } from 'three';

// uWet: 0 dry, 1 wet. The sky colours come from the hour.
export const WET = {
  uWet: { value: 1 },
  uSkyZen: { value: new Color() },
  uSkyHor: { value: new Color() },
};

// wetAt: the film is 0.35 everywhere, a puddle is 1.
export const WET_GLSL = `
float wHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float wNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float puddleAt(vec2 p) {
  float n = wNoise(p * 0.09) * 0.65 + wNoise(p * 0.31 + 3.0) * 0.35;
  return smoothstep(0.52, 0.64, n);
}
float wetAt(vec2 p) { return mix(0.35, 1.0, puddleAt(p)); }
`;
