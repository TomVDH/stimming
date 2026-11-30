// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The pot: a cast-iron belly with a rolled rim, on three stubby legs.
// The iron is shadeIron in index.html: hammered dimples, soot, grease streaks, worn metal.
// The fire lights the outside from below; the soup leaves a wet tide line inside.
import {
  Fn, float, vec2, vec3, vec4, uniform, uniformArray, texture, positionWorld, cameraPosition, cameraViewMatrix, modelWorldMatrix, normalLocal, lights,
  atan, length, normalize, dot, floor, fract, sqrt, exp, exp2, pow, max, min, mix, clamp, smoothstep, step,
} from 'three/tsl';
import { CapsuleGeometry, Group, LatheGeometry, Mesh, MeshPhysicalNodeMaterial, TorusGeometry, Vector2, Vector3, Vector4, type Texture } from 'three/webgpu';
import { linFit } from '../../../shared/stim.js';
import { POT, legEnds } from './stage.ts';
import { hash12, noise2, fbm2 } from './tsl-common.ts';
import { S3, gridOf } from './fire-solver.ts';
import { NSP, type Spat } from './spatter.ts';

const lin = (L: number, C: number, h: number) => vec3(...(linFit(L, C, h) as [number, number, number]));
const CEN = vec3(0, POT.BCY, 0), RO = vec3(...POT.RO);
const RO2 = vec3(...POT.RO.map(r => r * r)), RI2 = vec3(...POT.RI.map(r => r * r));
const FIRE_COL = vec3(1, 0.42, 0.12);
// The fire's root: the coal bed, lifted to the flames' hot base.
const FIRE_P = vec3(0, POT.GROUND + 0.04 + 0.55, 0);

// One side of the wall: the outside runs up from the foot, the inside runs down.
function profile(r: [number, number, number], up: boolean): Vector2[] {
  const y0 = POT.BCY - r[1], pts: Vector2[] = [];
  for (let k = 0; k <= 48; k++) {
    const i = up ? k : 48 - k, y = y0 + (POT.RY - y0) * (1 - Math.cos(i / 48 * Math.PI / 2));
    pts.push(new Vector2(r[0] * Math.sqrt(Math.max(0, 1 - ((y - POT.BCY) / r[1]) ** 2)), y));
  }
  return pts;
}

// Hammered iron: dimples on cells that wrap round the pot, and a casting grain.
// N is the cell count round the pot.
const ironH = (N: number) => Fn(([uv]) => {
  const c = floor(uv), f = fract(uv);
  let d1 = float(9);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = c.x.add(i), cc = vec2(gx.sub(floor(gx.div(N)).mul(N)), c.y.add(j));
    const r = vec2(i, j).add(vec2(hash12(cc), hash12(cc.add(19.7))).mul(0.7)).add(0.15).sub(f);
    d1 = min(d1, dot(r, r));
  }
  const dim = float(1).sub(smoothstep(0, 0.7, sqrt(d1)));
  return dim.mul(dim).negate().add(noise2(uv.mul(vec2(3, 5))).mul(0.18));
});
const H48 = ironH(48), H64 = ironH(64);

// The bumped normal, the height and the surface coordinates.
// part: 0 belly, 1 rim, 2 inner wall, 3 leg.
function ironBump(p, n, part: number) {
  const N = part === 1 ? 64 : 48, H = part === 1 ? H64 : H48;
  const uv = part === 3 ? vec2(p.x.mul(9).add(p.z.mul(9)), p.y.mul(9)) : vec2(atan(p.z, p.x).div(6.2832).mul(N), p.y.mul(part === 1 ? 24 : 7));
  const e = 0.05, hgt = H(uv), hu = H(uv.add(vec2(e, 0))), hv = H(uv.add(vec2(0, e)));
  const T = normalize(vec3(p.z.negate(), 0, p.x).add(1e-5)), B = normalize(vec3(0, 1, 0).sub(n.mul(n.y)).add(1e-5));
  // Dimples show on the belly and wall; the rim and legs keep a light grain.
  const k = part === 1 ? 0.02 : part === 3 ? 0.015 : 0.04;
  return { n: normalize(n.sub(T.mul(hu.sub(hgt)).add(B.mul(hv.sub(hgt))).div(e).mul(k))), hgt, uv };
}

// Seasoned iron: albedo, roughness, wear and f0 in world space.
function shadeIron(p, n0, part: number) {
  const { n, hgt, uv } = ironBump(p, n0, part);
  // A dark dielectric skin of baked oil and soot.
  const soot = fbm2(p.xz.mul(3).add(p.y.mul(2.3)));
  const alb = vec3(0.022, 0.021, 0.024).mul(soot.mul(0.7).add(0.65));
  // Soot is dull; grease runs down from the rim in smoother streaks.
  const streak = smoothstep(0.55, 0.85, noise2(vec2(atan(p.z, p.x).mul(9), p.y.mul(0.8))));
  let rough = clamp(float(0.42).add(soot.mul(0.25)).sub(streak.mul(0.18)).sub(hgt.mul(0.08)), 0.18, 0.85);
  // Bare metal shows where hands and the spoon rub.
  let worn = float(0);
  if (part === 1) worn = smoothstep(0.5, 0.9, n.y).mul(smoothstep(0.55, 0.8, noise2(uv.mul(0.35)))).mul(0.7);
  if (part === 0) worn = smoothstep(POT.BCY + 0.35, POT.BCY + 0.95, p.y).mul(smoothstep(-0.12, 0.05, hgt)).mul(smoothstep(0.55, 0.8, noise2(uv.mul(0.2)))).mul(0.6);
  if (part === 3) rough = clamp(rough.add(0.15), 0.2, 0.9);
  // Worn cast iron is a dull grey metal, never a mirror.
  const f0 = mix(vec3(0.04), vec3(0.2, 0.2, 0.21), worn);
  rough = mix(rough, 0.34, worn);
  return { n, alb, rough, worn, f0 };
}

// GGX with Smith-Schlick shadowing and Schlick Fresnel; the result includes n.l.
function ggx(n, v, l, rough, f0) {
  const h = normalize(l.add(v));
  const nl = max(dot(n, l), 0), nv = max(dot(n, v), 1e-3), nh = max(dot(n, h), 0), vh = max(dot(v, h), 0);
  const a = max(rough.mul(rough), 0.002), a2 = a.mul(a), d = nh.mul(nh).mul(a2.sub(1)).add(1);
  const k = rough.add(1).mul(rough.add(1)).div(8), ik = float(1).sub(k);
  const G = nl.div(nl.mul(ik).add(k)).mul(nv.div(nv.mul(ik).add(k)));
  const F = f0.add(vec3(1).sub(f0).mul(pow(float(1).sub(vh), 5)));
  return F.mul(a2.div(d.mul(d).mul(Math.PI)).mul(G).div(nv.mul(4)));
}
// The split-sum lookup, fitted (Karis): scale and bias on f0.
function envBRDF(f0, rough, nv) {
  const r = vec4(-1, -0.0275, -0.572, 0.022).mul(rough).add(vec4(1, 0.0425, 1.04, -0.04));
  const a = min(r.x.mul(r.x), exp2(nv.mul(-9.28))).mul(r.x).add(r.y);
  const ab = vec2(-1.04, 1.04).mul(a).add(r.zw);
  return f0.mul(ab.x).add(ab.y);
}

// Firelight from below, for the outside of the pot.
function fireOn(p, s, tD, F) {
  const { n, rough, f0 } = s, alb = s.alb.mul(float(1).sub(s.worn));
  const v = normalize(cameraPosition.sub(p));
  // The fire's root: a hot, wide source under the middle.
  const Lr = FIRE_P.sub(p), dist = max(length(Lr), 0.6), L = normalize(Lr);
  const fl = FIRE_COL.mul(F.flick).mul(2.2).div(dist.mul(dist).mul(0.35).add(1));
  const wrap = max(dot(n, L).mul(0.7).add(0.3), 0);
  // The flames: the solver's heat just off the iron lights it.
  const Tn = S3(tD, gridOf(p.add(n.mul(0.1)))).y;
  const hot = mix(lin(0.6, 0.24, 30), lin(0.93, 0.11, 95), smoothstep(0.3, 2, Tn));
  const sheet = hot.mul(min(Tn, 4)).mul(0.9);
  let col = alb.mul(fl.mul(wrap).add(sheet)).mul(5);
  // The flames are big sources: a wide lobe keeps the glint off a point.
  col = col.add(fl.add(sheet.mul(0.7)).mul(ggx(n, v, L, max(rough, 0.35), f0)).mul(0.6));
  col = col.add(sheet.mul(envBRDF(f0, max(rough, 0.3), max(dot(n, v), 1e-3))).mul(0.35));
  // Hot iron: the foot glows a dull red over the core.
  const foot = POT.BCY - POT.RO[1], onBelly = step(length(p.sub(CEN).div(RO)), 1.02);
  const low = float(1).sub(smoothstep(foot, foot + 0.45, p.y));
  return col.add(lin(0.42, 0.17, 32).mul(low).mul(F.heat).mul(F.heat).mul(0.35).mul(onBelly));
}

// Spatter on the rim, as uSpat in index.html.
// sP holds each spot's centre and radius.
// sC holds its own colour, and its age plus 2 when that colour counts.
// A wet spot is glossy soup.
// It dries to a pale crust ring, then fades.
function spatOn(s, p, n0, sP, sC, soup) {
  let { n, alb, rough, worn, f0 } = s;
  for (let k = 0; k < NSP; k++) {
    const P = sP.element(k), C = sC.element(k);
    const own = step(2, C.w), age = C.w.sub(own.mul(2)), sc = mix(soup, C.xyz, own);
    const d = length(p.sub(P.xyz)).div(P.w);
    const disk = float(1).sub(smoothstep(0.75, 1, d));
    const wet = float(1).sub(smoothstep(0.05, 0.18, age)).mul(disk).mul(0.9);
    const crust = smoothstep(0.1, 0.2, age).mul(float(1).sub(smoothstep(0.75, 1, age)));
    const ring = smoothstep(0.55, 0.85, d).mul(float(1).sub(smoothstep(0.85, 1.05, d)));
    const dry = disk.mul(0.25).add(ring.mul(0.75)).mul(crust).mul(0.8);
    // The wet film is smooth water over the hammered iron.
    n = mix(n, n0, wet);
    alb = mix(mix(alb, sc.mul(0.8), wet), sc.mul(0.6).add(0.12), dry);
    rough = mix(mix(rough, 0.08, wet), 0.85, dry);
    f0 = mix(mix(f0, vec3(0.02), wet), vec3(0.04), dry);
    worn = mix(worn, 0, max(wet, dry));
  }
  return { n: normalize(n), alb, rough, worn, f0 };
}

type Pot = {
  group: Group;
  setSoup(level: number, col: [number, number, number]): void;
  setFire(dyeTex: Texture, flick: number, heat: number): void;
  setSpats(list: Spat[]): void;
};

export function createPot(): Pot {
  const p = positionWorld;
  const U = { level: uniform(0), soup: uniform(new Vector3(0.3, 0.15, 0.05)) };
  const F = { flick: uniform(1), heat: uniform(0.5), soupK: uniform(0.92) };
  // A dielectric with f0 set by its specular colour: 0.04 times specularColor.
  const ironMat = (s) => {
    const m = new MeshPhysicalNodeMaterial({ metalness: 0 });
    m.normalNode = cameraViewMatrix.mul(vec4(s.n, 0)).xyz;
    m.colorNode = s.alb.mul(float(1).sub(s.worn));
    m.roughnessNode = s.rough;
    m.specularColorNode = s.f0.div(0.04);
    return m;
  };
  // Each part takes its own normal, as the ray marcher does.
  const belly = shadeIron(p, normalize(p.sub(CEN).div(RO2)), 0);
  const q = p.sub(vec3(0, POT.RY, 0)), qd = normalize(q.xz);
  const rimN = normalize(q.sub(vec3(qd.x, 0, qd.y).mul(POT.RR)));
  // Spare slots hold a spot that is already gone.
  const SP = Array.from({ length: NSP }, () => new Vector4(0, -99, 0, 1)), SC = Array.from({ length: NSP }, () => new Vector4(0, 0, 0, 1));
  const uSP = uniformArray(SP, 'vec4'), uSC = uniformArray(SC, 'vec4');
  const rim = spatOn(shadeIron(p, rimN, 1), p, rimN, uSP, uSC, U.soup);
  const leg = shadeIron(p, normalize(modelWorldMatrix.mul(vec4(normalLocal, 0)).xyz), 3);
  const wallS = shadeIron(p, normalize(p.sub(CEN).div(RI2)).negate(), 2);
  const outside = [[ironMat(belly), belly], [ironMat(rim), rim], [ironMat(leg), leg]] as const;

  // The inner wall: the soup leaves a wet film just above its level.
  const wall = ironMat(wallS);
  const above = max(p.y.sub(U.level), 0), wet = exp(above.div(-0.035)).mul(0.85);
  wall.colorNode = mix(wallS.alb, U.soup.mul(0.35), wet);
  wall.roughnessNode = mix(wallS.rough, 0.1, wet);
  wall.specularColorNode = mix(wallS.f0, vec3(0.03), wet).div(0.04);
  // The film glows with the soup; the soup's glow lights the wall low down.
  wall.emissiveNode = U.soup.mul(F.soupK).mul(wet.mul(0.25).add(exp(above.div(-0.15)).mul(0.08)));

  const pot = new Group();
  // The walls sit on layer 2: the main view sees them; the soup's mirror does not,
  // since it draws today's smooth iron for them instead of the hammered dimples.
  const bellyM = new Mesh(new LatheGeometry(profile(POT.RO, true), 128), outside[0][0]);
  const inner = new Mesh(new LatheGeometry(profile(POT.RI, false), 128), wall);
  bellyM.layers.set(2); inner.layers.set(2);
  pot.add(bellyM, inner);
  const rimMesh = new Mesh(new TorusGeometry(POT.RR, POT.RT, 24, 128), outside[1][0]);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = POT.RY;
  pot.add(rimMesh);
  for (const i of [0, 1, 2] as const) {
    const { a, b } = legEnds(i), A = new Vector3(...a), B = new Vector3(...b);
    const m = new Mesh(new CapsuleGeometry(POT.LEG_R, A.distanceTo(B), 8, 16), outside[2][0]);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), B.clone().sub(A).normalize());
    pot.add(m);
  }

  // The fire's point light stays off the iron: fireOn carries the firelight instead.
  const mats = [...outside.map(o => o[0]), wall];
  let lightKey = '', calls = 0, tD = null;
  const relight = () => {
    let root = pot;
    while (root.parent) root = root.parent;
    const keep = [];
    let fire = false;
    root.traverse(o => { if (o.isLight) { if (o.name === 'fireLight') fire = true; else keep.push(o); } });
    const key = fire ? keep.map(o => o.id).join() : '';
    if (key === lightKey) return;
    lightKey = key;
    for (const m of mats) { m.lightsNode = fire ? lights(keep) : null; m.needsUpdate = true; }
  };

  return {
    group: pot,
    setSoup(level, col) { U.level.value = level; U.soup.value.set(...col); },
    // The rim's spots, from the spatter list; call it each frame.
    setSpats(list) {
      for (let k = 0; k < NSP; k++) {
        const t = list[k];
        if (!t) { SP[k].set(0, -99, 0, 1); SC[k].set(0, 0, 0, 1); continue; }
        SP[k].set(t.x, t.y, t.z, t.r);
        if (t.col) SC[k].set(t.col.r, t.col.g, t.col.b, t.age + 2);
        else SC[k].set(0, 0, 0, t.age);
      }
      uSP.array = SP; uSC.array = SC;
    },
    // flick is the fire's light strength; heat is the slider, 0 to 1.
    setFire(dyeTex, flick, heat) {
      F.flick.value = flick;
      F.heat.value = heat;
      F.soupK.value = 0.75 + 0.35 * heat;
      if (!tD) {
        // The first call builds the firelight; call it before the first compile.
        tD = texture(dyeTex);
        for (const [m, s] of outside) { m.emissiveNode = fireOn(p, s, tD, F); m.needsUpdate = true; }
      } else tD.value = dyeTex;
      // The lights list refreshes about once a second, in case the room changes.
      if (calls++ % 60 === 0) relight();
    },
  };
}
