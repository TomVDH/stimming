// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A young star: a ringed dust disk at a slant, and a jet from each pole.
// K: ../../render.ts SKY, uYso.
import type { SkyFeatureMaker } from './feature.ts';
import { DISC, YB } from '../bakes.ts';

export const yso: SkyFeatureMaker = (THREE, TSL, N, X) => {
  const { Break, If, Loop, abs, atan, cross, dot, exp, float, fract, int, length, max, min, normalize, pow, screenCoordinate, select, sin, smoothstep, sqrt, uniform, vec2, vec3 } = TSL;
  // The disk's axis in the view frame, and the dust's light.
  const uYso = uniform(new THREE.Vector4());
  // The march's steps, from a uniform: D3D keeps one copy of the body.
  const uSteps = uniform(32, 'int');
  const bake = X.bakes.node();
  return {
    id: 'uYso',
    frame(v) {
      uYso.value.fromArray(v.yso);
      if (v.yso[3] > 0) bake.value = X.bakes.yso();
    },
    post(c) {
      const { U, R, P, r, hot, cool } = c;
      // The axis's sign is free: flipping it keeps the plane and the near half.
      const a = select(uYso.z.lessThan(0), uYso.xyz.negate(), uYso.xyz).toVar();
      // A dust slab round the plane, marched front to back; heights in R.
      const pr = P.div(R).toVar();
      const hz = select(a.z.lessThan(0), min(a.z, -0.12), max(a.z, 0.12));
      const h0 = dot(pr, a.xy);
      const Hb = YB.k * Math.pow(YB.x1, 1.25) * YB.h;
      const zA = float(-Hb).sub(h0).div(hz), zB = float(Hb).sub(h0).div(hz);
      const zHi = max(zA, zB).toVar(), zLo = min(zA, zB).toVar();
      // The star hides the disk behind it.
      If(r.lessThan(R), () => { zLo.assign(max(zLo, sqrt(max(float(1).sub(dot(pr, pr)), 0)))); });
      const e1 = normalize(cross(a, vec3(0, 0, 1)).add(1e-5)).toVar();
      const e2 = cross(a, e1).toVar();
      const T = float(1).toVar(), scHot = float(0).toVar(), scCool = float(0).toVar();
      If(zHi.greaterThan(zLo.add(1e-3)), () => {
        const dt = zHi.sub(zLo).div(32).toVar();
        const jq = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5).toVar();
        Loop({ start: int(0), end: uSteps, type: 'int', condition: '<' }, ({ i }) => {
          const X3 = vec3(pr, zHi.sub(float(i).add(0.5).add(jq).mul(dt))).toVar();
          const h = dot(X3, a).toVar();
          const pl = X3.sub(a.mul(h)).toVar();
          const x = length(pl).toVar();
          const H = pow(x, 1.25).mul(YB.k).toVar();
          const yu = h.div(H.mul(YB.h)).toVar();
          If(x.greaterThanEqual(YB.x0).and(x.lessThanEqual(YB.x1)).and(abs(yu).lessThanEqual(1)), () => {
            // The disk turns faster near the star, as orbits do.
            const phi = atan(dot(pl, e2), dot(pl, e1)).add(U.uTime.mul(0.02).mul(pow(float(1).div(x), 1.5)));
            const t = X.bakes.read(bake, DISC, vec3(phi.div(6.2831853), x.sub(YB.x0).div(YB.x1 - YB.x0), yu.mul(0.5).add(0.5))).toVar();
            If(t.x.greaterThanEqual(0.004), () => {
              // Density per R: the column keeps with the disk's thickness.
              const dd = t.x.div(H).toVar();
              const lit = exp(t.y.mul(-1.6)).add(0.08);
              // Starlight scatters off the dust; the inner rim glows hottest.
              const sw = T.mul(dd).mul(dt).mul(0.8).mul(uYso.w).mul(lit).toVar();
              scCool.addAssign(sw.mul(pow(float(1.3).div(max(x, 1.3)), 1.5).mul(1.6).add(exp(pow(x.sub(1.32).div(0.08), 2).negate()).mul(1.8))));
              scHot.addAssign(sw.mul(0.35).mul(pow(float(1.3).div(max(x, 1.3)), 2)));
              T.mulAssign(exp(dd.mul(dt).mul(-1.8)));
              If(T.lessThan(0.015), () => { Break(); });
            });
          });
        });
      });
      hot.assign(hot.mul(T).add(scHot));
      cool.assign(cool.mul(T).add(scCool));
      // The jets: a thin flow with bright knots that travel outward.
      const ax = select(length(a.xy).greaterThan(1e-3), normalize(a.xy), vec2(0, 1)).toVar();
      const s = dot(P, ax), cc = P.x.mul(ax.y).sub(P.y.mul(ax.x));
      const d = abs(s).div(R).toVar();
      const jw = d.mul(0.035).add(0.05).mul(R);
      const jet = exp(pow(cc.div(jw), 2).negate()).mul(smoothstep(0.9, 1.4, d)).mul(exp(d.div(-5)));
      const knots = pow(sin(d.mul(5).sub(U.uTime.mul(0.25))).mul(0.5).add(0.5), 6).mul(1.6).add(0.35);
      const jvis = select(r.lessThan(R), float(0), float(1));
      const jk = uYso.w.mul(jvis).mul(jet).mul(knots).toVar();
      cool.addAssign(jk.mul(2));
      hot.addAssign(jk.mul(0.5));
    },
  };
};
