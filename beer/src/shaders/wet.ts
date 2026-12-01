// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The wet pane: beads, running drops and fog, as in shared/glassrain.js and shared/wetglass.js.
// A local TSL port; the shared GLSL stays as it is (docs/plans/beer-ts.md).
// The builders run inside one Fn: they add to the caller's variables.
import { Fn, If, vec2, vec3, vec4, float, floor, fract, dot, mix, sqrt, max, min, abs, sin, pow, mod, normalize, smoothstep, clamp, select } from 'three/tsl';

export const grH = Fn(([p0]) => {
  const p = fract(p0.mul(vec2(123.34, 456.21))).toVar();
  p.addAssign(dot(p, p.add(45.32)));
  return fract(p.x.mul(p.y));
});
const grH2 = (p) => vec2(grH(p), grH(p.add(17.17)));
export const grN = Fn(([p]) => {
  const i = floor(p), f = fract(p), u = f.mul(f).mul(vec2(3).sub(f.mul(2)));
  return mix(mix(grH(i), grH(i.add(vec2(1, 0))), u.x), mix(grH(i.add(vec2(0, 1))), grH(i.add(vec2(1, 1))), u.x), u.y);
});
const grFbm = Fn(([p0]) => {
  const p = vec2(p0).toVar(), s = float(0).toVar(), a = float(0.5).toVar();
  for (let i = 0; i < 4; i++) { s.addAssign(a.mul(grN(p))); p.assign(p.mul(2.03).add(17.1)); a.mulAssign(0.5); }
  return s;
});

// Still beads: one per cell, by chance. xy is the spot inside the drop, z its radius, w its weight.
const grBead = Fn(([p, sc, dens, seed]) => {
  const g = p.mul(sc), i = floor(g), f = fract(g);
  const o = grH2(i.add(seed.mul(3))).mul(0.5).add(0.25);
  const r = grH(i.add(seed).add(5)).mul(0.14).add(0.06);
  const dv = f.sub(o).div(r);
  const ok = grH(i.add(seed)).lessThanEqual(dens).and(dot(dv, dv).lessThanEqual(1));
  return select(ok, vec4(dv, r.div(sc), 1), vec4(0));
});

// The running total of one pane: view offset, dark rim, glint, cover and clear track.
type Acc = { off; rim; spec; cover; clear };
const newAcc = (): Acc => ({ off: vec2(0).toVar(), rim: float(0).toVar(), spec: float(0).toVar(), cover: float(0).toVar(), clear: float(0).toVar() });

// A drop acts as a lens: it flips the view behind it, and its edge reads dark.
function grLens(b, k0, L, a: Acc) {
  If(b.w.greaterThan(0), () => {
    const k = k0.mul(b.w);
    const dd = dot(b.xy, b.xy), h = sqrt(max(float(1).sub(dd), 0));
    a.off.subAssign(b.xy.div(max(h, 0.2)).mul(b.z).mul(4).mul(k));
    a.rim.assign(max(a.rim, k.mul(smoothstep(0.45, 0.98, dd))));
    a.cover.assign(max(a.cover, k.mul(float(1).sub(dd))));
    const N = normalize(vec3(b.xy, h.mul(1.4)));
    a.spec.assign(max(a.spec, k.mul(pow(max(dot(N, L), 0), 60))));
  });
}

// Running drops: lanes along m, small fast heads with thin trails.
// stick 1 makes each drop hold, then slip, as surface tension does.
function grRun(p, m, flow, Wc, keep, seed, tl0, stick) {
  const b = vec4(0).toVar(), trail = float(0).toVar();
  const ax = vec2(m.y.negate(), m.x);
  const u = dot(p, ax), v = dot(p, m);
  const col = floor(u.div(Wc));
  const h = grH(vec2(col, seed));
  If(h.lessThanEqual(keep), () => {
    // Gusts make each run wander across its lane.
    const fu = fract(u.div(Wc)).sub(0.5).mul(Wc).add(sin(v.mul(60).add(h.mul(40))).mul(0.0015)).add(h.sub(0.5).mul(Wc).mul(0.4));
    const sp = grH(vec2(col, float(seed).add(7))).mul(0.8).add(0.6);
    const ph = flow.mul(sp).add(h.mul(17));
    // Stick-slip: a pinned drop waits most of each cycle, then lets go and slides.
    const slip = floor(ph).add(smoothstep(0.55, 1, fract(ph)));
    const head = mod(mix(ph, slip, stick), 1.6).sub(0.8);
    const dv = v.sub(head);
    const hr = h.mul(0.0016).add(0.0016);
    const q = vec2(fu.div(hr), dv.div(hr.mul(1.6)));
    If(dot(q, q).lessThan(1), () => {
      b.assign(vec4(ax.mul(q.x).add(m.mul(q.y)), hr.mul(1.2), 1));
    }).Else(() => {
      const tl = h.mul(0.12).add(0.1).mul(tl0);
      If(dv.lessThan(0).and(dv.greaterThan(tl.mul(-2))), () => {
        trail.assign(smoothstep(float(1), 0.5, abs(fu).div(hr)).mul(float(1).add(dv.div(tl.mul(2)))));
      });
      // Behind the head, a thin thread breaks into small beads.
      If(dv.lessThan(0).and(dv.greaterThan(tl.negate())), () => {
        const age = dv.negate().div(tl);
        const cell = v.mul(260).add(h.mul(9));
        const tb = vec2(fu.div(0.0008), fract(cell).sub(0.5).mul(2.4));
        const tw = float(1).sub(age.mul(0.6)).mul(0.0008);
        If(grH(vec2(col, floor(cell))).greaterThan(0.55).and(dot(tb, tb).lessThan(1)), () => {
          b.assign(vec4(ax.mul(tb.x).add(m.mul(tb.y)), 0.0008, 0.7));
        }).ElseIf(abs(fu).lessThan(tw), () => {
          b.assign(vec4(ax.mul(fu.div(tw)), tw, float(1).sub(age).mul(0.8)));
        });
      });
    });
  });
  return { b, trail };
}

// Pane fog: a mottled base, a cold rim near the frame, and patches that grow with time.
const grFog = (p, base, edge, grow) => {
  const fog = base.mul(grFbm(p.mul(6)).mul(0.35).add(0.8)).add(smoothstep(-0.07, 0, edge).mul(grN(p.mul(30)).mul(0.6).add(0.6)).mul(0.22)).toVar();
  If(grow.greaterThan(0.001), () => {
    const field = grFbm(p.mul(3.2).add(11)).mul(0.75).add(grFbm(p.mul(9).add(3)).mul(0.25)).add(smoothstep(-0.16, 0, edge).mul(0.42));
    const thr = mix(1.3, 0.6, grow).add(grN(p.mul(46)).sub(0.5).mul(0.06));
    fog.addAssign(smoothstep(thr, thr.add(0.16), field).mul(grN(p.mul(18)).mul(0.3).add(0.85)).mul(0.8));
  });
  return fog;
};

// The pane: offset (xy), rim, glint; cover, fog. Inside a Fn only.
// p is a point on the pane in metres; m and flow come from wetGlassMotion(); speed is 0 here.
export function wgPane(p, zoom, m, flow, wet, beads, fog, patches, edge) {
  const a = newAcc();
  // The shared drops are sized for a pane 0.44 m away; this one is 1 m.
  const L = vec3(0.28, 0.5, 0.82);
  const pr = p.div(zoom).mul(0.45);
  If(wet.greaterThan(0.001), () => {
    // Beads: three sizes; still air strips none of them.
    grLens(grBead(pr.add(0.37), float(60), wet.mul(0.22).mul(beads), float(2)), wet, L, a);
    grLens(grBead(pr.add(0.71), float(160), wet.mul(0.26).mul(beads), float(3)), wet, L, a);
    grLens(grBead(pr.add(0.13), float(380), wet.mul(0.35).mul(beads), float(6)), wet, L, a);
    // Runs: two lane sets; still air makes each drop hold and slip.
    const r1 = grRun(pr, m, flow, 0.01, wet.mul(0.8), 4, float(1), float(1));
    grLens(r1.b, wet, L, a);
    const r2 = grRun(pr.mul(1.3).add(0.2), m, flow, 0.01, wet.mul(0.7), 5, float(1), float(1));
    grLens(r2.b, wet, L, a);
    a.clear.assign(max(a.clear, max(r1.trail, r2.trail).mul(wet)));
  });
  a.off.mulAssign(zoom.div(0.45));
  // Runs wipe the fog; a drop clears most of it.
  const f = clamp(grFog(p, fog, edge, patches).mul(float(1).sub(a.clear.mul(0.95))).mul(float(1).sub(a.cover.mul(0.8))), 0, 1);
  return { off: a.off, rim: a.rim, spec: a.spec, cover: a.cover, fog: f };
}
