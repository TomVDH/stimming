// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The sky behind every object: a few foreground stars and many far galaxies.
// The sky lies at infinity, so a pull back shrinks the object among it.
import { Fn, float, vec2, vec3, uniform, positionWorldDirection, abs, max, floor, fract, dot, exp, step, mix, cos, sin, normalize, pow } from 'three/tsl';

// Cells along one cube face, for the stars and for the galaxies.
const G_STAR = 150, G_GAL = 320;

const hash = (p) => {
  const q0 = fract(vec3(p.x, p.y, p.x).mul(0.1031));
  const q = q0.add(dot(q0, vec3(q0.y, q0.z, q0.x).add(33.33)));
  return fract(q.x.add(q.y).mul(q.z));
};

export function createSky() {
  // pxDeg: pixels per degree. deep: the far galaxies' light. stars: the near stars' light.
  // even: the cosmic web's even glow far out, 0 to 1.
  // veil: the first light round the eye as it crosses the edge, 0 to 1.
  const U = { pxDeg: uniform(30), deep: uniform(0.4), stars: uniform(1), even: uniform(0), veil: uniform(0) };
  const node = Fn(() => {
    const d = normalize(positionWorldDirection), ad = abs(d);
    // The cube face the direction falls on, picked with step masks.
    const fx = step(max(ad.y, ad.z), ad.x), fy = float(1).sub(fx).mul(step(ad.z, ad.y)), fz = float(1).sub(fx).sub(fy);
    const uv = vec2(d.y, d.z).div(ad.x).mul(fx).add(vec2(d.x, d.z).div(ad.y).mul(fy)).add(vec2(d.x, d.y).div(ad.z).mul(fz));
    const face = fx.mul(step(0, d.x).add(1)).add(fy.mul(step(0, d.y).add(3))).add(fz.mul(step(0, d.z).add(5)));
    const col = vec3(0.0015, 0.0016, 0.0024).toVar();

    // A face spans 90 degrees; this is one cell's width in pixels.
    const starPx = U.pxDeg.mul(90 / G_STAR), galPx = U.pxDeg.mul(90 / G_GAL);
    {
      const g = uv.mul(G_STAR / 2).add(face.mul(1000)), c = floor(g), f = fract(g);
      const h1 = hash(c), h2 = hash(c.add(17.1)), h3 = hash(c.add(41.7)), h4 = hash(c.add(73.3));
      const at = vec2(h2, h3).mul(0.7).add(0.15), dd = f.sub(at).mul(starPx);
      const rr = max(float(0.75), float(0.3).mul(starPx).min(1.1));
      const on = step(h1, 0.07);
      const lum = pow(h4, 5).mul(2.4).add(0.04).mul(on).mul(U.stars);
      const tint = mix(vec3(1.0, 0.78, 0.55), vec3(0.75, 0.85, 1.0), hash(c.add(5.9)));
      col.addAssign(tint.mul(lum).mul(exp(dot(dd, dd).div(rr.mul(rr)).negate())));
    }
    {
      const g = uv.mul(G_GAL / 2).add(face.mul(1000)).add(500), c = floor(g), f = fract(g);
      const h1 = hash(c), h2 = hash(c.add(11.3)), h3 = hash(c.add(29.9)), h4 = hash(c.add(57.1)), h5 = hash(c.add(83.7));
      const at = vec2(h2, h3).mul(0.6).add(0.2), off = f.sub(at).mul(galPx);
      // A small ellipse at a random turn: specks, small discs, a few larger ones.
      const a = h4.mul(Math.PI), ca = cos(a), sa = sin(a);
      const e = vec2(off.x.mul(ca).add(off.y.mul(sa)), off.y.mul(ca).sub(off.x.mul(sa)).div(h5.mul(0.65).add(0.3)));
      const size = pow(hash(c.add(3.3)), 4).mul(3.2).add(0.7);
      const on = step(h1, 0.55);
      const lum = pow(hash(c.add(7.7)), 3).mul(0.22).add(0.012).mul(on).mul(U.deep);
      const k = hash(c.add(13.1));
      const tint = mix(mix(vec3(1.0, 0.72, 0.5), vec3(0.7, 0.8, 1.0), step(0.55, k)), vec3(1.0, 0.48, 0.38), step(0.86, k));
      col.addAssign(tint.mul(lum).mul(exp(dot(e, e).div(size.mul(size)).negate())));
    }
    // Past about 300 Mpc the universe looks the same everywhere: an even, faint glow.
    col.addAssign(vec3(0.62, 0.58, 0.86).mul(U.even.mul(0.028)));
    col.addAssign(vec3(1.0, 0.62, 0.32).mul(U.veil.mul(0.07)));
    return col;
  })();
  return { node, U };
}
