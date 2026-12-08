// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Threshold 15, cycles of aeons: an older, faded universe lies behind ours.
// K: Penrose's conformal cyclic cosmology (2010). One aeon's far future is the next one's big bang.
// Our ball swells, as size has no meaning at the crossover; older aeons wrap it like shells.
// Each shell is an aeon's first light; further out is further back in time.
// The last black holes of the aeon before evaporate; each prints a warm spot on our first light.
// K: Hawking points (An, Meissner, Nurowski, Penrose, 2020).
// Merging black holes send out gravitational waves; each burst prints a ring of quiet.
// K: concentric low-variance circles (Gurzadyan and Penrose, 2010).
import { Fn, Loop, If, float, vec2, vec3, vec4, uniform, uniformArray, uv, varying, instancedBufferAttribute, texture3D, positionWorld, cameraPosition, max, min, clamp, sqrt, cos, sin, acos, dot, cross, exp, abs, fract, floor, length, normalize, mix, step, pow } from 'three/tsl';
import {
  AdditiveBlending, BackSide, CustomBlending, Group, InstancedBufferAttribute, Matrix3, Matrix4, Mesh, MeshBasicNodeMaterial,
  OneFactor, OneMinusSrcAlphaFactor, Quaternion, SphereGeometry, Sprite, SpriteNodeMaterial, Vector3, Vector4,
} from 'three/webgpu';
import type { Ctx, Threshold } from '../beyond.ts';

// Each older aeon's first light, in radii of the one inside it.
// The far stop pulls the eye back by the same factor, so each step back looks alike.
const G = 2.9;
// Spheres: ours and five older ones.
const NSPH = 6;
// Our ball's radius once it has swelled, in hall radii.
const RB = 0.7;
// Each older aeon turns by the golden angle, so no two look the same.
const GOLD = 2.39996;
const AX = new Vector3(0.35, 0.8, 0.5).normalize();
// Each older aeon gives this part of the light of the one inside it.
const FA = 0.55;
// Our first light lets this much through; an older one lets more through.
const T0 = 0.08, TF = 0.88, TB = 0.85;
// Black holes evaporate on a CYC_S s cycle; the flash comes at FL.
const CYC_S = 44, FL = 0.45;
// Ring sets print on a CYC_R s cycle: NBUR bursts, SP apart.
// A burst's wave takes LEAD to reach the sphere and PR to print its ring.
const CYC_R = 60, NBUR = 5, V0 = 0.04, SP = 0.075, LEAD = 0.025, PR = 0.05;
// The rig turns about the view's up axis, in radians a second.
const SPIN = 0.01;
// Faded galaxies in each older aeon.
const NGAL = 260;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z);
const AXc = v3(AX);
// Rodrigues: a turn by ang about AX; three's applyAxisAngle turns the same way.
const rotAx = (v, ang) => {
  const c = cos(ang), s = sin(ang);
  return v.mul(c).add(cross(AXc, v).mul(s)).add(AXc.mul(dot(AXc, v).mul(float(1).sub(c))));
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const unitRand = (r: () => number) => {
  const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z);
  return new Vector3(q * Math.cos(a), q * Math.sin(a), z);
};

// The burst sources: black hole pairs out in the aeon before, in its frame.
// d: the way out; a: the height over the sphere; th, dth: the first ring and the step; ax: the pair's axis.
const SRC = [
  { d: [0.45, 0.35, 0.82], a: 0.32, th: 0.10, dth: 0.075, ph: 0.0, ax: [0.2, 1, 0.1] },
  { d: [-0.62, -0.28, 0.73], a: 0.45, th: 0.08, dth: 0.065, ph: 0.37, ax: [1, 0.3, 0.2] },
  { d: [-0.25, 0.88, -0.4], a: 0.55, th: 0.12, dth: 0.085, ph: 0.68, ax: [0.1, 0.2, 1] },
].map(s => ({ ...s, d: new Vector3(...s.d).normalize(), ax: new Vector3(...s.ax).normalize() }));
// The last black holes: just over the sphere, as they evaporate at the end of their aeon.
const BH = (() => {
  const r = rng(31), out: { d: Vector3; h: number; ph: number; sig: number }[] = [];
  for (let k = 0; k < 12; k++) {
    const d = unitRand(r);
    // Half sit on the near side, so their spots show at the start.
    if (k % 2 === 0) d.z = Math.abs(d.z);
    out.push({ d, h: 0.05 + 0.13 * r(), ph: r(), sig: 0.045 + 0.03 * r() });
  }
  return out;
})();

// The first light's colours: cold, even, warm.
const COLD = vec3(0.1, 0.25, 0.95), PALE = vec3(1.0, 0.92, 0.78), HOT = vec3(1.0, 0.38, 0.08);
const WARM = vec3(1.0, 0.62, 0.32), SPOT = vec3(1.0, 0.55, 0.25), WHITE = vec3(1.0, 0.93, 0.82);
// Older light fades toward this.
const SEPIA = vec3(1.25, 0.95, 0.68);

export function createAeons({ R, S, basis, noise }: Ctx): Threshold {
  const { rt, u, d } = basis;
  // t0: the clock at the pick. rb: our ball's radius now, in Mpc.
  // camL: the eye in the rig's frame, in ball radii. toRig: the world's ways into the rig's.
  const U = {
    fade: uniform(0), t: uniform(0), px: uniform(0.001), t0: uniform(0),
    camL: uniform(new Vector3()), toRig: uniform(new Matrix3()),
    // Loop counts as uniforms: the shader compiler cannot unroll them.
    nSurf: uniform(2 * NSPH, 'int'), nAeon: uniform(NSPH, 'int'), nSrc: uniform(SRC.length, 'int'),
    nBur: uniform(NBUR, 'int'), nBH: uniform(BH.length, 'int'),
  };
  // The sources and black holes as arrays, read inside the loops.
  // A: the way out and the height. B: the pair's axis and the phase. C: the first ring and the step.
  const SA = uniformArray(SRC.map(r => new Vector4(r.d.x, r.d.y, r.d.z, r.a)), 'vec4');
  const SB = uniformArray(SRC.map(r => new Vector4(r.ax.x, r.ax.y, r.ax.z, r.ph)), 'vec4');
  const SC = uniformArray(SRC.map(r => new Vector4(r.th, r.dth, 0, 0)), 'vec4');
  // The way out and the phase; the spot's size.
  const HA4 = uniformArray(BH.map(b => new Vector4(b.d.x, b.d.y, b.d.z, b.ph)), 'vec4');
  const HS4 = uniformArray(BH.map(b => new Vector4(b.sig, 0, 0, 0)), 'vec4');
  const tt = U.t.sub(U.t0);
  // A sphere shows as the zoom comes on: ours first, then each older one.
  const showK = (k) => mix(sstep(0.05, 0.3, U.fade), sstep(k.mul(0.1).add(0.1), k.mul(0.1).add(0.4), U.fade), step(0.5, k));
  // Older light dims and turns sepia.
  const age = (c, k) => mix(c, SEPIA.mul(dot(c, vec3(0.3, 0.55, 0.15))), float(1).sub(pow(float(0.55), k)));

  // The face of sphere k at its normal n; s: the ray's length there, for the pixel's size.
  const face = (n, k, s) => {
    // Sphere k carries the prints of aeon k + 1, in that aeon's frame.
    const nb = rotAx(n, k.mul(-GOLD)), off = vec3(k.mul(0.31), k.mul(0.17), k.mul(0.23));
    const pxA = U.px.mul(s).div(pow(float(G), k));
    const w = max(float(0.011), pxA.mul(1.5)), fineK = sstep(0.02, 0.006, pxA);
    // The rings: each burst's wave touches the sphere and spreads to its ring, then holds.
    const ring = float(0).toVar(), low = float(0).toVar();
    // Named loops: an inner loop must not hide the outer one's index.
    Loop({ start: 0, end: U.nSrc, type: 'int', name: 'js' }, ({ js }) => {
      const A = SA.element(js).toVar(), B = SB.element(js).toVar(), C = SC.element(js).toVar();
      const v = fract(tt.div(CYC_R).add(B.w).add(k.mul(0.29))).toVar();
      const ang = acos(clamp(dot(nb, A.xyz), -1, 1)).toVar(), set = sstep(0.95, 0.82, v).toVar();
      Loop({ start: 0, end: U.nBur, type: 'int', name: 'jb' }, ({ jb }) => {
        const fi = float(jb), vi = fi.mul(SP).add(V0), p = sstep(vi, vi.add(PR), v), on = step(vi, v).mul(set);
        const dd = ang.sub(p.mul(C.x.add(fi.mul(C.y)))).div(w), d2 = dd.mul(dd);
        const printing = float(1).sub(step(vi.add(PR), v));
        ring.addAssign(exp(d2.negate()).mul(on).mul(mix(float(0.45), float(1.6), printing)));
        low.addAssign(exp(d2.mul(-0.12)).mul(on));
      });
    });
    // The spots: each black hole's last light, warm, with a hot core at the flash.
    const spot = float(0).toVar(), hot = float(0).toVar();
    Loop({ start: 0, end: U.nBH, type: 'int', name: 'jh' }, ({ jh }) => {
      const A = HA4.element(jh).toVar(), sg = HS4.element(jh).x.toVar();
      const uu = fract(tt.div(CYC_S).add(A.w).add(k.mul(0.37))).toVar();
      const life = sstep(FL, FL + 0.05, uu).mul(sstep(0.98, 0.88, uu));
      const d2 = float(2).sub(dot(nb, A.xyz).mul(2)).div(sg.mul(sg)).toVar();
      spot.addAssign(exp(d2.negate()).mul(life));
      const flash = sstep(FL, FL + 0.008, uu).mul(exp(max(uu.sub(FL), 0).div(-0.03)));
      hot.addAssign(exp(d2.div(-0.12)).mul(flash));
    });
    // The first light: a mottle at two scales; the fine one fades out where a pixel covers it.
    const m = texture3D(noise, nb.mul(1.7).add(off)).level(0).a.mul(0.5)
      .add(texture3D(noise, nb.mul(4.4).add(off.mul(1.7))).level(0).a.mul(0.3).mul(fineK)).add(float(0.15).mul(float(1).sub(fineK)))
      .add(texture3D(noise, nb.mul(0.7).add(off.mul(0.6))).level(0).g.mul(0.2));
    // The mottle goes quiet on the rings; older light has less contrast.
    const x0 = m.sub(0.5).mul(pow(float(0.5), k).mul(5.5)).mul(float(1).sub(clamp(low, 0, 1).mul(0.85)));
    // A soft limit, so the map keeps its gradients.
    const x = x0.div(abs(x0).add(1)).mul(1.3);
    const base = mix(mix(PALE, COLD, clamp(x.negate(), 0, 1)), HOT, clamp(x, 0, 1));
    const col = base.mul(0.1).add(WARM.mul(ring.mul(0.1))).add(SPOT.mul(spot.mul(0.32))).add(WHITE.mul(hot.mul(1.4)));
    return age(col, k);
  };

  // The ray in the rig's frame, and where it enters our ball; far off if it misses.
  const rayOf = () => {
    const dir = normalize(U.toRig.mul(normalize(positionWorld.sub(cameraPosition)))).toVar();
    const o = vec3(U.camL).toVar();
    const bq = dot(o, dir).toVar(), oo = dot(o, o).toVar();
    const disc0 = bq.mul(bq).sub(oo.sub(1));
    const s0f = mix(float(1e9), bq.negate().sub(sqrt(max(disc0, 0))), step(0, disc0).mul(step(1, oo))).toVar();
    return { dir, o, bq, oo, s0f };
  };

  // The shells: each ray meets each sphere where it enters and leaves.
  // The mesh only covers the pixels; the spheres are solved per pixel.
  const fm = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false });
  // The colour adds; the alpha dims what lies behind, as our first light hides the hall.
  fm.blending = CustomBlending;
  fm.blendSrc = OneFactor;
  fm.blendDst = OneMinusSrcAlphaFactor;
  fm.colorNode = Fn(() => {
    const { dir, o, bq, oo } = rayOf();
    const show0 = showK(float(0));
    // A faint glow round our ball, as the hall's skin has.
    const dc = sqrt(max(oo.sub(bq.mul(bq)), 0));
    const col = WARM.mul(exp(max(dc.sub(1), 0).div(-0.04)).mul(step(1, dc)).mul(step(bq, 0)).mul(0.05).mul(show0)).toVar();
    const T = float(1).toVar();
    // Near sides from the outermost in, then far sides from the innermost out.
    Loop({ start: 0, end: U.nSurf, type: 'int' }, ({ i }) => {
      const fi = float(i), bk = step(NSPH - 0.5, fi);
      const k = mix(float(NSPH - 1).sub(fi), fi.sub(NSPH), bk).toVar();
      const rk = pow(float(G), k);
      const disc = bq.mul(bq).sub(oo.sub(rk.mul(rk))).toVar();
      // A near side needs the eye outside; our far side lies hidden in our ball.
      const ok = step(0, disc).mul(mix(step(rk.mul(rk), oo), step(0.5, k), bk));
      If(ok.greaterThan(0.5), () => {
        const sd = sqrt(disc), s = mix(bq.negate().sub(sd), bq.negate().add(sd), bk).toVar();
        If(s.greaterThan(0), () => {
          const n = o.add(dir.mul(s)).div(rk);
          const lim = float(1).sub(abs(dot(n, dir)));
          const show = showK(k), ours = step(k, 0.5), fk = pow(float(FA), k);
          // A shell glows most where the ray grazes it; our first light reads as a map.
          const wOld = show.mul(fk).mul(mix(mix(float(0.04), float(0.9), lim.mul(lim).mul(lim)), mix(float(0.28), float(0.8), lim.mul(lim)), bk));
          const w = mix(wOld, show0.mul(lim.mul(lim).mul(lim).mul(0.6).add(0.8)), ours);
          col.addAssign(face(n, k, s).mul(w).mul(T));
          T.mulAssign(mix(mix(float(1), mix(float(TF), float(TB), bk), show), mix(float(1), float(T0), show0), ours));
        });
      });
    });
    return vec4(col, float(1).sub(T));
  })();
  const shells = new Mesh(new SphereGeometry(60 * S, 32, 16), fm);
  shells.frustumCulled = false;
  shells.renderOrder = 5;

  // The bursts' waves: thin shells of three crests, in a shader of their own.
  // A thin shell seen through is brightest edge-on; it is solved where the ray passes nearest.
  const wm = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending });
  wm.colorNode = Fn(() => {
    const { dir, o, s0f } = rayOf();
    const show0 = showK(float(0)), wave = vec3(0).toVar();
    Loop({ start: 1, end: U.nAeon, type: 'int', name: 'ia' }, ({ ia }) => {
      const a = float(ia), k = a.sub(1).toVar(), sc = pow(float(G), k).toVar();
      const oa = rotAx(o, k.mul(-GOLD)).div(sc).toVar(), da = rotAx(dir, k.mul(-GOLD)).toVar();
      const amp0 = showK(a).mul(pow(float(FA * 0.7), k)).toVar();
      Loop({ start: 0, end: U.nSrc, type: 'int', name: 'js' }, ({ js }) => {
        const A = SA.element(js).toVar(), B = SB.element(js).toVar(), C = SC.element(js).toVar();
        const v = fract(tt.div(CYC_R).add(B.w).add(k.mul(0.29))).toVar();
        const ib = clamp(floor(v.sub(V0 - LEAD).div(SP)), 0, NBUR - 1);
        const vi = ib.mul(SP).add(V0).toVar(), ve = vi.sub(LEAD), th = ib.mul(C.y).add(C.x);
        const D = A.w.add(1), pe = sstep(vi, vi.add(PR), v);
        // The wave flies out to the sphere, then its edge on the sphere spreads to the ring.
        const rhoP = sqrt(max(D.mul(D).add(1).sub(cos(th.mul(pe)).mul(D.mul(2))), 0));
        const rho = mix(clamp(v.sub(ve).div(LEAD), 0, 1).mul(A.w), rhoP, step(vi, v)).toVar();
        const amp = step(ve, v).mul(sstep(vi.add(PR + 0.015), vi.add(PR), v)).mul(float(1).sub(pe.mul(0.6))).mul(amp0).toVar();
        const Qc = A.xyz.mul(D), oc = oa.sub(Qc), sm = dot(oc, da).negate().toVar();
        // p2: the ray's nearest distance to the source, squared.
        const p2 = max(dot(oc, oc).sub(sm.mul(sm)), 0).toVar();
        // The wave is strongest along the pair's axis.
        const pat = dot(normalize(oc.add(da.mul(sm))), B.xyz).pow(2).add(1).mul(0.5);
        let sum = float(0);
        for (let c = 0; c < 3; c++) {
          const rc = max(rho.sub(c * 0.03), 0), h2 = rc.mul(rc).sub(p2), half = sqrt(max(h2, 1e-6));
          const L = min(float(0.12).div(max(half.div(max(rc, 1e-3)), 0.04)), 3);
          // A crossing counts only out past its aeon's inner sphere.
          // One behind our first light dims, as our first light hides what lies behind.
          const seen = (sh) => {
            const h = oa.add(da.mul(sh));
            return step(0, sh).mul(step(1, dot(h, h))).mul(mix(float(1), float(T0), step(s0f, sh.mul(sc)).mul(show0)));
          };
          sum = sum.add(L.mul(seen(sm.sub(half)).add(seen(sm.add(half)))).mul(step(0, h2)).mul(step(0.002, rc)).mul([1, 0.55, 0.3][c]));
        }
        wave.addAssign(vec3(0.62, 0.68, 1.0).mul(sum.mul(pat).mul(amp).mul(0.03)));
      });
    });
    return vec4(wave, 1);
  })();
  const waves = new Mesh(new SphereGeometry(60 * S, 32, 16), wm);
  waves.frustumCulled = false;
  waves.renderOrder = 5.5;
  // Sprites behind our ball dim, as its first light hides them.
  const occl = (P) => {
    const C = U.camL, Dv = P.sub(C), sx = clamp(dot(C, Dv).negate().div(max(dot(Dv, Dv), 1e-6)), 0, 1);
    const cl = C.add(Dv.mul(sx));
    return float(1).sub(sstep(1.0, 0.97, dot(cl, cl)).mul(1 - T0).mul(showK(float(0))));
  };
  const rot = (v: Vector3, k: number) => v.clone().applyAxisAngle(AX, k * GOLD);

  // The faded galaxies: old and red, in the middle of each older aeon, in loose clusters.
  const GA: number[] = [], GB: number[] = [];
  for (let a = 1; a < NSPH; a++) {
    const r = rng(100 + a), sc = G ** (a - 1), lo = 1 + 0.42 * (G - 1), hi = 1 + 0.95 * (G - 1);
    const shellAt = () => unitRand(r).multiplyScalar(lo + (hi - lo) * Math.cbrt(r()));
    const hubs = Array.from({ length: 36 }, shellAt);
    for (let g = 0; g < NGAL; g++) {
      let p = shellAt();
      if (r() < 0.7) {
        const h = hubs[Math.floor(r() * hubs.length)], gs = () => (r() + r() + r() - 1.5) * 0.14;
        p = h.clone().add(new Vector3(gs(), gs(), gs()));
      }
      p.multiplyScalar(sc);
      GA.push(p.x, p.y, p.z, (0.012 + 0.02 * r() ** 2) * sc);
      GB.push(0.4 + 0.6 * r(), r() * Math.PI, 0.45 + 0.55 * r(), a);
    }
  }
  const ga = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(GA), 4));
  const gb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(GB), 4));
  const gmat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  gmat.positionNode = ga.xyz;
  gmat.scaleNode = ga.w.mul(2);
  const gk = gb.w.sub(1);
  const vGB = varying(gb.x.mul(showK(gb.w)).mul(pow(float(FA), gk)).mul(occl(ga.xyz)));
  const vGR = varying(gb.y), vGQ = varying(gb.z), vGK = varying(gk);
  gmat.colorNode = Fn(() => {
    const q0 = uv().sub(0.5).mul(2), c = cos(vGR), s = sin(vGR);
    const q = vec2(q0.x.mul(c).sub(q0.y.mul(s)), q0.x.mul(s).add(q0.y.mul(c)).div(vGQ));
    const r = length(q);
    const lum = exp(r.mul(r).div(-0.03)).add(exp(r.div(-0.25)).mul(0.35)).mul(sstep(1, 0.7, r));
    return vec4(age(vec3(1.0, 0.74, 0.52), vGK).mul(lum.mul(vGB).mul(0.22)), 1);
  })();
  const gals = new Sprite(gmat);
  gals.count = GA.length / 4;
  gals.frustumCulled = false;
  gals.renderOrder = 6;

  // The last black holes: a faint ring, then they heat up as they shrink, and go in a flash.
  const HA: number[] = [], HB: number[] = [];
  for (let a = 1; a < NSPH; a++) {
    const sc = G ** (a - 1);
    for (const b of BH) {
      const p = rot(b.d, a - 1).multiplyScalar((1 + b.h) * sc);
      HA.push(p.x, p.y, p.z, 0.05 * sc);
      HB.push(b.ph, a, 0, 0);
    }
  }
  const ha = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(HA), 4));
  const hb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(HB), 4));
  const hk = hb.y.sub(1), uu = fract(tt.div(CYC_S).add(hb.x).add(hk.mul(0.37)));
  const hmat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  hmat.positionNode = ha.xyz;
  hmat.scaleNode = ha.w.mul(2);
  const hVis = showK(hb.y).mul(pow(float(FA), hk)).mul(occl(ha.xyz));
  // The glow rises to 1 at the flash; the flash rises over 0.35 s, then fades.
  const heat = sstep(0.12, FL, uu).pow(6);
  const burst = sstep(FL, FL + 0.008, uu).mul(8).add(1).mul(exp(max(uu.sub(FL), 0).div(-0.02)));
  const vHR = varying(sstep(0.05, 0.12, uu).mul(step(uu, FL)).mul(hVis));
  const vHG = varying(mix(heat, burst, step(FL, uu)).mul(hVis)), vHT = varying(mix(heat, float(1), step(FL, uu)));
  hmat.colorNode = Fn(() => {
    const r = length(uv().sub(0.5)).mul(2);
    const ringL = exp(r.sub(0.2).div(0.05).pow(2).negate()).mul(vHR).mul(0.035);
    const hotC = mix(vec3(1.0, 0.3, 0.1), vec3(0.8, 0.9, 1.0), vHT);
    const glow = exp(r.div(0.07).pow(2).negate()).mul(0.5).add(exp(r.div(-0.2)).mul(0.06)).mul(vHG);
    return vec4(vec3(1.0, 0.62, 0.35).mul(ringL).add(hotC.mul(glow)), 1);
  })();
  const holes = new Sprite(hmat);
  holes.count = HA.length / 4;
  holes.frustumCulled = false;
  holes.renderOrder = 6;

  // The pairs: two holes in orbit; each burst leaves them with a glint.
  const PA: number[] = [], PB: number[] = [];
  for (let a = 1; a < NSPH; a++) {
    const sc = G ** (a - 1);
    SRC.forEach((sr, j) => {
      const p = rot(sr.d, a - 1).multiplyScalar((1 + sr.a) * sc);
      PA.push(p.x, p.y, p.z, 0.08 * sc);
      PB.push(sr.ph, a, j, 0);
    });
  }
  const pa = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(PA), 4));
  const pb = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(PB), 4));
  const pk = pb.y.sub(1), pv = fract(tt.div(CYC_R).add(pb.x).add(pk.mul(0.29)));
  const pib = clamp(floor(pv.sub(V0 - LEAD).div(SP)), 0, NBUR - 1), pve = pib.mul(SP).add(V0 - LEAD);
  const pmat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  pmat.positionNode = pa.xyz;
  pmat.scaleNode = pa.w.mul(2);
  const vPL = varying(showK(pb.y).mul(pow(float(FA), pk)).mul(occl(pa.xyz)));
  const vPP = varying(exp(pv.sub(pve).div(0.008).pow(2).negate()).mul(step(pv, 0.45)));
  const vPA = varying(tt.mul(pb.z.mul(0.3).add(1.5)).add(pb.z.mul(2)));
  pmat.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2), e = vec2(cos(vPA), sin(vPA)).mul(0.22);
    const dots = exp(dot(q.sub(e), q.sub(e)).div(-0.006)).add(exp(dot(q.add(e), q.add(e)).div(-0.006)));
    const halo = exp(length(q).div(-0.25)).mul(vPP).mul(0.3);
    return vec4(vec3(1.0, 0.72, 0.45).mul(dots.mul(0.18).add(halo).mul(vPP.mul(2).add(1)).mul(vPL)), 1);
  })();
  const pairs = new Sprite(pmat);
  pairs.count = PA.length / 4;
  pairs.frustumCulled = false;
  pairs.renderOrder = 6;

  // The rig: our ball at the centre, x right, y up, z toward the eye; it swells and turns.
  const rig = new Group();
  rig.add(gals, holes, pairs);
  const group = new Group();
  group.add(shells, waves, rig);
  const qB = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(rt, u, d));
  const qS = new Quaternion(), Y = new Vector3(0, 1, 0), inv = new Matrix4(), m4 = new Matrix4();
  const frame = (cam) => {
    const f = U.fade.value, t = U.t.value - U.t0.value;
    // The conformal swell: our ball grows from the hall's size to RB hall radii.
    const rb = R * (RB * S / R) ** ss(0.12, 0.95, f);
    rig.scale.setScalar(rb);
    rig.quaternion.copy(qB).multiply(qS.setFromAxisAngle(Y, t * SPIN));
    rig.updateMatrixWorld(true);
    U.camL.value.copy(cam.position).applyMatrix4(inv.copy(rig.matrixWorld).invert());
    U.toRig.value.setFromMatrix4(m4.makeRotationFromQuaternion(qS.copy(rig.quaternion).invert()));
  };
  const enter = (t: number) => { U.t0.value = t; };
  // The hall gives way; our ball stays and swells.
  return { id: 'aeons', group, U, frame, enter, hideMirror: true };
}
