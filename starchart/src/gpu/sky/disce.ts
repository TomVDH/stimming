// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Epsilon Aurigae: a vast tilted dust disc round a hidden B star eclipses the supergiant.
// It marches the baked dust: K, ../bakes.ts.
// K: ../../render.ts SKY, uDiscE.
import type { SkyFeatureMaker } from './feature.ts';
import { DISC } from '../bakes.ts';

export const discE: SkyFeatureMaker = (THREE, TSL, N, X) => {
  const { Break, If, Loop, abs, atan, clamp, cross, dot, exp, float, fract, int, length, max, min, normalize, screenCoordinate, smoothstep, sqrt, transpose, uniform, vec2, vec3 } = TSL;
  // On, the disc's centre x in R, its radius in R, its thickness.
  const uDiscE = uniform(new THREE.Vector4());
  const uCamM = uniform(new THREE.Matrix3());
  // The march's steps, from a uniform: D3D keeps one copy of the body.
  const uSteps = uniform(40, 'int');
  const bake = X.bakes.node();
  // Tilted 11 degrees toward the eye and canted across the sky, after the Spitzer view.
  const nD0 = new THREE.Vector3(-0.14, 0.975, 0.19).normalize();
  const uD0 = new THREE.Vector3(0, 0, 1).cross(nD0).normalize();
  const vD0 = nD0.clone().cross(uD0);
  return {
    id: 'uDiscE',
    frame(v) {
      uDiscE.value.fromArray(v.band.discE);
      uCamM.value.fromArray(v.camM);
      if (v.band.discE[0] > 0) bake.value = X.bakes.eps();
    },
    front(c) {
      const { U, R, P, r, hot, cool } = c;
      const C = vec3(uDiscE.y, -0.22, 2.2).toVar();
      const Cv = transpose(uCamM).mul(C).toVar();
      const Rd = uDiscE.z.mul(1.12).toVar();
      const offC = P.div(R).sub(Cv.xy);
      const b2 = dot(offC, offC).toVar();
      If(b2.lessThan(Rd.mul(Rd)), () => {
        const nD = vec3(nD0.x, nD0.y, nD0.z), uD = vec3(uD0.x, uD0.y, uD0.z), vD = vec3(vD0.x, vD0.y, vD0.z);
        const w0 = uCamM.mul(vec3(P.div(R), 0)).toVar();
        const dir = uCamM.mul(vec3(0, 0, 1)).toVar();
        const zSph = sqrt(max(Rd.mul(Rd).sub(b2), 0));
        const rr = r.div(R);
        const zStar = r.lessThan(R).select(sqrt(max(float(1).sub(rr.mul(rr)), 0)), float(-5));
        const Hmax = uDiscE.w.mul(1.6).toVar();
        const h0 = dot(w0.sub(C), nD).toVar(), hd = dot(dir, nD).toVar();
        const zLo = Cv.z.sub(zSph).toVar(), zHi = Cv.z.add(zSph).toVar();
        If(abs(hd).greaterThan(1e-4), () => {
          const za = Hmax.negate().sub(h0).div(hd), zb = Hmax.sub(h0).div(hd);
          zLo.assign(max(zLo, min(za, zb)));
          zHi.assign(min(zHi, max(za, zb)));
        }).ElseIf(abs(h0).greaterThan(Hmax), () => { zHi.assign(zLo.sub(1)); });
        zLo.assign(max(zLo, zStar));
        If(zHi.greaterThan(zLo.add(1e-3)), () => {
          const T = float(1).toVar(), scHot = float(0).toVar(), scCool = float(0).toVar();
          const dt = zHi.sub(zLo).div(40).toVar();
          // Interleaved gradient noise breaks the step bands.
          const jq = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5).toVar();
          Loop({ start: int(0), end: uSteps, type: 'int', condition: '<' }, ({ i }) => {
            const z = zHi.sub(float(i).add(0.5).add(jq).mul(dt));
            const w = w0.add(dir.mul(z)).toVar();
            const d = w.sub(C).toVar();
            const h = dot(d, nD).toVar();
            const pl = vec2(dot(d, uD), dot(d, vD)).toVar();
            const rf = length(pl).div(uDiscE.z).toVar();
            // Flared height: thin round the B star's cavity, thickening outward.
            const H = uDiscE.w.mul(clamp(rf, 0, 1).pow(1.2).mul(0.72).add(0.28));
            const yu = h.div(max(H, 0.02)).toVar();
            If(rf.lessThanEqual(1.1).and(rf.greaterThanEqual(0.06)).and(abs(yu).lessThanEqual(1.35)), () => {
              const phi = atan(pl.y, pl.x);
              // The lookup turns slowly; x is the dust, y the baked self-shade.
              const t = X.bakes.read(bake, DISC, vec3(phi.sub(U.uTime.mul(0.045)).div(6.2831853), rf.sub(0.06).div(1.04), clamp(yu.mul(0.5).add(0.5), 0, 1))).toVar();
              const dd = t.x.toVar();
              If(dd.greaterThanEqual(0.004), () => {
                const selfSh = exp(t.y.mul(-1.85)).add(0.06).toVar();
                // The supergiant at the origin backlights the dust's rims.
                const rS = max(length(w), 0.35);
                const rim = smoothstep(0.28, 1.15, abs(yu)).mul(0.9).add(smoothstep(0.66, 1.02, rf).mul(0.5));
                const L = uDiscE.x.mul(U.uDisk.x).mul(selfSh).toVar();
                const superL = L.mul(float(0.8).div(rS.mul(rS).mul(0.25).add(0.28))).mul(rim.add(0.25)).toVar();
                // The hidden B star lights the inner cavity blue-white.
                const bCav = L.mul(float(0.95).div(rf.mul(rf).mul(5.2).add(0.08))).mul(exp(yu.mul(yu).mul(-0.7))).toVar();
                // A faint warm scatter keeps the dark wing readable.
                const amb = L.mul(0.45).mul(smoothstep(-0.3, 0.9, yu).mul(0.65).add(0.35)).toVar();
                const sw = T.mul(dd).mul(dt).mul(1.45).toVar();
                scHot.addAssign(sw.mul(superL.mul(0.95).add(amb.mul(0.9)).add(bCav.mul(0.25))));
                scCool.addAssign(sw.mul(superL.mul(0.2).add(amb.mul(0.25)).add(bCav.mul(0.95))));
                T.mulAssign(exp(dd.mul(dt).mul(-3.8)));
                If(T.lessThan(0.015), () => { Break(); });
              });
            });
          });
          hot.assign(hot.mul(T).add(scHot));
          cool.assign(cool.mul(T).add(scCool));
          // The hidden B star's pearly heart shows through the cavity.
          const bCore = T.mul(uDiscE.x).mul(U.uDisk.x).mul(exp(b2.div(-0.008)).mul(0.65).add(exp(b2.div(-0.06)).mul(0.28))).toVar();
          hot.addAssign(bCore.mul(0.35));
          cool.addAssign(bCore.mul(0.95));
        });
      });
    },
  };
};
