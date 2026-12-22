// @ts-check
// Static raster trial. All coordinates start in the layout's room frame.
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3,
} from 'three';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';
import { itemBoxes } from '../../shared/megacity/near/layout.js';
import { SETS } from '../../shared/megacity/near/sets.js';
import { TURNED } from '../../shared/megacity/near/turned.js';
import { LAMPS, LAMP_FROM } from '../../shared/megacity/near/lamps.js';
import { ART_N, artU } from '../../shared/megacity/near/art.js';

const PAINT = [0xe9ddcd, 0xcac4b7, 0xa4b4ad, 0xd1a98b, 0xadacbc, 0xd3cbb2];
const CLOTH = [0x506168, 0x974930, 0xceac79, 0x8a936c, 0x7d645e, 0x667493];
const WOOD = [0x573225, 0x9c7153, 0x493228, 0xba8956];
const LIGHT = [0x45577a, 0xffbd7c, 0xffead4, 0x7ca4ff];
const UP = new Vector3(0, 1, 0);
const FINISH = [0, 0xbab9b4, 0x63828e, 0xaf6643, 0xc89a50, 0x272429, 0xffe6ce,
  0x405d49, 0xf7edd2, 0xd5ac77, 0x90a5ad, 0x712d26, 0xd9a542, 0xf1d9bb, 0xffae38,
  0x915c33, 0xf37d3e, 0xe8d336, 0x9a4422, 0x5e8149, 0x496438, 0xe8c2a4];

// Instance colours carry the lamp level. Vertex colours shade the facets.
function facets(g) {
  const { normal, position } = g.attributes, rgb = [];
  for (let i = 0; i < normal.count; i++) {
    const k = (0.66 + normal.getY(i) * 0.33 + normal.getX(i) * 0.16)
      * (0.89 + position.getY(i) * 0.22);
    rgb.push(k, k, k);
  }
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  return g;
}

// A grid lets the wall pick up the falloff from a lamp.
function surface() {
  const xyz = [], rgb = [], uv = [], indices = [];
  function panel(wide, high, at, colour, picture = -1, n = Math.ceil(wide * 1.6), m = Math.ceil(high * 1.6)) {
    if (wide < 0.01 || high < 0.01) return;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = xyz.length / 3, u = i / n, v = j / m, p = at(u * wide, v * high);
      xyz.push(...p.world);
      rgb.push(...colour(p).toArray());
      if (picture >= 0) uv.push((picture % 8 + 0.01 + u * 0.98) / 8, 1 - (Math.floor(picture / 8) + 0.99 - v * 0.98) / 5);
      if (i && j) indices.push(a - n - 2, a - n - 1, a, a, a - 1, a - n - 2);
    }
  }
  function mesh(material) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    if (uv.length) g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    return new Mesh(g, material);
  }
  return { panel, mesh, get populated() { return indices.length > 0; } };
}

function furnish(home, y0, state, band) {
  const { room, layout } = home, { width: w, depth, wing } = room;
  const [turn, u0, v0] = room.fit.frame;
  const c = [1, 0, -1, 0][turn], s = [0, 1, 0, -1][turn];
  const at = (x, y, z) => ({ x, y, z, world: [c * (x + u0) + s * (z + v0), y + y0, c * (z + v0) - s * (x + u0)] });
  const key = room.f * 137 + room.col * 31;
  const wood = WOOD[key % WOOD.length], paint = PAINT[key % PAINT.length], cloth = CLOTH[key % CLOTH.length];
  const [fx, lx, ly, lz] = layout.lamp;
  const lamp = new Color(LIGHT[state.kind]).multiplyScalar(state.kind ? state.level : 0);
  const [sx, sz, power] = layout.spot ?? [0, 0, 0];
  const ambient = new Color(0x45577a).multiplyScalar(0.035);
  const shade = (p, hex, gain = 1) => {
    const d2 = (p.x - lx) ** 2 + (p.y - ly) ** 2 + (p.z - lz) ** 2;
    const corner = Math.min(1, Math.abs(p.x), Math.abs(w - p.x), Math.abs(p.z + depth));
    const spot = power / (1 + (p.x - sx) ** 2 + (p.y - 2.7) ** 2 + (p.z - sz) ** 2);
    const level = (0.19 + 3.4 / (1 + d2) + spot * 2) * (0.62 + 0.38 * corner);
    return new Color(hex).multiply(lamp.clone().multiplyScalar(level * gain).add(ambient));
  };
  const put = (kind, x, y, z, dx, dy, dz, hex, gain = 1) => {
    if (Math.min(dx, dy, dz) < 0.001) return;
    const p = at(x, y, z);
    const matrix = new Matrix4().makeRotationY(turn * Math.PI / 2);
    matrix.scale(new Vector3(dx, dy, dz));
    matrix.setPosition(p.world[0], p.world[1], p.world[2]);
    band[kind].push([matrix, shade(p, hex, gain)]);
  };
  const box = (...args) => put('boxes', ...args);
  const panel = band.shell.panel;
  // Both the prop and light libraries store profiles and rods.
  function parts(list, origin, fixture = false, scale = 1) {
    for (const part of list) {
      const { paint, line, axis = [0, 0] } = part;
      const hex = fixture ? (paint >= 10 ? 0xffe4bc : paint === 2 || paint === 9 ? 0x242128 : 0xb28351)
        : FINISH[Math.floor(paint)] ?? (paint === 27 ? cloth : 0xb6afa4);
      const gain = fixture && paint >= 10 ? (paint === 14 || paint === 10 ? 3 : 0.55) : 1;
      if (line) {
        const [r0, y0, r1, y1] = line;
        const colour = shade(origin(axis[0], (y0 + y1) / 2, axis[1]), hex, gain);
        const n = Math.max(r0, r1) * scale > 0.17 ? 20 : 8;
        panel(2 * Math.PI, 1, (angle, v) => {
          const r = v ? r1 : r0;
          const p = origin(axis[0] + Math.cos(angle) * r, v ? y1 : y0, axis[1] + Math.sin(angle) * r);
          return { world: p.world, k: 0.76 + 0.24 * Math.sin(angle + 0.9) };
        }, p => colour.clone().multiplyScalar(p.k), -1, n, 1);
      } else {
        const a = origin(...part.a), b = origin(...part.b);
        const start = new Vector3(...a.world), end = new Vector3(...b.world);
        const d = start.distanceTo(end), r = part.r * scale * 2;
        const matrix = new Matrix4();
        if (d) {
          const dir = end.clone().sub(start).normalize();
          matrix.makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP, dir));
        }
        matrix.scale(new Vector3(r, d || r, r)).setPosition(start.lerp(end, 0.5));
        band[d ? 'round' : 'balls'].push([matrix, shade(a, hex, gain)]);
      }
    }
  }
  const back = (x, width, z) => panel(width, 2.78, (a, b) => at(x + a, b, z), p => shade(p, paint));
  const side = (x, a, b) => panel(b - a, 2.78, (u, v) => at(x, v, a + u), p => shade(p, 0xded6c8, 0.88));
  const deck = (a, b, z0, z1) => {
    panel(b - a, z1 - z0, (u, v) => at(a + u, 0.02, z0 + v), p => shade(p, wood));
    panel(b - a, z1 - z0, (u, v) => at(a + u, 2.76, z0 + v), p => shade(p, 0xe4e0d5, 0.78));
  };
  deck(0, w, -depth, 0);
  back(0, w, -depth);
  for (const [x, glass] of [[0.06, room.gL], [w - 0.06, room.gR]]) {
    const gaps = [[-glass[1], -glass[0]]];
    if (wing && (x < 0.1 ? wing[1] <= 0.1 : wing[0] >= w - 0.1)) gaps.push([wing[2], wing[3]]);
    let z = -depth;
    for (const [a, b] of gaps.sort((a, b) => a[0] - b[0])) {
      side(x, z, a);
      z = Math.max(z, b);
    }
    side(x, z, 0);
  }
  if (wing) {
    const [a, b, z0, z1] = wing;
    deck(a, b, z0, z1);
    back(a, b - a, z0);
    side(a < 0 ? a : b, z0, z1);
  }
  box(w / 2, 0.08, -depth + 0.025, w, 0.12, 0.05, wood);
  let other = 0;
  for (const door of room.fit.ways) {
    const mid = (door.from + door.to) / 2, size = Math.abs(door.to - door.from);
    const main = door.side === 'b' && door.from === layout.door[0];
    const open = main ? layout.door[2] === 2 : (layout.ways[other++] - 1) % 6 >= 3;
    const colour = open ? 0xffeace : wood;
    if (door.side === 'b') {
      box(mid, 1.08, -depth + 0.02, size + 0.12, 2.16, 0.04, 0xcbad88);
      box(mid, 1.06, -depth + 0.045, size, 2.1, 0.03, colour, open ? 3.8 : 1.3);
      if (!open) box(door.to - 0.12, 1, -depth + 0.08, 0.14, 0.03, 0.055, 0xc4b890);
    } else box(door.side === 'l' ? 0.09 : w - 0.09, 1.06, mid, 0.05, 2.1, size, colour, open ? 3.8 : 1.3);
  }
  if (layout.rug) {
    const [x, z, a, b] = layout.rug;
    box(x, 0.042, z, a * 2, 0.03, b * 2, cloth, 1.5);
  }
  const art = layout.claims.find(claim => claim.name === 'art');
  if (layout.art[0] > 0.9) {
    const x = layout.art[1];
    put('balls', x, 1.55, -depth + 0.025, 0.72, 0.72, 0.04, 0xdfb770);
    put('balls', x, 1.55, -depth + 0.05, 0.66, 0.66, 0.02, 0x929eaa);
  } else if (art) {
    const [a, b, lo, hi] = art.boxes[0];
    box((a + b) / 2, (lo + hi) / 2, -depth + 0.025, b - a, hi - lo, 0.04, 0x32241c);
    band.art.panel(b - a - 0.06, hi - lo - 0.06, (u, v) => at(a + 0.03 + u, lo + 0.03 + v, -depth + 0.05),
      p => shade(p, 0xffffff, 1.8), key % ART_N);
  }
  for (const it of layout.items) {
    itemBoxes(it, depth).forEach(([a, b, h, top, z0, z1], i) => {
      const code = SETS[it.row][i][6], mat = Math.floor(code);
      const x = (a + b) / 2, y = (h + top) / 2, z = (z0 + z1) / 2, dx = b - a, dy = top - h, dz = z1 - z0;
      const turned = TURNED[mat - 50];
      if (turned) {
        const face = Math.round((code - mat) * 10), k = Math.min(dx, dz) / (2 * turned.R);
        const variant = face >= 5 ? face - 5 : key % turned.kinds.length;
        const angle = (face >= 1 && face <= 4 ? face - 1 : 0) * Math.PI / 2;
        const C = k * Math.cos(angle), S = k * Math.sin(angle);
        parts(turned.kinds[variant], (u, v, t) => {
          const U = (C * u + S * t) * (it.mir ? -1 : 1), V = C * t - S * u;
          return at(x + (it.turn ? V : U), h + v * dy / turned.H, z + (it.turn ? U : V));
        }, false, k);
      } else if (mat === 94) {
        box(x, y, z, dx, dy, dz, wood);
        for (let j = 0; j < 5; j++) for (let k = 0; k < 9; k++) {
          const ht = 0.19 + ((k * 31 + j * 19 + key) % 9) * 0.016;
          box(a + (k + 0.6) * dx / 9, h + 0.05 + j * dy / 5 + ht / 2, z1, dx / 10, ht, 0.05, CLOTH[(j + k * 5) % 6]);
        }
      } else {
        const screen = code === 97 || code === 97.1;
        const rgb = screen ? 0x7294ca : mat === 97 ? 0x18181b : mat === 90 || mat === 95 ? cloth
          : mat === 91 || mat === 32 || mat === 98 ? 0xe6dfd4 : mat === 31 ? paint : wood;
        put(mat >= 100 ? 'balls' : 'boxes', x, y, z, dx, dy, dz, rgb, screen ? 6 : 1);
      }
    });
  }
  const fixture = LAMPS[fx - LAMP_FROM];
  if (fixture) {
    const [a, b, c] = fixture.at;
    parts(fixture.parts, (x, y, z) => at(lx + x - a, ly + y - b, lz + z - c), true);
  } else if (fx !== 9) {
    const y = Math.min(2.68, ly), r = fx === 11 ? 0.1 : 0.18 + (fx % 5) * 0.055;
    const anchor = y < 1.65 ? 0 : 2.76;
    box(lx, (anchor + y) / 2, lz, 0.018, Math.abs(anchor - y), 0.018, 0x312d28);
    put(fx % 2 ? 'round' : 'balls', lx, y, lz, r, Math.min(r, 0.23), r, 0xfff0d9, state.kind ? 5 : 0.2);
  }
}

/**
 * Batch each primitive by floor band.
 * @param {any} tower
 * @param {ReturnType<typeof import('../../shared/megacity/near/rooms.js').makeRoomBook>} book
 * @param {import('../../shared/megacity/near/rooms.js').Slot} slot
 */
export function interiors(tower, book, slot) {
  const group = new Group(), bands = new Map();
  const shapes = { boxes: facets(new BoxGeometry()), round: facets(new CylinderGeometry(0.5, 0.5, 1, 10)), balls: facets(new SphereGeometry(0.5, 10, 6)) };
  const solid = new MeshBasicMaterial({ vertexColors: true });
  const wall = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const art = new MeshBasicMaterial({ vertexColors: true, map: artU.tArt.value });
  for (const home of tower.homes) {
    const { f, col } = home.room;
    const face = tower.faces.find(o => col >= o.col0 && col < o.col0 + o.cols.length);
    // Each penthouse stack numbers its floors from zero.
    const y = face.origin.y + f * FLOOR_H + 0.12, key = Math.floor(y / 15);
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push({ home, y, state: book.get(slot, f, col) });
  }
  // Release the scratch arrays before building the next band.
  for (const homes of bands.values()) {
    const band = { shell: surface(), art: surface(), boxes: [], round: [], balls: [] };
    for (const { home, y, state } of homes) furnish(home, y, state, band);
    const block = new Group();
    block.add(band.shell.mesh(wall));
    if (band.art.populated) block.add(band.art.mesh(art));
    for (const [kind, shape] of Object.entries(shapes)) {
      const items = band[kind];
      if (!items.length) continue;
      const batch = new InstancedMesh(shape, solid, items.length);
      items.forEach(([matrix, colour], i) => { batch.setMatrixAt(i, matrix); batch.setColorAt(i, colour); });
      block.add(batch);
    }
    group.add(block);
  }
  return group;
}
