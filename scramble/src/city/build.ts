// The city from one baked site: ground, roads, zebras, rails and buildings.
// Every part is one merged mesh, so the scene draws in a few calls.
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2 } from 'three';
import type { Site } from './site.ts';

// The look of each city kind; colours are sRGB hex.
export interface Palette {
  ground: number;
  asphalt: number;
  walk: number;
  paint: number;
  rail: number;
  walls: number[];
  // Height guess in metres for a building with no height tag.
  hMin: number;
  hMax: number;
}
export const TOKYO: Palette = {
  ground: 0xb8b4ac, asphalt: 0x3a3c40, walk: 0xa9a59d, paint: 0xe8e6df, rail: 0x5a5650,
  walls: [0xc9c4ba, 0xb3b0aa, 0x9fa3a6, 0xd6d0c4, 0x8e9196, 0xbfb6a6, 0xa8a196, 0xcfcac2],
  hMin: 14, hMax: 48,
};

// A small seeded random, so a building keeps its height and colour.
const rand = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Collects triangles with one normal and one colour per vertex.
class Tris {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  private col = new Color();
  colour(hex: number, shade = 1) { this.col.setHex(hex).multiplyScalar(shade); return this; }
  tri(a: number[], b: number[], c: number[]) {
    // The face turns towards its normal; a back face swaps two corners.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(this.col.r, this.col.g, this.col.b); }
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
function fill(t: Tris, ring: [number, number][], y: number) {
  const v = ring.map(([x, z]) => new Vector2(x, z));
  for (const [a, b, c] of ShapeUtils.triangulateShape(v, [])) {
    t.up([ring[a][0], y, ring[a][1]], [ring[b][0], y, ring[b][1]], [ring[c][0], y, ring[c][1]]);
  }
}

// The road surface: segments with a half width, in a grid for quick lookups.
const CELL = 24;
class Surface {
  private cells = new Map<string, number[]>();
  private segs: number[] = [];
  add(pts: [number, number][], half: number) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const id = this.segs.length;
      this.segs.push(ax, az, bx, bz, half);
      const x0 = Math.floor((Math.min(ax, bx) - half) / CELL), x1 = Math.floor((Math.max(ax, bx) + half) / CELL);
      const z0 = Math.floor((Math.min(az, bz) - half) / CELL), z1 = Math.floor((Math.max(az, bz) + half) / CELL);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = `${x},${z}`;
        const list = this.cells.get(k);
        if (list) list.push(id); else this.cells.set(k, [id]);
      }
    }
  }
  // True when the point lies on a road, inside its kerbs.
  has(x: number, z: number) {
    const list = this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    if (!list) return false;
    for (const id of list) {
      const [ax, az, bx, bz, h] = this.segs.slice(id, id + 5);
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= h) return true;
    }
    return false;
  }
}

// Zebra bars across one crossing line: 0.45 m paint, 0.45 m gap.
// Each bar spans the crossing's width and lies across the walking line.
// A bar off the road surface is left out, so paint stops at the kerb.
const ZEBRA_W = 4.5, BAR = 0.45, PITCH = 0.9;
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

// One building: walls and a flat roof.
function building(t: Tris, ring: [number, number][], h: number) {
  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
    area2 += x0 * z1 - x1 * z0;
  }
  const sign = area2 > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length];
    // Order (bottom 0, top 0, bottom 1) faces (dz, -dx); the ring's turn picks the side.
    if (sign > 0) {
      t.tri([x0, 0, z0], [x0, h, z0], [x1, 0, z1]);
      t.tri([x1, 0, z1], [x0, h, z0], [x1, h, z1]);
    } else {
      t.tri([x0, 0, z0], [x1, 0, z1], [x0, h, z0]);
      t.tri([x1, 0, z1], [x1, h, z1], [x0, h, z0]);
    }
  }
  fill(t, ring, h);
}

export interface City {
  group: Group;
  dispose: () => void;
}

export function buildCity(site: Site, pal: Palette): City {
  const u = site.unit, R = site.r;
  const ground = new Tris().colour(pal.ground);
  const S = R * 3;
  ground.up([-S, 0, -S], [S, 0, -S], [S, 0, S]);
  ground.up([-S, 0, -S], [S, 0, S], [-S, 0, S]);

  // Roads first, then areas over them, then paint on top.
  const roads = new Tris().colour(pal.asphalt);
  const surface = new Surface();
  for (const r of site.roads) {
    const p = pairs(r, u, 1);
    ribbon(roads, p, r[0] * u, 0.02);
    surface.add(p, r[0] * u / 2);
  }
  for (const a of site.areas) {
    roads.colour(a[0] ? pal.walk : pal.asphalt);
    fill(roads, pairs(a, u, 1), a[0] ? 0.03 : 0.025);
  }
  roads.colour(pal.rail);
  for (const r of site.rails) { const p = pairs(r, u); ribbon(roads, p, 0.18, 0.035); }

  const paint = new Tris().colour(pal.paint);
  for (const c of site.cross) zebra(paint, pairs(c, u), 0.05, surface);

  const blds = new Tris();
  site.blds.forEach((b, i) => {
    const ring = pairs(b, u, 1);
    if (ring.length < 3) return;
    const h = b[0] ? b[0] * u : pal.hMin + (pal.hMax - pal.hMin) * rand(i) ** 1.6;
    blds.colour(pal.walls[Math.floor(rand(i + 0.5) * pal.walls.length)], 0.9 + 0.2 * rand(i + 0.25));
    building(blds, ring, h);
  });

  const mat = (roughness: number) => new MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 });
  const parts: [Tris, number, boolean][] = [[ground, 0.95, false], [roads, 0.9, false], [paint, 0.7, false], [blds, 0.85, true]];
  const group = new Group();
  const meshes = parts.map(([t, rough, cast]) => {
    const m = new Mesh(t.geometry(), mat(rough));
    m.receiveShadow = true;
    m.castShadow = cast;
    group.add(m);
    return m;
  });
  return {
    group,
    dispose: () => { for (const m of meshes) { m.geometry.dispose(); (m.material as MeshStandardMaterial).dispose(); } },
  };
}
