// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A ring of young blue stars round a galaxy's core, as in Hoag's Object.
// The ring is thin, so its light is a surface on a flat mesh.
// A thin layer seen at a slant shows more light, as 1 / cos.
import {
  Fn, float, vec2, vec3, vec4, positionWorld, cameraPosition, texture3D,
  normalize, length, exp, max, abs, clamp, cos, sin, fract, mix,
} from 'three/tsl';
import { AdditiveBlending, DoubleSide, Mesh, MeshBasicNodeMaterial, PlaneGeometry } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Ell, Ring } from '../objects.ts';

const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// Linear light colours: the young ring, its brightest knots, the far galaxy.
const C_RING = vec3(0.6, 0.74, 1.0), C_KNOT = vec3(0.85, 0.9, 1.0), C_BG = vec3(1.0, 0.68, 0.42);

export function createRing(e: Ell, ring: Ring, noise: Data3DTexture, U: Record<string, { value: number }>): Mesh {
  const mat = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, fog: false });
  // The ring turns as the body's points do: a flat curve past rt.
  const omK = e.rhl / (1 - Math.exp(-e.rhl / e.rt));
  mat.fragmentNode = Fn(() => {
    const p = positionWorld.xz, r = length(p);
    const cv = abs(normalize(positionWorld.sub(cameraPosition)).y);
    // A sharp inner edge and a slow outer fade.
    const w = ring.r1 - ring.r0;
    const band = sstep(ring.r0, ring.r0 + 0.3 * w, r).mul(sstep(ring.r1, ring.r0 + 0.45 * w, r));
    // The knots ride round with the ring.
    const om = float(1).sub(exp(r.div(-e.rt))).div(max(r, 0.05)).mul(omK);
    const th = fract(om.mul(U.tau)).mul(TAU);
    const q = vec2(p.x.mul(cos(th)).add(p.y.mul(sin(th))), p.y.mul(cos(th)).sub(p.x.mul(sin(th))));
    // K: the noise bake's Worley billows, as galaxy.ts reads them.
    const n1 = texture3D(noise, vec3(q.div(9), 0.21)).level(0).r;
    // The fine grain is round Worley cells; value noise shows its square lattice.
    const n2 = float(1).sub(texture3D(noise, vec3(q.div(3.5), 0.63)).level(0).b.mul(1.25));
    const knot = sstep(0.45, 0.9, n1);
    const clump = knot.mul(1.4).add(n2.mul(0.5)).add(0.2);
    const col = mix(C_RING, C_KNOT, knot);
    let L = col.mul(band.mul(clump).mul(ring.L));
    // A far ring galaxy shows through the gap.
    if (ring.bg) {
      const bg = ring.bg, d = length(p.sub(vec2(bg.at[0], bg.at[1])));
      const rr = d.sub(bg.r).div(bg.r * 0.3);
      const lb = exp(rr.mul(rr).negate()).add(exp(d.div(bg.r * 0.3).mul(d.div(bg.r * 0.3)).negate()).mul(1.5));
      L = L.add(C_BG.mul(lb.mul(bg.L)));
    }
    // The ring is never bright enough to burn, so it keeps full exposure.
    // Additive blending weighs by alpha, so alpha stays 1.
    return vec4(L.div(max(cv, 0.12)), 1);
  })();
  const s = ring.r1 * 2.2;
  const mesh = new Mesh(new PlaneGeometry(s, s), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}
