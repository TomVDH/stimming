// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A neutron star: it bends its own light, and its striped wind spirals out.
// K: ../../render.ts SKY, uNs, uNsU and uNsV.
import type { SkyFeatureMaker } from './feature.ts';

export const ns: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, Loop, asin, atan, clamp, cos, cross, dot, exp, float, fract, int, length, max, pow, screenCoordinate, smoothstep, sqrt, tan, uniform, vec2, vec3 } = TSL;
  // On, the compactness u, the wind's light, the light cylinder in R.
  const uNs = uniform(new THREE.Vector4());
  // The spin's in-plane axes in the view frame; uNsV.w is the magnetic tilt.
  const uNsU = uniform(new THREE.Vector4()), uNsV = uniform(new THREE.Vector4());
  // The march's steps, from a uniform: D3D keeps one copy of the body.
  const uSteps = uniform(24, 'int');
  return {
    id: 'uNs',
    frame(v) { uNs.value.fromArray(v.ns); uNsU.value.fromArray(v.nsU); uNsV.value.fromArray(v.nsV); },
    // The eye sees past the limb, about 121 degrees round (Beloborodov 2002).
    normal(c) {
      const cpsi = float(1).sub(float(1).sub(c.mu).div(float(1).sub(uNs.y))).toVar();
      c.n.assign(vec3(c.P.div(max(c.r, 1e-4)).mul(sqrt(max(float(1).sub(cpsi.mul(cpsi)), 0))), cpsi));
    },
    // The striped wind: past the light cylinder the current sheet winds into a spiral.
    // The sheet lies where the field flips: tan(lat) = -tan(chi) cos(phi + winding).
    post(c) {
      const { U, R, P, r } = c;
      If(uNs.z.greaterThan(0).and(r.greaterThan(R)), () => {
        const s = cross(uNsU.xyz, uNsV.xyz).toVar();
        const rl = uNs.w, sw = float(0).toVar();
        const j = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar();
        Loop({ start: int(0), end: uSteps, type: 'int', condition: '<' }, ({ i }) => {
          const z = float(-1).add(float(i).add(j).div(12)).mul(7 * R);
          const x = vec3(P, z);
          const r3 = length(x).div(R).toVar();
          // The star hides the sheet behind it.
          If(r3.greaterThanEqual(1).and(z.greaterThanEqual(0).or(r.greaterThanEqual(R))), () => {
            const xn = x.div(r3.mul(R)).toVar();
            const lat = asin(clamp(dot(xn, s), -1, 1));
            const phi = atan(dot(xn, uNsV.xyz), dot(xn, uNsU.xyz)).toVar();
            const wind = r3.sub(rl).div(rl);
            const latS = atan(tan(uNsV.w).negate().mul(cos(phi.add(wind))));
            const w = r3.mul(0.02).add(0.14);
            sw.addAssign(exp(pow(lat.sub(latS).div(w), 2).negate()).mul(smoothstep(rl.mul(0.85), rl.mul(1.4), r3)).mul(pow(rl.div(r3), 1.6)).mul(N.vn(vec3(r3.mul(2).sub(U.uTime.mul(0.8)), phi.mul(3), 3)).add(0.5)));
          });
        });
        c.cool.addAssign(uNs.z.mul(U.uDisk.x).mul(1.6).mul(sw).div(24).mul(7));
      });
    },
  };
};
