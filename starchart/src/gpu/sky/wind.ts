// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A Wolf-Rayet wind: clumps over the disk, a thick glow round it, and M1-67's knots.
// K: ../../render.ts SKY, uWind.
import type { SkyFeatureMaker } from './feature.ts';

export const wind: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, atan, cos, exp, float, length, log, max, pow, select, smoothstep, uniform, vec2, vec3 } = TSL;
  // The wind's glow, its clumps, the nebula's light, the nebula's radius in R.
  const uWind = uniform(new THREE.Vector4());
  // The camera's turn: the nebula hangs in space.
  const uCamM = uniform(new THREE.Matrix3());
  return {
    id: 'uWind',
    frame(v) { uWind.value.fromArray(v.band.wind); uCamM.value.fromArray(v.camM); },
    // The wind veils the disk: clumps drift outward across its face.
    disk(c) {
      const { U } = c;
      const k = float(0.82).add(N.fbm(c.q.mul(11).add(vec3(0, 0, log(float(1.03).sub(c.mu)).mul(2.2).sub(U.uTime.mul(0.05))))).mul(0.36));
      c.hot.mulAssign(select(uWind.x.greaterThan(0), k, float(1)));
    },
    // No edge, a thick glow; clumps stream out, fine across, long along each radius.
    limb(c) {
      const { U, R } = c;
      const lh = log(c.h.div(R).add(0.03));
      const cl = N.fbm(c.u.mul(11).add(vec3(0, 0, lh.mul(2.2).sub(U.uTime.mul(0.05)))));
      const fall = pow(float(R).div(c.r), 2.5);
      c.hot.addAssign(uWind.x.mul(U.uDisk.x).mul(0.55).mul(fall).mul(cl.mul(0.6).add(0.7)));
      c.hot.addAssign(uWind.y.mul(U.uDisk.x).mul(0.9).mul(fall).mul(pow(smoothstep(0.5, 0.85, cl), 2)));
    },
    // M1-67: knots of shed gas, not to scale; it shows as the view pulls back.
    late(c) {
      const { U, R } = c;
      If(uWind.z.greaterThan(0).and(c.r.greaterThan(R)), () => {
        const Pc = uCamM.mul(vec3(c.P, 0)).xy;
        const rr = length(Pc).div(uWind.w.mul(R));
        // The knots crowd along one axis, as in the JWST picture.
        const axis = pow(cos(atan(Pc.y, Pc.x).sub(0.9)), 2).mul(0.55).add(0.45);
        const nq = vec3(Pc.div(uWind.w.mul(R)).mul(2.6), U.uTime.mul(0.002).add(1.3));
        const nw = vec3(N.fbm(nq.mul(0.7).add(3)), N.fbm(nq.mul(0.7).add(7)), 0);
        const kn = smoothstep(0.42, 0.72, N.fbm(nq.add(nw.mul(0.7))));
        const env = smoothstep(0.2, 0.65, rr).mul(exp(pow(max(rr.sub(0.85), 0).div(0.4), 2).negate()));
        const neb = env.mul(axis).mul(uWind.z);
        c.cool.addAssign(neb.mul(kn.mul(kn).add(0.16)));
        c.hot.addAssign(neb.mul(0.15).mul(kn));
      });
    },
  };
};
