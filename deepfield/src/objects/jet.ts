// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A galaxy's jet: a thin bright column from the core, and a faint counter-jet.
// Each ray meets the column once; the light comes in closed form, with no march.
// K: the knots, the strands and the beaming come from Star Chart (starchart/render.js, holeJet and m87).
import {
  Fn, float, vec3, vec4, uniform, positionWorld, cameraPosition, texture3D,
  normalize, length, sqrt, exp, log, max, min, abs, clamp, dot, cos, sin, step, mix,
} from 'three/tsl';
import { AdditiveBlending, BackSide, CylinderGeometry, Mesh, MeshBasicNodeMaterial, Quaternion, Vector3 } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Jet } from '../objects.ts';

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// Synchrotron light: blue-white.
const C_JET = vec3(0.7, 0.82, 1.0);

// The jet's axis in the object's frame, from its angle to the eye and its sky position angle.
// The eye's frame follows main.ts: the object at inc and pa, before any drag.
export function jetAxis(view: { inc: number; pa: number }, j: Jet): Vector3 {
  const inc = view.inc * Math.PI / 180, pa = view.pa * Math.PI / 180;
  const d = new Vector3(0, Math.cos(inc), Math.sin(inc));
  const u = new Vector3(0, Math.sin(inc), -Math.cos(inc)).applyQuaternion(new Quaternion().setFromAxisAngle(d, pa));
  const rt = new Vector3().crossVectors(u, d).normalize();
  // A sky position angle runs from north through east; east lies on the left.
  const phi = j.pa * Math.PI / 180, th = j.view * Math.PI / 180;
  const sky = u.clone().multiplyScalar(Math.cos(phi)).addScaledVector(rt, -Math.sin(phi));
  return sky.multiplyScalar(Math.sin(th)).addScaledVector(d, Math.cos(th)).normalize();
}

export type JetPart = { mesh: Mesh; U: Record<string, { value: number }>; axis: Vector3 };

export function createJet(view: { inc: number; pa: number }, j: Jet, noise: Data3DTexture): JetPart {
  const axis = jetAxis(view, j);
  // Lengths: the knots are given as seen on the sky; the true length is longer.
  const proj = Math.sin(j.view * Math.PI / 180), len = j.len / proj, rad = 0.25 + 0.04 * len;
  const U = { L: uniform(j.L), time: uniform(0), px: uniform(0.001) };
  const A = uniform(axis);

  const mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, fog: false });
  mat.fragmentNode = Fn(() => {
    const ro = cameraPosition, rd = normalize(positionWorld.sub(ro));
    // The closest points of the ray and the axis line.
    const c = dot(rd, A), den = max(float(1).sub(c.mul(c)), 1e-5);
    const wo = ro.negate(), sa = dot(wo, A).negate(), tb = dot(wo, rd).negate();
    const t = tb.sub(c.mul(sa)).div(den).negate().max(0);
    const s = dot(ro.add(rd.mul(t)), A);
    const b = length(ro.add(rd.mul(t)).sub(A.mul(s)));
    // The near jet runs out along the axis; the counter-jet runs back.
    const near = step(0, s), sd = abs(s), sp = sd.mul(proj);
    // The column widens with distance; a pixel is its least width.
    const pxw = U.px.mul(max(t, 1e-3)).mul(0.8);
    const w = max(pxw, float(j.w0).add(sp.mul(j.w1)));
    // The ray crosses the column at a slant: the path through it grows as 1 / sin.
    const path = float(1).div(sqrt(den));
    const core = exp(b.div(w.mul(0.3)).mul(b.div(w.mul(0.3))).negate()), sheath = exp(b.div(w).mul(b.div(w)).negate());
    // K: the named knots, each a bump along the sky's length; kw keeps them a pixel wide.
    const kw = max(float(0.05), pxw.mul(proj));
    let kn = float(0.25);
    for (const [at, k] of j.knots) kn = kn.add(exp(sp.sub(at).div(kw).mul(sp.sub(at).div(kw)).negate()).mul(k));
    // K: two strands wind round the column and travel out.
    const ld = log(max(sd, 1e-3)), side = b;
    let hel = float(0);
    for (let k = 0; k < 2; k++) {
      const ph = ld.mul(9).sub(U.time.mul(0.6)).add(k * Math.PI);
      const off = w.mul(0.55).mul(sin(ph));
      hel = hel.add(exp(side.sub(off).div(w.mul(0.13)).mul(side.sub(off).div(w.mul(0.13))).negate()).mul(max(cos(ph), 0).mul(0.55).add(0.45)));
    }
    // A slow grain runs out along the column.
    const g = texture3D(noise, vec3(ld.mul(0.75).sub(U.time.mul(0.04)), b.div(w).mul(0.25), 0.37)).level(0).g;
    const grain = g.mul(0.6).add(0.7);
    const body = core.mul(1.1).add(sheath.mul(0.3)).add(hel.mul(0.45));
    const ends = sstep(0, 0.04, sp).mul(sstep(j.len * 1.15, j.len * 0.95, sp));
    // Beaming: the counter-jet keeps only a small part.
    const beam = mix(float(j.counter), float(1), near);
    const L = body.mul(kn).mul(grain).mul(ends).mul(beam).mul(path.min(6));
    // Additive blending weighs by alpha, so alpha stays 1.
    return vec4(C_JET.mul(L).mul(U.L), 1);
  })();
  const mesh = new Mesh(new CylinderGeometry(rad, rad, len * 2.4, 16, 1, true), mat);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, U, axis };
}
