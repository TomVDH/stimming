// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The steam: a column over the soup, marched as a volume.
// The maths is the same as LAYER_FS in index.html.
// The march stops at the scene's depth.
import {
  Fn, If, Loop, float, int, vec3, vec4, uniform, uniformArray, texture, screenCoordinate, positionWorld, positionView, cameraPosition,
  cameraNear, cameraFar, screenUV, perspectiveDepthToViewZ, clamp, mix, smoothstep, max, min, exp, fract, floor, dot, normalize, length,
  sqrt, abs, step, cos, sin,
} from 'three/tsl';
import { BackSide, BoxGeometry, DepthTexture, CustomBlending, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, Vector2, Vector3, Vector4 } from 'three/webgpu';
import { linFit, reduced } from '../../../shared/stim.js';
import { soupR } from './stage.ts';

// The most puffs at once, the same as NP today.
const NP = 12;
// Steps through the column: today's high quality.
const STEPS = 11;
// The column's radius round the pot's axis.
const CYL_R = 2;
// The box holds the column at every soup level.
const BOX_Y0 = -1.7, BOX_Y1 = 3.2;
// The lamp's direction, the same as the scene's key light.
const LDIR = vec3(-0.1196, 0.6781, -0.718);
// Fire's smoke tint; the steam takes half of it.
const SMOKE = vec3(...(linFit(0.8, 0.03, 50) as [number, number, number]));
const FIRE_COL = vec3(1, 0.42, 0.12);

/* noise, the same as COMMON and SIMPLEX in index.html */
const hash13 = Fn(([p0]) => {
  const p = fract(vec3(p0).mul(0.1031)).toVar();
  p.addAssign(dot(p, p.zyx.add(31.32)));
  return fract(p.x.add(p.y).mul(p.z));
});
// Value noise, 0 to 1.
const noise3 = Fn(([p0]) => {
  const p = vec3(p0), i = floor(p).toVar(), f0 = fract(p), f = f0.mul(f0).mul(vec3(3).sub(f0.mul(2))).toVar();
  const h = (x, y, z) => hash13(i.add(vec3(x, y, z)));
  return mix(
    mix(mix(h(0, 0, 0), h(1, 0, 0), f.x), mix(h(0, 1, 0), h(1, 1, 0), f.x), f.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), f.x), mix(h(0, 1, 1), h(1, 1, 1), f.x), f.y), f.z);
});
const fbm3 = Fn(([p0]) => {
  const p = vec3(p0).toVar(), s = float(0).toVar();
  for (const a of [0.5, 0.25, 0.125]) { s.addAssign(noise3(p).mul(a)); p.assign(p.mul(2.07).add(vec3(5.1, 1.3, 7.7))); }
  return s.div(0.875);
});
// Simplex noise, value only (Ashima Arts and Stefan Gustavson, MIT).
const mod289 = (x) => x.sub(floor(x.mul(1 / 289)).mul(289));
const permute = (x) => mod289(x.mul(34).add(10).mul(x));
const snoise = Fn(([v0]) => {
  const v = vec3(v0);
  const i = floor(v.add(dot(v, vec3(1 / 3)))).toVar();
  const x0 = v.sub(i).add(dot(i, vec3(1 / 6))).toVar();
  const g = step(x0.yzx, x0.xyz), l = float(1).sub(g);
  const i1 = min(g.xyz, l.zxy).toVar(), i2 = max(g.xyz, l.zxy).toVar();
  const x1 = x0.sub(i1).add(1 / 6), x2 = x0.sub(i2).add(1 / 3), x3 = x0.sub(0.5);
  const im = mod289(i).toVar();
  const p = permute(permute(permute(im.z.add(vec4(0, i1.z, i2.z, 1))).add(im.y).add(vec4(0, i1.y, i2.y, 1))).add(im.x).add(vec4(0, i1.x, i2.x, 1))).toVar();
  const j = p.sub(floor(p.mul(1 / 49)).mul(49));
  const x_ = floor(j.mul(1 / 7)).toVar(), y_ = floor(j.sub(x_.mul(7)));
  const x = x_.mul(2).add(0.5).div(7).sub(1).toVar(), y = y_.mul(2).add(0.5).div(7).sub(1).toVar();
  const h = float(1).sub(abs(x)).sub(abs(y)).toVar();
  const b0 = vec4(x.xy, y.xy).toVar(), b1 = vec4(x.zw, y.zw).toVar();
  const s0 = floor(b0).mul(2).add(1), s1 = floor(b1).mul(2).add(1), sh = step(h, vec4(0)).negate().toVar();
  const a0 = b0.xzyw.add(s0.xzyw.mul(sh.xxyy)).toVar(), a1 = b1.xzyw.add(s1.xzyw.mul(sh.zzww)).toVar();
  const g0 = normalize(vec3(a0.xy, h.x)), g1 = normalize(vec3(a0.zw, h.y));
  const g2 = normalize(vec3(a1.xy, h.z)), g3 = normalize(vec3(a1.zw, h.w));
  const m = max(vec4(0.5).sub(vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3))), 0).toVar();
  const m2 = m.mul(m), m4 = m2.mul(m2);
  const px = vec4(dot(g0, x0), dot(g1, x1), dot(g2, x2), dot(g3, x3));
  return dot(m4, px).mul(105);
});

type Steam = {
  mesh: Mesh;
  update(o: { time: number; level: number; heat: number; swirl: number; lean: [number, number]; hand: [number, number, number] | null; glow: [number, number, number]; flick: number; reduced: boolean }): void;
  puff(x: number, z: number, s: number): void;
  step(dt: number): void;
};

export function createSteam(): Steam {
  const U = {
    time: uniform(0), level: uniform(0), steam: uniform(0.6), swirl: uniform(0), flick: uniform(1), frame: uniform(0),
    lean: uniform(new Vector2()), hand: uniform(new Vector4(0, 0, 0, 0.09)), glow: uniform(new Vector3()),
    np: uniform(0, 'int'),
  };
  const PF = new Array(NP).fill(0).map(() => new Vector4());
  const uPuff = uniformArray(PF, 'vec4');
  const PL = new Array(4).fill(0).map(() => new Vector4());
  const uPlume = uniformArray(PL, 'vec4');

  // The column's density: hand, lean, swirl, plumes and puffs.
  const steamDens = (p) => {
    const d = float(0).toVar();
    const hy = p.y.sub(U.level).toVar();
    If(hy.greaterThanEqual(-0.02), () => {
      // The wind leans the column more the higher it climbs.
      const pl = p.xz.sub(U.lean.mul(hy.mul(hy))).toVar();
      // A hand passing over the pot pushes the steam aside, leaving a gap.
      const dh = pl.sub(U.hand.xy);
      const hand = U.hand.z.mul(exp(dot(dh, dh).div(U.hand.w).negate())).toVar();
      const pxz = pl.add(dh.mul(hand).mul(0.9)).toVar();
      const R = hy.mul(0.22).add(0.8);
      const edge = float(1).sub(smoothstep(R.mul(0.45), R, length(pxz))).toVar();
      // Outside the column and every puff, no steam shows: skip the noise.
      const near = step(1e-9, edge.mul(smoothstep(0.02, 0.45, hy))).toVar();
      Loop(NP, ({ i }) => {
        If(int(i).lessThan(U.np).and(near.lessThan(0.5)), () => {
          const pf = uPuff.element(i), rad = pf.z.mul(0.38).add(0.1);
          const dv = p.sub(vec3(pf.x, U.level.add(0.05).add(pf.z), pf.y));
          near.assign(step(dot(dv, dv), rad.mul(rad).sub(1e-9)));
        });
      });
      If(near.greaterThan(0.5), () => {
        // Steam rises where the boil breaks the surface: over the plumes.
        const src = float(0).toVar();
        for (let k = 0; k < 4; k++) {
          const pw = uPlume.element(k), dp = pxz.sub(pw.xy);
          src.addAssign(pw.z.mul(exp(dot(dp, dp).div(hy.mul(0.12).add(0.18)).negate())));
        }
        // The steam turns with the soup, most near the surface.
        const a = U.swirl.mul(exp(hy.mul(-1.4))), c = cos(a), s = sin(a);
        const rx = c.mul(pxz.x).sub(s.mul(pxz.y)), rz = s.mul(pxz.x).add(c.mul(pxz.y));
        const q = vec3(rx, hy, rz).mul(1.35).add(vec3(0, U.time.mul(-0.42), 0)).toVar();
        q.addAssign(vec3(noise3(q.mul(0.5).add(3.1)), 0, noise3(q.mul(0.5).add(7.7))).mul(0.75));
        const n = fbm3(q).toVar();
        // Wisps: only the tops of the noise make steam.
        // Steam shows a little above the surface, then thins out.
        const base = U.steam.mul(smoothstep(0.02, 0.45, hy)).mul(exp(hy.mul(-1.6))).mul(min(src, 1.2).mul(0.9).add(0.35));
        d.assign(smoothstep(float(0.6).sub(U.steam.mul(0.06)), 0.82, n).mul(base).mul(edge).mul(1.9).mul(float(1).sub(hand.mul(0.85))));
        // Puffs: a burst bubble sends up a round cloud.
        Loop(NP, ({ i }) => {
          If(int(i).lessThan(U.np), () => {
            const pf = uPuff.element(i), age = pf.z, rad = age.mul(0.38).add(0.1);
            const dv = p.sub(vec3(pf.x, U.level.add(0.05).add(age), pf.y));
            const dd = dot(dv, dv).div(rad.mul(rad));
            If(dd.lessThan(1), () => {
              d.addAssign(pf.w.mul(float(1).sub(age)).mul(float(1).sub(dd)).mul(smoothstep(0.35, 0.75, n)).mul(1.8));
            });
          });
        });
      });
    });
    return d;
  };
  // Steam density alone, cheap, for the self-shadow tap.
  const steamCheap = (p) => {
    const hy = p.y.sub(U.level), R = hy.mul(0.22).add(0.8);
    const q = vec3(p.x, hy, p.z).mul(1.35).add(vec3(0, U.time.mul(-0.42), 0));
    return step(0, hy).mul(smoothstep(0.5, 0.8, noise3(q))).mul(U.steam).mul(exp(hy.mul(-1.6)))
      .mul(float(1).sub(smoothstep(R.mul(0.45), R, length(p.xz)))).mul(2.6);
  };
  // Light in the steam: the soup below, the fire, the lamp above.
  // lt is the lamp's share that gets through the steam.
  const steamLight = (p, lt) => {
    const hy = max(p.y.sub(U.level), 0), r = length(p.xz);
    const L = U.glow.mul(0.7).add(vec3(0.07, 0.065, 0.06)).mul(exp(hy.mul(-1.3)))
      .add(FIRE_COL.mul(U.flick).mul(0.9).mul(smoothstep(0.6, 1.4, r)).mul(exp(hy.mul(-0.9))))
      .add(vec3(0.2, 0.18, 0.16).mul(smoothstep(0, 1.2, hy)).mul(lt));
    return L.add(vec3(0.05, 0.05, 0.06));
  };

  // The scene's depth, drawn before the steam: the post chain sets it.
  const tSceneDepth = texture(new DepthTexture(1, 1));
  const mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false });
  mat.blending = CustomBlending;
  mat.blendSrc = OneFactor;
  mat.blendDst = OneMinusSrcAlphaFactor;
  const out = Fn(() => {
    const ro = cameraPosition, rd = normalize(positionWorld.sub(ro)).toVar();
    const acc = vec3(0).toVar(), T = float(1).toVar();
    // The ray against the upright cylinder round the pot's axis.
    const a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz).sub(CYL_R * CYL_R);
    const h = b.mul(b).sub(a.mul(c)), hs = sqrt(max(h, 0));
    const tcx = b.negate().sub(hs).div(a), tcy = b.negate().add(hs).div(a);
    // The scene's depth ends the march: the soup, the rim, the pot's front.
    const vz = perspectiveDepthToViewZ(tSceneDepth.sample(screenUV).x, cameraNear, cameraFar);
    const tScene = vz.div(normalize(positionView).z);
    If(h.greaterThanEqual(0).and(tcy.greaterThan(0)), () => {
      // The march runs from 2.8 over the soup to just under it.
      const t0 = max(max(tcx, 0), U.level.add(2.8).sub(ro.y).div(rd.y));
      const t1 = min(min(min(tcy, tScene), length(positionWorld.sub(ro))), U.level.sub(0.02).sub(ro.y).div(rd.y));
      If(t1.greaterThan(t0), () => {
        const dt = t1.sub(t0).div(STEPS);
        // A frame-stepped dither hides the step bands.
        const jit = fract(fract(dot(screenCoordinate.xy, vec3(0.06711056, 0.00583715, 0).xy)).mul(52.9829189).add(U.frame.mul(0.618034)));
        const t = t0.add(dt.mul(jit)).toVar();
        Loop(STEPS, () => {
          const p = ro.add(rd.mul(t)).toVar();
          const d = steamDens(p);
          If(d.greaterThan(0.002), () => {
            // Fire's fine detail: simplex wisps that rise with the steam.
            // Eroded, not dimmed: the detail cuts the wisps into threads.
            d.mulAssign(smoothstep(-0.35, 0.55, snoise(p.mul(5.5).sub(vec3(0, U.time.mul(1.1), 0)))));
            // One tap toward the lamp, then Beer, multi-scatter and powder.
            const tau = steamCheap(p.add(LDIR.mul(0.3))).mul(1.2).toVar();
            const beer = exp(tau.negate()), ms = exp(tau.mul(-0.25)).mul(0.5);
            const lt = clamp(beer.add(ms.mul(0.6)).mul(mix(1, float(1).sub(exp(tau.mul(-2))), 0.59)).add(0.5), 0, 1);
            const al = float(1).sub(exp(d.mul(dt).mul(-2))).toVar();
            acc.addAssign(T.mul(al).mul(steamLight(p, lt)).mul(mix(vec3(1), SMOKE, 0.5)));
            T.mulAssign(float(1).sub(al));
          });
          t.addAssign(dt);
        });
      });
    });
    return vec4(acc, float(1).sub(T));
  });
  mat.fragmentNode = out();

  const mesh = new Mesh(new BoxGeometry(CYL_R * 2, BOX_Y1 - BOX_Y0, CYL_R * 2), mat);
  mesh.position.set(0, (BOX_Y0 + BOX_Y1) / 2, 0);
  // The steam draws after the fire, on layer 1, over the flames.
  mesh.renderOrder = 11;
  mesh.layers.set(1);
  mesh.userData.setDepth = (t) => { tSceneDepth.value = t; };
  mesh.frustumCulled = false;

  // A puff: world xz, age 0 to 1, life in seconds, strength.
  const puffs: { x: number; z: number; age: number; life: number; s: number }[] = [];
  // The boil's four plumes, the same as stepPlumes today.
  const plumes = [0, 1, 2, 3].map(i => ({ a: i * 1.7 + 0.4, b: i * 2.3 + 1.1, sa: 0.05 + 0.02 * i, sb: 0.037 + 0.015 * i }));
  let level = 0;
  return {
    mesh,
    update(o) {
      level = o.level;
      U.time.value = o.time;
      U.level.value = o.level;
      // A high fire steams more, but never into a fog over the soup.
      U.steam.value = o.reduced ? 0.35 * (0.3 + o.heat) : 0.35 + 0.5 * o.heat;
      U.swirl.value = o.swirl;
      U.lean.value.set(o.lean[0], o.lean[1]);
      if (o.hand) U.hand.value.set(o.hand[0], o.hand[1], o.hand[2], 0.09);
      else U.hand.value.z = 0;
      U.glow.value.set(...o.glow);
      U.flick.value = o.flick;
      U.frame.value = (U.frame.value + 1) % 64;
      const rs = soupR(o.level), t = o.time;
      plumes.forEach((p, i) => {
        const x = 0.5 * Math.cos(p.a + t * p.sa) * Math.cos(t * p.sb * 0.7), z = 0.5 * Math.sin(p.b + t * p.sb);
        PL[i].set(x * rs, z * rs, 0.5 + 0.5 * o.heat, 0);
      });
      puffs.forEach((p, i) => PF[i].set(p.x, p.z, p.age, p.s));
      U.np.value = puffs.length;
    },
    // x and z are soup units, -1 to 1, as in addPuff today.
    puff(x, z, s) {
      if (reduced()) return;
      if (puffs.length >= NP) puffs.shift();
      const rs = soupR(level);
      puffs.push({ x: x * rs, z: z * rs, age: 0, life: 2.6 + Math.random(), s: s * 0.5 });
    },
    // Puffs age by their life and go at age 1.
    step(dt) {
      for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].age += dt / puffs[i].life; if (puffs[i].age >= 1) puffs.splice(i, 1); }
    },
  };
}
