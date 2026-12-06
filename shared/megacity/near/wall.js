// @ts-check
// Megacity near kit: the side wall of the block.
// One painted canvas carries stucco, stains, windows and a stripped patch.
// Sills, balconies, a downpipe and vents stand off it as real boxes.
import { CanvasTexture, SRGBColorSpace, Mesh, Group, PlaneGeometry, BoxGeometry, CylinderGeometry, MeshStandardMaterial, Color, Vector4 } from 'three';

/** The hero block's roof height and depth, in metres. */
export const ROOF = 10.6, DEEP = 13;
const FLOOR = 2.65, FLOORS = 4;
// Window columns: metres back from the front corner, and the width.
const COLS = [{ at: 2.3, w: 1.5, door: false }, { at: 6.0, w: 1.9, door: true }, { at: 10.2, w: 1.5, door: false }];
// Lit windows, as floor and column: warm, cold (a screen), warm.
const LIT = { '2,0': 'warm', '1,1': 'cold', '3,2': 'warm' };
const PPM = 80;
// Room slots: the shader source must match on every wall.
const MAX_COLS = 8, MAX_FLOORS = 16;
const ROOM_KIND = { '': 0, warm: 1, cold: 2 };

// Rooms behind the glass: interior mapping in the wall's own frame.
// The plane's z is 0; the rooms lie at negative z.
const ROOM_VS = /* glsl */`
varying vec3 vRoomP, vRoomV;
`;
const ROOM_FS = /* glsl */`
#define MAX_COLS ${MAX_COLS}
#define MAX_FLOORS ${MAX_FLOORS}
uniform vec4 uRoomCol[MAX_COLS];
uniform vec4 uRoomLit[MAX_FLOORS * MAX_COLS / 4];
uniform float uRoomNC, uRoomNF, uRoomRoof, uRoomT;
varying vec3 vRoomP, vRoomV;
float rmHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
// A box: 1 inside the rectangle lo to hi.
float rmBox(vec2 p, vec2 lo, vec2 hi) { return step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y); }
// One furniture shape, in the room's own metres: u across, v up.
float rmFurniture(vec2 p, float kind) {
  if (kind < 0.33) {
    // A sofa: the back, and an arm at each end.
    return max(rmBox(p, vec2(-0.75, 0.0), vec2(0.75, 0.85)), rmBox(vec2(abs(p.x), p.y), vec2(0.75, 0.0), vec2(0.95, 0.62)));
  }
  if (kind < 0.66) {
    // A shelf with gaps between its boards.
    float s = rmBox(p, vec2(0.2, 0.0), vec2(1.0, 1.9));
    float gap = rmBox(vec2(p.x, fract(p.y / 0.42)), vec2(0.26, 0.1), vec2(0.94, 0.85));
    return s * (1.0 - gap * 0.75);
  }
  // A floor lamp and a chair.
  float lamp = max(rmBox(p, vec2(-0.72, 0.0), vec2(-0.69, 1.45)), rmBox(p, vec2(-0.86 + (p.y - 1.45) * 0.3, 1.45), vec2(-0.55 - (p.y - 1.45) * 0.3, 1.72)));
  float chair = max(rmBox(p, vec2(-0.3, 0.0), vec2(0.35, 0.48)), rmBox(p, vec2(0.22, 0.0), vec2(0.35, 0.95)));
  return max(lamp, chair);
}
// The light in a room, seen through the glass at p, along ray d.
vec3 rmRoom(vec3 p, vec3 d, vec4 col, float floorY, float kind, float seed) {
  float h = 2.65 - 0.22;
  float depth = 3.2 + 1.6 * rmHash(vec2(seed, 1.7));
  float hw = col.y + 0.8;
  vec3 lo = vec3(col.x - hw, floorY, -depth), hi = vec3(col.x + hw, floorY + h, 0.0);
  // The exit of the ray from the box: the face it meets first.
  vec3 tx = (mix(lo, hi, step(0.0, d)) - p) / d;
  float t = min(min(tx.x, tx.y), tx.z);
  vec3 q = p + d * t;
  vec3 n = t == tx.x ? vec3(-sign(d.x), 0.0, 0.0) : t == tx.y ? vec3(0.0, -sign(d.y), 0.0) : vec3(0.0, 0.0, 1.0);
  // Paint: four muted tones; a dark floor; a pale ceiling.
  float tone = floor(rmHash(vec2(seed, 3.1)) * 4.0);
  vec3 paint = tone < 1.0 ? vec3(0.42, 0.36, 0.27) : tone < 2.0 ? vec3(0.30, 0.34, 0.28) : tone < 3.0 ? vec3(0.27, 0.30, 0.34) : vec3(0.45, 0.42, 0.38);
  vec3 alb = n.y > 0.5 ? vec3(0.16, 0.10, 0.06) : n.y < -0.5 ? vec3(0.5, 0.48, 0.45) : paint * (n.z > 0.5 ? 1.0 : 0.8);
  // Light: a ceiling lamp, a screen, or the street.
  vec3 light, lampP = vec3(col.x + (rmHash(vec2(seed, 5.3)) - 0.5) * hw, floorY + h - 0.45, -depth * 0.62);
  if (kind > 1.5) {
    // The screen sits low by a side wall; its light jumps between cuts.
    vec3 s = vec3(col.x + hw * 0.55, floorY + 0.9, -depth * 0.6);
    float cut = floor(uRoomT * 1.3 + seed * 7.0), beat = floor(uRoomT * 9.0 + seed * 3.0);
    float flick = 0.55 + 0.3 * rmHash(vec2(cut, seed)) + 0.15 * rmHash(vec2(beat, seed + 1.0));
    vec3 tint = mix(vec3(0.25, 0.42, 0.9), vec3(0.6, 0.66, 0.9), rmHash(vec2(cut, 4.0)));
    float r = length(q - s);
    light = tint * flick * 1.1 / (1.0 + r * r * 0.9) + vec3(0.03, 0.025, 0.02);
  } else if (kind > 0.5) {
    float r = length(q - lampP);
    light = vec3(1.0, 0.62, 0.3) * 2.4 / (1.0 + r * r * 0.45);
  } else {
    light = vec3(0.05, 0.055, 0.06) * exp(q.z * 0.7);
  }
  vec3 c = alb * light;
  // One furniture card stands between the glass and the lamp.
  float zc = -depth * (0.32 + 0.12 * rmHash(vec2(seed, 7.9)));
  float tc = zc / d.z;
  if (tc < t) {
    vec3 f = p + d * tc;
    vec2 fu = vec2(f.x - col.x - (rmHash(vec2(seed, 9.1)) - 0.5) * 0.6, f.y - floorY);
    float m = rmFurniture(fu * vec2(sign(rmHash(vec2(seed, 2.2)) - 0.5), 1.0), rmHash(vec2(seed, 6.6)));
    c = mix(c, c * 0.12 + light * 0.015, m);
  }
  // The lit room's pendant shade, a small glowing ball.
  if (kind > 0.5 && kind < 1.5) {
    vec3 o = p - lampP;
    float b = dot(o, d), disc = b * b - dot(o, o) + 0.17 * 0.17;
    if (disc > 0.0 && -b - sqrt(disc) < t) c = vec3(1.0, 0.68, 0.38) * 1.6;
  }
  return c;
}
// The room light at this pixel (rgb), and 1 in the glass (a).
vec4 rmWindow() {
  vec3 p = vRoomP;
  float yW = p.y + uRoomRoof * 0.5, f = floor(yW / 2.65);
  if (f < 0.0 || f >= min(uRoomNF, float(MAX_FLOORS))) return vec4(0.0);
  float yIn = yW - f * 2.65;
  for (int i = 0; i < MAX_COLS; i++) {
    if (float(i) >= uRoomNC) break;
    vec4 col = uRoomCol[i];
    float dx = p.x - col.x;
    if (abs(dx) > col.y) continue;
    float y0 = col.z > 0.5 ? 0.12 : 0.95;
    // The frame and the centre bar keep the canvas.
    if (yIn < y0 || yIn > 2.25 || abs(dx) < 0.025) return vec4(0.0);
    int idx = int(f) * MAX_COLS + i;
    float kind = uRoomLit[idx / 4][idx % 4], seed = col.w + f * 7.31;
    vec3 c = rmRoom(vec3(p.x, yW, 0.0), normalize(vRoomV), col, f * 2.65, kind, seed);
    // A blind from the top, or curtains at the sides, just inside the glass.
    float v = (yIn - y0) / (2.25 - y0), u = dx / col.y;
    float blind = rmHash(vec2(seed, 11.0)) < 0.5 ? 0.12 + 0.45 * rmHash(vec2(seed, 12.0)) : 0.0;
    float curt = blind > 0.0 ? 0.0 : 0.1 + 0.28 * rmHash(vec2(seed, 13.0));
    float cover = max(step(1.0 - blind, v), step(1.0 - curt, abs(u)));
    // Cloth glows with the room's light behind it.
    vec3 glow = kind > 1.5 ? vec3(0.05, 0.07, 0.13) : kind > 0.5 ? vec3(0.24, 0.13, 0.05) : vec3(0.006);
    float fold = blind > 0.0 ? 0.85 + 0.15 * step(0.5, fract(yIn * 30.0)) : 0.75 + 0.25 * sin(u * 38.0);
    c = mix(c, glow * fold, cover);
    return vec4(c, 1.0);
  }
  return vec4(0.0);
}
`;

/**
 * Puts rooms behind a wall's glass.
 * @param {MeshStandardMaterial} mat The wall's material.
 * @param {Record<string, { value: any }>} uniforms The room uniforms.
 */
function roomPatch(mat, uniforms) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${ROOM_VS}\nvoid main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRoomP = position;
        vRoomV = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${ROOM_FS}\nvoid main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 rmW = rmWindow();
        diffuseColor.rgb *= 1.0 - 0.75 * rmW.a;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, rmW.a);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = mix(totalEmissiveRadiance, rmW.rgb, rmW.a);`);
  };
}

// A small seeded generator keeps the wall the same on each load.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A wall's plan: the hero's own by default; a neighbour gives its floors, depth and seed.
function plan({ floors = FLOORS, deep = DEEP, seed = 7041, patch = true } = {}) {
  const hero = floors === FLOORS && deep === DEEP && seed === 7041;
  const r = rng(seed + 11);
  // A neighbour's windows: one column to each 4.3 m, a door column in the middle.
  const n = Math.max(2, Math.round(deep / 4.3));
  const cols = hero ? COLS : Array.from({ length: n }, (_, k) => ({ at: (k + 0.5) * deep / n + (r() - 0.5) * 0.5, w: k === Math.floor(n / 2) ? 1.9 : 1.5, door: k === Math.floor(n / 2) }));
  const lit = hero ? LIT : {};
  if (!hero) for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const v = r(); if (v < 0.24) lit[`${f},${k}`] = v < 0.05 ? 'cold' : 'warm'; }
  return { floors, deep, roof: floors * FLOOR, seed, patch, cols, lit };
}
function openings(c) {
  const list = [];
  for (let f = 0; f < c.floors; f++) c.cols.forEach((col, k) => {
    const y0 = f * FLOOR + (col.door ? 0.12 : 0.95), y1 = f * FLOOR + 2.25;
    list.push({ f, k, at: col.at, w: col.w, y0, y1, door: col.door, lit: c.lit[`${f},${k}`] || '' });
  });
  return list;
}

// flip: the wall faces +x, so its front corner is the canvas's left edge.
function paint(c, flip) {
  const DEEP = c.deep, ROOF = c.roof, FLOORS = c.floors;
  const W = Math.round(DEEP * PPM), H = Math.round(ROOF * PPM);
  const cv = document.createElement('canvas'), em = document.createElement('canvas');
  cv.width = em.width = W; cv.height = em.height = H;
  const g = cv.getContext('2d'), e = em.getContext('2d'), r = rng(c.seed);
  // The front corner is the canvas's right edge; the roof is its top.
  const X = back => (flip ? back : DEEP - back) * PPM, Y = y => (ROOF - y) * PPM;
  g.fillStyle = '#5b5f57';
  g.fillRect(0, 0, W, H);
  e.fillStyle = '#000';
  e.fillRect(0, 0, W, H);
  // Stucco: wide tone shifts, then a fine speckle.
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = r() * H, rad = 60 + r() * 220, k = g.createRadialGradient(x, y, 0, x, y, rad);
    k.addColorStop(0, r() < 0.6 ? 'rgba(20,24,18,0.10)' : 'rgba(150,150,130,0.06)');
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,240,0.05)';
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  // A streak: water has run down the wall from here.
  const streak = (x, y, len, w, a) => {
    const k = g.createLinearGradient(0, y, 0, y + len);
    k.addColorStop(0, `rgba(18,22,16,${a})`);
    k.addColorStop(1, 'rgba(18,22,16,0)');
    g.fillStyle = k;
    g.fillRect(x - w / 2, y, w, len);
  };
  for (let i = 0; i < 110; i++) streak(r() * W, 0, (0.3 + r() * r() * 3.2) * PPM, 2 + r() * 9, 0.18 + r() * 0.3);
  // Joints at each floor, and two that run down the wall.
  g.fillStyle = 'rgba(0,0,0,0.4)';
  for (let f = 1; f < FLOORS; f++) g.fillRect(0, Y(f * FLOOR) - 1, W, 3);
  for (let b = 4.2; b < DEEP - 2; b += 4.1) g.fillRect(X(b) - 1, 0, 3, H);
  // Near the scaffold the stucco is off: building paper and wood straps.
  const pa = X(1.9), pb = X(0.25), px0 = Math.min(pa, pb), px1 = Math.max(pa, pb), py0 = Y(Math.min(ROOF - 2.9, 7.7)), py1 = Y(2.9);
  if (c.patch) {
  g.fillStyle = '#15161a';
  g.fillRect(px0, py0, px1 - px0, py1 - py0);
  g.fillStyle = 'rgba(70,74,84,0.5)';
  for (let y = py0 + 30; y < py1; y += 0.45 * PPM) g.fillRect(px0, y, px1 - px0, 2);
  g.fillStyle = 'rgba(186,160,112,0.55)';
  for (let x = px0 + 14; x < px1; x += 0.4 * PPM) g.fillRect(x, py0, 4, py1 - py0);
  // Broken stucco leaves a ragged edge round the patch.
  g.fillStyle = '#5b5f57';
  for (let i = 0; i < 150; i++) {
    const t = r(), side = Math.floor(r() * 4);
    const x = side < 2 ? px0 + t * (px1 - px0) : side === 2 ? px0 : px1;
    const y = side < 2 ? (side ? py0 : py1) : py0 + t * (py1 - py0);
    g.beginPath();
    g.arc(x, y, 3 + r() * 11, 0, 7);
    g.fill();
  }
  }
  for (const o of openings(c)) {
    const xa = X(o.at + o.w / 2), xb = X(o.at - o.w / 2), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), y0 = Y(o.y1), y1 = Y(o.y0);
    // Leaks start at the lower corners of each opening.
    if (!o.door) for (const x of [x0 + 3, x1 - 3]) streak(x, y1, (0.6 + r() * 1.6) * PPM, 5 + r() * 8, 0.3 + r() * 0.25);
    g.fillStyle = '#8f928e';
    g.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
    const glass = g.createLinearGradient(0, y0, 0, y1);
    if (o.lit) {
      glass.addColorStop(0, o.lit === 'warm' ? '#e0aa5c' : '#6f93b8');
      glass.addColorStop(1, o.lit === 'warm' ? '#9c6a30' : '#34506e');
    } else {
      glass.addColorStop(0, '#1c2530');
      glass.addColorStop(1, '#0a0d12');
    }
    for (const c of [g, e]) {
      c.fillStyle = c === g || o.lit ? glass : '#000';
      c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    if (o.lit) for (const c of [g, e]) {
      // Curtains: soft folds, drawn a little apart.
      c.fillStyle = 'rgba(60,30,8,0.3)';
      for (let x = x0; x < x1; x += 7) c.fillRect(x, y0, 3, y1 - y0);
      c.fillStyle = 'rgba(10,6,2,0.75)';
      c.fillRect(x0 + (x1 - x0) * 0.55, y0, (x1 - x0) * 0.1, y1 - y0);
    }
    g.fillStyle = '#8f928e';
    g.fillRect((x0 + x1) / 2 - 2, y0, 4, y1 - y0);
  }
  return [cv, em];
}

/**
 * A side wall. With no options it is the hero block's own wall, facing -x.
 * @param {number} wallX The wall's x.
 * @param {number} frontZ The z of the block's front corner.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {number} aniso The texture's anisotropy.
 * @param {{ floors?: number, deep?: number, seed?: number, patch?: boolean, face?: number, clock?: { value: number } }} [opts] face: -1 looks to -x, 1 to +x.
 *   clock: the rooms' time in seconds; without it the screens hold still.
 */
export function sideWall(wallX, frontZ, keep, aniso, opts = {}) {
  const group = new Group(), c = plan(opts), face = opts.face === 1 ? 1 : -1;
  const DEEP = c.deep, ROOF = c.roof, FLOORS = c.floors;
  const [cv, em] = paint(c, face === 1);
  const map = keep(new CanvasTexture(cv)), glow = keep(new CanvasTexture(em));
  map.colorSpace = glow.colorSpace = SRGBColorSpace;
  // The camera sees this wall at a low angle.
  map.anisotropy = glow.anisotropy = aniso;
  const wallMat = keep(new MeshStandardMaterial({ map, emissiveMap: glow, emissive: new Color(1, 1, 1), emissiveIntensity: 0.55, roughness: 0.93 }));
  // Each column's centre in the plane's own x, as the canvas paints it.
  const cols = c.cols.slice(0, MAX_COLS).map((col, k) => new Vector4((face === 1 ? col.at : DEEP - col.at) - DEEP / 2, col.w / 2, col.door ? 1 : 0, c.seed * 0.37 + k * 3.17));
  while (cols.length < MAX_COLS) cols.push(new Vector4());
  const lit = Array.from({ length: MAX_FLOORS * MAX_COLS / 4 }, () => new Vector4());
  for (const o of openings(c)) if (o.f < MAX_FLOORS && o.k < MAX_COLS) lit[(o.f * MAX_COLS + o.k) >> 2].setComponent((o.f * MAX_COLS + o.k) & 3, ROOM_KIND[o.lit]);
  roomPatch(wallMat, {
    uRoomCol: { value: cols }, uRoomLit: { value: lit }, uRoomNC: { value: Math.min(c.cols.length, MAX_COLS) },
    uRoomNF: { value: FLOORS }, uRoomRoof: { value: ROOF }, uRoomT: opts.clock || { value: 0 },
  });
  const wall = new Mesh(keep(new PlaneGeometry(DEEP, ROOF)), wallMat);
  wall.rotation.y = face * Math.PI / 2;
  wall.position.set(wallX + face * 0.012, ROOF / 2, frontZ - DEEP / 2);
  group.add(wall);

  const trim = keep(new MeshStandardMaterial({ color: 0x3c3f3d, roughness: 0.6, metalness: 0.5 }));
  const slabMat = keep(new MeshStandardMaterial({ color: 0x2f312e, roughness: 0.9 }));
  const pane = keep(new MeshStandardMaterial({ color: 0x1a2a26, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.4 }));
  const box = (w, h, d, mat, x, y, z) => {
    const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const Z = back => frontZ - back;
  for (const o of openings(c)) {
    if (!o.door) box(0.1, 0.05, o.w + 0.2, trim, wallX + face * (0.05), o.y0 - 0.06, Z(o.at));
    // A balcony hangs at each door above the ground floor.
    if (o.door && o.f > 0) {
      const y = o.f * FLOOR, w = 2.7, out = 1.15;
      box(out, 0.14, w, slabMat, wallX + face * (out / 2), y, Z(o.at));
      box(0.02, 0.95, w, pane, wallX + face * (out - 0.02), y + 0.58, Z(o.at));
      for (const s of [-1, 1]) box(out, 0.95, 0.02, pane, wallX + face * (out / 2), y + 0.58, Z(o.at) + s * w / 2);
      box(0.05, 0.04, w + 0.04, trim, wallX + face * (out - 0.02), y + 1.07, Z(o.at));
      for (const s of [-1, 1]) box(out, 0.04, 0.05, trim, wallX + face * (out / 2), y + 1.07, Z(o.at) + s * w / 2);
    }
  }
  // A downpipe runs from a roof scupper to the ground.
  const pipe = new Mesh(keep(new CylinderGeometry(0.05, 0.05, ROOF - 0.3, 8)), trim);
  pipe.position.set(wallX + face * (0.09), (ROOF - 0.3) / 2, Z(8.3) + 0.25);
  group.add(pipe);
  box(0.22, 0.28, 0.3, trim, wallX + face * (0.11), ROOF - 0.3, Z(8.3) + 0.25);
  // One vent hood for each flat on this wall.
  for (let f = 0; f < FLOORS; f++) box(0.14, 0.2, 0.26, trim, wallX + face * (0.07), f * FLOOR + 2.3, Z(3.9));
  return group;
}
