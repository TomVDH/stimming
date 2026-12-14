// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A brown dwarf glows from inside; its cloud bands are cool blankets on top.
// K: ../../render.ts SKY, uCloud, bandTau and deckTau.
import type { SkyFeatureMaker } from './feature.ts';

export const cloud: SkyFeatureMaker = (THREE, TSL, N) => {
  const { Fn, Loop, abs, asin, atan, clamp, cos, exp, float, floor, fract, int, length, max, min, mix, mod, normalize, pow, select, sin, smoothstep, uniform, vec2, vec3 } = TSL;
  // On, bands, weather, drift speed.
  const uCloud = uniform(new THREE.Vector4());
  // Two: the loops run from a uniform, so D3D keeps one copy of their body.
  const uTwo = uniform(2, 'int');
  let uTime = null;

  // One band of the deck at longitude lon and warped latitude wl; b is the band coordinate.
  // The band drifts at one speed, so it never smears into streaks.
  const bandTau = Fn(([id, lon0, wl0, b]) => {
    const h = N.h13(vec3(id, 7, 3)).toVar();
    // Neighbour bands run opposite ways.
    const odd = mod(id, 2).toVar();
    const lo = lon0.add(uTime.mul(0.012).mul(uCloud.w).mul(odd.mul(2).sub(1)).mul(h.add(0.5))).toVar();
    // One storm oval rides some bands; it twists the cloud round its eye.
    const cc = h.mul(40).add(uTime.mul(0.004).mul(uCloud.w));
    const v = vec2(atan(sin(lo.sub(cc)), cos(lo.sub(cc))), b.sub(id).sub(0.5).mul(3.1416).div(uCloud.y)).toVar();
    const e = select(h.greaterThan(0.45), length(v.div(vec2(0.34, float(0.6 * 3.1416).div(uCloud.y)))), float(9)).toVar();
    const sw = exp(e.mul(e).mul(-1.6)).mul(2.6);
    const v2 = vec2(cos(sw).mul(v.x).sub(sin(sw).mul(v.y)), sin(sw).mul(v.x).add(cos(sw).mul(v.y)));
    lo.addAssign(v2.x.sub(v.x));
    const wl = wl0.add(v2.y.sub(v.y).mul(0.64));
    const bq = vec3(cos(lo), wl.mul(1.4), sin(lo)).add(id.mul(3.7)).toVar();
    // Belts are thinner and hotter than zones.
    const base = select(odd.greaterThan(0.5), h.mul(0.4).add(0.6), h.mul(0.5).add(1.1));
    const w = vec3(N.fbm(bq.mul(3).add(1)), N.fbm(bq.mul(3).add(4)), 0).toVar();
    const lump = N.fbm(bq.mul(2.2).add(w.mul(1.8)));
    // Fine turbulence, a little longer along the band, in two sizes.
    const fine = N.fbm(vec3(bq.x.mul(8), bq.y.mul(11), bq.z.mul(8)).add(w.mul(2.2))).mul(0.7).add(N.fbm(bq.mul(26).add(w.mul(3))).mul(0.3));
    const tau = base.mul(lump.add(0.5)).mul(smoothstep(0.2, 0.8, fine).mul(1.2).add(0.4));
    // A storm's eye is clearer than its wall.
    return tau.mul(mix(float(1), smoothstep(0.3, 0.9, e).mul(0.8).add(0.65), exp(e.mul(e).mul(-0.8))));
  }).setLayout({ name: 'bandTau', type: 'float', inputs: [{ name: 'id', type: 'float' }, { name: 'lon', type: 'float' }, { name: 'wl', type: 'float' }, { name: 'b', type: 'float' }] });

  // The deck's optical depth at the unit point q, about 0 to 3.
  // Bands sit in latitude, so seen side-on they crowd toward the poles.
  const deckTau = Fn(([q]) => {
    const lat = asin(clamp(q.y, -1, 1)).div(1.5708).toVar();
    const lon = atan(q.z, q.x).toVar();
    // Slow weather bends the band edges in a frame that does not shear.
    const wl = lat.add(uCloud.z.mul(0.1).mul(N.fbm(q.mul(3).add(vec3(0, 0, uTime.mul(0.006)))).sub(0.5))).add(N.vn(vec3(lat.mul(2.6), 1, 3)).sub(0.5).mul(0.1)).toVar();
    const b = wl.mul(0.5).add(0.5).mul(uCloud.y).toVar();
    // Two neighbour bands blend across a soft shear zone at their edge.
    const i0 = floor(b.sub(0.5)).toVar(), s = smoothstep(0.3, 0.7, fract(b.sub(0.5))).toVar();
    const tau = float(0).toVar();
    Loop({ start: int(0), end: uTwo, type: 'int', condition: '<' }, ({ i }) => {
      const j = float(i);
      tau.addAssign(mix(float(1).sub(s), s, j).mul(bandTau(i0.add(j), lon, wl, b)));
    });
    // The shear zone churns: its cloud is a little thicker.
    tau.addAssign(float(1).sub(abs(s.mul(2).sub(1))).mul(0.35));
    // An L dwarf's mottle: soft blotches of rising and sinking gas, in two sizes.
    const mottle = N.fbm(q.mul(5).add(vec3(0, 0, uTime.mul(0.01)))).mul(0.6).add(N.fbm(q.mul(12).add(vec3(0, uTime.mul(0.017), 0))).mul(0.4)).toVar();
    tau.mulAssign(mottle.mul(1.1).add(0.45));
    // Large patches thin and thicken over hours, as on Luhman 16B's map.
    tau.mulAssign(N.fbm(q.mul(1.3).add(vec3(5, 0, uTime.mul(0.003)))).add(0.5));
    // The poles lose their bands to a chaos of small storms.
    const pole = smoothstep(0.62, 0.86, abs(lat));
    const chaos = N.fbm(q.mul(6).add(mottle.mul(2))).mul(1.4).add(0.6).mul(mottle.mul(0.9).add(0.55));
    return mix(tau, chaos, pole);
  }).setLayout({ name: 'deckTau', type: 'float', inputs: [{ name: 'q', type: 'vec3' }] });

  return {
    id: 'uCloud',
    frame(v) { uCloud.value.fromArray(v.band.clouds); },
    // Thin cloud lets the hot deep light through; thick cloud shows its dull top.
    tex(c) {
      const { U, q, n, mu } = c;
      uTime = U.uTime;
      const m = max(mu, 0.1).toVar();
      // Deeper along the view ray, the point under the eye slides toward the limb.
      const sink = U.uToSun.mul(n.mul(mu).sub(vec3(0, 0, 1))).toVar();
      const tt = float(0).toVar();
      Loop({ start: int(0), end: uTwo, type: 'int', condition: '<' }, ({ i }) => {
        const j = float(i);
        tt.addAssign(mix(0.35, 0.65, j).mul(deckTau(normalize(q.add(sink.mul(j).mul(min(float(0.04).div(m), 0.09)))))));
      });
      // The slant path grows as 1 / mu, so the limb dims by itself.
      const tr = exp(tt.negate().div(m));
      // A high haze glows at the limb, lit from below.
      const deck = mix(0.4, 1.8, tr).add(pow(float(1).sub(mu), 3).mul(0.9));
      c.tex.assign(mix(c.tex, deck, uCloud.x));
    },
  };
};
