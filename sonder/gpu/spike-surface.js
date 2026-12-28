// @ts-check
// Each room keeps one mesh, including rooms with several window faces.
import {
  Box3, BoxGeometry, Color, CylinderGeometry, DataTexture, Float32BufferAttribute, FloatType,
  Group, Mesh, Quaternion, RGBAFormat, SphereGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bendAt, bendSpan, FLOOR_H } from '../../shared/megacity/vancouver.js';
import { itemBoxes, MAX_BOXES } from '../../shared/megacity/near/layout.js';
import { bandHeight, detailBands } from './spike-interiors.js';
import { SETS, SILL_ROW } from '../../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';
import { LAMPS, LAMP_FROM } from '../../shared/megacity/near/lamps.js';
import { TURNED, turned } from '../../shared/megacity/near/turned.js';
import { hitKey, hitMaterial, profilePicks, surfaceMaterial, WALL, DOOR, TRIM, HALL, PROP, LAMP, CLOCK, BULB } from './spike-shading.js';

function shelfItem(room, code, i, alt) {
  const x = (i + (code & 16 ? 0.71 : 0.29)) * room.pitch;
  const y = room.sills >> i & 1 ? 0.83 : 0.44;
  const row = SILL_ROW + ((code & 15) - 1) * SILL_ALTS + alt;
  return { x, y, z: -0.19, row, span: 1, turn: false, mir: false };
}

// A glass matches its bottle. A cup matches its teapot.
const pairs = new Map([[turned('drinking glass'), turned('bottle')], [turned('cup'), turned('teapot')]]);

/** Keep the choices with each room across detail rebuilds.
 * @param {any[]} homes @param {{x0:number, y0:number}} slot
 * @param {(requests:number[], angles:Float32Array) => Promise<Uint8Array>} pick */
export async function profilePlans(homes, slot, pick) {
  const requests = [];
  const plans = homes.map(({ room, layout }) => {
    function ask(wi, group, x = 0, y = 0, z = 0) {
      const index = requests.length / 8;
      requests.push(slot.x0 + room.col, slot.y0 + room.f, wi, group, x, y, z, 0);
      return index;
    }
    function plan(it, wi) {
      let boxes;
      const indices = SETS[it.row].map((part, i) => {
        const m = part[6];
        const id = Math.floor(m);
        if (!TURNED[id - 50] || m - id > 0.45) return -1;
        const group = (pairs.get(id) ?? id) - 50;
        boxes ??= itemBoxes({ ...it, y: Math.round(it.y * 100) / 100 }, room.depth);
        const [a, b, y, , f, t] = boxes[i];
        return ask(wi, group, (a + b) / 2, room.f * FLOOR_H + y, (f + t) / 2);
      });
      return picks => ({ ...it, kinds: indices.map(j => j < 0 ? undefined : picks[j]),
        angles: indices.map(j => j < 0 ? 0 : angles[j]) });
    }
    const items = layout.items.map(it => plan(it, -1));
    const shelves = layout.sill.map((code, wi) => {
      if (!(code & 15)) return null;
      const choice = ask(wi, -1);
      // Queue both options to avoid a second GPU read.
      const options = Array.from({ length: SILL_ALTS }, (_, alt) => plan(shelfItem(room, code, wi, alt), wi));
      return picks => options[picks[choice]](picks);
    });
    return picks => ({ items: items.map(resolve => resolve(picks)), shelves: shelves.map(resolve => resolve?.(picks)) });
  });
  const angles = new Float32Array(requests.length / 8);
  const picks = await pick(requests, angles);
  if (picks.length !== requests.length / 8) throw Error('Incomplete room profile lookup');
  return plans.map(resolve => resolve(picks));
}

/** @param {any} home @param {any} face @param {boolean} coarse @param {number[][]} glass @param {any} [plan]
 * @param {boolean} sharedRoom Only emit furniture. The glass draws the room and fixtures. */
export function apartment(home, face, coarse = false, glass = [], plan, sharedRoom = false) {
  const { room, layout } = home, { width, depth, wing } = room;
  const shapes = [], contacts = [], up = new Vector3(0, 1, 0);
  function add(g, kind, centre, extent, skip = -1) {
    const count = g.attributes.position.count;
    // Keep the shared vertices of the many round profiles. Rounded boxes
    // arrive as triangle lists and need indices to join the same draw.
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i));
    function repeat(name, values) {
      const data = new Float32Array(count * values.length);
      for (let i = 0; i < count; i++) data.set(values, i * values.length);
      g.setAttribute(name, new Float32BufferAttribute(data, values.length));
    }
    repeat('aPiece', [...centre, kind]);
    repeat('aSize', [...extent, skip]);
    shapes.push(g);
  }
  function box(kind, x, y, z, w, h, d, skip = -1) {
    if (Math.min(w, h, d) < 0.001) return;
    const g = !coarse && (kind === 90 || kind === 91 || kind === 95)
      ? new RoundedBoxGeometry(w, h, d, 1, 0.035) : new BoxGeometry(w, h, d);
    add(g.translate(x, y, z), kind, [x, y, z], [w / 2, h / 2, d / 2], skip);
  }
  // The main room and the dining alcove share a floor.
  const floor = (l, r, back, front) => {
    for (const y of [-0.025, 2.775]) box(WALL, (l + r) / 2, y, (back + front) / 2, r - l, 0.05, front - back);
  };
  const frontEdge = Math.max(0, bendAt(face, 0), bendAt(face, face.width / 2), bendAt(face, face.width));
  if (!sharedRoom) floor(0, width, -depth, frontEdge);
  const wingSide = !wing ? '' : wing[1] <= 0.01 ? 'l' : wing[0] >= width - 0.01 ? 'r' : 'b';
  if (!sharedRoom && wing) {
    const [l, r, back, front] = wing;
    const left = wingSide === 'r' ? l - 0.12 : l, right = wingSide === 'l' ? r + 0.12 : r;
    floor(left, right, back, wingSide === 'b' ? -depth : front);
    box(WALL, (left + right) / 2, 1.375, back, right - left, 2.75, 0.04);
    for (const [x, sign] of [[l, -1], [r, 1]]) {
      if (wingSide === (sign < 0 ? 'r' : 'l')) continue;
      if (glass.some(s => s[8] === sign && Math.abs(s[0] - x) < 0.05)) continue;
      box(WALL, x, 1.375, (back + front) / 2, 0.04, 2.75, front - back);
    }
  }
  if (!sharedRoom) for (const side of ['b', 'l', 'r']) {
    const back = side === 'b', sign = side === 'l' ? 1 : -1;
    function panel(kind, a, b, y, h, offset, thick, skip = -1) {
      const mid = (a + b) / 2;
      if (back) box(kind, mid, y, -depth + offset, b - a, h, thick, skip);
      else box(kind, (side === 'l' ? 0.12 : width - 0.12) + sign * offset, y, mid, thick, h, b - a, skip);
    }
    const gaps = room.fit.ways.filter(d => d.side === side);
    if (side === wingSide) gaps.push({ from: wing[back ? 0 : 2], to: wing[back ? 1 : 3], wing: true });
    if (!back) {
      const [a, b] = side === 'l' ? room.gL : room.gR;
      if (b > a) gaps.push({ from: -b, to: -a, wing: true });
    }
    let cursor = back ? 0 : -depth;
    const end = back ? width : frontEdge;
    for (const gap of gaps.sort((a, b) => a.from - b.from)) {
      const { from, to } = gap;
      panel(WALL, cursor, from, 1.375, 2.75, -0.02, 0.04);
      cursor = Math.max(cursor, to);
      if (gap.wing) continue;
      panel(WALL, from, to, 2.4, 0.7, -0.02, 0.04);
      if (!coarse) {
        for (const x of [from - 0.04, to + 0.04]) panel(TRIM, x - 0.04, x + 0.04, 1.025, 2.05, 0.015, 0.035);
        panel(TRIM, from - 0.08, to + 0.08, 2.09, 0.08, 0.015, 0.035);
      }
      const main = back && from === layout.door[0];
      if (main ? layout.door[2] === 2 : gap.open) {
        // The adjoining space uses the kit's view through a doorway.
        panel(HALL, from, to, 1.025, 2.05, -0.02, 0.04, main ? -1 : -2 - gap.behind);
        if (coarse || !main) continue;
        const x = (from + to) / 2;
        const clock = new CylinderGeometry(0.112, 0.112, 0.025, 32).rotateX(Math.PI / 2);
        add(clock.translate(x, 2.33, -depth + 0.015), CLOCK, [x, 2.33, -depth], [0, 0, 0]);
      } else panel(DOOR, from, to, 1.025, 2.05, -0.02, 0.04);
    }
    panel(WALL, cursor, end, 1.375, 2.75, -0.02, 0.04);
  }

  const [left, right, state] = layout.door;
  if (sharedRoom && state === 2 && right - left < 1.001) {
    const x = left + right > width ? right : left - 0.04;
    contacts.push([x, x + 0.04, 0, 2.03, -depth, -depth + 0.85, 96]);
    box(96, x + 0.02, 1.015, -depth + 0.425, 0.04, 2.03, 0.85, 0);
  }

  // The lamp and the turned props share a profile format.
  function parts(list, point, scale, lamp = false, contact = -1, axes = null) {
    for (const part of list) {
      let g;
      if (part.line) {
        const [r0, y0, r1, y1] = part.line, [u, v] = part.axis ?? [0, 0];
        const a = point(u, y0, v), b = point(u, y1, v);
        const rise = b.y - a.y;
        g = new CylinderGeometry(r1 * scale, r0 * scale, rise || 0.00001, lamp ? 32 : 12, 1, true);
        g.translate(a.x, (a.y + b.y) / 2, a.z);
      } else {
        const a = point(...part.a), b = point(...part.b), r = part.r * scale, length = a.distanceTo(b);
        g = length ? new CylinderGeometry(r, r, length, 10) : new SphereGeometry(r, 12, 8);
        if (length) g.applyQuaternion(new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()));
        const mid = a.lerp(b, 0.5);
        g.translate(mid.x, mid.y, mid.z);
      }
      const tint = axes ?? new Color(propPaint[part.paint] ?? 0x946343).toArray();
      add(g, lamp ? LAMP : PROP, tint, [part.paint, 0, 0], contact);
    }
  }
  // Glaze, clay, metal, bottles, foliage and flowers in this room.
  const propPaint = {
    1: 0xbdbbb7, 2: 0xb3b1a0, 3: 0xba6e4c, 4: 0xd69a54, 5: 0x242126, 7: 0x25422b,
    8: 0xe0d5af, 9: 0xb69668, 10: 0x839391, 19: 0x4c8736, 20: 0x556e36, 21: 0xf5b7b1, 25: 0xabb0b4,
  };
  // Keep transparent objects together. Their ray may continue to the mesh.
  const details = [], shelves = [], turns = [];
  const items = plan?.items ?? layout.items;
  for (const it of items) furnish(it);
  const traceFrom = contacts.length;
  contacts.push(...details);
  const sillFrom = contacts.length;
  layout.sill.forEach((code, i) => {
    if (!(code & 15) || coarse && !sharedRoom) return;
    if (sharedRoom) {
      // Use the row chosen by rmRoom itself. A second hash in a separate
      // program can round differently on the two sides of a choice.
      for (let alt = 0; alt < SILL_ALTS; alt++) shelf(i, code, alt);
      return;
    }
    const item = plan?.shelves[i] ?? shelfItem(room, code, i, 0);
    const { x, y } = item;
    // On the recessed end the window starts behind the shelf.
    if (bendAt(face, x) < -0.2) return;
    furnish(item);
    box(1, x, y - 0.015, -0.19, 0.68, 0.03, 0.26);
    if (y < 0.8) {
      for (const dx of [-0.32, 0.32]) box(1, x + dx, y / 2, -0.19, 0.02, y, 0.25);
      box(1, x, 0.11, -0.19, 0.62, 0.02, 0.24);
      box(9, x - 0.08, 0.225, -0.19, 0.4, 0.21, 0.18);
    }
  });
  function shelf(i, code, alt) {
    const item = shelfItem(room, code, i, alt), { x, y } = item;
    const start = contacts.length;
    itemBoxes(item, depth).forEach((bounds, j) => contacts.push([...bounds, SETS[item.row][j][6]]));
    const end = contacts.length;
    if (y < 0.8) {
      contacts.push([x - 0.34, x + 0.34, 0.415, 0.44, -0.32, -0.06, 1],
        [x - 0.33, x - 0.31, 0, 0.415, -0.31, -0.07, 1], [x + 0.31, x + 0.33, 0, 0.415, -0.31, -0.07, 1],
        [x - 0.31, x + 0.31, 0.1, 0.12, -0.31, -0.07, 1], [x - 0.28, x + 0.12, 0.12, 0.33, -0.28, -0.1, 9]);
    }
    shelves[i * SILL_ALTS + alt] = [start - sillFrom, end - start, contacts.length - start, 0];
  }
  function furnish(it) {
    const placed = sharedRoom ? { ...it, y: Math.round(it.y * 100) / 100 } : it;
    itemBoxes(placed, depth).forEach((bounds, i) => piece(it, i, bounds));
  }
  function piece(it, i, bounds) {
    const [a, b, l, h, f, t] = bounds;
    const m = SETS[it.row][i][6], type = Math.floor(m), prop = TURNED[type - 50];
    const x = (a + b) / 2, z = (f + t) / 2, w = b - a, d = t - f;
    if (!sharedRoom && x > 0 && x < width && f > bendAt(face, Math.max(0, a))) return;
    let turn = Math.round((m - type) * 10);
    const kind = turn >= 5 ? turn - 5 : it.kinds?.[i] ?? 0;
    // rmPlace turns a fixed facing with the set. A fixed variant faces the glass.
    if (prop && turn > 0 && turn < 5) {
      if (it.mir && turn % 2 === 0) turn = 6 - turn;
      if (it.turn) turn = [0, 2, 1, 4, 3][turn];
    }
    if (sharedRoom && (m > 36.5 && m < 44.5 || prop?.kinds[kind].some(p => p.paint > 9.5 && p.paint < 10.5))) {
      details.push([...bounds, prop ? type + turn / 10 : m]);
      return;
    }
    const plant = type >= 40 && type <= 44 || type === 2;
    const indexed = m < 100 && (sharedRoom || !prop && !plant);
    const skip = indexed ? contacts.length : -1;
    if (indexed) {
      const mirror = sharedRoom && it.mir && (m > 30.5 && m < 34.5 || m > 89.95 && m < 95.5);
      contacts.push([a, b, l, h, f, t, mirror ? m + 0.4 : m]);
    }
    if (prop) {
      let angle = it.angles?.[i] ?? 0;
      if (type >= 63 && type <= 66) {
        const left = x - 0.12, right = width - 0.12 - x;
        angle = z + depth < Math.min(left, right) ? 0 : left < right ? -Math.PI / 2 : Math.PI / 2;
      }
      if (turn) angle = turn < 5 ? -(turn - 1) * Math.PI / 2 : 0;
      if (sharedRoom) turns[skip] = angle;
      if (coarse) {
        if (prop.name === 'low table') {
          box(1, x, l + 0.38, z, w, 0.04, d);
          box(1, x, l + 0.18, z, 0.08, 0.36, 0.08);
        } else if (h - l > 0.12) box(1, x, (l + h) / 2, z, w * 0.7, h - l, d * 0.7);
        return;
      }
      const k = Math.min(w, d) / (2 * prop.R);
      const c = Math.cos(angle), s = Math.sin(angle);
      parts(prop.kinds[kind], (u, v, r) => {
        return new Vector3(x + k * (c * u - s * r), l + v * (h - l) / prop.H, z + k * (c * r + s * u));
      }, k, false, skip, sharedRoom ? [c, s, 0] : null);
    } else if (plant && !sharedRoom) {
      const r = Math.min(w, d) * 0.42, dy = h - l;
      box(1, x, l + dy * 0.12, z, r, dy * 0.24, r);
      for (let j = 0; j < (coarse ? 1 : 9); j++) {
        const angle = j * 2.4, reach = r * j / 10;
        const leaf = new SphereGeometry(1, coarse ? 5 : 7, 4)
          .scale(coarse ? r : r * 0.33, dy * 0.36, coarse ? r : r * 0.18)
          .rotateZ(-j * 0.1).rotateY(angle).translate(x + reach * Math.cos(angle), l + dy * (0.62 - j * 0.018), z - reach * Math.sin(angle));
        add(leaf, PROP, [0.05 + j * 0.009, 0.15 + j * 0.01, 0.028], [0, 0, 0]);
      }
    } else if (m >= 100) {
      add(new SphereGeometry(w / 2, 8, 6).translate(x, (l + h) / 2, z), sharedRoom ? m - 100 : PROP, [0.74, 0.66, 0.48], [0, 0, 0]);
    } else {
      box(m, x, (l + h) / 2, z, w, h - l, d, skip);
    }
  }
  if (sharedRoom) return { geometry: shapes.length ? mergeGeometries(shapes) : null, contacts, traceFrom, sillFrom, shelves, turns };
  const [fx, x, y, z] = layout.lamp, lamp = LAMPS[fx - LAMP_FROM];
  if (lamp && !coarse) {
    const [u, v, r] = lamp.at;
    parts(lamp.parts, (a, b, c) => new Vector3(x + a - u, y + b - v, z + c - r), 1, true);
  } else {
    const anchor = y < 1.65 ? 0 : 2.75, cy = Math.min(y, 2.72);
    const strip = [8, 10, 11, 17].includes(fx);
    if (strip) box(BULB, x, cy, z, Math.min(width - 0.4, 1.4), 0.035, 0.08);
    else {
      if (fx !== 9) box(3, x, (cy + anchor) / 2, z, 0.012, Math.abs(anchor - cy), 0.012);
      const r = fx === 9 ? 0.13 : 0.16;
      add(new CylinderGeometry(r * 0.72, r, fx === 9 ? 0.04 : 0.19, coarse ? 6 : 20)
        .translate(x, cy, z), BULB, [x, cy, z], [0, 0, 0]);
    }
  }
  const geometry = mergeGeometries(shapes);
  return { geometry, contacts, sillFrom };
}

/** Map each window to its furnished room, including corner returns.
 * @param {any} tower @param {any} book @param {any} slot */
export function surfacePlan(tower, book, slot) {
  const records = tower.homes.map((home, row) => {
    const { f, col, fit } = home.room;
    const at = ((slot.y0 + f) * book.size + slot.x0 + col) * 4;
    const id = Math.floor(book.plan.image.data[at + 3] / 1024);
    return { home, row, id, frame: fit?.frame, glass: [], face: null, front: null };
  });
  const owners = new Map(records.map(r => [r.home.room.f * slot.cols + r.home.room.col, r]));
  // Generated plans have no fit. The main front fixes their frame.
  // The owner can be a side window or a dining alcove.
  if (records.some(r => !r.frame)) for (const face of tower.faces) {
    if (face.podium) continue;
    const turn = (Math.round(face.rotY / (Math.PI / 2)) + 4) % 4;
    const cos = Math.round(Math.cos(face.rotY)), sin = Math.round(Math.sin(face.rotY));
    const u = face.origin.x * cos - face.origin.z * sin;
    const v = face.origin.x * sin + face.origin.z * cos;
    for (let f = 0; f < face.floors; f++) face.cols.forEach((_, c) => {
      const at = (f * slot.cols + face.col0 + c) * 4;
      // The first three bits hold the relative turn and wing flag.
      if (tower.plans.shell[at * 2 + 7] & 7) return;
      const rec = owners.get(f * slot.cols + tower.plans[at + 3] % 1024);
      if (rec && !rec.frame) rec.frame = [turn, u + tower.plans[at], v];
    });
  }
  for (const face of tower.faces) {
    if (face.podium) continue;
    const [lo, hi] = bendSpan(face);
    for (let f = 0; f < face.floors; f++) face.cols.forEach((_, c) => {
      const col = face.col0 + c;
      const owner = book.planOwner(slot.x0 + col, slot.y0 + f) - slot.x0;
      const rec = owners.get(f * slot.cols + owner);
      if (!rec) return; // The common corridor has no furniture record.
      const [turn, u, v] = rec.frame, angle = turn * Math.PI / 2;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const dx = face.origin.x * cos - face.origin.z * sin - u;
      const dz = face.origin.x * sin + face.origin.z * cos - v;
      const nx = Math.round(Math.sin(face.rotY - angle)), nz = Math.round(Math.cos(face.rotY - angle));
      if (col === owner) rec.face = face;
      if (nz === 1 && (!rec.front || Math.abs(dx) < rec.front.offset)) rec.front = { face, offset: Math.abs(dx) };
      const start = Math.max(c * face.pitch, lo), end = Math.min((c + 1) * face.pitch, hi);
      const curve = bendAt(face, (start + end) / 2) - (bendAt(face, start) + bendAt(face, end)) / 2;
      const count = Math.abs(curve) > 0.005 ? 3 : 1;
      for (let j = 0; j < count && end > start; j++) {
        const a = start + (end - start) * j / count, b = start + (end - start) * (j + 1) / count;
        const z = bendAt(face, a), rise = bendAt(face, b) - z;
        const x0 = dx + nz * a + nx * z, z0 = dz - nx * a + nz * z;
        rec.glass.push([x0, z0, nz * (b - a) + nx * rise, -nx * (b - a) + nz * rise,
          a, b, face.pitch, slot.x0 + face.col0, nx, nz, z, rise]);
      }
    });
  }
  return records;
}

/** @param {any} o */
export async function surfaceTrial({ THREE, TSL, renderer, rooms, tower, book, slot, keep, U, neighbours = [] }) {
  const buildings = [tower, ...neighbours].map((source, i) => {
    const address = i ? source.slot : slot;
    return { source, slot: address, records: surfacePlan(source, book, address) };
  });
  const records = buildings.flatMap(b => b.records);
  const ids = new Set(records.map(rec => rec.id));
  if (ids.size !== records.length || records.some(r => !(r.id >= 1 && r.id <= 2048))) {
    throw Error('Invalid or duplicate room number in the furniture pass');
  }
  // Room zero is empty. The book numbers rooms across towers.
  const height = 1 + Math.max(0, ...ids);
  // One row holds the room, its panes and the contact boxes.
  const firstShelf = 1 + Math.max(...records.map(rec => rec.glass.length));
  const firstBox = firstShelf + 8 * SILL_ALTS;
  const extra = Math.max(...records.map(({ home: { layout, room } }) => {
    let n = 0;
    layout.sill.forEach((code, i) => {
      if (code & 15) for (let alt = 0; alt < SILL_ALTS; alt++) n += SETS[shelfItem(room, code, i, alt).row].length + 5;
    });
    return n;
  }));
  const boxCapacity = MAX_BOXES + 1 + extra;
  const stride = firstBox + 2 * boxCapacity;
  const data = new Float32Array(stride * height * 4);
  const table = keep(new DataTexture(data, stride, height, RGBAFormat, FloatType));
  const target = keep(new THREE.RenderTarget(1, 1, {
    type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(1, 1),
  }));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0);
  const uniforms = { ...rooms.uniforms, uSheen: U.uSheen, table: TSL.texture(table), firstShelf, firstBox,
    hits: TSL.texture(target.texture), depth: TSL.texture(target.depthTexture) };
  const paint = keep(surfaceMaterial(THREE, TSL, uniforms));
  const hits = keep(hitMaterial(THREE, TSL, uniforms));
  const pick = (requests, angles) => profilePicks(THREE, TSL, renderer, rooms.uniforms, requests, angles);
  function* build(homes, coarse) {
    const block = new Group(), piles = new Map();
    for (const { home, face, front, frame, id, glass, plan } of homes) {
      const { room } = home, bottom = room.f * FLOOR_H;
      const { geometry, contacts, traceFrom, sillFrom, shelves, turns } = apartment(home, front.face, coarse, glass, plan, true);
      const base = id * stride * 4;
      if (coarse) {
        if (contacts.length > boxCapacity) throw Error('Room contact table overflow');
        data.set([glass.length, sillFrom, traceFrom, bottom], base);
        glass.forEach((segment, i) => data.set(segment.slice(0, 4), base + 4 + 4 * i));
        shelves.forEach((s, i) => data.set(s, base + 4 * (firstShelf + i)));
        contacts.forEach(([a, b, l, h, f, t, m], i) => {
          data.set([a, l + bottom, f, m, b, h + bottom, t, turns[i] ?? 0], base + 4 * firstBox + 8 * i);
        });
      }
      if (!geometry) continue;
      const { uv, aPiece, aSize } = geometry.attributes;
      for (let i = 0; i < uv.count; i++) {
        const contact = aSize.getW(i), kind = aPiece.getW(i);
        uv.setXY(i, id, hitKey(kind, aSize.getX(i), contact));
      }
      geometry.deleteAttribute('aPiece');
      geometry.deleteAttribute('aSize');
      const key = [face.origin.y, ...frame].join();
      if (!piles.has(key)) piles.set(key, { face, frame, shapes: [], windows: [] });
      const pile = piles.get(key);
      pile.shapes.push(geometry.translate(0, bottom, 0));
      pile.windows.push(...glass);
      if (!coarse) yield;
    }
    const bounds = block.userData.bounds = new Box3();
    for (const { face, frame: [turn, u, v], shapes, windows } of piles.values()) {
      const geometry = shapes.length === 1 ? shapes[0] : mergeGeometries(shapes);
      const mesh = new Mesh(geometry, hits);
      mesh.rotation.y = turn * Math.PI / 2;
      mesh.position.set(u, face.origin.y, v).applyQuaternion(mesh.quaternion);
      block.add(mesh);
      mesh.updateMatrix();
      geometry.computeBoundingBox();
      mesh.userData.bounds = geometry.boundingBox.clone().applyMatrix4(mesh.matrix);
      // Skip the batch when every window faces away.
      const cos = Math.cos(mesh.rotation.y), sin = Math.sin(mesh.rotation.y);
      mesh.userData.facing = eye => {
        const x = eye.x * cos - eye.z * sin - u, z = eye.z * cos + eye.x * sin - v;
        return windows.some(w => (z - w[1]) * w[2] > (x - w[0]) * w[3]);
      };
      bounds.union(mesh.userData.bounds);
    }
    return block;
  }
  const models = [];
  for (const { source, slot, records } of buildings) {
    const group = new Group(), bands = new Map();
    const plans = await profilePlans(source.homes, slot, pick);
    const residential = new Set(records.flatMap(rec => rec.glass.map(s => s[7])));
    const faces = source.faces.filter(f => !f.podium && residential.has(slot.x0 + f.col0));
    for (const rec of records) {
      const y = rec.face.origin.y + rec.home.room.f * FLOOR_H;
      const key = Math.floor((y + 0.12) / bandHeight);
      if (!bands.has(key)) bands.set(key, { homes: [], base: null });
      bands.get(key).homes.push({ ...rec, plan: plans[rec.row] });
    }
    for (const band of bands.values()) {
      band.base = build(band.homes, true).next().value;
      group.add(band.base);
    }
    scene.add(group);
    models.push({ source, faces, group, ...detailBands(group, bands, build) });
  }
  table.needsUpdate = true;
  function record(camera) {
    target.setSize(renderer.domElement.width, renderer.domElement.height);
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try { renderer.render(scene, camera); }
    finally { renderer.setRenderTarget(was); }
  }
  function dispose() { for (const model of models) model.dispose(); }
  return { ...models[0], models, paint, record, dispose };
}
