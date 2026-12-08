// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A ring of young stars round a galaxy's core, as in Hoag's Object and the Cartwheel.
// The ring is thin, so its light is a surface on a flat mesh.
// A thin layer seen at a slant shows more light, as 1 / cos.
import {
  Fn, float, vec2, vec3, vec4, positionWorld, cameraPosition, texture3D,
  normalize, length, exp, max, abs, clamp, cos, sin, fract, mix, dot, atan,
} from 'three/tsl';
import {
  AdditiveBlending, CustomBlending, DoubleSide, Group, Mesh, MeshBasicNodeMaterial, OneFactor, PlaneGeometry, SrcColorFactor, ZeroFactor,
} from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Ell, Ring } from '../objects.ts';

const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// Linear light colours: the young ring, the far galaxy, the old inner ring.
const C_RING = vec3(0.6, 0.74, 1.0), C_BG = vec3(1.0, 0.68, 0.42), C_IN = vec3(1.0, 0.8, 0.56);

// A flat plane in y = 0, centred on the core.
const plane = (s: number, mat: MeshBasicNodeMaterial, order: number) => {
  const mesh = new Mesh(new PlaneGeometry(s, s), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return mesh;
};

export function createRing(e: Ell, ring: Ring, noise: Data3DTexture, U: Record<string, { value: number }>): Group {
  const group = new Group();
  // The ring turns as the body's points do: a flat curve past rt.
  const omK = e.rhl / (1 - Math.exp(-e.rhl / e.rt));
  const omAt = (r) => float(1).sub(exp(r.div(-e.rt))).div(max(r, 0.05)).mul(omK);
  const [ox, oz] = ring.off ?? [0, 0];
  const [lopK, lopA] = ring.lop ?? [0, 0];
  const lopD = vec2(Math.cos(lopA * Math.PI / 180), Math.sin(lopA * Math.PI / 180));
  const C_KNOT = ring.knot ? vec3(...ring.knot) : vec3(0.85, 0.9, 1.0);
  const w = ring.r1 - ring.r0;

  const mat = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, fog: false });
  mat.fragmentNode = Fn(() => {
    const p = positionWorld.xz, rc = length(p);
    const cv = abs(normalize(positionWorld.sub(cameraPosition)).y);
    // The ring's centre can sit off the core.
    const pr = p.sub(vec2(ox, oz)), r = length(pr);
    // A lopsided ring is wider and brighter on one side.
    const side = dot(pr.div(max(r, 1e-3)), lopD).mul(lopK);
    const r1 = side.mul(w).add(ring.r1);
    // A sharp inner edge and a slow outer fade.
    const band = sstep(ring.r0, ring.r0 + 0.3 * w, r).mul(sstep(r1, ring.r0 + 0.45 * w, r)).mul(side.add(1));
    // The knots ride round with the ring.
    const th = fract(omAt(rc).mul(U.tau)).mul(TAU);
    const q = vec2(p.x.mul(cos(th)).add(p.y.mul(sin(th))), p.y.mul(cos(th)).sub(p.x.mul(sin(th))));
    // K: the noise bake's Worley billows, as galaxy.ts reads them.
    const n1 = texture3D(noise, vec3(q.div(9), 0.21)).level(0).r;
    // The fine grain is round Worley cells; value noise shows its square lattice.
    const n2 = float(1).sub(texture3D(noise, vec3(q.div(ring.grain ?? 3.5), 0.63)).level(0).b.mul(1.25));
    const knot = sstep(0.45, 0.9, n1);
    const clump = knot.mul(1.4).add(n2.mul(0.5)).add(0.2);
    let L = mix(C_RING, C_KNOT, knot).mul(band.mul(clump).mul(ring.L));
    // Spokes join the inner ring to the outer ring; they turn as one.
    if (ring.spokes) {
      const sp = ring.spokes, rIn = ring.inner ? ring.inner.r + ring.inner.w : 2;
      const thS = fract(omAt(float((rIn + ring.r0) / 2)).mul(U.tau)).mul(TAU);
      // The noise bends each spoke a little, so no two match.
      const wob = texture3D(noise, vec3(p.div(24), 0.47)).level(0).g.sub(0.5).mul(0.16);
      const s = fract(atan(pr.y, pr.x).sub(thS).div(TAU).mul(sp.n).add(wob)).sub(0.5).mul(sp.n * 0.9);
      const radial = sstep(rIn, rIn + 2, r).mul(sstep(ring.r0 + 1, ring.r0 - 3, r));
      L = L.add(C_RING.mul(exp(s.mul(s).negate()).mul(radial).mul(n2.mul(0.6).add(0.4)).mul(sp.L)));
    }
    // An old inner ring round the core.
    if (ring.inner) {
      const di = rc.sub(ring.inner.r).div(ring.inner.w);
      L = L.add(C_IN.mul(exp(di.mul(di).negate()).mul(n2.mul(0.5).add(0.6)).mul(ring.inner.L)));
    }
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
  const reach = ring.r1 + w * lopK + Math.hypot(ox, oz);
  group.add(plane(reach * 2.2, mat, 1.6));

  // The inner ring's dust dims what lies behind it.
  if (ring.inner?.dust) {
    const ri = ring.inner;
    const dm = new MeshBasicNodeMaterial({ side: DoubleSide, transparent: true, depthTest: false, depthWrite: false, fog: false });
    // The blend keeps the scene times the source colour: a filter.
    Object.assign(dm, { blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor });
    dm.fragmentNode = Fn(() => {
      const p = positionWorld.xz, rc = length(p);
      const cv = abs(normalize(positionWorld.sub(cameraPosition)).y);
      const th = fract(omAt(rc).mul(U.tau)).mul(TAU);
      const q = vec2(p.x.mul(cos(th)).add(p.y.mul(sin(th))), p.y.mul(cos(th)).sub(p.x.mul(sin(th))));
      const clump = sstep(0.2, 0.55, texture3D(noise, vec3(q.div(2.5), 0.83)).level(0).r).oneMinus().mul(0.9).add(0.3);
      const di = rc.sub(ri.r).div(ri.w * 0.5);
      const tau = exp(di.mul(di).negate()).mul(clump).mul(ri.dust).div(max(cv, 0.12));
      return vec4(vec3(exp(tau.negate())), 1);
    })();
    group.add(plane((ri.r + ri.w * 2) * 2.2, dm, 1.5));
  }
  return group;
}
