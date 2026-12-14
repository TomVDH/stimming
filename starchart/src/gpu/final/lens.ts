// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The lens scenes round far stars (Tom, 2026-11-24): the light is traced, not drawn.
// K: ../../render.ts FINAL hash42, galaxy, deepField, pip, lensScene and einCross.

export type LensCtx = { N: { fbm }; uBow: unknown; uBowC: unknown; uSway: unknown; uDeepK: unknown; uTime: unknown };

export function makeLens(THREE, TSL, X: LensCtx) {
  const { Fn, If, Loop, atan, cos, dot, exp, float, floor, fract, fwidth, int, length, log, max, mix, normalize, pow, sin, smoothstep, sqrt, uniform, vec2, vec3, vec4 } = TSL;
  const { N, uBow, uBowC, uSway, uDeepK, uTime } = X;
  // The cluster's members: the count ends at a uniform, so D3D keeps the loop.
  const uMembers = uniform(48, 'int');

  // Hash without Sine, 2 in and 4 out (Dave Hoskins, MIT).
  const hash42 = (p) => {
    const q = fract(vec4(p.xyxy).mul(vec4(0.1031, 0.103, 0.0973, 0.1099))).toVar();
    q.addAssign(dot(q, q.wzxy.add(33.33)));
    return fract(q.xxyz.add(q.yzzw).mul(q.zywx));
  };
  // One galaxy: an exponential profile of scale s, axis ratio e, turned by a.
  const galaxy = Fn(([q, s, e, a]) => {
    const r = vec2(cos(a).mul(q.x).add(sin(a).mul(q.y)), sin(a).negate().mul(q.x).add(cos(a).mul(q.y)).div(e));
    return exp(length(r).negate().div(s));
  }).setLayout({ name: 'galaxy', type: 'float', inputs: [{ name: 'q', type: 'vec2' }, { name: 's', type: 'float' }, { name: 'e', type: 'float' }, { name: 'a', type: 'float' }] });

  // The deep field behind the lens, in the source plane, in R: hashed galaxies in three layers.
  // ctr.xy: the lens axis in the source plane; ctr.z 1 clears galaxies near it.
  const deepField = Fn(([b, k, ctr]) => {
    const col = vec3(0).toVar();
    const CELL = [0.011, 0.04, 0.15], ON = [0.2, 0.5, 0.8];
    for (let L = 0; L < 3; L++) {
      const cell = k.mul(CELL[L]);
      const g = floor(b.div(cell)).toVar();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const id = g.add(vec2(dx, dy));
        const h = hash42(id.add(L * 71.3)).toVar();
        If(h.w.greaterThanEqual(ON[L]), () => {
          const c = id.add(h.xy).mul(cell);
          const sz = cell.mul(L === 0 ? h.z.mul(0.04).add(0.03) : L === 1 ? h.z.mul(0.05).add(0.04) : h.z.mul(0.05).add(0.03));
          const I = galaxy(b.sub(c), sz, fract(h.z.mul(7)).mul(0.75).add(0.25), h.x.mul(6.283))
            .mul(mix(float(1), smoothstep(sz.mul(12), sz.mul(30), length(c.sub(ctr.xy))), ctr.z));
          // Far galaxies redden; nearer ones are blue spirals and pale ellipticals.
          const tint = mix(vec3(0.55, 0.68, 1), vec3(1, 0.42, 0.28), fract(h.y.mul(13)));
          col.addAssign(tint.mul(I).mul(L === 0 ? fract(h.w.mul(31)).mul(0.25).add(0.1) : fract(h.w.mul(31)).mul(0.4).add(0.15)));
        });
      }
    }
    return col;
  }).setLayout({ name: 'deepField', type: 'vec3', inputs: [{ name: 'b', type: 'vec2' }, { name: 'k', type: 'float' }, { name: 'ctr', type: 'vec3' }] });

  // A point of light: a hard core in a soft glow, no spikes (Tom, 2026-11-24).
  const pip = (d, pw, len) => {
    const r = length(d);
    return exp(r.mul(r).div(pw.mul(pw).mul(2)).negate()).add(exp(r.negate().div(pw.mul(2.5))).mul(0.5)).add(exp(r.negate().div(len)).mul(0.12));
  };

  // A strong lens round a far star: a singular isothermal sphere uBow.z radii off.
  // Each pixel looks back to the source plane: b = t - tE t/|t|.
  // sty picks the field: 0 Earendel, 1 Mothra, 2 UHZ1, 3 MoM-z14 (Tom, 2026-11-25).
  const lensScene = (q, Pv, sty: number) => {
    const D = uBow.z, tE = D.mul(sty > 2.5 ? 0 : sty > 1.5 ? 0.45 : 0.86).toVar();
    // The sway slides the layers by depth, so the arcs flow as the view sways.
    const ax = vec2(cos(uBow.y), sin(uBow.y));
    const sw = vec2(dot(uSway, ax), ax.x.mul(uSway.y).sub(ax.y.mul(uSway.x))).mul(D).mul(0.07).toVar();
    const lens = vec2(D, 0).add(sw.mul(0.5)).toVar();
    const t = q.sub(lens).toVar();
    const tl = max(length(t), 1e-3).toVar();
    const b = t.sub(tE.mul(t).div(tl)).add(sw.mul(0.35)).toVar();
    const pw = max(length(fwidth(q)), 1e-3).toVar();
    // A far star's host is a clumpy disc with blue knots; a far galaxy is small and compact.
    const gal = sty > 1.5;
    const bs = vec2(D.sub(tE).negate(), 0).add(sw.mul(0.35));
    const hq = b.sub(bs).sub(gal ? vec2(0) : vec2(0.004, 0.006).mul(D)).toVar();
    // Earendel's host lies long and thin across the lens axis: the Sunrise Arc.
    const host = sty < 0.5 ? galaxy(hq, D.mul(0.035), 0.25, 1.5708) : galaxy(hq, D.mul(sty > 2.5 ? 0.016 : gal ? 0.005 : 0.011), gal ? 0.6 : 0.7, 0.8);
    // Earendel's inner counter-image stays faint, so one long arc leads.
    const lead = sty < 0.5 ? mix(0.12, 1, smoothstep(tE.mul(0.95), tE.mul(1.05), tl)) : float(1);
    let knots = float(0);
    for (let k = 0; k < 7; k++) {
      const h = hash42(vec2(k, 3.7));
      knots = knots.add(galaxy(hq.sub(h.xy.sub(0.5).mul(gal ? 0.008 : 0.03).mul(D)), h.z.mul(0.002).add(0.0016).mul(D).mul(gal ? 0.5 : 1), 1, 0));
    }
    const col = uBowC.mul(host).mul(gal ? 2.2 : 0.9).add((gal ? uBowC : vec3(0.7, 0.8, 1)).mul(knots).mul(gal ? 0.5 : 0.6)).mul(lead).toVar();
    // Every galaxy behind the cluster is bent too: arcs and arclets ring it.
    const dk = vec2(13.7, -5.1).mul(uDeepK).mul(0.01);
    col.addAssign(deepField(b.add(dk), uDeepK, vec3(dk.add(sw.mul(0.35)), 1)));
    // The cluster in front, gold: one giant elliptical, two cores or three, in their own halo.
    const gold = vec3(1, 0.8, 0.52);
    if (sty < 2.5) {
      const c1 = sty > 1.5 ? vec2(-0.3, 0.25).mul(tE) : sty > 0.5 ? vec2(-0.28, 0.34).mul(tE) : vec2(0);
      const c2 = sty > 1.5 ? vec2(0.35, -0.2).mul(tE) : vec2(0.3, -0.36).mul(tE);
      const c3 = vec2(0.05, 0.6).mul(tE);
      const n = sty < 0.5 ? 1 : sty < 1.5 ? 2 : 3;
      col.addAssign(gold.mul(1.6).mul(galaxy(t.sub(c1), D.mul(0.016 / Math.sqrt(n)), 0.72, 0.4)));
      if (n > 1) col.addAssign(gold.mul(1.3).mul(galaxy(t.sub(c2), D.mul(0.013), 0.6, -0.7)));
      if (n > 2) col.addAssign(gold.mul(1.1).mul(galaxy(t.sub(c3), D.mul(0.011), 0.8, 1.2)));
      col.addAssign(gold.mul(0.16).mul(exp(tl.negate().div(max(tE, D.mul(0.3)).mul(0.35)))));
      // The members swarm round the cores; a merging cluster's swarm is long.
      const st = sty > 0.5 && sty < 1.5 ? vec2(1.5, 0.6) : vec2(1);
      const reach = max(tE, D.mul(0.7)).mul(2.6).toVar();
      Loop({ start: int(0), end: uMembers, type: 'int', condition: '<' }, ({ i }) => {
        const h = hash42(vec2(float(i).mul(1.37), 9.1)).toVar();
        const c = h.xy.sub(0.5).mul(reach).mul(sqrt(h.z)).mul(st);
        col.addAssign(gold.mul(galaxy(t.sub(c), h.w.mul(h.w).mul(0.008).add(0.0025).mul(D), h.z.mul(0.5).add(0.45), h.x.mul(6.283))).mul(h.w.mul(0.8).add(0.5)));
      });
      // Abell 2744's hot gas, as Chandra sees it: a soft violet glow in three lobes.
      if (sty > 1.5) col.addAssign(vec3(0.5, 0.36, 1).mul(0.32).mul(exp(length(t.sub(c1)).negate().div(D.mul(0.4))).add(exp(length(t.sub(c2)).negate().div(D.mul(0.35)))).add(exp(length(t.sub(c3)).negate().div(D.mul(0.3))).mul(0.7))));
    }
    // A few foreground stars of our own galaxy.
    for (let k = 0; k < 3; k++) {
      const h = hash42(vec2(k + 41, 2.3));
      const c = vec2(h.x.sub(0.2).mul(2.2).mul(D), h.y.sub(0.5).mul(1.6).mul(D));
      col.addAssign(vec3(0.85, 0.9, 1).mul(pip(q.sub(c).sub(sw), pw, h.z.mul(0.008).add(0.004).mul(D))).mul(0.5).mul(h.w));
    }
    if (gal) {
      // UHZ1 as Chandra shows it: a hazy neon purple oval round a light pink core.
      if (sty < 2.5) col.addAssign(uBowC.mul(1.1).mul(galaxy(hq, D.mul(0.02), 0.7, 0.5)).add(vec3(1, 0.75, 0.9).mul(pip(Pv, pw, D.mul(0.003))).mul(0.7)));
      // MoM-z14: a soft red glow round the smudge, so it reads as a galaxy.
      else col.addAssign(uBowC.mul(0.5).mul(exp(length(hq).negate().div(D.mul(0.05)))));
      return col;
    }
    // The star itself, twice: here, burning, and its fainter counter-image past the cluster.
    const sb = lens.negate().sub(tE.mul(normalize(lens.negate()))).add(sw.mul(0.35));
    const ci = lens.add(sb).sub(tE.mul(sb).div(max(length(sb), 1e-3)));
    col.addAssign(pip(Pv, pw, D.mul(0.012)).mul(1.4));
    col.addAssign(pip(q.sub(ci), pw, D.mul(0.007)).mul(0.45));
    return col;
  };

  // The Einstein Cross: a quasar lensed four times by a near face-on spiral.
  const einCross = (p) => {
    const D = uBow.z, tE = D.mul(0.12).toVar();
    const pw = max(length(fwidth(p)), 1e-3).toVar();
    const sw = uSway.mul(D).mul(0.05);
    const t = p.sub(sw.mul(0.5)).toVar();
    const tl = max(length(t), 1e-3).toVar();
    // The deep field behind, bent round the lens.
    const col = deepField(t.sub(tE.mul(t).div(tl)).add(sw.mul(0.35)).add(vec2(7.1, 3.3).mul(uDeepK).mul(0.01)), uDeepK, vec3(0)).mul(0.8).toVar();
    // The quasar's host galaxy, drawn out into a faint ring through the four images.
    col.addAssign(vec3(0.75, 0.6, 1).mul(0.1).mul(exp(pow(tl.sub(tE).div(tE.mul(0.1)), 2).negate())));
    // The lens galaxy: a gold bulge, a short bar, blue arms with dust.
    const r = tl.div(D).toVar(), a = atan(t.y, t.x);
    col.addAssign(vec3(1, 0.82, 0.58).mul(galaxy(t, D.mul(0.06), 0.85, 0.6).mul(1.5).add(galaxy(t, D.mul(0.1), 0.3, 0.6).mul(0.5))));
    const arms = pow(cos(a.mul(2).sub(log(r.add(0.03)).mul(7))).mul(0.5).add(0.5), 4).toVar();
    const dust = N.fbm(vec3(t.div(D).mul(18), 1)).toVar();
    col.addAssign(vec3(0.65, 0.78, 1).mul(0.4).mul(exp(r.negate().div(0.22))).mul(arms).mul(smoothstep(0.12, 0.25, r)).mul(dust.add(0.4)));
    col.mulAssign(float(1).sub(arms.mul(0.35).mul(smoothstep(0.08, 0.2, r)).mul(smoothstep(0.55, 0.3, dust))));
    // The four images on a cross, each flickering slowly as lens stars pass in front.
    const LIGHT = [1, 0.55, 0.75, 0.32];
    for (let k = 0; k < 4; k++) {
      const ang = 0.45 + 1.5708 * k;
      const c = vec2(Math.cos(ang), Math.sin(ang)).mul(tE).mul(k % 2 ? 0.88 : 1.05);
      const b = sin(uTime.mul(0.05 + 0.02 * k).add(k * 2)).mul(0.2).add(0.8).mul(LIGHT[k]);
      col.addAssign(vec3(0.55, 0.72, 1).mul(pip(t.sub(c), pw, D.mul(0.012))).mul(b).mul(0.9));
      col.addAssign(vec3(0.45, 0.62, 1).mul(exp(length(t.sub(c)).negate().div(D.mul(0.012)))).mul(b).mul(b).mul(0.45));
    }
    return col;
  };

  return {
    /** The scene for bow style sty, at view point P; q is P in the lens frame, both in R. */
    scene(q, Pv, sty: number) { return sty > 3.5 ? einCross(Pv) : lensScene(q, Pv, sty); },
  };
}
