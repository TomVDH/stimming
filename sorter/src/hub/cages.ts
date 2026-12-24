// Cages, their stock and the tuggers, placed by the vertex shader.
// The paths repeat yard.ts (wayIn, wayOut, bodyAt, tugAt) and bays.ts (wayLoad); change both together.
import { BufferAttribute, Color, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, type BufferGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mats } from '../hall/surfaces.ts';
import { BOX, copies } from '../hall/parts.ts';
import { CHUTE, CHUTES, LAND, PERIOD } from './flow.ts';
import { CAGE_OFF, IDLE, LANE, SHUFFLE, SIDE, STATIONS, YARD, bodyAge, bodyAt, stockAt, tugAge, tugAt, type Station } from './yard.ts';
import { BAY, LOAD_SPEED, SEAT, VAN, bayZ, way } from './bays.ts';
import { CARTONS, ROUTES, pile } from './goods.ts';
import { CARD, bagShape, boardSkin, boxSkin, boxTag, cardShape, cartonShape } from './labels.ts';
import { Pack, onPack } from './pack.ts';
import { AHEAD, SLACK, type View } from './view.ts';

// The longest cycle, in periods: one clock for each length.
const CLOCKS = 12;
export const long = { uLong: { value: new Float32Array(CLOCKS) } };
export function setLong(run: number) {
  for (let i = 0; i < CLOCKS; i++) { const p = 2 * (i + 1) * PERIOD; long.uLong.value[i] = ((run % p) + p) % p; }
}

const n = (v: number) => v.toFixed(4);
const SIN = Math.sin(BAY.lean), COS = Math.cos(BAY.lean);
const WAY_GLSL = /* glsl */`
uniform float uLong[${CLOCKS}];
attribute vec4 aSt1;
attribute vec4 aSt2;
attribute vec4 aSt3;
attribute vec4 aSt4;
attribute vec4 aRole;
bool gShown;
vec2 gAt;
float gUp;
float gYaw;
// The point d metres from the cage spot, back along the way in.
vec2 wayIn(float d) {
  float x = aSt1.x, z = aSt1.y, l1 = aSt1.z, dI = abs(l1 - x);
  if (d <= dI) return vec2(x + sign(l1 - x) * max(0.0, d), z);
  float e = d - dI;
  if (e <= ${n(SIDE)}) return vec2(l1, z + e);
  e -= ${n(SIDE)};
  float zin = aSt2.x, a1 = abs(zin - z - ${n(SIDE)});
  if (e <= a1) return vec2(l1, z + ${n(SIDE)} + sign(zin - z - ${n(SIDE)}) * e);
  e -= a1;
  float a2 = ${n(YARD.in)} - l1;
  if (e <= a2) return vec2(l1 + e, zin);
  e -= a2;
  float a3 = abs(aSt2.z - zin);
  if (e <= a3) return vec2(${n(YARD.in)}, zin + sign(aSt2.z - zin) * e);
  e -= a3;
  if (e > ${n(YARD.stack - YARD.in)}) gShown = false;
  return vec2(${n(YARD.in)} + min(e, ${n(YARD.stack - YARD.in)}), aSt2.z);
}
// The point d metres from the cage spot, along the way out.
vec2 wayOut(float d) {
  float x = aSt1.x, z = aSt1.y, l2 = aSt1.w, dO = abs(l2 - x);
  if (d <= dO) return vec2(x + sign(l2 - x) * max(0.0, d), z);
  float e = d - dO;
  if (e <= ${n(SIDE)}) return vec2(l2, z - e);
  e -= ${n(SIDE)};
  float zout = aSt2.y, b1 = abs(zout - z + ${n(SIDE)});
  if (e <= b1) return vec2(l2, z - ${n(SIDE)} + sign(zout - z + ${n(SIDE)}) * e);
  e -= b1;
  float b2 = ${n(YARD.out)} - l2;
  if (e <= b2) return vec2(l2 + e, zout);
  e -= b2;
  float b3 = abs(aSt2.w - zout);
  if (e <= b3) return vec2(${n(YARD.out)}, zout + sign(aSt2.w - zout) * e);
  e -= b3;
  return vec2(${n(YARD.out)} + min(e, ${n(BAY.stage - YARD.out)}), aSt2.w);
}
// The point d metres from the staging lane, on the way to a seat in the van.
vec2 wayLoad(float d) {
  float zs = aSt2.w, zb = aSt3.x, j = floor((zs - zb) / ${n(BAY.lane)} + ${n(BAY.lanes / 2)});
  float side = mod(j, 2.0) < 0.5 ? ${n(-SEAT.side)} : ${n(SEAT.side)}, deep = j < 1.5 ? ${n(SEAT.deep[0])} : ${n(SEAT.deep[2])};
  float from = side * ${n(Math.tan(BAY.lean))}, cross = abs(zs - zb), over = ${n(BAY.turn - BAY.apron)} + side / ${n(COS)};
  float e = max(0.0, d);
  gYaw = ${n(BAY.lean)} * smoothstep(-0.7, 0.7, d - ${n(BAY.apron - BAY.stage)} - cross - over);
  if (e <= ${n(BAY.apron - BAY.stage)}) return vec2(${n(BAY.stage)} + e, zs);
  e -= ${n(BAY.apron - BAY.stage)};
  if (e <= cross) return vec2(${n(BAY.apron)}, zs + sign(zb - zs) * e);
  e -= cross;
  if (e <= over) return vec2(${n(BAY.apron)} + e, zb);
  float q = min(deep, from + e - over);
  gUp = ${n(VAN.floor)} * clamp((q - ${n(BAY.foot)}) / ${n(BAY.top - BAY.foot)}, 0.0, 1.0);
  return vec2(${n(BAY.turn)} + q * ${n(SIN)} + side * ${n(COS)}, zb + q * ${n(COS)} - side * ${n(SIN)});
}
float wrapT(float t, float period, float lead) { return mod(t + lead, period) - lead; }
// The age of this copy's cage body, and where the body is.
float bodyPath() {
  float cycle = aSt3.z * ${n(PERIOD)}, lead = aSt4.x;
  float t = wrapT(uLong[int(aSt3.z) - 1] - aSt3.y - aRole.x * cycle, 2.0 * cycle, lead);
  float dI = abs(aSt1.z - aSt1.x), dO = abs(aSt1.w - aSt1.x);
  float wait = 2.0 * ${n(SIDE)} + dI + dO + ${n(SHUFFLE)}, lift = cycle - wait;
  gShown = true;
  gUp = gYaw = 0.0;
  if (t < 0.0) {
    float w = -t, reach = dI + ${n(SIDE)};
    gAt = wayIn(w <= reach ? w : w <= reach + wait ? reach : w - wait);
  } else if (t < lift) gAt = aSt1.xy;
  else if (t > aSt4.z) {
    // The loader takes it up the ramp. The shut doors hide it.
    gAt = wayLoad(${n(LOAD_SPEED)} * (t - aSt4.z));
    if (t > aSt4.w) gShown = false;
  } else {
    float v = t - lift, reach = dO + ${n(SIDE)};
    gAt = wayOut(v <= reach ? v : v <= reach + wait ? reach : v - wait);
  }
  return t;
}
void tugPath() {
  float cycle = aSt3.z * ${n(PERIOD)}, lead = aSt4.x;
  float u = wrapT(uLong[int(aSt3.z) - 1] - aSt3.y, cycle, lead);
  float dI = abs(aSt1.z - aSt1.x), dO = abs(aSt1.w - aSt1.x);
  float e1 = ${n(SIDE)} + dI, e2 = dO + ${n(SIDE)};
  float wait = e1 + e2 + ${n(SHUFFLE)}, swap = wait + e1;
  gShown = true;
  gUp = gYaw = 0.0;
  if (u < -swap) gAt = wayIn(-u - wait);
  else if (u >= 0.0) { gAt = wayOut(u); if (u > aSt4.y) gShown = false; }
  else {
    float p = u + swap;
    if (p < e1) gAt = wayIn(e1 - p);
    else if ((p -= e1) < e2) gAt = wayOut(p);
    else if ((p -= e2) < ${n(SHUFFLE)}) {
      if (p < ${n(SIDE)}) gAt = vec2(aSt1.w, aSt1.y - ${n(SIDE)} + p);
      else if (p < ${n(SIDE + 2 * LANE)}) gAt = vec2(aSt1.w + sign(aSt1.z - aSt1.w) * (p - ${n(SIDE)}), aSt1.y);
      else gAt = vec2(aSt1.z, aSt1.y + (p - ${n(SIDE + 2 * LANE)}));
    } else gAt = wayIn(e1 - (p - ${n(SHUFFLE)}));
  }
}
`;
// The fall of a box from the chute's foot to its slot; goods.ts has the same path.
const FALL_GLSL = /* glsl */`
attribute vec3 aSlot;
float gFall;
mat2 gSkew;
void stockPath() {
  float age = bodyPath() - aRole.y + ${n(LAND)};
  if (age < 0.0) gShown = false;
  gFall = clamp(age / ${n(LAND)}, 0.0, 1.0);
  // The box keeps the turn that it had on the belt, then lies square.
  float a = (vTag.w * 0.5 - 0.25) * (1.0 - gFall);
  gSkew = mat2(cos(a), -sin(a), sin(a), cos(a)) * aSt3.w;
}
vec3 fallAt() {
  float ease = 1.0 - (1.0 - gFall) * (1.0 - gFall);
  return vec3(mix(${n(-CAGE_OFF)}, aSlot.x, ease), mix(${n(CHUTE.low)} + vHalf.y, aSlot.y, gFall * gFall), aSlot.z * ease);
}
`;
// What a copy is: a cage body, one box of its stock, or a tugger.
const MOVE = {
  cage: { more: '', path: 'bodyPath();', place: '' },
  stock: { more: FALL_GLSL, path: 'stockPath();\nobjectNormal.xz = gSkew * objectNormal.xz;', place: '\ntransformed.xz = gSkew * transformed.xz;\ntransformed += fallAt();' },
  tug: { more: '', path: 'tugPath();', place: '' },
};
function onWay(mat: MeshStandardMaterial, kind: keyof typeof MOVE) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, long);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WAY_GLSL}${MOVE[kind].more}`)
      // A cage turns its open side to its chute.
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${MOVE[kind].path}\nmat2 gTurn = mat2(cos(gYaw), -sin(gYaw), sin(gYaw), cos(gYaw));\nobjectNormal.xz = gTurn * objectNormal.xz * aSt3.w;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${MOVE[kind].place}\ntransformed.xz *= aSt3.w;\ntransformed.xz = gTurn * transformed.xz + gAt;\ntransformed.y += gUp;\nif (!gShown) transformed.y -= 100.0;`);
  };
  mat.customProgramCacheKey = () => `hub-way-${kind}`;
  return mat;
}

const c = new Color();
function tint(g: BufferGeometry, hex: number) {
  const count = g.getAttribute('position').count, a = new Float32Array(count * 3);
  c.setHex(hex);
  for (let i = 0; i < count; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new BufferAttribute(a, 3));
  return g;
}
const bar = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number) => tint(BOX.clone().scale(w, h, d).translate(x, y, z), hex);

// A roll cage: a base on castors, four posts, rails on three sides.
// The open side is at minus x.
export function cageShape(): BufferGeometry {
  const steel = 0xb3b9c1, list = [bar(1.08, 0.05, 1.08, 0, 0.2, 0, 0x7c838d)];
  for (const z of [-0.46, 0.46]) list.push(bar(0.9, 0.16, 0.07, 0, 0.09, z, 0x22252a));
  for (const x of [-0.52, 0.52]) for (const z of [-0.52, 0.52]) list.push(bar(0.04, 1.5, 0.04, x, 0.95, z, steel));
  for (const y of [0.75, 1.25, 1.69]) {
    list.push(bar(0.03, 0.03, 1.04, 0.52, y, 0, steel));
    for (const z of [-0.52, 0.52]) list.push(bar(1.04, 0.03, 0.03, 0, y, z, steel));
  }
  return mergeGeometries(list);
}
// A tugger: a low body that drives under a cage.
export function tugShape(): BufferGeometry {
  return mergeGeometries([
    bar(0.98, 0.13, 0.72, 0, 0.09, 0, 0xb8672a),
    bar(1.02, 0.05, 0.76, 0, 0.045, 0, 0x1e2024),
    bar(0.3, 0.02, 0.3, 0, 0.165, 0, 0x2a2d33),
  ]);
}

// The four station attributes of one copy.
function station(s: Station, into: number[][]) {
  into[0].push(s.x, s.z, s.l1, s.l2);
  into[1].push(s.zin, s.zout, s.ze, s.zs);
  into[2].push(bayZ(s.bay), s.t0, s.m, CHUTES[s.l][s.k].out);
  into[3].push(s.lead, s.outLen, s.depart, s.hide);
}
// The fill adds one entry a copy to each list; more holds attributes of its own.
type More = Record<string, { size: number, list: number[] }>;
function copiesOf(geo: BufferGeometry, mat: MeshStandardMaterial, kind: keyof typeof MOVE, fill: (st: number[][], role: number[]) => void, more: More = {}) {
  const st: number[][] = [[], [], [], []], role: number[] = [];
  fill(st, role);
  st.forEach((a, i) => geo.setAttribute(`aSt${i + 1}`, new InstancedBufferAttribute(new Float32Array(a), 4)));
  geo.setAttribute('aRole', new InstancedBufferAttribute(new Float32Array(role), 4));
  for (const [name, { size, list }] of Object.entries(more)) geo.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), size));
  const mesh = new InstancedMesh(geo, onWay(mat, kind), role.length / 4);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

// The packed copies: cage bodies, their cards, tuggers, cartons and mailers.
interface Packs { cages: Pack, cards: Pack, tugs: Pack, stock: Pack[] }
let packs: Packs;
// The stock of each cage body in each mesh: its first copy, and when each box lands.
const loads: { from: number, lands: number[] }[][] = [[], []];
// Each stocked box's mesh and its copy there.
const places = new Map<string, { mesh: number, i: number }>();
/** Takes box j out of one cage body's stock, or puts it back. */
export function showStock(station: number, j: number, body: number, on: boolean) {
  const { mesh, i } = places.get(`${station},${j},${body}`)!;
  // A box that never lands never shows.
  packs.stock[mesh].set('aRole', i, 1, on ? stockAt(STATIONS[station], j) : 1e9);
}

const here = way();
function packCages(view: View, run: number) {
  const { cages, cards, tugs, stock } = packs, all = [cages, cards, tugs, ...stock];
  for (const p of all) p.clear();
  STATIONS.forEach((s, i) => {
    for (let b = 0; b < 2; b++) {
      let at = run;
      // A hidden body comes back at the row of empties.
      if (bodyAge(s, b, at) > s.hide && bodyAge(s, b, at += AHEAD) > s.hide) continue;
      bodyAt(s, b, at, here);
      if (!view.sees(here.x, here.y + 0.9, here.z, 1.6 + SLACK)) continue;
      const body = i * 2 + b, age = bodyAge(s, b, at) + LAND + AHEAD;
      cages.add(body); cards.add(body);
      loads.forEach((list, k) => {
        const { from, lands } = list[body];
        let n = 0;
        while (n < lands.length && lands[n] <= age) n++;
        if (n) stock[k].add(from, n);
      });
    }
    let at = run;
    if (tugAge(s, at) > s.outLen && tugAge(s, at += AHEAD) > s.outLen) return;
    tugAt(s, at, here);
    if (view.sees(here.x, 0.1, here.z, 0.7 + SLACK)) tugs.add(i);
  });
  for (const p of all) p.send();
}

// A still cage takes the same steel, with no path.
export const still = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.6 });

export function buildCages(scene: Scene) {
  const cages = copiesOf(cageShape(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.6 }), 'cage', (st, role) => {
    for (const s of STATIONS) for (let b = 0; b < 2; b++) { station(s, st); role.push(b, 0, 0, 0); }
  });
  const tugs = copiesOf(tugShape(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 }), 'tug', (st, role) => {
    for (const s of STATIONS) { station(s, st); role.push(0, 0, 0, 0); }
  });
  // The cards of a cage show the code of its chute.
  const code: number[] = [];
  const cards = copiesOf(cardShape(), new MeshStandardMaterial({ color: 0x14171b, roughness: 0.5 }), 'cage', (st, role) => {
    for (const s of STATIONS) for (let b = 0; b < 2; b++) { station(s, st); role.push(b, 0, 0, 0); code.push(ROUTES[s.l][s.k].code, ROUTES[s.l][s.k].band); }
  }, { aCode: { size: 2, list: code } });
  boardSkin(cards.material, 6, CARD);
  for (const m of [cages, tugs]) (m.material as MeshStandardMaterial).userData.own = true;
  scene.add(cages, tugs, cards);
  // The stock: each box takes over from its parcel at the chute's foot.
  const stocks = [false, true].map((bag, mesh) => {
    const slot: number[] = [], tag: number[] = [];
    const stock = copiesOf(bag ? bagShape() : cartonShape(), new MeshStandardMaterial({ map: bag ? null : mats.card.map }), 'stock', (st, role) => {
      // The boxes of one body stand in a row, in the order they land.
      STATIONS.forEach((s, n) => {
        const full = pile(s);
        for (let b = 0; b < 2; b++) {
          const lands: number[] = [];
          loads[mesh].push({ from: role.length / 4, lands });
          full.forEach((at, j) => {
            if (at.kind < CARTONS === bag) return;
            station(s, st);
            places.set(`${n},${j},${b}`, { mesh, i: role.length / 4 });
            role.push(b, stockAt(s, j), 0, 0);
            lands.push(stockAt(s, j));
            slot.push(at.x, at.y, at.z);
            tag.push(...boxTag(ROUTES[s.l][s.k], at.kind, at.seed));
          });
        }
      });
    }, { aSlot: { size: 3, list: slot }, aBox: { size: 2, list: tag } });
    boxSkin(stock.material, bag);
    scene.add(stock);
    return new Pack(stock);
  });
  packs = { cages: new Pack(cages), cards: new Pack(cards), tugs: new Pack(tugs), stock: stocks };
  onPack(packCages);
  copies(scene, cageShape(), still, IDLE.map(s => ({ x: s.x, y: 0, z: s.z, ry: s.out > 0 ? 0 : Math.PI })));
}
