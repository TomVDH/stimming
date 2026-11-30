// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final grade: vignette, the film curve, an S-curve, a warm lift, grain.
// Local TSL ports of ouAces (shared/output.js) and gdHash (shared/grade.js).
// The same maths as FINAL_FS in beer/room.js at c1e9e727, with the flare at gain 0.
import { Fn, vec2, vec3, vec4, uint, uvec2, float, clamp, pow, mix, smoothstep, length, dot, fract, floor, uniform, texture, uv, screenCoordinate } from 'three/tsl';
import type { Texture } from 'three/webgpu';

export const ouAces = Fn(([x]) => clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1));

// An integer hash per pixel; float hashes draw faint stripes.
export const gdHash = Fn(([p]) => {
  const q = uvec2(p);
  const n = q.x.mul(uint(1597334677)).bitXor(q.y.mul(uint(3812015801))).toVar();
  n.assign(n.mul(uint(1597334677)));
  n.assign(n.bitXor(n.shiftRight(uint(16))));
  n.assign(n.mul(uint(2246822519)));
  n.assign(n.bitXor(n.shiftRight(uint(13))));
  return float(n).div(4294967295.0);
});

export const grade = { time: uniform(0), vig: uniform(0.55) };

// glow: the bloom, added before the vignette and the film curve.
export function gradeNode(src: Texture, glow?: any) {
  return Fn(() => {
    const t = uv();
    let c = texture(src, t).rgb;
    if (glow) c = c.add(glow.rgb);
    const q = t.sub(0.5);
    c = c.mul(float(1).sub(grade.vig.mul(smoothstep(0.2, 0.75, length(q.mul(vec2(1.2, 1)))))));
    c = ouAces(c.mul(0.78));
    c = pow(c, vec3(1 / 2.2));
    // A gentle S-curve and a warm lift in the shadows.
    c = mix(c, c.mul(c).mul(vec3(3).sub(c.mul(2))), 0.25);
    c = c.add(vec3(0.012, 0.006, 0).mul(vec3(1).sub(c)));
    const l = dot(c, vec3(0.3, 0.59, 0.11));
    // Film grain: two taps give a soft triangle spread.
    const gs = vec2(floor(fract(grade.time.mul(7.3)).mul(4093)), floor(fract(grade.time.mul(3.1)).mul(2111)));
    const px = screenCoordinate.xy;
    const gr = gdHash(px.add(gs)).add(gdHash(px.add(vec2(gs.y, gs.x)).add(977))).sub(1);
    c = c.add(gr.mul(l.mul(float(1).sub(l)).mul(0.024).add(0.013)));
    return vec4(c, 1);
  })();
}
