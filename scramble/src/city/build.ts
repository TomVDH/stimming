// The city from one baked site: ground, roads, zebras, rails and buildings.
// Every part is one merged mesh, so the scene draws in a few calls.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2 } from 'three';
import { keepSide } from './site.ts';
import type { Site } from './site.ts';
import { Surface, toKerbs } from './surface.ts';
import { findMarks, WHITE } from './marks.ts';
import { WET, WET_GLSL } from './wet.ts';
import { heightOf, rand } from './heights.ts';
import { FOOT, FOOT_GLSL, footMap } from './contact.ts';
import { findRoofItems } from './roofplace.ts';
import { roofClutter } from './roofs.ts';

// The look of each city kind; colours are sRGB hex.
export interface Palette {
  ground: number;
  asphalt: number;
  walk: number;
  paint: number;
  // The solid centre line on wide roads.
  centre: number;
  kerb: number;
  rail: number;
  walls: number[];
  // Height guess in metres for a building with no height tag.
  hMin: number;
  hMax: number;
}
export const TOKYO: Palette = {
  ground: 0xb8b4ac, asphalt: 0x3a3c40, walk: 0xa9a59d, paint: 0xe8e6df, centre: 0xd8a23c, kerb: 0xd2cfc8, rail: 0x5a5650,
  walls: [0xc9c4ba, 0xb3b0aa, 0x9fa3a6, 0xd6d0c4, 0x8e9196, 0xbfb6a6, 0xa8a196, 0xcfcac2],
  hMin: 14, hMax: 48,
};

// Collects triangles with one normal and one colour per vertex.
class Tris {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  // Window data per vertex: distance along the walls, building seed, wall (1) or roof (0).
  w: number[] = [];
  // Ground kind per vertex, when set: asphalt, paving or plain.
  k: number[] = [];
  private kind = -1;
  private col = new Color();
  colour(hex: number, shade = 1) { this.col.setHex(hex).multiplyScalar(shade); return this; }
  ground(kind: number) { this.kind = kind; return this; }
  // A triangle with window data at each corner.
  triW(a: number[], b: number[], c: number[], wa: number[], wb: number[], wc: number[]) {
    this.tri(a, b, c);
    this.w.push(...wa, ...wb, ...wc);
  }
  tri(a: number[], b: number[], c: number[]) {
    // The face turns towards its normal; a back face swaps two corners.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(this.col.r, this.col.g, this.col.b); }
    if (this.kind >= 0) this.k.push(this.kind, this.kind, this.kind);
  }
  // A flat triangle that always faces up.
  up(a: number[], b: number[], c: number[]) {
    const cross = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (cross >= 0) this.tri(a, b, c); else this.tri(a, c, b);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    if (this.w.length) g.setAttribute('aWin', new Float32BufferAttribute(this.w, 3));
    if (this.k.length) g.setAttribute('aKind', new Float32BufferAttribute(this.k, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// Flat [x0, z0, ...] in site units to metre pairs.
const pairs = (f: number[], unit: number, from = 0) => {
  const out: [number, number][] = [];
  for (let i = from; i + 1 < f.length; i += 2) out.push([f[i] * unit, f[i + 1] * unit]);
  return out;
};

// A strip of width w along a line, with round joins at each point.
function ribbon(t: Tris, pts: [number, number][], w: number, y: number) {
  const h = w / 2;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) continue;
    const nx = -(bz - az) / L * h, nz = (bx - ax) / L * h;
    t.up([ax + nx, y, az + nz], [ax - nx, y, az - nz], [bx - nx, y, bz - nz]);
    t.up([ax + nx, y, az + nz], [bx - nx, y, bz - nz], [bx + nx, y, bz + nz]);
  }
  const SEG = 12;
  for (const [x, z] of pts) {
    for (let k = 0; k < SEG; k++) {
      const a0 = k / SEG * Math.PI * 2, a1 = (k + 1) / SEG * Math.PI * 2;
      t.up([x, y, z], [x + Math.cos(a0) * h, y, z + Math.sin(a0) * h], [x + Math.cos(a1) * h, y, z + Math.sin(a1) * h]);
    }
  }
}

// A flat polygon, triangulated.
function fill(t: Tris, ring: [number, number][], y: number, win?: number[]) {
  const v = ring.map(([x, z]) => new Vector2(x, z));
  for (const [a, b, c] of ShapeUtils.triangulateShape(v, [])) {
    const n = t.p.length;
    t.up([ring[a][0], y, ring[a][1]], [ring[b][0], y, ring[b][1]], [ring[c][0], y, ring[c][1]]);
    if (win && t.p.length > n) t.w.push(...win, ...win, ...win);
  }
}

// Zebra bars across one crossing line: 0.45 m paint, 0.45 m gap.
// Each bar spans the crossing's width and lies across the walking line.
// A bar off the road surface is left out, so paint stops at the kerb.
export const ZEBRA_W = 4.5;
const BAR = 0.45, PITCH = 0.9;
function zebra(t: Tris, pts: [number, number][], y: number, road: Surface) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 2) continue;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * ZEBRA_W / 2, nz = dx * ZEBRA_W / 2;
    const n = Math.floor((L - BAR) / PITCH);
    const s0 = (L - n * PITCH - BAR) / 2;
    for (let k = 0; k <= n; k++) {
      const s = s0 + k * PITCH, e = s + BAR, m = s + BAR / 2;
      if (!road.has(ax + dx * m, az + dz * m)) continue;
      const p0x = ax + dx * s, p0z = az + dz * s, p1x = ax + dx * e, p1z = az + dz * e;
      t.up([p0x + nx, y, p0z + nz], [p0x - nx, y, p0z - nz], [p1x - nx, y, p1z - nz]);
      t.up([p0x + nx, y, p0z + nz], [p1x - nx, y, p1z - nz], [p1x + nx, y, p1z + nz]);
    }
  }
}

// One flat strip from (x0, z0) to (x1, z1).
function strip(t: Tris, x0: number, z0: number, x1: number, z1: number, w: number, y: number) {
  const L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2;
  t.up([x0 + nx, y, z0 + nz], [x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz]);
  t.up([x0 + nx, y, z0 + nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz]);
}

// One building: walls and a flat roof.
// Window data runs along the walls, so the shader can lay out floors and bays.
function building(t: Tris, ring: [number, number][], h: number, seed: number) {
  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
    area2 += x0 * z1 - x1 * z0;
  }
  const sign = area2 > 0 ? 1 : -1;
  let u = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
    const u1 = u + Math.hypot(x1 - x0, z1 - z0);
    // The third value is the wall's height; 0 marks the roof.
    const w0 = [u, seed, h], w1 = [u1, seed, h];
    // Order (bottom 0, top 0, bottom 1) faces (dz, -dx); the ring's turn picks the side.
    if (sign > 0) {
      t.triW([x0, 0, z0], [x0, h, z0], [x1, 0, z1], w0, w0, w1);
      t.triW([x1, 0, z1], [x0, h, z0], [x1, h, z1], w1, w0, w1);
    } else {
      t.triW([x0, 0, z0], [x1, 0, z1], [x0, h, z0], w0, w1, w0);
      t.triW([x1, 0, z1], [x1, h, z1], [x0, h, z0], w1, w1, w0);
    }
    u = u1;
  }
  fill(t, ring, h, [0, seed, 0]);
}

// Ground kinds for the ground shader.
const ASPHALT = 0, PAVING = 1, PLAIN = 2;
// Kerb stone: a light edge each side of a road. Metres.
const KERB = 0.18;

// The ground shader: asphalt grain and worn patches, square paving with joints.
// Detail fades out where it would shimmer, below about two pixels.
// Wet ground is darker and glossy, and mirrors the sky.
function withGround(m: MeshStandardMaterial) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WET, FOOT);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', 'attribute float aKind;\nvarying float vKind;\nvarying vec3 vWp;\n#include <common>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aKind;\nvWp = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `varying float vKind;
varying vec3 vWp;
uniform float uWet;
uniform vec3 uSkyZen;
uniform vec3 uSkyHor;
${WET_GLSL}
${FOOT_GLSL}
float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// 1 while a pattern of this many metres per cell still spans two pixels.
float gSharp(vec2 p, float cell) { float w = length(fwidth(p)) / cell; return 1.0 - smoothstep(0.25, 0.6, w); }
#include <common>`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 gp = vWp.xz;
// Wet: asphalt most, paving less, kerbs and rails least.
float wetK = uWet * wetAt(gp) * (vKind < 0.5 ? 1.0 : vKind < 1.5 ? 0.55 : 0.35);
diffuseColor.rgb *= 1.0 - 0.4 * wetK;
// Wall feet and inside corners sit in soft shade.
diffuseColor.rgb *= 1.0 - 0.6 * footAt(gp);
// Broad stains and wear, on every kind.
float stain = gNoise(gp * 0.05) * 0.6 + gNoise(gp * 0.17) * 0.4;
if (vKind < 0.5) {
  // Asphalt: coarse grain, and faint darker repairs with soft, uneven edges.
  float grain = gNoise(gp * 2.3) * 0.5 + gNoise(gp * 7.1) * 0.5;
  float mend = smoothstep(0.62, 0.7, gNoise(gp * 0.11 + 7.0)) * smoothstep(0.35, 0.55, gNoise(gp * 0.7));
  diffuseColor.rgb *= (0.84 + 0.3 * stain) * (1.0 + (grain - 0.5) * 0.22 * gSharp(gp, 0.4)) * (1.0 - 0.1 * mend);
} else if (vKind < 1.5) {
  // Paving: 0.6 m slabs, a tint per slab, dark joints.
  vec2 g = gp / 0.6, f = fract(g), id = floor(g);
  float s = gSharp(gp, 0.6);
  float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  float joint = 1.0 - smoothstep(0.02, 0.07, edge);
  diffuseColor.rgb *= (0.86 + 0.24 * stain) * (1.0 + (gHash(id) - 0.5) * 0.12 * s) * (1.0 - 0.15 * joint * s);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.12, wetK);`)
      .replace('#include <opaque_fragment>', `{
  // The sky in the wet: zenith overhead, horizon at a glance, by Fresnel.
  vec3 V = normalize(cameraPosition - vWp);
  // Haze and the street walls pale the sky in a puddle.
  vec3 sky = mix(uSkyHor, uSkyZen, smoothstep(0.0, 0.9, V.y));
  sky = mix(sky, vec3(dot(sky, vec3(0.3, 0.55, 0.15))), 0.6);
  float f = 0.04 + 0.96 * pow(1.0 - max(V.y, 0.0), 5.0);
  outgoingLight += sky * wetK * wetK * (0.06 + 0.6 * f);
}
#include <opaque_fragment>`);
  };
  return m;
}

// Lit windows: the hour sets uLamps, 0 by day and 1 at night.
export const WINDOWS = { uLamps: { value: 0 } };
// Floors of 3.4 m, bays of 2.6 m.
// Offices have ribbon glazing; a few whole floors stay lit at night.
// Other buildings have punched windows; a few warm ones are lit.
// Light comes in runs along a floor, never as an even grid.
// By day the panes read as darker glass.
function withWindows(m: MeshStandardMaterial) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uLamps = WINDOWS.uLamps;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', 'attribute vec3 aWin;\nvarying vec3 vWin;\nvarying float vY;\n#include <common>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = aWin;\nvY = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `uniform float uLamps;
varying vec3 vWin;
varying float vY;
float winHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
#include <common>`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float pane = 0.0, lit = 0.0, fascia = 0.0;
vec3 fasciaGlow = vec3(0.0);
vec3 glow = vec3(1.0, 0.68, 0.38);
if (vWin.z > 0.5) {
  float H = vWin.z, fy = vY / 3.4, fu = vWin.x / 2.6;
  float fl = floor(fy), bay = floor(fu);
  vec2 f = fract(vec2(fu, fy));
  float seed = vWin.y, office = step(winHash(vec3(seed, 1.0, 5.0)), 0.45);
  // A run of four to seven bays shares one light switch.
  float run = floor(fu / (4.0 + floor(winHash(vec3(seed, fl, 2.0)) * 4.0)));
  if (fl < 0.5) {
    // The ground floor: shop fronts, more than half of them lit.
    pane = step(0.06, f.x) * step(f.x, 0.94) * step(0.05, f.y) * step(f.y, 0.75);
    float shop = floor(fu / 3.0);
    lit = step(winHash(vec3(shop, 7.0, seed)), 0.6) * 1.2;
    // A fascia over each shop of three bays, in one of six muted colours.
    float pick = floor(winHash(vec3(shop, 8.0, seed)) * 6.0);
    vec3 fc = pick < 1.0 ? vec3(0.5, 0.1, 0.08) : pick < 2.0 ? vec3(0.06, 0.12, 0.25) : pick < 3.0 ? vec3(0.62, 0.55, 0.4)
      : pick < 4.0 ? vec3(0.05, 0.05, 0.05) : pick < 5.0 ? vec3(0.12, 0.26, 0.18) : vec3(0.7, 0.68, 0.62);
    fascia = step(0.8, f.y) * step(f.y, 0.96) * step(0.03, fract(fu / 3.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, fc, fascia);
    fasciaGlow = fc * fascia * lit;
  } else if (office > 0.5) {
    // Office: a glass band each floor. About one floor in six works late.
    // Posts every 1.3 m, so a lit floor reads as rooms, not a line.
    pane = step(0.3, f.y) * step(f.y, 0.8) * step(0.1, fract(fu * 2.0));
    // Spandrels between the glass bands: cool metal panels.
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.96, 1.0, 1.06), 1.0 - pane);
    float floorOn = step(winHash(vec3(fl, seed, 3.0)), 0.16);
    lit = floorOn * step(winHash(vec3(run, fl, seed)), 0.75) * (0.2 + 0.3 * winHash(vec3(bay, fl, seed + 4.0)));
    glow = vec3(0.82, 0.9, 1.0);
  } else {
    // Flats and shops above: punched windows, a few warm ones on.
    pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.3, f.y) * step(f.y, 0.78);
    // A shadow line at each floor slab, and a faint pier between bays.
    diffuseColor.rgb *= (1.0 - 0.14 * step(f.y, 0.05)) * (1.0 + 0.05 * (step(f.x, 0.07) + step(0.93, f.x)));
    float h = winHash(vec3(bay, fl, seed));
    lit = step(winHash(vec3(run, fl, seed + 1.0)), 0.25) * step(h, 0.5) * (0.35 + 0.35 * fract(h * 9.7));
  }
  // The parapet: a pale cap along the top, with no windows.
  float cap = step(H - 0.5, vY);
  pane *= 1.0 - cap;
  fascia *= 1.0 - cap;
  diffuseColor.rgb *= 1.0 + 0.14 * cap;
  // Glass: dark blue-grey, each pane a little different, like blinds and reflections.
  float ph = winHash(vec3(floor(fu), fl, seed + 9.0));
  vec3 glass = mix(vec3(0.12, 0.14, 0.17), vec3(0.26, 0.28, 0.3), ph * ph);
  diffuseColor.rgb = mix(diffuseColor.rgb, glass, pane * 0.5);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += glow * pane * lit * uLamps * 1.5;
// An open shop lights its fascia from below.
totalEmissiveRadiance += fasciaGlow * uLamps * 0.35;`);
  };
  return m;
}

export interface City {
  group: Group;
  // The road surface, for zebras and walkers.
  surface: Surface;
  dispose: () => void;
}

export function buildCity(site: Site, pal: Palette): City {
  const u = site.unit, R = site.r;
  FOOT.uFoot.value?.dispose();
  FOOT.uFoot.value = footMap(site);
  // One floor mesh: paving, kerbs, asphalt, areas and rails, lowest first.
  const roads = new Tris().colour(pal.ground).ground(PAVING);
  const S = R * 3;
  roads.up([-S, 0, -S], [S, 0, -S], [S, 0, S]);
  roads.up([-S, 0, -S], [S, 0, S], [-S, 0, S]);
  const surface = new Surface();
  roads.colour(pal.kerb).ground(PLAIN);
  for (const r of site.roads) ribbon(roads, pairs(r, u, 1), r[0] * u + 2 * KERB, 0.012);
  roads.colour(pal.asphalt).ground(ASPHALT);
  for (const r of site.roads) {
    const p = pairs(r, u, 1);
    ribbon(roads, p, r[0] * u, 0.02);
    surface.add(p, r[0] * u / 2);
  }
  for (const a of site.areas) {
    roads.colour(a[0] ? pal.walk : pal.asphalt).ground(a[0] ? PAVING : ASPHALT);
    fill(roads, pairs(a, u, 1), a[0] ? 0.03 : 0.025);
  }
  roads.colour(pal.rail).ground(PLAIN);
  for (const r of site.rails) { const p = pairs(r, u); ribbon(roads, p, 0.18, 0.035); }

  const paint = new Tris().colour(pal.paint);
  for (const c of site.cross) zebra(paint, toKerbs(pairs(c, u), surface), 0.05, surface);
  const marks = findMarks(site.roads.map(r => ({ pts: pairs(r, u, 1), w: r[0] * u })), site.cross.map(c => pairs(c, u)), surface, keepSide(site));
  for (let i = 0; i < marks.length; i += 6) {
    paint.colour(marks[i + 5] === WHITE ? pal.paint : pal.centre);
    strip(paint, marks[i], marks[i + 1], marks[i + 2], marks[i + 3], marks[i + 4], 0.045);
  }

  const blds = new Tris();
  site.blds.forEach((b, i) => {
    const ring = pairs(b, u, 1);
    if (ring.length < 3) return;
    const h = heightOf(b, i, u, pal.hMin, pal.hMax);
    blds.colour(pal.walls[Math.floor(rand(i + 0.5) * pal.walls.length)], 0.9 + 0.2 * rand(i + 0.25));
    building(blds, ring, h, rand(i + 0.75) * 97);
  });

  const mat = (roughness: number) => new MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 });
  const parts: [Tris, MeshStandardMaterial, boolean][] = [[roads, withGround(mat(0.9)), false], [paint, mat(0.7), false], [blds, withWindows(mat(0.85)), true]];
  const group = new Group();
  const meshes = parts.map(([t, material, cast]) => {
    const m = new Mesh(t.geometry(), material);
    m.receiveShadow = true;
    m.castShadow = cast;
    group.add(m);
    return m;
  });
  // Huts, tanks and air-con units on the roofs.
  const roofs = roofClutter(findRoofItems(site, pal.hMin, pal.hMax));
  group.add(roofs.group);
  return {
    group,
    surface,
    dispose: () => { for (const m of meshes) { m.geometry.dispose(); (m.material as MeshStandardMaterial).dispose(); } roofs.dispose(); },
  };
}
