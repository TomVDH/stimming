// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A partner star. VFTS 352: twin O stars in contact, one envelope with a neck.
// Mothra: a small blue supergiant apart from the gold one, in the cool channel.
// K: ../../render.ts SKY, uPair and uPair2.
import type { SkyFeatureMaker } from './feature.ts';

export const pair: SkyFeatureMaker = (THREE, TSL, N) => {
  const { If, abs, clamp, dot, float, length, max, mix, normalize, pow, select, smoothstep, sqrt, uniform, vec2, vec3 } = TSL;
  // uPair: the partner's centre in R, its z sign the near side, on.
  // uPair2: its radius over R, a contact neck, the cool channel, the true separation in R.
  const uPair = uniform(new THREE.Vector4()), uPair2 = uniform(new THREE.Vector4());
  // The tides' axis and stretch, kept from the pre hook for the front.
  let tAx = null, tide = null;
  return {
    id: 'uPair',
    frame(v) { uPair.value.fromArray(v.pair); uPair2.value.fromArray(v.pair2); },
    // A contact pair: the tides stretch both stars along the line between them.
    pre(c) {
      tAx = normalize(uPair.xy.add(1e-4)).toVar();
      tide = select(uPair2.y.greaterThan(0), clamp(length(uPair.xy).div(max(uPair2.w, 1e-3)), 0, 1).mul(0.16), float(0)).toVar();
      c.P.subAssign(tAx.mul(dot(c.P, tAx)).mul(tide).div(tide.add(1)));
    },
    front(c) {
      const { U, R, P, r, hot, cool, tb } = c;
      // The twin's centre in the stretched plane, so it stays where it stands.
      const c2 = uPair.xy.mul(R).toVar();
      c2.subAssign(tAx.mul(dot(c2, tAx)).mul(tide).div(tide.add(1)));
      const r2 = length(P.sub(c2)).toVar();
      const Rt = uPair2.x.mul(R).toVar();
      // The blend reaches across the gap, so a narrow waist forms.
      const k = 1.1 * R;
      const hm = clamp(r2.sub(r).div(k).mul(0.5).add(0.5), 0, 1).toVar();
      const du = mix(r2.sub(Rt), r.sub(R), hm).sub(hm.mul(float(1).sub(hm)).mul(k));
      const mu2 = sqrt(max(float(1).sub(r2.mul(r2).div(Rt.mul(Rt))), 0)).toVar();
      const n2 = normalize(vec3(P.sub(c2).div(Rt), max(mu2, 0.02)));
      const q2 = U.uToSun.mul(n2).add(vec3(3.7, 1.3, 5.1)).toVar();
      If(uPair2.y.greaterThan(0), () => {
        // A contact pair shares one envelope: the limb darkens to its outline only.
        If(du.lessThan(0), () => {
          const x = clamp(du.negate().div(R), 0, 1);
          const limbE = pow(max(sqrt(max(x.mul(2).sub(x.mul(x)), 0)), 0.02), U.uTex.w).toVar();
          // Gravity darkens the waist, where the two stars meet.
          const waist = float(1).sub(float(1).sub(abs(hm.mul(2).sub(1))).mul(0.15)).toVar();
          const g2 = smoothstep(-0.05, 0.9, N.cells(q2.mul(U.uTex.x).add(vec3(0, 0, tb.mul(7.5)))));
          const t2 = N.fbm(q2.mul(U.uTex.y).add(vec3(0, 0, tb.mul(1.2))));
          const L2 = U.uDisk.x.mul(float(1).add(U.uDisk.y.mul(g2.sub(0.6).mul(0.35).add(t2.sub(0.5).mul(1.6))))).mul(limbE).mul(waist).toVar();
          If(r.lessThan(R), () => {
            // The primary's face takes the envelope's limb in place of its own.
            const muP = sqrt(max(float(1).sub(r.mul(r).div(R * R)), 0));
            const hotP = hot.mul(limbE).div(pow(max(muP, 0.02), U.uTex.w)).mul(waist);
            // A twin in front covers it, its edge feathered so no seam shows.
            const wT = select(uPair.z.greaterThan(0), smoothstep(Rt.add(0.12 * R), Rt.sub(0.12 * R), r2), float(0));
            hot.assign(mix(hotP, L2, wT));
          }).Else(() => { hot.assign(L2); cool.mulAssign(0.2); });
        });
      }).ElseIf(r2.lessThan(Rt).and(uPair.z.greaterThan(0).or(r.greaterThanEqual(R))), () => {
        // A partner apart: the primary hides it behind; in front it covers the primary.
        const tex2 = float(1).add(U.uDisk.y.mul(0.6).mul(N.fbm(vec3(P.sub(c2).div(Rt).mul(6), tb.mul(3))).sub(0.5)));
        const L2 = U.uDisk.x.mul(tex2).mul(pow(max(mu2, 0.02), U.uTex.w)).toVar();
        If(uPair2.z.greaterThan(0), () => { cool.assign(L2.mul(1.3)); hot.assign(0); }).Else(() => { hot.assign(L2); cool.mulAssign(0.2); });
      });
    },
  };
};
