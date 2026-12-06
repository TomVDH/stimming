// @ts-check
// Megacity near kit: a neighbour block, built the way the hero block is built.
// The same painted side walls, scaffold tubes, decks, lamps and tarp shader.
// Its tarp has no cloth sim: the sheet's shape is a formula in the vertex shader,
// so a tall neighbour costs no CPU.
import {
  Group, Mesh, InstancedMesh, BoxGeometry, CylinderGeometry, BufferGeometry, BufferAttribute,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Matrix4, Quaternion, Vector3, Color, DoubleSide,
} from 'three';
import { pruneGLSL } from '../../glsl-prune.js';
import { TARP, TARP_WIND } from '../../tarp.js';
import { pfFloat as pf } from '../../precipfield.js';
import { sideWall } from './wall.js';

const BAY = 2.4, LIFT = 2, FOOT = 2, INNER = -1.2, WALL = -1.35, TUBE_R = 0.024;
// Leaky condo's hero sheet: its seams and threads are the defaults.
const HERO_BAYS = 7, HERO_TOP = 10;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// The sheet as a formula: a belly in each bay, the same storm wind, a loose hem.
// vP is the place in the block's own frame, as the hero's shader wants it.
const SHEET_VS = /* glsl */`
uniform vec3 uOrigin;
uniform float uT, uWind, uGustK, uHalfW, uSeed;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
float sh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
${TARP_WIND}
float sheet(vec2 p) {
  float t = uT;
  float w = tpWind(p, t, t, uSeed) * uWind + uGustK * (0.5 + 0.5 * sin(p.x * 0.3 - t * 3.0));
  vec2 g = vec2((p.x + uHalfW) / ${BAY.toFixed(1)}, p.y / ${LIFT.toFixed(1)}), q = fract(g);
  // Ties hold it at the tubes; it bellies between them, each bay with its own slack.
  float belly = tpBelly(q, 0.75) * (0.4 + 0.6 * sh2(floor(g)));
  float h = belly * (clamp(w * 1.5, -0.42, 1.0) * 0.42 + 0.02 * sin(p.x * 2.7 + t * 6.0 + p.y));
  // Under the last ledger the hem hangs loose and flaps.
  float hem = clamp((${FOOT.toFixed(1)} - p.y) / 1.14, 0.0, 1.0);
  float flap = hem * (0.18 + 0.32 * w + 0.16 * sin(p.x * 1.3 - t * 2.4 + uSeed)) * (0.6 + 0.4 * sin(q.x * 3.14159));
  return mix(h, flap, smoothstep(0.0, 0.2, hem));
}
void main() {
  vec2 p = position.xy;
  float e = 0.1, h = sheet(p);
  vN = normalize(vec3((h - sheet(p + vec2(e, 0.0))) / e, (h - sheet(p + vec2(0.0, e))) / e, 1.0));
  vP = vec3(p, h + 0.03);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP + uOrigin, 1.0);
}`;

/**
 * The tarp's fragment shader: lamps behind the sheet glow through it.
 * Leaky condo's hero sheet uses it too.
 * @param {number} n How many lamps the sheet takes.
 * @param {{ seams?: number, threads?: number[] }} [o] Lapped seams across; scrim threads across and down.
 * @returns {string}
 */
export function tarpFS(n, { seams = HERO_BAYS / 2, threads = [HERO_BAYS * BAY / 0.05, (HERO_TOP - 0.86) / 0.05] } = {}) {
  return /* glsl */`
#define LAMPS ${n}
uniform vec3 uLampP[LAMPS];
uniform vec3 uLampC[LAMPS];
uniform vec3 uStreetP, uStreetC, uSky, uFogC, uCam, uKeyD, uKeyC;
uniform float uFogD, uDim, uFlip, uHalfW;
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
${TARP}
void main() {
  vec3 P = vec3(vP.x, vP.y * uFlip, vP.z);
  vec3 N = normalize(vec3(vN.x, vN.y * uFlip, vN.z));
  vec3 Nf = N.z < 0.0 ? -N : N;
  vec2 cell = vec2(${pf(BAY)}, ${pf(LIFT)});
  float grime = tpGrime(vUv);
  // One lapped seam every two bays; a scrim thread every 5 cm.
  float thick = tpThick(vUv, grime, ${pf(seams)}, vec2(${pf(threads[0])}, ${pf(threads[1])}));
  // Lamp light comes through the sheet from behind.
  vec3 through = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) through += tpLamp(P, N, uLampP[i], uLampC[i], cell, uHalfW, ${pf(TUBE_R)});
  through *= thick * TP_TINT;
  vec3 outside = tpOutside(P, Nf, uCam, uStreetP, uStreetC, uSky, uKeyD, uKeyC, grime);
  vec3 c = (through + outside) * uDim;
  float fog = 1.0 - exp(-uFogD * length(uCam - P));
  gl_FragColor = vec4(mix(c, uFogC, fog), 1.0);
}`;
}

/**
 * A wrapped neighbour block. It faces +z, as the hero does.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * U carries uSky, uFogC, uFogD, uKeyD, uKeyC, uStreetC, uCam and uStreetP.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {object} o
 * @param {string} [o.fs] The tarp's fragment shader for 8 lamps; tarpFS(8) by default.
 * @param {number} o.x @param {number} o.z The block's place: the centre of its tarp, on the street line.
 * @param {number} o.bays @param {number} o.lifts The scaffold's size; a lift is 2 m.
 * @param {number} [o.deep] @param {number} [o.seed] @param {number} [o.aniso]
 * @param {Color} o.warm @param {Color} o.cold Lamp colours, linear.
 */
export function makeBlock(U, keep, { fs = tarpFS(8), x, z, bays, lifts, deep = 13, seed = 1, aniso = 4, warm, cold }) {
  const r = rng(seed), group = new Group();
  const W = bays * BAY, TOP = FOOT + lifts * LIFT, ROOF_Y = TOP + 0.6;
  const floors = Math.max(2, Math.round(ROOF_Y / 2.65)), roof = floors * 2.65;
  group.position.set(x, 0, z);
  const add = (geo, mat, px, py, pz) => { const m = new Mesh(geo, mat); m.position.set(px, py, pz); group.add(m); return m; };

  // The block and its two side walls.
  const stucco = keep(new MeshStandardMaterial({ color: new Color(0.062, 0.068, 0.058).multiplyScalar(0.8 + r() * 0.5), roughness: 0.95 }));
  add(keep(new BoxGeometry(W + 0.8, roof, deep)), stucco, 0, roof / 2, WALL - deep / 2);
  add(keep(new BoxGeometry(W + 1.1, 0.25, deep + 0.3)), keep(new MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.6, metalness: 0.4 })), 0, roof + 0.12, WALL - deep / 2);
  // One clock runs the tarp and the rooms in both walls.
  const uT = { value: 0 };
  for (const face of [-1, 1]) group.add(sideWall(face * (W + 0.8) / 2, WALL, keep, aniso, { floors, deep, seed: seed * 13 + face, patch: face < 0 && r() < 0.6, face, clock: uT }));

  // Scaffold: every tube is one instance of a unit cylinder.
  const tubes = [];
  const tube = (a, b) => tubes.push([a, b]);
  const top = TOP + 1;
  for (let i = 0; i <= bays; i++) {
    const tx = i * BAY - W / 2;
    tube([tx, 0, 0], [tx, top, 0]);
    tube([tx, 0, INNER], [tx, top, INNER]);
    for (let y = LIFT; y <= TOP; y += LIFT) tube([tx, y, INNER - 0.12], [tx, y, 0.12]);
  }
  for (let y = LIFT; y <= TOP; y += LIFT) {
    for (const tz of [0, INNER]) tube([-W / 2 - 0.15, y, tz], [W / 2 + 0.15, y, tz]);
    if (y < TOP) tube([-W / 2, y + 1, INNER], [W / 2, y + 1, INNER]);
  }
  const steel = keep(new MeshStandardMaterial({ color: 0x8d8f93, roughness: 0.45, metalness: 0.85 }));
  const im = new InstancedMesh(keep(new CylinderGeometry(TUBE_R, TUBE_R, 1, 8, 1, true)), steel, tubes.length);
  const M = new Matrix4(), Q = new Quaternion(), A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), S = new Vector3();
  tubes.forEach(([a, b], i) => {
    A.fromArray(a); B.fromArray(b);
    const len = A.distanceTo(B);
    Q.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(1, len, 1));
    im.setMatrixAt(i, M);
  });
  im.frustumCulled = false;
  group.add(im);
  // Plank decks on each lift.
  const plank = keep(new MeshStandardMaterial({ color: 0x3d342a, roughness: 0.9 }));
  const deckGeo = keep(new BoxGeometry(W, 0.05, 0.95));
  for (let y = LIFT; y < TOP; y += LIFT) add(deckGeo, plank, 0, y + 0.05, INNER / 2 - 0.02);

  // Work lamps: up to eight, each on its own lift, the first in the open bottom lift.
  const N = 8, lamps = [];
  const used = new Set();
  for (let i = 0; i < N; i++) {
    let L = i === 0 ? 0 : 1 + Math.floor(r() * lifts);
    for (let tries = 0; used.has(L) && tries < 12; tries++) L = 1 + Math.floor(r() * lifts);
    // A block with few lifts leaves some lamps dark.
    const on = !used.has(L);
    used.add(L);
    const lx = (Math.floor(r() * bays) + 0.3 + r() * 0.4) * BAY - W / 2;
    lamps.push({ p: new Vector3(lx, L * LIFT + (L ? 1.35 : 1.35), -0.7), c: (r() < 0.25 ? cold : warm).clone(), k: on ? 1.7 + r() * 1.1 : 0 });
  }
  const headGeo = keep(new BoxGeometry(0.3, 0.2, 0.08));
  for (const l of lamps) if (l.k) add(headGeo, keep(new MeshBasicMaterial({ color: l.c.clone().multiplyScalar(l.k * 3) })), l.p.x, l.p.y, l.p.z);

  // The tarp: a flat grid; the vertex shader gives it its shape.
  const cols = bays * 6 + 1, rows = lifts * 5 + 4, y0 = FOOT - 1.14, n = cols * rows;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    pos[k * 3] = i / (cols - 1) * W - W / 2;
    pos[k * 3 + 1] = TOP - j / (rows - 1) * (TOP - y0);
    uv[k * 2] = i / (cols - 1); uv[k * 2 + 1] = j / (rows - 1);
    if (i < cols - 1 && j < rows - 1) idx.push(k, k + cols, k + 1, k + 1, k + cols, k + cols + 1);
  }
  const geo = keep(new BufferGeometry());
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const origin = new Vector3(x, 0, z);
  const u = {
    uSky: U.uSky, uFogC: U.uFogC, uFogD: U.uFogD, uKeyD: U.uKeyD, uKeyC: U.uKeyC, uStreetC: U.uStreetC,
    uLampP: { value: lamps.map(l => l.p) }, uLampC: { value: lamps.map(() => new Vector3()) },
    uStreetP: { value: new Vector3() }, uCam: { value: new Vector3() },
    uDim: { value: 1 }, uFlip: { value: 1 }, uHalfW: { value: W / 2 }, uOrigin: { value: origin },
    uT, uWind: { value: 1 }, uGustK: { value: 0 }, uSeed: { value: seed * 1.37 },
  };
  const tarp = new Mesh(geo, keep(new ShaderMaterial({ vertexShader: pruneGLSL(SHEET_VS), fragmentShader: pruneGLSL(fs), uniforms: u, side: DoubleSide })));
  tarp.frustumCulled = false;

  /** Each frame: the clock, the wind, a gust's push, and how much the lamps show. */
  function update(t, wind, gustK, lampK) {
    u.uT.value = t; u.uWind.value = wind; u.uGustK.value = gustK;
    // The hero's shader works in the block's own frame.
    u.uCam.value.copy(U.uCam.value).sub(origin);
    u.uStreetP.value.copy(U.uStreetP.value).sub(origin);
    lamps.forEach((l, i) => u.uLampC.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.k * lampK));
  }
  return { group, tarp, update, wide: W, top: TOP, roof };
}
