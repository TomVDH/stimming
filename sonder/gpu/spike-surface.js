// @ts-check
// Floor 36, suite B. Position and normals replace the window ray's hit.
import {
  BoxGeometry, Color, CylinderGeometry, Float32BufferAttribute, Mesh, Quaternion, SphereGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bendAt } from '../../shared/megacity/vancouver.js';
import { itemBoxes } from '../../shared/megacity/near/layout.js';
import { SETS, SILL_ROW } from '../../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';
import { LAMPS, LAMP_FROM } from '../../shared/megacity/near/lamps.js';
import { TURNED } from '../../shared/megacity/near/turned.js';
import { depthMaterial, surfaceMaterial, WALL, DOOR, TRIM, HALL, PROP, LAMP, CLOCK } from './spike-shading.js';

/** @param {any} home @param {any} face */
export function apartment(home, face) {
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
    const g = kind === 90 || kind === 91
      ? new RoundedBoxGeometry(w, h, d, 2, 0.035) : new BoxGeometry(w, h, d);
    add(g.translate(x, y, z), kind, [x, y, z], [w / 2, h / 2, d / 2], skip);
  }
  // The main room and the dining alcove share a floor.
  const floor = (l, r, back, front) => {
    for (const y of [-0.025, 2.775]) box(WALL, (l + r) / 2, y, (back + front) / 2, r - l, 0.05, front - back);
  };
  const frontEdge = bendAt(face, 0);
  floor(0, width, -depth, frontEdge);
  if (wing) {
    const [l, r, back, front] = wing;
    floor(l - 0.12, r, back, front);
    for (const z of [back, front]) box(WALL, (l + r - 0.12) / 2, 1.375, z, r - l + 0.12, 2.75, 0.04);
    box(WALL, r, 1.375, (back + front) / 2, 0.04, 2.75, front - back);
  }
  for (const side of ['b', 'l', 'r']) {
    const back = side === 'b', sign = side === 'l' ? 1 : -1;
    function panel(kind, a, b, y, h, offset, thick) {
      const mid = (a + b) / 2;
      if (back) box(kind, mid, y, -depth + offset, b - a, h, thick);
      else box(kind, (side === 'l' ? 0.12 : width - 0.12) + sign * offset, y, mid, thick, h, b - a);
    }
    const gaps = room.fit.ways.filter(d => d.side === side);
    if (side === 'r' && wing) gaps.push({ from: wing[2], to: wing[3], wing: true });
    let cursor = back ? 0 : -depth;
    const end = back ? width : frontEdge;
    for (const gap of gaps.sort((a, b) => a.from - b.from)) {
      const { from, to } = gap;
      panel(WALL, cursor, from, 1.375, 2.75, -0.02, 0.04);
      cursor = to;
      if (gap.wing) continue;
      panel(WALL, from, to, 2.4, 0.7, -0.02, 0.04);
      for (const x of [from - 0.04, to + 0.04]) panel(TRIM, x - 0.04, x + 0.04, 1.025, 2.05, 0.015, 0.035);
      panel(TRIM, from - 0.08, to + 0.08, 2.09, 0.08, 0.015, 0.035);
      if (back && from === layout.door[0] && layout.door[2] === 2) {
        // The adjoining space uses the kit's view through a doorway.
        panel(HALL, from, to, 1.025, 2.05, -0.02, 0.04);
        const x = (from + to) / 2;
        const clock = new CylinderGeometry(0.112, 0.112, 0.025, 32).rotateX(Math.PI / 2);
        add(clock.translate(x, 2.33, -depth + 0.015), CLOCK, [x, 2.33, -depth], [0, 0, 0]);
      } else panel(DOOR, from, to, 1.025, 2.05, -0.02, 0.04);
    }
    panel(WALL, cursor, end, 1.375, 2.75, -0.02, 0.04);
  }

  // The lamp and the turned props share a profile format.
  function parts(list, point, scale, lamp = false) {
    for (const part of list) {
      let g;
      if (part.line) {
        const [r0, y0, r1, y1] = part.line, [u, v] = part.axis ?? [0, 0];
        const a = point(u, y0, v), b = point(u, y1, v);
        const rise = b.y - a.y;
        g = new CylinderGeometry(r1 * scale, r0 * scale, rise || 0.00001, lamp ? 48 : 16, 1, true);
        g.translate(a.x, (a.y + b.y) / 2, a.z);
      } else {
        const a = point(...part.a), b = point(...part.b), r = part.r * scale, length = a.distanceTo(b);
        g = length ? new CylinderGeometry(r, r, length, 10) : new SphereGeometry(r, 12, 8);
        if (length) g.applyQuaternion(new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()));
        const mid = a.lerp(b, 0.5);
        g.translate(mid.x, mid.y, mid.z);
      }
      const tint = new Color(propPaint[part.paint] ?? 0x946343);
      add(g, lamp ? LAMP : PROP, tint.toArray(), [part.paint, 0, 0]);
    }
  }
  // Glaze, clay, metal, bottles, foliage and flowers in this room.
  const propPaint = {
    1: 0xbdbbb7, 2: 0xb3b1a0, 3: 0xba6e4c, 4: 0xd69a54, 5: 0x242126, 7: 0x25422b,
    8: 0xe0d5af, 9: 0xb69668, 10: 0x839391, 19: 0x4c8736, 20: 0x556e36, 21: 0xf5b7b1, 25: 0xabb0b4,
  };
  const items = [...layout.items];
  layout.sill.forEach((code, i) => {
    const thing = code & 15;
    if (!thing) return;
    const x = (i + (code & 16 ? 0.71 : 0.29)) * room.pitch, y = room.sills >> i & 1 ? 0.83 : 0.44;
    // On the recessed end the window starts behind the shelf.
    if (bendAt(face, x) < -0.2) return;
    box(1, x, y - 0.015, -0.19, 0.68, 0.03, 0.26);
    if (y < 0.8) {
      for (const dx of [-0.32, 0.32]) box(1, x + dx, y / 2, -0.19, 0.02, y, 0.25);
      box(1, x, 0.11, -0.19, 0.62, 0.02, 0.24);
      box(9, x - 0.08, 0.225, -0.19, 0.4, 0.21, 0.18);
    }
    items.push({ x, y, z: -0.19, row: SILL_ROW + (thing - 1) * SILL_ALTS, span: 0, turn: false, mir: false });
  });
  for (const it of items) itemBoxes(it, depth).forEach(([a, b, l, h, f, t], i) => {
    const m = SETS[it.row][i][6], type = Math.floor(m), prop = TURNED[type - 50];
    const x = (a + b) / 2, z = (f + t) / 2, w = b - a, d = t - f;
    if (x < width && f > bendAt(face, a)) return;
    if (prop) {
      const turn = Math.round((m - type) * 10), k = Math.min(w, d) / (2 * prop.R);
      const angle = (turn > 0 && turn < 5 ? turn - 1 : 0) * Math.PI / 2;
      const c = Math.cos(angle) * k, s = Math.sin(angle) * k;
      parts(prop.kinds[turn >= 5 ? turn - 5 : 0], (u, v, r) => {
        const X = (c * u + s * r) * (it.mir ? -1 : 1), Z = c * r - s * u;
        return new Vector3(x + (it.turn ? Z : X), l + v * (h - l) / prop.H, z + (it.turn ? X : Z));
      }, k);
    } else {
      const skip = contacts.length;
      contacts.push([a, b, l, h, f, t, m]);
      box(m, x, (l + h) / 2, z, w, h - l, d, skip);
    }
  });
  const [fx, x, y, z] = layout.lamp, lamp = LAMPS[fx - LAMP_FROM];
  const [u, v, r] = lamp.at;
  parts(lamp.parts, (a, b, c) => new Vector3(x + a - u, y + b - v, z + c - r), 1, true);
  const geometry = mergeGeometries(shapes);
  return { geometry, contacts };
}

/** @param {any} o */
export function surfaceTrial({ THREE, TSL, rooms, face, home, keep, U }) {
  const bottom = home.room.f * face.floorH, top = bottom + face.floorH;
  // Slice the original curved glass. A flat pane cuts through the balcony rails.
  const pane = face.mesh.geometry;
  const strip = (a, b) => pane.clone().scale(1, (b - a) / (face.floors * face.floorH), 1).translate(0, a, 0);
  const sill = bottom + face.sill, head = top - 0.32; // rmWindow's opening
  face.mesh.geometry = keep(mergeGeometries([strip(0, sill), strip(head, face.floors * face.floorH)]));
  function attach(mesh) {
    mesh.userData.rooms = face.mesh.userData.rooms;
    face.mesh.add(mesh);
    return mesh;
  }
  const reference = attach(new Mesh(keep(strip(sill, head)), rooms.lite));
  let raster;
  return {
    select(mode) {
      reference.visible = mode !== 'mesh';
      reference.material = mode === 'shader' ? rooms.full('living') : rooms.lite;
      if (mode === 'mesh' && !raster) {
        const { geometry, contacts } = apartment(home, face);
        const uniforms = { ...rooms.uniforms, uSheen: U.uSheen };
        const profile = Array.from({ length: face.cols.length + 1 }, (_, i) => bendAt(face, face.pitch * i));
        const paint = surfaceMaterial(THREE, TSL, uniforms, home, contacts, profile);
        raster = attach(new Mesh(keep(geometry.translate(0, bottom, 0)), keep(paint)));
        const depth = new Mesh(geometry, keep(depthMaterial(THREE, TSL, uniforms, home, profile)));
        depth.userData.rooms = face.mesh.userData.rooms;
        depth.renderOrder = 2;
        raster.renderOrder = 3;
        raster.add(depth);
      }
      if (raster) raster.visible = mode === 'mesh';
    },
  };
}
