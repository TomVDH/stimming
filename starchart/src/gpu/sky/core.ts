// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A cutaway: a Thorne-Zytkow object's burning shell and neutron star (1),
// or a quasi-star's black hole and its disc through a torn envelope (2).
// K: ../../render.ts SKY, uCore.
import type { SkyFeatureMaker } from './feature.ts';

export const core: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, abs, atan, cos, exp, float, length, max, pow, select, sin, smoothstep, sqrt, uniform, vec2, vec3 } = TSL;
  const uCore = uniform(0);
  return {
    id: 'uCore',
    frame(v) { uCore.value = v.band.core; },
    disk(c) {
      const { U, R, P, q, tb, hot } = c;
      const x = c.r.div(R).toVar();
      If(uCore.greaterThan(1.5), () => {
        const pulse = sin(U.uTime.mul(0.5)).mul(sin(U.uTime.mul(0.17).add(2))).mul(0.2).add(0.8);
        // Rifts open in the envelope, wider toward the middle.
        const rift = smoothstep(0.4, 0.7, N.fbm(q.mul(2.6).add(vec3(0, 0, tb.mul(1.5)))));
        const veil = mix1(float(1), float(0.14), smoothstep(0.95, 0.15, x)).mul(float(1).sub(rift.mul(0.85).mul(smoothstep(1, 0.4, x))));
        hot.mulAssign(veil);
        // Gas falling in heats the inside; it shows most through the rifts.
        const heat = exp(x.mul(x).div(-0.2)).mul(N.fbm(q.mul(4).add(vec3(0, 0, tb.mul(2)))).mul(0.9).add(0.5));
        hot.addAssign(U.uDisk.x.mul(0.9).mul(heat).mul(rift.mul(0.65).add(0.35)).mul(pulse));
        // The hole's disc, near edge on: a thin ellipse round the shadow.
        const hp = P.div(R);
        const he = vec2(hp.x.mul(0.94).add(hp.y.mul(0.34)), hp.x.mul(-0.34).add(hp.y.mul(0.94)));
        const rho = length(vec2(he.x, he.y.div(0.3))), phi = atan(he.y.div(0.3), he.x);
        const ph = phi.sub(U.uTime.mul(0.3));
        const swirl = N.fbm(vec3(cos(ph).mul(3), sin(ph).mul(3), rho.mul(12))).mul(0.9).add(0.55);
        // The side that comes toward the eye beams brighter.
        const disc = smoothstep(0.075, 0.1, rho).mul(exp(max(rho.sub(0.1), 0).div(-0.12))).mul(swirl).mul(cos(phi).mul(0.55).add(1));
        // The shadow hides the disc's far half; the near half crosses in front.
        const hs = length(hp), shadow = smoothstep(0.06, 0.07, hs);
        const ring = exp(pow(hs.sub(0.072).div(0.006), 2).negate()).mul(3);
        hot.assign(hot.mul(shadow).add(U.uDisk.x.mul(pulse).mul(ring.add(disc.mul(2.2).mul(select(he.y.lessThan(0), float(1), shadow))))));
      }).ElseIf(uCore.greaterThan(0), () => {
        const pulse = sin(U.uTime.mul(0.7)).mul(sin(U.uTime.mul(0.23).add(1))).mul(0.25).add(0.75);
        hot.mulAssign(float(1).sub(uCore.mul(0.7).mul(smoothstep(0.9, 0.15, x))));
        // The burning shell, seen through: brightest where its rim stands edge-on.
        const S = 0.34;
        const rag = N.fbm(q.mul(7).add(vec3(0, 0, tb.mul(2))));
        const rim = exp(pow(x.sub(rag.mul(0.36).add(0.82).mul(S)).div(0.04), 2).negate()).mul(rag.mul(rag).mul(1.6).add(0.25));
        const shell = rim.add(float(0.3 * S).div(sqrt(max(float(S * S).sub(x.mul(x)), 0.004))).mul(smoothstep(S * 1.05, S * 0.8, x)).mul(rag.mul(rag).mul(1.2).add(0.4)));
        // The core zone: hot gas round the neutron star.
        const zone = exp(x.mul(x).div(-0.018)).mul(N.fbm(q.mul(12).add(vec3(tb.mul(3)))).mul(0.6).add(0.7));
        // The neutron star, far larger than its true 20 km.
        const ns = exp(x.mul(x).div(-0.00012)).mul(6).add(exp(x.mul(x).div(-0.0025)).mul(1.2));
        hot.addAssign(uCore.mul(U.uDisk.x).mul(shell.mul(0.75).add(zone.mul(0.9).mul(pulse)).add(ns.mul(pulse))));
      });
      function mix1(a, b, t) { return a.add(b.sub(a).mul(t)); }
    },
  };
};
