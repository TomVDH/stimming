// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Dust belts round a star: Fomalhaut's belts and cloud, or J1407b's 37 rings.
// Tilted, so an ellipse; the star hides the far half.
// K: ../../render.ts SKY, uRing, uRing2 and uRing3.
import type { SkyFeatureMaker } from './feature.ts';

export const ring: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, abs, atan, cos, dot, exp, float, floor, fract, length, max, normalize, pow, select, sign, sin, smoothstep, step, uniform, vec2, vec3 } = TSL;
  // uRing: opacity, the belt's centre in R, the minor ratio with its sign the near half.
  // uRing2: the major axis's angle, the glow, the inner belt's radius, the main belt's radius.
  // uRing3: the dust cloud's weight, the belt's outer width, the clump strength, J1407b's mode.
  const uRing = uniform(new THREE.Vector4()), uRing2 = uniform(new THREE.Vector4()), uRing3 = uniform(new THREE.Vector4());
  return {
    id: 'uRing',
    frame(v) { uRing.value.fromArray(v.ring); uRing2.value.fromArray(v.ring2); uRing3.value.fromArray(v.ring3); },
    late(c) {
      const { U, R, P, r, hot, cool } = c;
      const d = P.div(R).sub(uRing.yz).toVar();
      const ca = cos(uRing2.x), sa = sin(uRing2.x), k = abs(uRing.w);
      const e = vec2(ca.mul(d.x).add(sa.mul(d.y)), sa.negate().mul(d.x).add(ca.mul(d.y))).toVar();
      // Back in the belt's own plane, undoing the tilt.
      const pl = vec2(e.x, e.y.div(k)).toVar();
      const rho = length(pl).toVar(), rb = uRing2.w;
      const ang = atan(pl.y, pl.x).toVar();
      const near = e.y.mul(sign(uRing.w));
      If(uRing3.w.greaterThan(0.5), () => {
        // J1407b: concentric rings with exomoon gaps, eclipsing V1400 Centauri.
        const rf = rho.div(rb).toVar();
        const inSpan = smoothstep(uRing2.z.div(rb), uRing2.z.div(rb).add(0.03), rf).mul(smoothstep(1.03, 0.96, rf));
        const b1 = sin(rf.mul(72).add(sin(rf.mul(17)).mul(1.1))).mul(0.5).add(0.5);
        const b2 = sin(rf.mul(185).sub(cos(rf.mul(31)).mul(0.8))).mul(0.5).add(0.5);
        const b3 = sin(rf.mul(390)).mul(0.5).add(0.5);
        const id = floor(rf.mul(38));
        const vary = fract(sin(id.mul(127.1).add(311.7)).mul(43758.5453)).mul(0.55).add(0.45);
        const gap = (at: number, w: number, a: number) => float(1).sub(exp(pow(rf.sub(at).div(w), 2).negate()).mul(a));
        // A faint Keplerian shimmer along each ringlet.
        const sp = ang.sub(U.uTime.mul(0.06).div(max(rf, 0.15)));
        const shim = N.fbm(vec3(cos(sp).mul(4), sin(sp).mul(4), rf.mul(18))).mul(0.25).add(0.85);
        const tau = inSpan.mul(vary).mul(b1.mul(0.45).add(b2.mul(0.3)).add(b3.mul(0.15)).add(0.35)).mul(gap(0.61, 0.028, 0.96)).mul(gap(0.37, 0.014, 0.88)).mul(gap(0.82, 0.011, 0.82)).mul(shim).toVar();
        // The companion planet sits at the rings' centre, with a soft shadow.
        const rp = 0.22;
        const plMask = smoothstep(rp * 1.08, rp * 0.92, length(d));
        const farSide = step(0, near);
        const plHide = plMask.mul(farSide);
        const toS = normalize(uRing.yz.negate().add(1e-4));
        const away = toS.negate();
        const along = dot(d, away);
        const perp = abs(d.x.mul(away.y).sub(d.y.mul(away.x)));
        const penW = max(along, 0).mul(0.22).add(0.96).mul(rp);
        const pSh = float(1).sub(smoothstep(0, rp * 0.7, along).mul(smoothstep(penW.mul(1.45), penW.mul(0.55), perp)).mul(exp(max(along, 0).mul(-0.9))).mul(0.62));
        // Dense rings eclipse the star; the gaps let its light through.
        const occ = TSL.clamp(tau.mul(0.8), 0, 0.8);
        const dim = float(1).sub(occ.mul(step(r, R))).mul(float(1).sub(plMask));
        hot.mulAssign(dim);
        cool.mulAssign(dim);
        const distS = max(length(P.div(R)), 0.7);
        const lit = float(0.85).div(distS.mul(0.45).add(0.35)).add(0.42).mul(pSh).mul(smoothstep(0, rb.mul(k).mul(-0.7), near).mul(0.35).add(0.8));
        // A thin sunlit crescent on the planet's side toward the star.
        const rim = exp(pow(length(d).sub(rp * 0.98).div(0.025), 2).negate()).mul(smoothstep(-0.1, 0.7, dot(normalize(d.add(1e-4)), toS)));
        cool.addAssign(uRing.x.mul(U.uDisk.x).mul(rim).mul(0.85).mul(float(1).sub(occ.mul(float(1).sub(farSide)))));
        // Rings over the disk show backlit, so they glow less there.
        const front = float(1).sub(smoothstep(R * 1.02, R * 0.98, r).mul(0.75));
        cool.addAssign(uRing.x.mul(uRing2.y).mul(U.uDisk.x).mul(tau).mul(lit).mul(front).mul(float(1).sub(plHide)).mul(U.uOff.mul(0.45).add(0.35).add(U.uFar.mul(0.25))));
      }).Else(() => {
        // Clumps along the belt, as Hubble and JWST show it.
        const clump = uRing3.z.mul(N.fbm(vec3(cos(ang).mul(3), sin(ang).mul(3), rho.mul(9).div(rb)))).add(0.55);
        const belt = smoothstep(rb.mul(0.9), rb.mul(0.97), rho).mul(exp(max(rho.sub(rb.mul(0.97)), 0).negate().div(rb.mul(uRing3.y)))).toVar();
        const inner = select(uRing2.z.lessThanEqual(0), float(0), exp(pow(rho.sub(uRing2.z).div(rb.mul(0.08)), 2).negate()).mul(0.22));
        const cp = vec2(-0.45, 0.72).mul(rb);
        const cloud = uRing3.x.mul(0.45).mul(exp(dot(pl.sub(cp), pl.sub(cp)).negate().div(rb.mul(rb).mul(0.03))));
        const hide = select(near.greaterThan(0).and(r.lessThan(R)), float(0), float(1)).toVar();
        // Dust scatters forward: the near half glows a little brighter.
        const fwd = smoothstep(0, rb.mul(k).mul(-0.8), near).mul(0.5).add(0.75);
        const L = belt.add(inner).mul(clump).add(cloud).mul(fwd).mul(hide);
        cool.addAssign(uRing.x.mul(uRing2.y).mul(U.uDisk.x).mul(L).mul(U.uOff.mul(0.5).add(0.25).add(U.uFar.mul(0.3))));
        // The thin dust over the disk dims it only faintly.
        hot.mulAssign(float(1).sub(belt.mul(0.08).mul(hide).mul(step(r, R))));
      });
    },
  };
};
