// @ts-check
// Sonder: the field of towers, near to far.
// A few near towers at full detail frame a deep field of far towers.
// Every tower has a slot in the room book, so every window lives.
import {
  Group, Mesh, InstancedMesh, InstancedBufferAttribute, PlaneGeometry, MeshStandardMaterial, ShaderMaterial,
  Matrix4, Quaternion, Vector3, Vector4, Color, Frustum, Box3, Points, BufferGeometry, BufferAttribute, AdditiveBlending,
} from 'three';
import { baysAt, makeVanTower, vanTowerFar, surfacePatch, VAN_TOWERS, VAN_PAINT, FLOOR_H } from '../shared/megacity/vancouver.js';
import { roomPatch, roomUniforms, slabPatch, decorPatch, ROOM_FAR } from '../shared/megacity/near/rooms.js';
import { SKY } from '../shared/sky.js';
import { TARP } from '../shared/tarp.js';
import { pruneGLSL } from '../shared/glsl-prune.js';
import { makeBuildTower } from './van-build-tower.js';
import { useAt } from '../shared/megacity/near/uses.js';
import { bayShape } from './van-bay-shape.js';
import { makeMegacity } from '../shared/megacity/city.js';
import { makeNorthShore } from './northshore.js';
import { balconyBands, cityBatch } from './visibility.js';

/** The near towers' places. The first is the hero; turn is the most each one turns. */
export const NEAR = [
  { x: 0, z: -60, turn: 0.6, seed: 11 },
  { x: -42, z: -155, turn: 0.75, seed: 23 },
  { x: 44, z: -205, turn: 0.75, seed: 37 },
  { x: 92, z: -140, turn: 0.75, seed: 51 },
];
/**
 * A near tower's turn on a visit, in radians.
 * The hero stands square on one visit in three; the others always stand at an angle.
 */
export const turnAt = (visit, i) => {
  const h = k => { const v = Math.sin(visit * 91.7 + i * 47.3 + k * 12.9) * 43758.5453; return v - Math.floor(v); };
  if (i === 0 && visit % 3 === 0) return 0;
  return (h(1) < 0.5 ? -1 : 1) * NEAR[i].turn * (0.35 + 0.65 * h(2));
};
/** The near towers' kinds on a visit: each visit moves one kind on. The hero is never a pair (two stacks on one podium; Tom, 2026-12-15). */
export const kindsAt = visit => { const k = Object.keys(VAN_TOWERS), hero = k.filter(x => x !== 'pair'); return NEAR.map((_, i) => i ? k[(visit + i) % k.length] : hero[visit % hero.length]); };
/** The hero's floors: it stands over its neighbours on every visit. */
export const heroFloors = visit => 46 + (visit * 3) % 7;
/** The model hero is 106 m tall; its neighbours size themselves to this many floors. */
const MAIN_FLOORS = 38;
/**
 * Floors to add to a near tower's own.
 * The second tower stands at about 60% of the hero in the picture; the others stay lower.
 * `hero`: the hero's own floors, for a hero that brings them.
 */
const floorsAt = (visit, i, own, hero = heroFloors(visit)) => {
  return (i === 0 ? hero : i === 1 ? Math.round(hero * 0.7) : Math.min(own, Math.round(hero * 0.5))) - own;
};
/** The far field: how deep it runs, and the most towers it holds. */
export const FIELD = { near: 290, far: 2300, most: 210 };
/** Balcony things a near tower hides under two pixels: name, and the metres one pixel spans where it vanishes. */
const SMALL = /** @type {const} */ ([['decor', 0.15], ['folk', 0.6]]);
/** The far ring is cut into this many slices, each its own mesh. */
const SLICES = 16;
/** The far field per tier: near towers shown, far towers shown. */
export const TIERS = { high: [4, 210], medium: [4, 135], low: [2, 70] };

// Red aircraft lights: a slow, deep swell with a wide halo; they never go out.
const BEACON_VS = /* glsl */`
attribute float aBeat;
uniform float uRoomT, uHazeD;
varying float vK;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(9000.0 / -mv.z, 8.0, 56.0);
  // The beat rolls outward, so the far city answers late.
  float b = 0.5 + 0.5 * sin(uRoomT * 0.42 - aBeat);
  vK = (0.1 + 0.9 * b * b * b * b) * exp(mv.z * uHazeD * 0.6);
}`;
const BEACON_FS = /* glsl */`
varying float vK;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.07, 0.15, r)) * 2.6 + 0.9 * pow(max(1.0 - r, 0.0), 2.2);
  gl_FragColor = vec4(vec3(1.0, 0.05, 0.025) * a * vK, 1.0);
}`;
const FAR_VS = /* glsl */`
attribute vec2 aCell;
attribute float aGlass, aBay;
attribute vec4 aSlot;
attribute vec3 aShape;
varying vec2 vCell;
varying float vGlass, vTint;
flat varying float vBay;
flat varying vec4 vSlot;
varying vec3 vW, vN;
void main() {
  // aShape: floors cut from the middle, podium height, glass tint.
  vec3 p = position;
  vec2 cell = aCell;
  float g = (p.y - aShape.y) / 3.0;
  if (g > 2.01) {
    p.y -= aShape.x * 3.0;
    // Only a face that starts on the podium loses cells; a top stack drops whole.
    if (cell.y >= 0.0 && g - cell.y < 1.0) cell.y -= aShape.x;
  }
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vCell = cell;
  vTint = aShape.z;
  vGlass = aGlass;
  vBay = aBay;
  vSlot = aSlot;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FAR_FS = /* glsl */`
uniform vec3 uFogC, uAmb, uGlass, uSlab, uStone, uRoof, uSheen, uWall, uSpan;
uniform float uHazeD, uHazeH;
varying vec2 vCell;
varying float vGlass, vTint;
flat varying float vBay;
flat varying vec4 vSlot;
varying vec3 vW, vN;
${ROOM_FAR}
${SKY}
${TARP}
// A soft box: 1 inside lo to hi, eased over e.
float fBox(vec2 q, vec2 lo, vec2 hi, vec2 e) {
  return smoothstep(lo.x - e.x, lo.x + e.x, q.x) * smoothstep(hi.x + e.x, hi.x - e.x, q.x) * smoothstep(lo.y - e.y, lo.y + e.y, q.y) * smoothstep(hi.y + e.y, hi.y - e.y, q.y);
}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  vec3 c;
  if (vGlass > 0.25) {
    vec2 foot = fwidth(vCell), q = fract(vCell), e = max(foot, vec2(0.03));
    float far = smoothstep(0.35, 0.9, max(foot.x, foot.y));
    bool tower = vGlass > 0.75;
    // Bay kinds: 0 balcony glass, 1 punched window, 2 solid wall.
    float bay = tower ? vBay : 0.0;
    vec2 lo = bay > 0.5 ? vec2(0.16, 0.3) : vec2(0.05, 0.04), hi = bay > 0.5 ? vec2(0.84, 0.82) : vec2(0.95, 0.86);
    // Windows of one room run on as one band of light.
    vec2 cid = floor(vCell);
    if (bay < 0.5 && cid.x >= 0.0 && cid.x < vSlot.z) {
      vec3 sh = rmShape(vSlot, cid.x, cid.y);
      if (sh.x > 0.5) lo.x = 0.0;
      if (sh.x < sh.y - 1.5) hi.x = 1.0;
    }
    float glass = bay > 1.5 ? 0.0 : fBox(q, lo, hi, e);
    vec4 w = rmFarWindow(vCell, foot, vSlot);
    // The lamp sits off-centre: the window is brightest round it.
    vec2 id = floor(vCell);
    float h1 = rmHash(id + vSlot.xy * 1.7), h2 = rmHash(id.yx + vSlot.yx * 2.3);
    vec2 lamp = vec2(mix(lo.x, hi.x, 0.25 + 0.5 * h1), mix(lo.y, hi.y, 0.55 + 0.35 * h2));
    float spot = 0.45 + 1.1 * exp(-dot((q - lamp) * vec2(1.6, 2.2), (q - lamp) * vec2(1.6, 2.2)) * 6.0);
    // The room's floor and lower wall sit darker than the ceiling.
    spot *= 0.55 + 0.45 * smoothstep(lo.y, hi.y, q.y);
    // Most homes glow warm white; strong colours are rare.
    float lum = dot(w.rgb, vec3(0.3, 0.55, 0.15));
    vec3 room = mix(w.rgb, lum * vec3(1.15, 0.92, 0.7), 0.65) * mix(spot * glass, 1.0, far);
    // A balcony's frosted rail dims the lower third, with a bright top bar.
    float rail = bay < 0.5 && tower ? 1.0 - smoothstep(0.33 - e.y, 0.33 + e.y, q.y) : 0.0;
    float bar = bay < 0.5 && tower ? fBox(q, vec2(0.0, 0.33), vec2(1.0, 0.355), e) : 0.0;
    room *= 1.0 - 0.6 * rail * (1.0 - far);
    // The slab edge: deeper on a balcony floor.
    float sT = bay < 0.5 ? 0.86 : 0.9;
    float slab = tower ? smoothstep(sT - e.y, sT + e.y, q.y) : 0.0;
    slab = mix(slab, tower ? 0.3 : 0.0, far);
    // Glass tint per tower: green, blue-green, blue, grey.
    vec3 tint = vTint < 0.55 ? vec3(0.08, 0.15, 0.15) : vTint < 0.8 ? vec3(0.1, 0.13, 0.14) : vTint < 0.93 ? vec3(0.07, 0.13, 0.16) : vec3(0.06, 0.11, 0.16);
    vec3 skin = bay > 1.5 ? uWall : bay > 0.5 ? uSpan : tint;
    vec3 base = tower ? mix(skin, tint, glass * (1.0 - step(1.5, bay))) : uStone;
    // Thin dark mullions part the window wall.
    float mul = tower && bay < 1.5 ? (1.0 - smoothstep(0.0, 2.0 * e.x, min(q.x, 1.0 - q.x))) * (1.0 - far) : 0.0;
    base *= 1.0 - 0.5 * mul;
    // White slab edges catch the city glow.
    base = mix(base, uSlab * 3.0, max(slab, bar * 0.6 * (1.0 - far)));
    float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    float show = mix(glass, bay > 1.5 ? 0.0 : bay > 0.5 ? 0.35 : 0.7, far);
    c = base * uAmb * (0.7 + 0.3 * n.y) * (1.0 - 0.7 * show * w.a) + room * (bay > 1.5 ? 0.0 : mix(1.0, bay > 0.5 ? 0.5 : 1.0, far)) + uSheen * uGlassR * fres * glass * (1.0 - slab) * 0.5;
    // The glass shows the sky; the slab edges catch the city's glow.
    c += uFogC * (0.6 + 2.5 * fres) * glass * step(bay, 0.5) * (1.0 - slab) * (1.0 - w.a * 0.5);
    c += uSlab * slab * 0.014 * step(bay, 1.5);
    // The room below lights the slab edge from under it.
    c += uSlab * rmFarLight(vCell, vSlot) * slab * 0.35 * step(bay, 1.5);
    // One tower in six has a run of floors under a scaffold sheet.
    float wh = rmHash(vSlot.xy * 0.37 + 5.0);
    if (tower && wh < 0.17) {
      float a = floor(vSlot.w * (0.1 + 0.5 * fract(wh * 71.0))), b = min(a + 6.0 + floor(11.0 * fract(wh * 171.0)), vSlot.w);
      float in1 = smoothstep(a - e.y, a + e.y, vCell.y) * smoothstep(b + e.y, b - e.y, vCell.y);
      vec2 m = vCell * vec2(3.2, 2.9), uv = vec2(vCell.x / 12.0, (vCell.y - a) / (b - a));
      float grime = tpGrime(uv), thick = tpThick(uv, grime, 3.0, vec2(280.0, 190.0));
      // The sheet bellies between its ties and creases down from them.
      vec2 by = fract(m / vec2(2.5, 2.0)), bw = fwidth(m / vec2(2.5, 2.0));
      float belly = sin(by.x * 3.14159) * sin(by.y * 3.14159), crease = tpNoise(vec2(m.x * 2.6 + tpNoise(m * 0.5) * 3.0, m.y * 0.35 + wh * 90.0));
      vec2 tb = min(by, 1.0 - by) * vec2(2.5, 2.0);
      float tube = 1.0 - 0.3 * (1.0 - min(smoothstep(0.03, 0.12 + bw.x * 2.5, tb.x), smoothstep(0.03, 0.12 + bw.y * 2.0, tb.y)));
      // Work lamps stand behind it here and there.
      vec2 lc = m / vec2(7.5, 6.0), lq = fract(lc) - 0.5;
      float lamp = step(0.62, rmHash(floor(lc) + wh * 50.0)) * exp(-dot(lq * vec2(1.5, 1.9), lq * vec2(1.5, 1.9)) * 9.0);
      vec3 sheet = vec3(0.5, 0.52, 0.5) * (uAmb * (0.55 + 0.5 * crease + 0.25 * belly) + uSheen * 0.25 * crease) * (1.0 - 0.35 * grime) * tube;
      sheet += TP_TINT * (vec3(1.0, 0.74, 0.42) * lamp * 0.55 + room * 0.12) * thick * tube;
      c = mix(c, sheet, in1);
    }
  } else if (vGlass > 0.1) {
    // The parapet: the white slab edge round the roof.
    c = uSlab * uAmb * 2.0 * (0.7 + 0.3 * n.y);
  } else {
    c = uRoof * uAmb;
  }
  c = mix(c, uFogC, skHaze(cameraPosition, vW, uHazeD, uHazeH));
  gl_FragColor = vec4(c, 1.0);
}`;

// A geometry that shares another's buffers, so each slice holds its own instance data.
function sharedGeometry(g) {
  const o = new BufferGeometry();
  o.setIndex(g.index);
  for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.attributes[k]);
  for (const gr of g.groups) o.addGroup(gr.start, gr.count, gr.materialIndex);
  return o;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// True where a slot's texel is a real window of one of the faces.
// A wall bay is no window.
const windowsOf = faces => (f, c) => faces.some(fc => c >= fc.col0 && c < fc.col0 + fc.cols.length && f < fc.floors && baysAt(fc, f)[c - fc.col0].kind !== 'wall');

/**
 * Sorts a face's glass by the use of the room behind each window.
 * A face with more than one use gets a grid, with one geometry group for each use.
 * @returns {(import('../shared/megacity/near/uses.js').RoomUse | '')[]} One use for each group.
 */
function splitGlass(f, plans, cols, keep) {
  const n = f.cols.length, cells = new Map();
  for (let y = 0; y < f.floors; y++) for (let c = 0; c < n; c++) {
    const use = useAt(plans[(y * cols + f.col0 + c) * 4 + 2]);
    if (!cells.has(use)) cells.set(use, []);
    cells.get(use).push([c, y]);
  }
  const uses = [...cells.keys()];
  if (uses.length < 2) return uses.length ? uses : [''];
  // A bent face keeps its curve and the whole shader.
  if (f.bend) return [''];
  const g = keep(new PlaneGeometry(f.width, f.floors * f.floorH, n, f.floors)), idx = [];
  g.translate(f.width / 2, f.floors * f.floorH / 2, 0);
  g.clearGroups();
  uses.forEach((use, i) => {
    g.addGroup(idx.length, cells.get(use).length * 6, i);
    for (const [c, y] of cells.get(use)) {
      // The plane's rows run down from the top.
      const a = (f.floors - 1 - y) * (n + 1) + c, b = a + n + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  });
  g.setIndex(idx);
  f.mesh.geometry = g;
  return uses;
}

/**
 * Gives one near tower its rooms: a book slot, lit glass, lit slabs.
 * @returns {any} The tower's slot.
 */
export function dressTower(t, U, keep, book, life) {
  const slot = book.alloc(t.cols, t.floors);
  // The floor plans: each window looks into its room, and a room is one home.
  const shell = book.setPlan(slot, t.plans);
  life.add(slot, windowsOf(t.faces), (f, c) => t.plans[(f * t.cols + c) * 4 + 3] % 1024, (f, c) => Math.floor(t.plans[(f * t.cols + c) * 4 + 2] % 256 / 32));
  // The furniture follows each room's light, so it comes after the lights.
  t.homes = book.furnish(slot, t.plans);
  t.mains = { value: 1 };
  for (const f of t.faces) {
    const glass = { ...roomUniforms(book, U.uRoomT, new Vector4(slot.x0 + f.col0, slot.y0, f.cols.length, f.floors), new Vector4(f.pitch, f.glassW, f.floorH, f.sill), U.uSheen, ((Math.round(f.rotY / (Math.PI / 2)) % 4) + 4) % 4, new Vector3(shell.x + f.col0 * 2, shell.y, slot.x0)), uMains: t.mains };
    // The light glass shows first; the full one waits beside it.
    f.lite = keep(f.mesh.material.clone());
    roomPatch(f.lite, glass, true);
    // Each use of a room has its own program.
    const uses = splitGlass(f, t.plans, t.cols, keep), base = f.mesh.material;
    const full = uses.map((use, i) => { const m = i ? keep(base.clone()) : base; roomPatch(m, glass, false, use); return m; });
    f.full = full.length > 1 ? full : full[0];
    f.mesh.material = f.full;
  }
  // Each tower's slabs take light from its own rooms.
  // String-light halos twinkle on the scene's clock.
  const halo = t.group.getObjectByName('halos');
  if (halo) halo.material.uniforms.uRoomT = U.uRoomT;
  // The figures on the balconies share the rooms' texture.
  const folk = t.group.getObjectByName('folk');
  if (folk) folk.material.uniforms.tFolk = book.folkU;
  const slabs = t.group.getObjectByName('slabs');
  slabs.material = keep(slabs.material.clone());
  const whole = { ...roomUniforms(book, U.uRoomT, new Vector4(slot.x0, slot.y0, slot.cols, slot.floors), new Vector4(), U.uSheen), uMains: t.mains };
  slabPatch(slabs.material, { ...whole, tLamp: { value: t.porch } });
  // The room behind and the lamps beside light what stands on a balcony.
  const decor = t.group.getObjectByName('decor');
  if (decor) decorPatch(decor.material, whole);
  // The room light replaces the concrete patch: put it back on top.
  surfacePatch(slabs.material, 'concrete');
  return slot;
}

/**
 * Builds the field and gives every window a life.
 * @param {Record<string, { value: any }>} U The scene's uniforms: uFogC, uSky, uCam, uSheen, uAmb, uHazeD, uHazeH, uRoomT.
 * @param {(o: any) => any} keep
 * @param {ReturnType<import('../shared/megacity/near/rooms.js').makeRoomBook>} book
 * @param {ReturnType<import('./life.js').makeLife>} life
 * @param {{ seed?: number, city?: boolean, visit?: number, terrace?: boolean, main?: any }} [o] `main`: the hero: 'bay' (van-bay-shape.js) or a loaded model (van-build-tower.js).
 */
/** The far city's tallest tower, in metres; Vancouver's tallest is about 200 m. */
const CITY_CAP = 230;
/**
 * Shrinks each tall Megacity instance to Vancouver scale, keeping its foot in place.
 * A soft cap keeps the skyline ragged, not flat.
 * @param {Group} g
 */
function capCity(g) {
  const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), S = new Vector3();
  g.traverse(o => {
    if (!(o instanceof InstancedMesh)) return;
    o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
    const top = o.geometry.boundingBox.max.y;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, M);
      M.decompose(P, Q, S);
      const h = top * S.y, cap = CITY_CAP * (0.62 + 0.38 * ((Math.sin(P.x * 0.37 + P.z * 0.11) * 43758.5) % 1 + 1) % 1);
      if (h < cap * 0.5) continue;
      // tanh eases tall towers toward the cap; short ones barely change.
      const f = cap * Math.tanh(h / cap) / h;
      o.setMatrixAt(i, M.compose(P, Q, S.multiplyScalar(f)));
    }
    o.instanceMatrix.needsUpdate = true;
  });
}

/**
 * The city ground: near black, with a faint warm grid of streets far out.
 * @param {Record<string, { value: any }>} U The scene's uniforms.
 * @param {<T>(x: T) => T} keep
 */
const groundMat = (U, keep) => keep(new ShaderMaterial({
  fog: false,
  uniforms: { uFogC: U.uFogC, uAmb: U.uAmb, uHazeD: U.uHazeD, uHazeH: U.uHazeH },
  vertexShader: /* glsl */`
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: pruneGLSL(/* glsl */`
uniform vec3 uFogC, uAmb;
uniform float uHazeD, uHazeH;
varying vec3 vW;
${SKY}
void main() {
  vec3 c = vec3(0.012, 0.013, 0.015) + uAmb * 0.08;
  // Streets every 90 m; a line under a pixel fades, so it never shimmers.
  vec2 q = vW.xz / 90.0, fw = fwidth(q);
  vec2 g = 1.0 - smoothstep(vec2(0.0), fw * 3.0 + 0.04, 1.0 - abs(fract(q) - 0.5) * 2.0);
  float street = max(g.x, g.y) * clamp(0.06 / max(fw.x, fw.y), 0.0, 1.0);
  // The streets show only past the field, under the far city.
  street *= smoothstep(400.0, 900.0, length(vW.xz - cameraPosition.xz));
  c += vec3(1.0, 0.62, 0.3) * street * 0.05;
  c = mix(c, uFogC, skHaze(cameraPosition, vW, uHazeD, uHazeH));
  gl_FragColor = vec4(c, 1.0);
}`),
}));

export function makeField(U, keep, book, life, { seed = 604, city: withCity = true, visit = 0, terrace = false, main = null } = {}) {
  const group = new Group(), r = rng(seed);
  /** @type {{ kind: string, slot: any, faces: any[], plans: any, balconies: any[], group: Group, bands: ReturnType<typeof balconyBands>, near: true, small?: any, held?: boolean, half?: number }[]} */
  const near = [];
  const kinds4 = kindsAt(visit);
  let shown = NEAR.length, lite = false;
  const distant = new Set();
  const glaze = (t, light = lite || distant.has(t)) => {
    for (const f of t.faces) f.mesh.material = light ? f.lite : f.full;
  };
  // Builds the next near tower; the page calls it between frames as it loads.
  const addNear = () => {
    const i = near.length, n = NEAR[i];
    if (!n) return null;
    const spec = VAN_TOWERS[kinds4[i]], own = !i && main;
    const t = own && main !== 'bay' ? makeBuildTower(keep, U, book, life, main)
      : own ? makeVanTower(keep, 'bay', n.seed, { terrace, shape: bayShape() })
      : makeVanTower(keep, kinds4[i], n.seed + visit * 7, { extra: floorsAt(visit, i, spec.floors + (spec.upper ?? 0), main ? MAIN_FLOORS : undefined), terrace: !i && terrace });
    const slot = t.slot ?? dressTower(t, U, keep, book, life);
    t.group.position.set(n.x, 0, n.z);
    t.group.rotation.y = turnAt(visit, i);
    t.group.visible = i < shown;
    group.add(t.group);
    // A tap finds its tower from the mesh it lands on.
    t.group.traverse(o => { o.userData.tower = i; });
    const tower = { kind: own ? t.kind : kinds4[i], slot, homes: t.homes, faces: t.faces, plans: t.plans, balconies: t.balconies, mains: t.mains, group: t.group, near: /** @type {true} */ (true), top: t.top, podiumH: t.podiumH, podium: t.podium, cx: t.cx };
    const entry = { ...tower, bands: balconyBands(t.group) };
    near.push(entry);
    glaze(entry);
    return entry;
  };
  addNear();

  /* ---------- the far field ---------- */
  // Towers scatter in clusters with gaps, not in rows.
  // Each district has its own street grid; the grids bend across the city.
  const spots = [], blob = (x, z) => Math.sin(x * 0.011 + 1.7) * Math.cos(z * 0.008 - 0.4) + 0.6 * Math.sin((x + z) * 0.019);
  const gridAt = (x, z) => 0.5 * Math.sin(x * 0.0045 + 0.8) * Math.cos(z * 0.0031 + 0.3) + 0.25 * Math.sin(z * 0.006);
  for (let tries = 0; tries < 9000 && spots.length < 400; tries++) {
    // One third of a ring round the hero; two turned copies close it.
    const R = 235 + (FIELD.far - 235) * Math.pow(r(), 1.45), a = (r() * 2 - 1) * 1.03;
    const x = NEAR[0].x + Math.sin(a) * R, z = NEAR[0].z - Math.cos(a) * R;
    // Dense blocks keep towers close; thin blocks leave plazas and parks.
    const dense = blob(x, z), gap = 60 + 44 * (1 - Math.min(1, Math.max(0, dense * 0.5 + 0.5)));
    if (dense < -0.9 && r() < 0.8) continue;
    if (NEAR.some(n => Math.hypot(n.x - x, n.z - z) < 80)) continue;
    if (spots.some(o => Math.hypot(o.x - x, o.z - z) < gap)) continue;
    spots.push({ x, z, rank: r(), turn: gridAt(x, z) + Math.floor(r() * 4) * Math.PI / 2 + (r() - 0.5) * 1.1 });
  }
  // The nearest spots first, then the most the field holds.
  spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const keepN = Math.min(spots.length, FIELD.most);
  const kinds = Object.keys(VAN_TOWERS), byKind = new Map(kinds.map(k => [k, []]));
  for (const s of spots.slice(0, keepN)) byKind.get(kinds[Math.floor(r() * kinds.length)]).push(s);
  const farMat = keep(new ShaderMaterial({
    vertexShader: FAR_VS, fragmentShader: pruneGLSL(FAR_FS), fog: false,
    uniforms: {
      ...roomUniforms(book, U.uRoomT, new Vector4(), new Vector4(), U.uSheen),
      uFogC: U.uFogC, uAmb: U.uAmb, uHazeD: U.uHazeD, uHazeH: U.uHazeH, uSheen: U.uSheen,
      uGlass: { value: new Color(VAN_PAINT.glass) }, uSlab: { value: new Color(VAN_PAINT.slab) },
      uStone: { value: new Color(VAN_PAINT.stone) }, uRoof: { value: new Color(VAN_PAINT.roof) },
      uWall: { value: new Color(VAN_PAINT.wall) }, uSpan: { value: new Color(VAN_PAINT.spandrel) },
    },
  }));
  /** @type {{ mesh: InstancedMesh, towers: { slot: any, faces: any[], rank: number, at: Vector3, height: number, box: Box3 }[] }[]} */
  const far = [];
  const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(1, 1, 1), UP = new Vector3(0, 1, 0);
  const beacons = { pos: [], beat: [] };
  for (const [kind, list] of byKind) {
    if (!list.length) continue;
    // The far rank decides who stays on a lower tier.
    list.sort((a, b) => a.rank - b.rank);
    const model = vanTowerFar(keep, kind, 1);
    model.geometry.computeBoundingBox();
    // One mesh per slice of the ring: a slice out of view draws nothing.
    const slices = Array.from({ length: SLICES }, () => []);
    for (const s of list) {
      // A quarter of the towers grow; the rest drop some floors.
      const h1 = (s.rank * 7.31) % 1, h2 = (s.rank * 3.17) % 1;
      const cut = h2 < 0.25 ? -Math.round(4 + h1 * 14) : Math.floor(h1 * (model.cut + 1)), grow = Math.max(0, -cut);
      const slot = book.alloc(model.cols, model.floors + grow);
      // Each tower drops some floors and takes its own glass.
      const tint = (s.rank * 13.7) % 1, height = model.height - cut * FLOOR_H, win = windowsOf(model.faces);
      // Added floors repeat the plan of the floors under them.
      life.add(slot, (f, c) => win(f >= 3 + grow ? f - grow : Math.min(f, 2), c));
      // The copies share the rooms, so the ring costs no book space.
      for (let k = 0; k < 3; k++) {
        const w = k * Math.PI * 2 / 3, dx = s.x - NEAR[0].x, dz = s.z - NEAR[0].z;
        P.set(NEAR[0].x + dx * Math.cos(w) + dz * Math.sin(w), 0, NEAR[0].z - dx * Math.sin(w) + dz * Math.cos(w));
        M.compose(P, Q.setFromAxisAngle(UP, s.turn + w), S);
        const at = P.clone(), turn = Math.atan2(at.x - NEAR[0].x, at.z - NEAR[0].z);
        slices[Math.min(SLICES - 1, Math.floor((turn / (Math.PI * 2) + 0.5) * SLICES))].push({ m: M.clone(), slot, rank: s.rank, at, height, cut, tint });
        // Under half of the towers carry a light.
        if ((s.rank * 97 + k * 0.37) % 1 < 0.45) { beacons.pos.push(P.x, height + 6.5, P.z); beacons.beat.push(Math.hypot(dx, dz) * 0.0016 + s.rank * 0.5); }
      }
    }
    for (const items of slices) {
      if (!items.length) continue;
      // Rank order inside a slice: a lower tier keeps the first of them.
      items.sort((a, b) => a.rank - b.rank);
      const mesh = new InstancedMesh(keep(sharedGeometry(model.geometry)), farMat, items.length);
      const slots = new Float32Array(items.length * 4), shapes = new Float32Array(items.length * 3), towers = [];
      items.forEach((it, j) => {
        mesh.setMatrixAt(j, it.m);
        slots.set([it.slot.x0, it.slot.y0, it.slot.cols, it.slot.floors], j * 4);
        shapes.set([it.cut, model.podiumH, it.tint], j * 3);
        const box = model.geometry.boundingBox.clone().applyMatrix4(it.m);
        box.max.y += Math.max(0, -it.cut * FLOOR_H);
        towers.push({ slot: it.slot, faces: model.faces, rank: it.rank, at: it.at, height: it.height, box });
      });
      mesh.geometry.setAttribute('aSlot', new InstancedBufferAttribute(slots, 4));
      mesh.geometry.setAttribute('aShape', new InstancedBufferAttribute(shapes, 3));
      mesh.computeBoundingSphere();
      mesh.userData.kind = kind;
      mesh.userData.far = far.length;
      group.add(mesh);
      far.push({ mesh, towers });
    }
  }

  const lightG = keep(new BufferGeometry());
  lightG.setAttribute('position', new BufferAttribute(new Float32Array(beacons.pos), 3));
  lightG.setAttribute('aBeat', new BufferAttribute(new Float32Array(beacons.beat), 1));
  const lights = new Points(lightG, keep(new ShaderMaterial({ vertexShader: BEACON_VS, fragmentShader: BEACON_FS, uniforms: { uRoomT: U.uRoomT, uHazeD: U.uHazeD }, transparent: true, depthWrite: false, blending: AdditiveBlending })));
  lights.name = 'beacons';
  group.add(lights);

  /* ---------- the ground and the far city ---------- */
  // The North Shore mountains face the opening view, past the far city.
  const shore = makeNorthShore(U, keep, NEAR[0]);
  group.add(shore.land, shore.lights);
  // The ground runs south from the shore, so the inlet shows past it.
  const reach = 7000, edge = shore.shoreZ - NEAR[0].z;
  const ground = new Mesh(keep(new PlaneGeometry(14000, reach - edge)), groundMat(U, keep));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = NEAR[0].z + (reach + edge) / 2;
  group.add(ground);
  let city = null;
  // The Megacity and its two turned copies, each with the box it fills.
  /** @type {{node: Group, box: Box3, batches: ReturnType<typeof cityBatch>[]}[]} */
  const copies = [];
  if (withCity) {
    // The Megacity's towers and downtown, past the field, soft in the haze.
    city = makeMegacity(U, keep, { districts: ['tower', 'down'], props: false, alive: U.uRoomT });
    // Its grid runs ahead along (0.6, -0.8); turn it to run along -z.
    city.group.rotation.y = Math.atan2(0.6, 0.8);
    // Far blocks show points of light.
    city.u.uWinRows.value = 1;
    city.group.position.z = -500;
    // Vancouver scale: each tower shrinks to under about 230 m.
    capCity(city.group);
    group.add(city.group);
    copies.push({ node: city.group, box: null, batches: [] });
    // Two turned copies close the horizon behind the viewer.
    for (const k of [1, 2]) {
      const pivot = new Group(), copy = city.group.clone();
      pivot.position.copy(group.position).setZ(NEAR[0].z);
      pivot.rotation.y = k * Math.PI * 2 / 3;
      copy.position.z -= NEAR[0].z;
      pivot.add(copy);
      group.add(pivot);
      copies.push({ node: pivot, box: null, batches: [] });
    }
  }

  const bounds = new Map();
  group.updateMatrixWorld(true);
  for (const c of copies) {
    c.box = new Box3().setFromObject(c.node);
    c.node.traverse(o => {
      if (!(o instanceof InstancedMesh)) return;
      // Copies share the vehicle vertices, but not their route order.
      const run = o.geometry.getAttribute('aRun');
      if (run) {
        o.geometry = keep(sharedGeometry(o.geometry));
        o.geometry.setAttribute('aRun', run.clone());
      }
      c.batches.push(cityBatch(o, bounds));
    });
  }
  const FRUSTUM = new Frustum(), PV = new Matrix4();
  let share = 1;
  // A mid tower in the picture, with the floors it shows; nearer ones come up more.
  const E = new Vector3();
  const inView = camera => {
    const seen = [];
    for (const f of far) for (let i = 0; i < f.mesh.count; i++) {
      const t = f.towers[i], d = Math.hypot(t.at.x - camera.position.x, t.at.z - camera.position.z);
      if (d > 1300) continue;
      E.set(t.at.x, t.height / 2, t.at.z).applyMatrix4(camera.matrixWorldInverse);
      if (E.z > -camera.near) continue;
      E.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(E.x) > 1.02) continue;
      const foot = E.set(t.at.x, 0, t.at.z).project(camera).y, head = E.set(t.at.x, t.height, t.at.z).project(camera).y;
      const a = Math.max(0, (-1 - foot) / (head - foot)), b = Math.min(1, (1 - foot) / (head - foot));
      if (b > a) seen.push({ d, slot: t.slot, f0: Math.floor(a * (t.slot.floors - 1)), f1: Math.floor(b * (t.slot.floors - 1)) });
    }
    if (!seen.length) return null;
    seen.sort((a, b) => a.d - b.d);
    return seen[Math.floor(Math.random() ** 1.4 * Math.min(seen.length, 16))];
  };

  return {
    group, near, far, city, shore, addNear, inView,
    /** Light rooms (true) or full rooms (false), for every near tower. @param {boolean} on */
    set lite(on) { lite = on; near.forEach(t => glaze(t)); },
    get lite() { return lite; },
    /** A near tower's glass out of the scene, for a compile ahead. @param {any} t */
    glassForCompile(t, light = false) { const g = new Group(); for (const f of t.faces) g.add(new Mesh(f.mesh.geometry, light ? f.lite : f.full)); return g; },
    /**
     * Hides what the camera cannot see: the Megacity copies out of the frustum,
     * and a near tower's balcony things once they shrink under two pixels.
     * Call it before each draw, and with no camera before a draw that looks all round.
     * @param {import('three').PerspectiveCamera | null} camera
     * @param {number} [px] The drawing buffer's height in pixels.
     */
    cull(camera, px = 1080) {
      // Metres one pixel spans, at the distance of each near tower.
      const per = camera ? 2 * Math.tan(camera.fov * Math.PI / 360) / px : 0;
      if (camera) FRUSTUM.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const t of near) {
        const d = camera ? Math.hypot(camera.position.x - t.group.position.x, camera.position.z - t.group.position.z) : 0;
        t.bands(camera ? PV : null, d * per);
        // Keep the hero furnished. A reflection uses full rooms at every zoom.
        if (t !== near[0]) {
          const was = distant.has(t);
          const small = camera ? d * per > (was ? 0.20 : 0.24) : was;
          if (small !== was) {
            if (small) distant.add(t); else distant.delete(t);
          }
          const light = lite || (!!camera && small);
          const first = t.faces[0];
          if (first.mesh.material !== (light ? first.lite : first.full)) glaze(t, light);
        }
        for (const [name, size] of SMALL) {
          const o = (t.small ??= {})[name] ??= t.group.getObjectByName(name);
          // A band round the limit keeps a thing from flickering at it.
          if (o) o.visible = !camera || d * per < size * (o.visible ? 1.1 : 0.9);
        }
      }
      // Keep the instance order: picking uses the same slot numbers.
      for (const { mesh, towers } of far) {
        mesh.visible = !camera || towers.some((t, i) => i < mesh.count && FRUSTUM.intersectsBox(t.box));
      }
      for (const c of copies) {
        c.node.visible = !camera || FRUSTUM.intersectsBox(c.box);
        if (c.node.visible) for (const batch of c.batches) batch(camera ? FRUSTUM : null);
      }
    },
    /**
     * Keeps the neighbours behind the hero as the view goes round it.
     * A neighbour crosses over while it is out of the frame.
     * @param {number} yaw The view's turn, in radians.
     * @returns {boolean} True when one moved.
     */
    face(yaw) {
      let moved = false;
      for (let i = 1; i < near.length; i++) {
        const n = NEAR[i], dx = n.x - NEAR[0].x, dz = n.z - NEAR[0].z, at = near[i].half ?? 0, rel = (Math.atan2(dx, -dz) + yaw) / Math.PI - at;
        if (Math.abs(rel) < 0.52 && near[i].half !== undefined) continue;
        const half = at + Math.round(rel), w = half * Math.PI;
        if (half === near[i].half) continue;
        near[i].half = half;
        near[i].group.position.set(NEAR[0].x + dx * Math.cos(w), 0, NEAR[0].z + dz * Math.cos(w));
        near[i].group.rotation.y = turnAt(visit, i) + w;
        moved = true;
      }
      return moved;
    },
    /** Every mesh a tap can land on. */
    get pickables() {
      // Glass, and the solid parts that hide it; rail glass lets a tap through.
      return [...near.filter(t => t.group.visible).flatMap(t => t.group.children.filter(o => !['egg', 'rails', 'screens', 'decor', 'bulbs', 'halos', 'folk', 'lamps', 'awnings'].includes(o.name))), ...far.map(f => f.mesh)];
    },
    /**
     * Shows the towers a tier keeps.
     * @param {keyof typeof TIERS} tier
     */
    tier(tier) {
      const [nNear, nFar] = TIERS[tier];
      share = nFar / FIELD.most;
      shown = nNear;
      near.forEach((t, i) => { t.group.visible = i < nNear && !t.held; });
      for (const f of far) f.mesh.count = f.towers.filter(t => t.rank < share).length;
    },
  };
}
