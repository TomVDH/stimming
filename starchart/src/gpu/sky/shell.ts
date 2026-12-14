// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// WR 140: each close pass puffs out a soot shell, every 7.9 years.
// The shells nest at even steps and drift out, brightest up and right.
// K: ../../render.ts SKY, uShell.
import type { SkyFeatureMaker } from './feature.ts';

export const shell: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, abs, atan, ceil, cos, dot, exp, float, floor, fract, max, mod, pow, sin, smoothstep, sqrt, uniform, vec2, vec3 } = TSL;
  // The shells' light, their spacing in R, the orbits counted.
  const uShell = uniform(new THREE.Vector4()), uCamM = uniform(new THREE.Matrix3());
  return {
    id: 'uShell',
    frame(v) { uShell.value.fromArray(v.shell); uCamM.value.fromArray(v.camM); },
    late(c) {
      const { U, R } = c;
      If(uShell.x.greaterThan(0).and(c.r.greaterThan(R)), () => {
        // The shells hang in space: a drag turns them with the camera.
        const Pc = uCamM.mul(vec3(c.P, 0)).xy.div(R).toVar();
        const ang = atan(Pc.y, Pc.x).toVar();
        // The dust is thickest where the wind collision cone points.
        const fan = cos(ang.sub(1.3)).mul(0.5).add(0.5).mul(0.7).add(0.3);
        // A broad plume of old dust trails up and left.
        const dp = mod(ang.sub(2.6).add(3.14159), 6.28318).sub(3.14159);
        const plume = smoothstep(1.1, 0.2, abs(dp)).mul(0.1);
        // The ring's frame: x along the bright side.
        const lc = abs(vec2(dot(Pc, vec2(Math.cos(1.3), Math.sin(1.3))), dot(Pc, vec2(-Math.sin(1.3), Math.cos(1.3)))));
        // A cone's section is flatter than a circle: a superellipse gives the boxy arcs.
        const pw = 2.2;
        const rad = pow(pow(lc.x, pw).add(pow(lc.y, pw)), 1 / pw).div(uShell.y).toVar();
        // Each shell is a thin sheet: the column peaks at its inner edge and fades inward.
        const base = fract(uShell.z), k0 = ceil(rad.sub(base)).toVar();
        const dens = float(0).toVar();
        for (let j = 0; j < 4; j++) {
          const a = k0.add(j).add(base), b = a.sub(0.16), e = a.mul(0.02);
          const cc = sqrt(max(a.mul(a).sub(rad.mul(rad)), 0).add(e)).sub(sqrt(max(b.mul(b).sub(rad.mul(rad)), 0).add(e)));
          dens.addAssign(cc.div(sqrt(a.mul(0.32))).mul(exp(a.div(-7))).mul(smoothstep(1.4, 2.4, a)).mul(smoothstep(19, 13, a)));
        }
        // Each shell keeps its own clumps as it drifts out.
        const clump = N.fbm(vec3(cos(ang).mul(5), sin(ang).mul(5), k0.sub(floor(uShell.z)).mul(1.7))).mul(0.8).add(0.55);
        const haze = plume.mul(exp(rad.div(-9))).mul(smoothstep(1.5, 3, rad));
        c.cool.addAssign(uShell.x.mul(U.uDisk.x).mul(dens.mul(fan).mul(clump).add(haze)).mul(U.uOff.mul(0.5).add(0.25).add(U.uFar.mul(0.3))));
      });
    },
  };
};
