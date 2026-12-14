// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The final pass's small bodies: scale rock, far companions, the blue dot, the probe.
// K: ../../render.ts FINAL body, compStar, blueDot and probe.
// The ship (the Sun's egg) is not here yet.
import type { RenderFrame } from '../../render.ts';

/** g: the grade on vec3(hot, cool, pearl); N: the TSL star noise. */
export type FinalCtx = { grade(s: unknown): unknown; N: { vn; fbm }; uC: unknown; uTime: unknown };

export function makeBodies(THREE, TSL, X: FinalCtx) {
  const { Fn, If, abs, clamp, cos, dot, exp, float, length, max, min, mix, normalize, pow, sin, smoothstep, sqrt, step, screenSize, uniform, vec2, vec3 } = TSL;
  const v4 = () => uniform(new THREE.Vector4());
  const uBodyA = v4(), uBodyB = v4(), uComp = v4(), uComp2 = v4(), uDot = v4(), uProbe = v4(), uProbe2 = v4(), uShip = v4(), uShip2 = v4();
  const uCompR = uniform(new THREE.Vector2()), uDpr = uniform(1);
  const { grade, N, uC, uTime } = X;
  const g2 = (a, b) => grade(vec3(a, b, 0));

  // One scale body: bare rock, lit from the star behind it.
  const body = (c, fc, b) => {
    const res = c.toVar();
    If(b.w.greaterThan(0), () => {
    const e = fc.sub(b.xy);
    const r = max(b.z, 0.7);
    const d = length(e).div(r);
    const disc = smoothstep(1, float(1).sub(float(1.5).div(r)), d);
    // The star stands behind the body: a crescent of light on its near side.
    const to = normalize(uC.mul(screenSize).sub(b.xy).add(1e-4));
    const L = normalize(vec3(to.mul(0.95), -0.28));
    const n = vec3(e.div(r), sqrt(max(float(1).sub(d.mul(d)), 0)));
    const lam = max(dot(n, L), 0);
    // Mercury: grey rock, pitted.
    const alb = vec3(0.17).mul(N.fbm(vec3(e.div(r).mul(9), 0)).mul(0.5).add(0.75));
    const light = g2(2.5, 0).mul(1.3);
    // Bare rock has only its sunlit edge.
    const rim = exp(pow(d.sub(0.98).div(0.025), 2).negate()).mul(pow(dot(normalize(e.add(1e-4)), to).mul(0.5).add(0.5), 3));
    res.assign(res.mul(float(1).sub(disc.mul(b.w))).add(light.mul(alb).mul(lam).mul(disc).add(light.mul(0.48).mul(rim)).mul(b.w)));
    });
    return res;
  };

  // A far companion: a point, or a blue supergiant's disc feeding the hole.
  const compStar = (c, fc, s, rad) => {
    const res = c.toVar();
    If(s.z.greaterThan(0), () => {
      If(rad.greaterThan(1.5), () => {
        // A white-hot face, dark to the limb, in a soft glow.
        const d = length(fc.sub(s.xy)).div(rad);
        const disc = smoothstep(1, float(1).sub(float(1.5).div(rad)), d);
        const limb = pow(max(float(1).sub(d.mul(d)), 0), 0.25);
        const bc = vec3(0.74, 0.85, 1);
        const glow = exp(max(d.sub(1), 0).mul(-5)).mul(disc.oneMinus()).mul(0.35);
        // Its wind falls on the hole in a focused stream (Gies and Bolton 1986).
        const ab = uC.mul(screenSize).sub(s.xy);
        const L = length(ab);
        const ax = ab.div(max(L, 1e-3)), nx = vec2(ax.y.negate(), ax.x);
        const e = fc.sub(s.xy);
        const t = dot(e, ax).div(max(L, 1e-3));
        const pe = dot(e, nx).sub(L.mul(0.22).mul(sin(clamp(t, 0, 1).mul(3.14159))));
        const w = mix(rad.mul(0.55), max(uDpr.mul(2), L.mul(0.012)), smoothstep(0, 1, t));
        const clump = N.vn(vec3(t.mul(14).sub(uTime.mul(0.4)), pe.div(w).mul(1.5), 2)).mul(0.9).add(0.55);
        const flow = exp(pe.mul(pe).div(w.mul(w)).negate()).mul(smoothstep(0, 0.25, t)).mul(smoothstep(1.02, 0.94, t)).mul(clump);
        const sc = mix(bc.mul(0.8), vec3(0.92, 0.95, 1), smoothstep(0.5, 1, t)).mul(t.mul(t).mul(0.5).add(0.18));
        // Zoomed in on the hole, the stream's end outgrows the frame.
        const near = smoothstep(screenSize.y.mul(3), screenSize.y.mul(1.2), L);
        res.addAssign(sc.mul(flow).mul(near).mul(s.z).mul(max(res.oneMinus(), 0)));
        res.assign(mix(res, bc.mul(limb.mul(0.6).add(0.6)), disc.mul(s.z)).add(bc.mul(glow).mul(s.z).mul(max(res.oneMinus(), 0))));
      }).Else(() => {
        const q = fc.sub(s.xy).div(max(1, uDpr));
        const d2 = dot(q, q);
        res.addAssign(g2(s.w, 0.1).mul(exp(d2.div(-1.2)).mul(1.4).add(exp(d2.div(-30)).mul(0.18))).mul(s.z).mul(max(res.oneMinus(), 0)));
      });
    });
    return res;
  };

  // The pale blue dot: a soft slanted band of scattered light, and one pale blue pixel.
  const blueDot = (c, fc) => {
    const res = c.toVar();
    If(uDot.z.greaterThan(0), () => {
      const A = -0.36;
      const d = vec2(Math.cos(A), Math.sin(A)), n = vec2(-Math.sin(A), Math.cos(A));
      const e = fc.sub(uDot.xy).div(screenSize.y);
      const across = dot(e, n), along = dot(e, d);
      const band = exp(pow(across.div(0.045), 2).negate()).mul(N.vn(vec3(along.mul(9), across.mul(40), 3)).mul(0.25).add(0.75)).mul(smoothstep(1.1, 0.2, abs(along.add(0.1))));
      res.addAssign(g2(0.9, 0.1).mul(band).mul(0.11).mul(uDot.z).mul(max(res.oneMinus(), 0)));
      // One CSS pixel, pale blue, with a breath of glow.
      const q = fc.sub(uDot.xy).div(max(1, uDpr));
      const px = step(abs(q.x), 0.5).mul(step(abs(q.y), 0.5));
      const glow = exp(dot(q, q).div(-4)).mul(0.7);
      res.addAssign(vec3(0.55, 0.72, 1).mul(px.mul(1.6).add(glow)).mul(uDot.w));
    });
    return res;
  };

  // The probe: a dark speck against the ring's light; its beacon reddens with g.
  const probe = (c, fc) => {
    const res = c.toVar();
    If(uProbe.w.greaterThan(0), () => {
      const q = fc.sub(uProbe.xy).div(uProbe.z);
      const bd = smoothstep(1.2, 0.8, length(q.mul(vec2(1, 1.6))));
      res.mulAssign(float(1).sub(bd.mul(0.85).mul(uProbe.w)));
      const g = uProbe2.x;
      const lamp = mix(vec3(1, 0.12, 0.04), vec3(0.75, 0.9, 1), smoothstep(0.25, 0.9, g));
      const glow = exp(dot(q, q).div(-0.6)).add(exp(dot(q, q).div(-6)).mul(0.25));
      res.addAssign(lamp.mul(glow).mul(g.mul(0.7).add(0.3)).mul(uProbe2.y.mul(1.6).add(0.35)).mul(uProbe.w));
    });
    return res;
  };

  const sdBox = (p, b) => { const d = abs(p).sub(b); return length(max(d, 0)).add(min(max(d.x, d.y), 0)); };
  const sdSeg = (p, a, b) => { const pa = p.sub(a), ba = b.sub(a); return length(pa.sub(ba.mul(clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1)))); };
  // A ship in transit, black on the disk: a slanted sunshield, a spine, modules, a payload.
  // The shield's rim catches the light; a glint flashes as it turns.
  const ship = (c, fc) => {
    const res = c.toVar();
    If(uShip.w.greaterThan(0), () => {
      const s = uShip.z;
      const e = fc.sub(uShip.xy).div(s).toVar();
      const ca = cos(uShip2.x), sa = sin(uShip2.x);
      const p = vec2(ca.mul(e.x).add(sa.mul(e.y)), sa.negate().mul(e.x).add(ca.mul(e.y))).toVar();
      // The shield is a disc seen at a slant: an ellipse across the heading.
      const tl = uShip2.y;
      const dS = length(p.div(vec2(tl, 1))).sub(1).mul(tl).toVar();
      // The spine trails the shield; two modules ride it; the payload ends it.
      const dP = min(min(min(sdSeg(p, vec2(0), vec2(3.4, 0)).sub(0.045), sdBox(p.sub(vec2(1.1, 0)), vec2(0.12, 0.18))),
        sdBox(p.sub(vec2(1.8, 0)), vec2(0.08, 0.3))), sdBox(p.sub(vec2(3.05, 0)), vec2(0.42, 0.34)).sub(0.03));
      const aa = float(1).div(s);
      const cov = smoothstep(aa, aa.negate(), min(dS, dP));
      const gold = g2(2.5, 0).mul(vec3(1.25, 1, 0.6));
      const rim = exp(pow(dS.div(float(1.6).div(s).add(0.015)), 2).negate()).mul(uShip2.z.mul(6).add(0.35));
      // The glint throws a short cross of light off the rim.
      const star4 = uShip2.z.mul(exp(abs(e.y).mul(-40)).mul(exp(abs(e.x).mul(-1.5))).add(exp(abs(e.x).mul(-40)).mul(exp(abs(e.y).mul(-1.5)))));
      res.assign(res.mul(float(1).sub(cov.mul(uShip.w))).add(gold.mul(rim.mul(0.5).add(star4.mul(1.5))).mul(uShip.w)));
    });
    return res;
  };

  return {
    /** The bodies over the graded colour c at pixel fc, as FINAL does after the flare. */
    apply(c, fc) {
      let o = body(c, fc, uBodyA);
      o = body(o, fc, uBodyB);
      o = ship(o, fc);
      o = blueDot(o, fc);
      o = compStar(o, fc, uComp, uCompR.x);
      o = compStar(o, fc, uComp2, uCompR.y);
      return probe(o, fc);
    },
    frame(v: RenderFrame) {
      // Kind 0, bare rock, is the only kind: uBodyK is not read.
      uBodyA.value.fromArray(v.bodyA);
      uBodyB.value.fromArray(v.bodyB);
      uComp.value.fromArray(v.comp ?? [0, 0, 0, 0]);
      uComp2.value.fromArray(v.comp2 ?? [0, 0, 0, 0]);
      uCompR.value.fromArray(v.compR ?? [0, 0]);
      if (v.ship) { uShip.value.fromArray(v.ship); uShip2.value.fromArray(v.ship2!); } else uShip.value.set(0, 0, 0, 0);
      if (v.dot) uDot.value.fromArray(v.dot); else uDot.value.set(0, 0, 0, 0);
      if (v.probe) { uProbe.value.fromArray(v.probe); uProbe2.value.fromArray(v.probe2!); } else uProbe.value.set(0, 0, 0, 0);
      uDpr.value = v.dpr;
    },
  };
}
