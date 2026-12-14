// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// VY CMa: Hubble's nebula of dust arcs and knots, mostly to the south and west.
// Not to scale: the true nebula is about a thousand times the star's width.
// K: ../../render.ts SKY, uNebArc.
import type { SkyFeatureMaker } from './feature.ts';

export const nebArc: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, abs, atan, cos, dot, exp, float, length, sin, smoothstep, uniform, vec2, vec3 } = TSL;
  const uNebArc = uniform(0), uCamM = uniform(new THREE.Matrix3());
  return {
    id: 'uNebArc',
    frame(v) { uNebArc.value = v.band.nebArc ?? 0; uCamM.value.fromArray(v.camM); },
    late(c) {
      const { U, R } = c;
      If(uNebArc.greaterThan(0).and(c.r.greaterThan(R)), () => {
        // The nebula hangs in space: a drag turns it with the camera.
        const Pc = uCamM.mul(vec3(c.P, 0)).xy.div(R).toVar();
        const rr = length(Pc);
        const side = smoothstep(-0.3, 0.9, dot(Pc.div(rr), vec2(-0.6, -0.8))).mul(0.7).add(0.3);
        // Each arc is a loop of ejected dust, centred a little off the star.
        const arcs = float(0).toVar();
        for (let k = 0; k < 5; k++) {
          const a0 = k * 2.4 + 1.1;
          const dc = Pc.sub(vec2(Math.cos(a0), Math.sin(a0)).mul(0.5 + 0.35 * k));
          // The loop wobbles and frays, so it never reads as a drawn circle.
          const wob = N.fbm(vec3(dc.mul(1.2), k + 4)).sub(0.5).mul(0.5);
          const d = abs(length(dc).sub(1.9 + 0.9 * k).sub(wob)).div(0.14 + 0.06 * k);
          const span = smoothstep(-0.1, 0.7, cos(atan(dc.y, dc.x).sub(k * 1.9 + 3.8)));
          arcs.addAssign(exp(d.mul(d).negate()).mul(span).mul(N.fbm(vec3(dc.mul(3), k)).mul(0.8).add(0.6)));
        }
        const nq = vec3(Pc.mul(0.9), U.uTime.mul(0.002).add(2));
        const nw = vec3(N.fbm(nq.mul(0.7).add(3)), N.fbm(nq.mul(0.7).add(7)), 0);
        const kn = smoothstep(0.45, 0.75, N.fbm(nq.add(nw.mul(0.7))));
        const env = smoothstep(1.05, 1.8, rr).mul(exp(rr.div(-4.5)));
        // A soft reflection glow fills the nebula, brightest on its heavy side.
        const fill = side.mul(0.3).mul(N.fbm(nq.mul(0.5).add(9)).add(0.5));
        const neb = uNebArc.mul(env).mul(side).mul(arcs.mul(0.7).add(kn.mul(kn).mul(0.9)).add(fill));
        c.cool.addAssign(neb);
        c.hot.addAssign(neb.mul(0.4));
      });
    },
  };
};
