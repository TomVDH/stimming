// @ts-check
// Static raster trial. All coordinates start in the layout's room frame.
import {
  Box3, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, FrontSide, Float32BufferAttribute,
  DataTexture, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhongMaterial, Quaternion, SphereGeometry, Vector3,
} from 'three';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';
import { itemBoxes } from '../../shared/megacity/near/layout.js';
import { SETS, SILL_ROW } from '../../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { finishes } from './spike-finishes.js';
import { roomLight } from './spike-light.js';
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
function surface(tile = 0, coarse = false) {
  const xyz = [], rgb = [], uv = [], indices = [];
  function panel(wide, high, at, colour, picture = -1, n = Math.ceil(wide * 1.6), m = Math.ceil(high * 1.6)) {
    if (wide < 0.01 || high < 0.01) return;
    if (coarse) {
      n = Math.ceil(n * 0.36);
      m = Math.ceil(m * 0.36);
    }
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = xyz.length / 3, u = i / n, v = j / m, p = at(u * wide, v * high);
      xyz.push(...p.world);
      rgb.push(...colour(p).toArray());
      if (picture >= 0) uv.push((picture % 8 + 0.01 + u * 0.98) / 8, 1 - (Math.floor(picture / 8) + 0.99 - v * 0.98) / 5);
      else if (tile > 0) uv.push(u * wide / tile, v * high / tile);
      else if (tile < 0) uv.push(u, v);
      if (i && j) indices.push(a - n - 2, a - n - 1, a, a, a - 1, a - n - 2);
    }
  }
  function mesh(material) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    if (uv.length) g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    if (material.isMeshPhongMaterial) g.computeVertexNormals();
    return new Mesh(g, material);
  }
  function piece(shape, point, sample) {
    const { position, normal, uv: coords } = shape.attributes;
    const start = xyz.length / 3;
    for (let i = 0; i < position.count; i++) {
      const p = point(position.getX(i), position.getY(i), position.getZ(i));
      const colour = sample(p, normal.getX(i), normal.getY(i), normal.getZ(i));
      xyz.push(...p.world);
      rgb.push(colour.r, colour.g, colour.b);
      uv.push(coords.getX(i), coords.getY(i));
    }
    for (const i of shape.index.array) indices.push(start + i);
  }
  return { panel, piece, mesh, get populated() { return indices.length > 0; } };
}

// The camera and the model share the same room axes.
/** @param {any} room @param {number} y0 */
export function roomFrame(room, y0) {
  const [turn, u0, v0] = room.fit.frame;
  const c = [1, 0, -1, 0][turn], s = [0, 1, 0, -1][turn];
  return (x, y, z) => ({ x, y, z, world: [c * (x + u0) + s * (z + v0), y + y0, c * (z + v0) - s * (x + u0)] });
}

// Room depths omit the 12 cm partition between neighbours.
function doorways(homes) {
  const mouths = new Map(), result = new Map();
  for (const { home, y, state } of homes) {
    const { room, layout } = home, at = roomFrame(room, y);
    let other = 0;
    result.set(home, room.fit.ways.map(door => {
      const main = door.side === 'b' && door.from === layout.door[0];
      const open = main ? layout.door[2] === 2 : (layout.ways[other++] - 1) % 6 >= 3;
      const mid = (door.from + door.to) / 2;
      const p = door.side === 'b' ? at(mid, 0, -room.depth - 0.12) : at(door.side === 'l' ? 0 : room.width, 0, mid);
      const id = p.world.map(n => Math.round(n * 100)).join('/');
      const mate = mouths.get(id), way = { ...door, open, home, next: mate?.home, state, lit: mate?.state.kind && mate.state.level > 0.3 };
      if (mate) {
        mate.next = home;
        mate.lit = state.kind && state.level > 0.3;
        way.open = mate.open;
      }
      mouths.set(id, way);
      return way;
    }));
  }
  return result;
}

function furnish(home, y0, state, band, visit, doors) {
  const { room, layout } = home, { width: w, depth, wing } = room;
  const [turn] = room.fit.frame, at = roomFrame(room, y0);
  const key = room.f * 137 + room.col * 31 + visit;
  const wood = WOOD[key % WOOD.length], paint = PAINT[key % PAINT.length], cloth = CLOTH[key % CLOTH.length];
  const [fx, lx, ly, lz] = layout.lamp;
  const lamp = new Color(LIGHT[state.kind]).multiplyScalar(state.kind ? state.level : 0);
  const [sx, sz, power] = layout.spot ?? [0, 0, 0];
  const items = layout.items.map(it => ({ it, boxes: itemBoxes(it, depth) }));
  // Centre the tray on the larger of two nesting tables.
  const nested = items.find(({ it }) => TURNED[Math.floor(SETS[it.row][0]?.[6]) - 50]?.name === 'low table');
  if (nested) {
    const { x, z } = nested.it, [a, b, , , l, r] = nested.boxes[0];
    for (const item of items) {
      const { it } = item;
      if (it.y !== 0.4 || it.x !== x || it.z !== z) continue;
      const scale = it.row === 23 ? 0.71 : 1;
      item.boxes = item.boxes.map(([x0, x1, y0, y1, z0, z1]) => [
        (a + b) / 2 + (x0 - x) * scale, (a + b) / 2 + (x1 - x) * scale, y0, y1,
        (l + r) / 2 + (z0 - z) * scale, (l + r) / 2 + (z1 - z) * scale,
      ]);
    }
  }
  const solids = items.flatMap(o => o.boxes).filter(([a, b, h, t, l, r]) => b - a > 0.14 && r - l > 0.14 && t > 0.18);
  const shade = roomLight(room, layout, lamp, paint, wood, solids, doors);
  const put = (kind, x, y, z, dx, dy, dz, hex, gain = 1, angle = 0) => {
    if (Math.min(dx, dy, dz) < 0.001) return;
    if (band.coarse && (kind === 'cushion' || kind === 'timber')) kind = 'boxes';
    if (kind === 'cushion' || kind === 'timber' && Math.max(dx, dy, dz) > 0.42) {
      band[kind].piece(band.forms[kind], (u, v, t) => at(x + u * dx, y + v * dy, z + t * dz),
        (p, nx, ny, nz) => shade(p, hex, gain * 0.78, nx, ny, nz));
      return;
    }
    if (kind === 'timber') kind = 'boxes';
    const p = at(x, y, z);
    const matrix = new Matrix4().makeRotationY(turn * Math.PI / 2 + angle);
    matrix.scale(new Vector3(dx, dy, dz));
    matrix.setPosition(p.world[0], p.world[1], p.world[2]);
    band[kind].push([matrix, shade(p, hex, gain)]);
  };
  const box = (...args) => put('boxes', ...args);
  const metal = (...args) => put('metal', ...args);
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
        band.shell.panel(2 * Math.PI, 1, (angle, v) => {
          const r = v ? r1 : r0;
          const p = origin(axis[0] + Math.cos(angle) * r, v ? y1 : y0, axis[1] + Math.sin(angle) * r);
          const radial = Math.min(1, Math.abs(y1 - y0) / (Math.abs(r1 - r0) + 0.001));
          return { world: p.world, k: 0.82 + radial * 0.24 * Math.sin(angle + 0.9) };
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
        const polished = fixture ? paint === 1 : [4, 12, 25].includes(paint);
        band[d ? polished ? 'brass' : 'round' : 'balls'].push([matrix, shade(a, hex, gain)]);
      }
    }
  }
  const wall = (width, high, origin, colour, nx = 0) => band.plaster.panel(width, high, origin,
    p => shade(p, colour, 1, nx, 0, nx ? 0 : 1, true), -1, Math.ceil(width * 3.5), Math.ceil(high * 4));
  const deck = (a, b, z0, z1) => {
    band.floor.panel(b - a, z1 - z0, (u, v) => at(a + u, 0.02, z0 + v),
      p => shade(p, wood, 1.45, 0, 1, 0, true), -1, Math.ceil((b - a) * 4), Math.ceil((z1 - z0) * 4));
    band.plaster.panel(b - a, z1 - z0, (u, v) => at(a + u, 2.76, z0 + v), p => shade(p, 0xe4e0d5, 0.76, 0, -1, 0, true));
  };
  deck(0, w, -depth, 0);
  if (wing) {
    const [a, b, z0, z1] = wing;
    deck(a, b, z0, z1);
    wall(b - a, 2.76, (u, v) => at(a + u, v, z0), paint);
    wall(z1 - z0, 2.76, (u, v) => at(a < 0 ? a : b, v, z0 + u), paint, a < 0 ? 1 : -1);
  }
  for (const side of ['b', 'l', 'r']) {
    const back = side === 'b', left = side === 'l', sign = left ? 1 : -1;
    const origin = (u, y, d = 0) => back ? at(u, y, -depth + d) : at((left ? 0 : w) + sign * (0.04 + d), y, u);
    function piece(u, y, d, width, high, thick, colour, gain = 1, kind = 'boxes') {
      const p = origin(u, y, d);
      put(kind, p.x, y, p.z, back ? width : thick, high, back ? thick : width, colour, gain);
    }
    const gaps = doors.filter(d => d.side === side);
    if (!back) {
      const glass = left ? room.gL : room.gR;
      if (glass[1] > glass[0]) gaps.push({ from: -glass[1], to: -glass[0] });
      if (wing && (left ? wing[1] <= 0.1 : wing[0] >= w - 0.1)) gaps.push({ from: wing[2], to: wing[3] });
    }
    let cursor = back ? 0 : -depth;
    const end = back ? w : 0;
    gaps.push({ from: end, to: end });
    for (const { from, to, open, next } of gaps.sort((a, b) => a.from - b.from)) {
      const start = cursor, run = Math.min(from, end) - start;
      if (run > 0.01) {
        wall(run, 2.12, (u, v) => origin(start + u, v), back ? paint : 0xded6c8, back ? 0 : sign);
        wall(run, 0.64, (u, v) => origin(start + u, 2.12 + v), back ? paint : 0xded6c8, back ? 0 : sign);
        piece(start + run / 2, 0.081, 0.012, run, 0.12, 0.026, 0xe1cead);
        piece(start + run / 2, 2.72, 0.018, run, 0.08, 0.04, 0xe4dccc);
      }
      cursor = Math.max(cursor, to);
      if (open === undefined) continue;
      const mid = (from + to) / 2, size = to - from;
      wall(size, 0.64, (u, v) => origin(from + u, 2.12 + v), back ? paint : 0xded6c8, back ? 0 : sign);
      piece(mid, 2.72, 0.018, size, 0.08, 0.04, 0xe4dccc);
      const reveal = back ? 0.12 : 0.04;
      for (const edge of [from, to]) piece(edge, 1.08, 0.02 - reveal / 2, 0.08, 2.16, reveal + 0.04, 0xe9dccb);
      piece(mid, 2.11, 0.02 - reveal / 2, size, 0.09, reveal + 0.04, 0xe9dccb);
      piece(mid, 0.026, 0.01 - reveal / 2, size, 0.024, reveal + 0.02, wood);
      if (!open) {
        piece(mid, 1.05, 0, size - 0.06, 2.06, 0.04, wood, 1.45, 'timber');
        for (const h of [0.55, 1.56]) piece(mid, h, 0.025, size - 0.22, 0.82, 0.012, wood, 1.1, 'timber');
        piece(to - 0.15, 1.03, 0.062, 0.15, 0.03, 0.06, 0xe4bb79, 2, 'metal');
      } else if (!next) {
        // The plans omit the inner hall beyond the doorway.
        const length = 1.2;
        for (const edge of [from, to]) piece(edge, 1.05, -length / 2, 0.04, 2.1, length, paint);
        for (const h of [0, 2.1]) piece(mid, h, -length / 2, size, 0.04, length, h ? paint : wood);
        piece(mid, 1.05, -length, size, 2.1, 0.04, 0xd1b495, 1.65);
        piece(mid, 1.53, -length + 0.04, size * 0.48, 0.66, 0.05, wood);
        band.art.panel(size * 0.43, 0.59, (u, v) => origin(mid - size * 0.215 + u, 1.235 + v, -length + 0.07),
          p => shade(p, 0xffffff, 3), (key + 13) % ART_N);
        piece(mid, 2.06, -length / 2, size * 0.4, 0.04, 0.15, 0xffe3ab, 12);
      }
    }
  }
  if (layout.rug) {
    const [x, z, a, b] = layout.rug;
    band.rug.panel(a * 2, b * 2, (u, v) => at(x - a + u, 0.035, z - b + v),
      p => shade(p, 0xffecd8, 1.1, 0, 1, 0, true), -1, Math.ceil(a * 12), Math.ceil(b * 12));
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
  layout.sill.forEach((code, i) => {
    const thing = code & 15;
    if (!thing) return;
    const x = (i + (code & 16 ? 0.71 : 0.29)) * room.pitch, high = room.sills >> i & 1;
    const y = high ? 0.83 : 0.44;
    put('timber', x, y - 0.022, -0.18, 0.71, 0.044, 0.34, wood);
    if (!high) for (const u of [-0.29, 0.29]) box(x + u, y / 2, -0.18, 0.035, y, 0.27, wood);
    const row = SILL_ROW + (thing - 1) * SILL_ALTS + (key + i) % SILL_ALTS;
    const it = { x, y, z: -0.19, row, span: 0, turn: false, mir: false };
    items.push({ it, boxes: itemBoxes(it, depth) });
  });
  for (const { it, boxes } of items) {
    boxes.forEach(([a, b, h, top, z0, z1], i) => {
      const code = SETS[it.row][i][6], mat = Math.floor(code);
      const x = (a + b) / 2, y = (h + top) / 2, z = (z0 + z1) / 2, dx = b - a, dy = top - h, dz = z1 - z0;
      const turned = TURNED[mat - 50];
      const kitchen = mat >= 31 && mat <= 34;
      const alongX = kitchen ? !it.turn : it.turn;
      const sign = kitchen ? room.fit.kit?.side === 'r' ? -1 : 1 : it.mir ? -1 : 1;
      const width = alongX ? dx : dz, thick = alongX ? dz : dx;
      function front(kind, u, v, d, length, height, depth, color, gain = 1) {
        const offset = sign * (thick / 2 + d);
        put(kind, x + (alongX ? u : offset), v, z + (alongX ? offset : u),
          alongX ? length : depth, height, alongX ? depth : length, color, gain);
      }
      if (turned) {
        if (band.coarse) {
          if (turned.name === 'low table') {
            put('round', x, h + 0.38, z, dx, 0.04, dz, wood);
            put('round', x, h + 0.18, z, 0.07, 0.36, 0.07, wood);
          } else if (dy > 0.11) {
            put('round', x, y, z, dx * 0.72, dy, dz * 0.72, FINISH[turned.kinds[0][0]?.paint] ?? 0xb6afa4);
          }
          return;
        }
        const face = Math.round((code - mat) * 10), k = Math.min(dx, dz) / (2 * turned.R);
        const variant = face >= 5 ? face - 5 : key % turned.kinds.length;
        const angle = (face >= 1 && face <= 4 ? face - 1 : 0) * Math.PI / 2;
        const C = k * Math.cos(angle), S = k * Math.sin(angle);
        // The layout puts props at 40 cm even on nesting tables.
        const coffee = turned.name === 'low table' && i === 0;
        const height = coffee ? 0.4 : dy;
        parts(turned.kinds[variant], (u, v, t) => {
          const U = (C * u + S * t) * (it.mir ? -1 : 1), V = C * t - S * u;
          return at(x + (it.turn ? V : U), h + v * height / turned.H, z + (it.turn ? U : V));
        }, false, k);
        if (coffee) put('round', x, h + 0.384, z, dx, 0.032, dz, 0x825538, 0.98);
        if (turned.name === 'tap' || turned.name === 'pan') {
          const tap = turned.name === 'tap';
          const along = room.fit.kit?.side === 'b', offset = room.fit.kit?.side === 'r' ? -0.15 : 0.15;
          const cx = x + (along ? 0 : offset), cz = z + (along ? offset : 0);
          metal(cx, h + 0.004, cz, 0.5, 0.008, 0.43, tap ? 0xc3c4bc : 0x19191b);
          if (tap) box(cx, h + 0.009, cz, 0.45, 0.006, 0.38, 0x4c4d54);
        }
      } else if (mat === 94 || mat === 9 && dy > 0.3) {
        if (band.coarse) {
          box(x, y, z, dx, dy, dz, wood);
          return;
        }
        const rows = Math.max(1, Math.round(dy / 0.36)), cols = Math.max(1, Math.floor(dx / 0.075));
        box(x, y, z0 + 0.012, dx, dy, 0.024, wood, 0.4);
        for (const edge of [a, b]) box(edge, y, z, 0.03, dy, dz, wood);
        for (let j = 0; j <= rows; j++) {
          const base = h + j * dy / rows;
          box(x, base, z, dx, 0.03, dz, wood);
          if (j === rows) break;
          for (let k = 0; k < cols; k++) {
            const ht = (0.48 + ((k * 31 + j * 19 + key) % 9) * 0.044) * dy / rows;
            box(a + (k + 0.5) * dx / cols, base + 0.015 + ht / 2, z, dx / cols * 0.94, ht, dz * (0.65 + (k % 4) * 0.08), CLOTH[(j + k * 5) % 6], 1.6);
          }
        }
      } else if (mat === 31 || mat === 33 || mat === 93 || mat === 35 || mat === 36 || mat === 34 && dy > 1) {
        const fridge = mat === 34, drawers = mat === 35 || mat === 36;
        const cols = drawers || fridge ? 1 : Math.max(1, Math.round(width / 0.57));
        const rows = fridge ? 2 : drawers ? Math.max(2, Math.round(dy / 0.22)) : 1;
        const colour = fridge ? 0xa9b0b3 : mat === 31 ? [wood, 0x506362, 0x534846][key % 3] : mat === 33 ? paint : wood;
        if (mat === 33 && h > 1.2) front('boxes', 0, h - 0.014, -0.08, width * 0.94, 0.018, 0.04, 0xffe2ad, 9);
        if (band.coarse) {
          box(x, y, z, dx, dy, dz, colour, 1.35);
          return;
        }
        box(x, y, z, dx, dy, dz, 0x28221f);
        for (let j = 0; j < cols; j++) for (let k = 0; k < rows; k++) {
          const u = (j + 0.5) * width / cols - width / 2, v = h + (k + 0.5) * dy / rows;
          const high = dy / rows - 0.014, low = mat === 31 ? 0.09 : 0;
          front(fridge ? 'metal' : 'timber', u, v + low / 2, 0.014, width / cols - 0.012, high - low, 0.03, colour, 1.35);
          const vertical = high > 0.95 || fridge;
          front('metal', vertical ? u + width / cols * 0.34 : u, vertical ? v : v + (mat === 33 ? -1 : 1) * high * 0.32,
            0.052, vertical ? 0.022 : 0.14, vertical ? 0.21 : 0.018, 0.035, 0xd6ba90, 1.8);
        }
      } else if (mat === 32 && dy > 0.25) {
        const offset = sign * (thick / 2 + (it.turn ? 0.042 : 0.002));
        band.tile.panel(width, dy, (u, v) => alongX ? at(a + u, h + v, z + offset) : at(x + offset, h + v, z0 + u),
          p => shade(p, 0xfff2dc, 1.4 + 1.6 * Math.exp(-((p.y - 1.43) ** 2) * 18)), -1, Math.ceil(width * 3), 7);
      } else if (mat === 90 || mat === 91 || mat === 95 || mat === 4) {
        const fabric = mat === 4 || mat === 91 && Math.max(dx, dz) < 0.9 ? 0xffedd5 : mat === 90 ? cloth : CLOTH[(key + 2) % 6];
        const seats = mat === 90 && width > 1.5 && dy > 0.25 && dy < 0.4 ? 3 : 1;
        for (let j = 0; j < seats; j++) front('cushion', (j + 0.5) * width / seats - width / 2, y, -thick / 2,
          width / seats - 0.005, dy, thick, fabric, 1.6);
      } else if (mat >= 40 && mat <= 44 || mat === 2) {
        const r = Math.min(dx, dz) * 0.44;
        put('basket', x, h + dy * 0.12, z, r, dy * 0.24, r, 0xb58760);
        if (band.coarse) {
          put('balls', x, h + dy * 0.54, z, dx * 0.78, dy * 0.7, dz * 0.78, 0x577347);
          return;
        }
        for (let j = 0; j < 12; j++) {
          const t = j * 2.4, reach = j / 14, ht = dy * (0.77 - 0.45 * reach);
          const u = x + r * reach * Math.sin(t), v = z + r * reach * Math.cos(t);
          put('round', u, h + ht * 0.5 + dy * 0.12, v, 0.012, ht, 0.012, 0x354227);
          put('balls', u, h + ht, v, r * 0.5, dy * 0.34, r * 0.14, [0x577347, 0x375133, 0x7b8e47][j % 3], 1.4, t);
        }
      } else if (mat === 48 || mat === 9) {
        for (let j = 0; j < 4; j++) put('boxes', x, h + (j + 0.5) * dy / 4, z, dx, dy * 0.24, dz, CLOTH[(key + j) % 6], 1.6, 0.1 * Math.sin(key + j));
      } else if ([97, 97.1, 97.6, 97.7, 97.8].includes(code)) {
        box(x, y, z, dx, dy, dz, 0x16171c);
        front('boxes', 0, y, 0.005, width * 0.95, dy * 0.91, 0.012, 0x648fc8, state.kind === 3 ? 7 : 0.24);
        front('boxes', width * 0.4, h + 0.012, 0.008, 0.012, 0.006, 0.01, 0xff5624, 4);
      } else {
        const rgb = mat === 97 || mat === 3 ? 0x18181b : mat === 32 || mat === 98 ? 0xe6dfd4
          : [20, 34, 37, 38].includes(mat) ? 0x929eaa : mat === 47 ? 0x57bacc : wood;
        put(mat >= 100 || mat === 37 ? 'balls' : mat === 92 ? 'timber' : 'boxes', x, y, z, dx, dy, dz, rgb, mat === 47 ? 4 : 1);
      }
    });
  }
  const fixture = LAMPS[fx - LAMP_FROM];
  if (power) put('round', sx, 2.74, sz, 0.17, 0.03, 0.17, 0xffefce, 5);
  if (fixture && !band.coarse) {
    const [a, b, c] = fixture.at;
    parts(fixture.parts, (x, y, z) => at(lx + x - a, ly + y - b, lz + z - c), true);
  } else if (fx !== 9) {
    const y = Math.min(2.68, ly), r = fx === 11 ? 0.1 : 0.18 + (fx % 5) * 0.055;
    const anchor = y < 1.65 ? 0 : 2.76;
    box(lx, (anchor + y) / 2, lz, 0.018, Math.abs(anchor - y), 0.018, 0x312d28);
    put(fx % 2 ? 'round' : 'balls', lx, y, lz, r, Math.min(r, 0.23), r, 0xfff0d9, state.kind ? 5 : 0.2);
  }
}

export const bandHeight = FLOOR_H * 3;

function release(block) {
  for (const mesh of block.children) {
    mesh.geometry.dispose();
    // The depth pass shares geometry but owns separate draw buffers.
    for (const child of mesh.children) child.dispose?.();
    mesh.dispose?.();
  }
}

/**
 * Batch each primitive by floor band.
 * @param {any} tower
 * @param {ReturnType<typeof import('../../shared/megacity/near/rooms.js').makeRoomBook>} book
 * @param {import('../../shared/megacity/near/rooms.js').Slot} slot
 * @param {number} visit
 * @param {(o:any) => any} keep
 * @param {ReturnType<typeof finishes>} [maps]
 */
export function interiors(tower, book, slot, visit, keep, maps = finishes(keep)) {
  const group = new Group(), bands = new Map();
  const cube = facets(new BoxGeometry()), rod = facets(new CylinderGeometry(0.5, 0.5, 1, 10));
  const shapes = { boxes: cube, metal: cube, round: rod, brass: rod, balls: facets(new SphereGeometry(0.5, 10, 6)), basket: rod };
  const forms = { timber: new BoxGeometry(1, 1, 1, 2, 2, 2), cushion: mergeVertices(new RoundedBoxGeometry(1, 1, 1, 1, 0.12)) };
  const solid = keep(new MeshBasicMaterial({ vertexColors: true }));
  const surfaces = { shell: null, art: artU.tArt.value, floor: maps.floor, plaster: maps.plaster, rug: maps.rug, tile: maps.tile,
    timber: maps.timber, cushion: maps.cushion };
  const materials = {};
  // The vertex bake supplies diffuse light. Only highlights follow the eye.
  const lightMap = keep(new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1));
  lightMap.needsUpdate = true;
  const shine = { floor: [0x302119, 26], tile: [0x59483d, 54], timber: [0x221910, 24],
    metal: [0x998675, 74], brass: [0xffdcaa, 64] };
  for (const [kind, map] of Object.entries({ ...maps, ...surfaces, metal: null, brass: null })) {
    const base = { vertexColors: true, map, side: kind in surfaces ? DoubleSide : FrontSide };
    materials[kind] = keep(shine[kind] ? new MeshPhongMaterial({ ...base, lightMap, lightMapIntensity: Math.PI * 0.9,
      specular: shine[kind][0], shininess: shine[kind][1], specularMap: map }) : new MeshBasicMaterial(base));
  }
  const rooms = [];
  for (const home of tower.homes) {
    const { f, col } = home.room;
    const face = tower.faces.find(o => col >= o.col0 && col < o.col0 + o.cols.length);
    // Each penthouse stack numbers its floors from zero.
    const y = face.origin.y + f * FLOOR_H + 0.12, key = Math.floor(y / bandHeight);
    if (!bands.has(key)) bands.set(key, { homes: [], base: null });
    const state = book.get(slot, f, col);
    bands.get(key).homes.push({ home, y, state, lit: state.kind && state.level > 0.5 });
  }
  // Release the scratch arrays before building the next band.
  function* build(homes, coarse) {
    const band = { coarse, shell: surface(), art: surface(0, coarse), floor: surface(2, coarse),
      plaster: surface(1.8, coarse), rug: surface(-1, coarse), tile: surface(1.85, coarse),
      forms, timber: surface(), cushion: surface() };
    for (const kind of Object.keys(shapes)) band[kind] = [];
    for (const { home, y, state, doors } of homes) {
      furnish(home, y, state, band, visit, doors);
      if (!coarse) yield;
    }
    const block = new Group();
    for (const kind of Object.keys(surfaces)) if (band[kind].populated) block.add(band[kind].mesh(materials[kind]));
    for (const [kind, shape] of Object.entries(shapes)) {
      const items = band[kind];
      if (!items.length) continue;
      // WebGPU releases instance attributes with their owning geometry.
      const batch = new InstancedMesh(shape.clone(), materials[kind] ?? solid, items.length);
      items.forEach(([matrix, colour], i) => { batch.setMatrixAt(i, matrix); batch.setColorAt(i, colour); });
      block.add(batch);
    }
    block.userData.bounds = new Box3().setFromObject(block);
    return block;
  }
  for (const band of bands.values()) {
    const ways = doorways(band.homes);
    for (const stop of band.homes) {
      stop.doors = ways.get(stop.home);
      rooms.push(stop);
    }
    band.base = build(band.homes, true).next().value;
    group.add(band.base);
  }
  const cache = detailBands(group, bands, build);
  return { group, rooms, ...cache };
}

/** Keep three adjacent floor bands detailed. @param {any} group
 * @param {Map<number, any>} bands @param {Function} build */
export function detailBands(group, bands, build) {
  const detail = new Map();
  function* refine(key, notify) {
    for (const [k, block] of detail) {
      if (Math.abs(k - key) <= 1) continue;
      group.remove(block);
      release(block);
      detail.delete(k);
      group.add(bands.get(k).base);
    }
    for (const k of [key, key - 1, key + 1]) {
      if (detail.has(k) || !bands.has(k)) continue;
      const { base, homes } = bands.get(k);
      const block = yield* build(homes, false);
      group.remove(base);
      detail.set(k, block);
      group.add(block);
      notify?.();
      yield;
    }
  }
  let centre, timer = 0;
  function cancel() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    centre = undefined;
  }
  // After a climb, yield between small batches.
  function focus(y, notify = null) {
    const key = Math.floor(y / bandHeight);
    if (centre === key && (!timer || notify)) return;
    cancel();
    centre = key;
    const job = refine(key, notify);
    function advance() {
      const until = performance.now() + 6;
      do {
        if (job.next().done) { timer = 0; return; }
      } while (!notify || performance.now() < until);
      timer = window.setTimeout(advance, 0);
    }
    advance();
  }
  function dispose() {
    cancel();
    for (const band of bands.values()) release(band.base);
    detail.forEach(release);
  }
  return { focus, cancel, dispose };
}
