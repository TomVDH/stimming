// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The room: a warm dark bar far behind, the lamp, glints and far lights.
// The same maths as ROOM in beer/room.js at c1e9e727.
import { Fn, If, float, vec2, vec3, vec4, uniform, exp, pow, sqrt, dot, cross, normalize, length, mix, smoothstep, step, sign, sin, cos, floor, abs, min, max } from 'three/tsl';
import { Matrix4, Vector3 } from 'three/webgpu';
import { hash11 } from './noise.ts';

// The one lamp: a point on the back wall (x, height; the wall is z -70).
// It stands behind the glass and left, at two thirds of the bowl.
export const LAMP_POS: [number, number] = [-26, 12];
export const BACK_Z = -70;

// Uniforms every room reader shares.
export const room = {
  lamp: uniform(new Vector3(1, 0.8, 0.5)),
  time: uniform(0),
  // The glass frame to the room: the glass stays upright; the room turns.
  g2w: uniform(new Matrix4()),
};
const LAMP = vec2(LAMP_POS[0], LAMP_POS[1]);

export const toW = Fn(([p]) => room.g2w.mul(vec4(p, 1)).xyz);

// Far lights in one size band: n discs, unrolled at build time.
const bokehTier = (x, n: number, seed: number, rr: [number, number], gain: number) => {
  let c = vec3(0);
  for (let i = 0; i < n; i++) {
    const h1 = hash11(float(i * 3.17 + seed)), h2 = hash11(float(i * 7.31 + seed * 1.7)), h3 = hash11(float(i * 5.13 + seed * 2.3));
    let p = vec2(mix(float(-60), 60, h1), mix(float(-8), 46, h2));
    const dy = p.y.sub(LAMP.y);
    p = p.add(vec2(sign(p.x.sub(LAMP.x)).mul(9).mul(exp(dy.mul(dy).negate().div(324))).mul(step(abs(p.x.sub(LAMP.x)), 12)), 0));
    p = p.add(vec2(sin(room.time.mul(0.05).add(i)), cos(room.time.mul(0.04).add(i * 1.3))).mul(0.6));
    const r = mix(float(rr[0]), float(rr[1]), h3), d = length(x.sub(p));
    const disc = smoothstep(r, r.mul(0.86), d), rim = smoothstep(r.mul(0.5), r.mul(0.97), d).mul(disc);
    let tint = mix(vec3(1, 0.5, 0.15), vec3(1, 0.78, 0.45), hash11(float(i + seed * 9)));
    tint = mix(tint, vec3(0.6, 0.14, 0.08), step(0.82, hash11(float(i * 2.1 + seed))));
    c = c.add(mix(tint, room.lamp, 0.3).mul(disc).mul(rim.mul(0.45).add(0.75)).mul(gain).mul(mix(0.35, 1, hash11(float(i * 11.7 + seed)))));
  }
  return c;
};

// A frosted globe: a hot core with no hard edge; only the core blooms.
// The broad glow round it: the beer's lens needs it to glow across.
export const lampAt = Fn(([x]) => {
  const d = length(x.sub(LAMP));
  const core = exp(d.mul(d).negate().div(7)).mul(1.4);
  const ld = x.sub(LAMP).div(vec2(11, 7));
  const dl = dot(ld, ld);
  return room.lamp.mul(core.add(exp(pow(dl, 1.1).negate().mul(1.6)).mul(0.95)).add(exp(sqrt(dl).negate().mul(1.8)).mul(0.1)).add(exp(sqrt(dl).negate().mul(0.5)).mul(0.025)));
});

// The back bar: rows of glasses on two shelves, right of the lamp, as soft glints.
const shelfGlints = (x) => {
  let c = vec3(0);
  for (let row = 0; row < 2; row++) {
    const y0 = row === 0 ? 15 : 25;
    // A dim shelf edge under each row.
    c = c.add(vec3(0.02, 0.011, 0.006).mul(exp(pow(x.y.sub(y0 - 2.4).div(0.7), 2).negate())).mul(smoothstep(float(-2), 6, x.x)).mul(smoothstep(float(62), 50, x.x)));
    const s = 3.4, i = floor(x.x.sub(4).div(s));
    for (let k = -1; k <= 1; k++) {
      const j = i.add(k);
      // Only glasses 0 to 14 exist.
      const on = step(float(0), j).mul(step(j, 14));
      const h = hash11(j.mul(3.7).add(row * 11));
      const p = vec2(j.add(0.5).mul(s).add(4).add(h.sub(0.5).mul(1.2)), hash11(j.mul(5.1).add(row)).sub(0.5).mul(0.8).add(y0));
      const r = h.mul(0.8).add(1.5), d = length(x.sub(p));
      const disc = smoothstep(r, r.mul(0.84), d), rim = smoothstep(r.mul(0.5), r.mul(0.97), d).mul(disc);
      const tint = mix(vec3(1, 0.62, 0.26), vec3(1, 0.82, 0.55), hash11(j.mul(9.3).add(row * 2)));
      // Brighter toward the lamp; a few glasses catch nothing.
      const g = h.mul(0.1).add(0.05).mul(step(0.18, hash11(j.mul(1.9).add(row * 7)))).mul(smoothstep(float(60), 8, x.x.sub(LAMP.x)));
      c = c.add(tint.mul(disc).mul(rim.mul(0.5).add(0.7)).mul(g).mul(on));
    }
  }
  return c;
};

export const backdrop = Fn(([x]) => {
  // The far wall: near black, a touch cooler away from the lamp.
  let c = mix(vec3(0.0035, 0.0032, 0.0034), vec3(0.016, 0.009, 0.006), smoothstep(float(-10), 45, x.y).mul(smoothstep(float(70), 10, abs(x.x.sub(LAMP.x)))));
  c = c.add(lampAt(x));
  c = c.add(shelfGlints(x));
  // A few large, faint lights far off.
  c = c.add(bokehTier(x, 6, 1, [6, 10], 0.014));
  return c;
});
export const backdropRay = Fn(([o, d]) => {
  const t = float(BACK_Z).sub(o.z).div(min(d.z, -1e-3));
  return backdrop(o.add(d.mul(t)).xy);
});

// The studio behind the camera: a key softbox up left and a warm strip on the right.
export const KEY_DIR = vec3(-0.5, 0.5, 0.72);
const box = (d, dir, upHint) => {
  const u = normalize(cross(dir, upHint)), v = cross(u, dir);
  const z = dot(d, dir);
  return { a: vec2(dot(d, u), dot(d, v)).div(z), z };
};
export const studio = Fn(([o0, d0]) => {
  const o = toW(o0), d = normalize(room.g2w.mul(vec4(d0, 0)).xyz);
  const c = vec3(0.004, 0.0034, 0.003).toVar();
  const K = box(d, normalize(KEY_DIR), vec3(0, 1, 0));
  If(K.z.greaterThan(0.05), () => {
    // A soft box: hot in the middle, soft at the sides, fading at the ends.
    const bx = min(abs(K.a.x).div(0.075), 4), by = min(abs(K.a.y).div(0.44), 4);
    c.addAssign(vec3(1, 0.95, 0.88).mul(smoothstep(float(1), 0.45, bx)).mul(smoothstep(float(1), 0.55, by)).mul(float(1).sub(bx.mul(bx)).mul(0.3).add(0.7)).mul(4.2));
    const sx = min(abs(K.a.x.sub(0.16)).div(0.02), 4), sy = min(abs(K.a.y).div(0.38), 4);
    c.addAssign(vec3(1, 0.95, 0.88).mul(smoothstep(float(1), 0.3, sx)).mul(smoothstep(float(1), 0.4, sy)).mul(2.2));
  });
  const S = box(d, normalize(vec3(0.92, 0.12, 0.25)), vec3(0, 1, 0));
  If(S.z.greaterThan(0.05), () => {
    c.addAssign(room.lamp.mul(1.8).mul(smoothstep(0.05, 0, max(abs(S.a.x).sub(0.04), abs(S.a.y).sub(0.7)))));
  });
  If(d.z.lessThan(-0.15), () => { c.addAssign(backdropRay(o, d).mul(0.9)); });
  return c;
});
