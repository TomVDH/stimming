// The offices behind the glass, by interior mapping over baked Sonder rooms.
// Each tile is one room as an eye on the pane's axis saw it.
// A view ray meets the room's box; the hit goes back through that eye into the tile.
// The tile holds the room's whole front, so every ray lands inside the photo.
// The room's surfaces then sit at their depth; its furniture lies on them.
import * as THREE from 'three/webgpu';
import { Fn, texture, uniform, vec2, vec3, float, floor, fract, min, max, select, step, mix, hash as thash } from 'three/tsl';
import { WALL, ROOM } from './layout.js';

const { DataTexture, CanvasTexture, SRGBColorSpace } = THREE;

// The bake's numbers, from layout.js: glazed front, room depth and eye, in metres.
const BW = ROOM.glassW, ROOM_D = ROOM.d, EYE = ROOM.eye;
// One room spans this many bays; partitions stand on its mullion lines.
const SPAN = 3;
// The box in room metres: x from the room's left wall, y from its slab, z into the room.
// The tile holds the glazed front only: it centres on the eye, a little under the box's middle.
const Y0 = 0, Y1 = WALL.floor, CX = BW / 2, CY = ROOM.sill + ROOM.glassH / 2, BH = ROOM.glassH;

/**
 * @returns {{ rooms: (p: any, d: any) => any, set: (bake: { canvas: HTMLCanvasElement, cols: number, rows: number, count: number }) => void, level: any, dispose: () => void }}
 */
export function createRooms() {
  const black = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  black.needsUpdate = true;
  const atlas = texture(black);
  // Columns, rows, tile count; and the light, 0 until the bake lands.
  const grid = uniform(new THREE.Vector3(1, 1, 1));
  const level = uniform(0);
  let tex = null;

  /** The room light at wall point p along view ray d; d points into the wall. */
  const rooms = Fn(([p, d]) => {
    const bx = floor(p.x.div(WALL.bay * SPAN)), fk = floor(p.y.div(WALL.floor));
    // The glass point in room metres.
    const lp = vec2(p.x.sub(bx.mul(WALL.bay * SPAN)).mul(BW / (WALL.bay * SPAN)), p.y.sub(fk.mul(WALL.floor)));
    const rd = vec3(d.x, d.y, d.z.negate().max(1e-3));
    // Exit distance along each axis of the box; the nearest wins.
    const tx = select(rd.x.greaterThan(0), float(BW).sub(lp.x), lp.x.negate()).div(rd.x.abs().max(1e-4).mul(select(rd.x.greaterThan(0), float(1), float(-1))));
    const ty = select(rd.y.greaterThan(0), float(Y1).sub(lp.y), float(Y0).sub(lp.y)).div(rd.y.abs().max(1e-4).mul(select(rd.y.greaterThan(0), float(1), float(-1))));
    const tz = float(ROOM_D).div(rd.z);
    const t = min(min(tx, ty), tz);
    const h = vec3(lp, 0).add(rd.mul(t));
    // Back through the bake's eye: the pane fills the tile at depth 0.
    const k = float(EYE).div(h.z.add(EYE));
    const uv0 = vec2(h.x.sub(CX).div(BW).mul(k).add(0.5), h.y.sub(CY).div(BH).mul(k).add(0.5)).clamp(0.002, 0.998);
    // Each pane takes a room and maybe its mirror image.
    const r1 = thash(bx.mul(13.0).add(fk.mul(71.0)).add(2.0)), r2 = thash(bx.mul(37.0).add(fk.mul(11.0)).add(9.0));
    const id = floor(r1.mul(grid.z));
    const uv = vec2(select(r2.greaterThan(0.5), uv0.x.oneMinus(), uv0.x), uv0.y);
    const col = id.sub(floor(id.div(grid.x)).mul(grid.x)), row = floor(id.div(grid.x));
    // Canvas row 0 is the top; texture v runs bottom up.
    const a = vec2(col.add(uv.x).div(grid.x), float(1).sub(row.add(float(1).sub(uv.y)).div(grid.y)));
    // Some rooms stand brighter, a few dim.
    const lamp = fract(r2.mul(7.3)).mul(0.6).add(0.7);
    const room = atlas.sample(a).rgb.mul(level).mul(lamp);
    // Blinds: nearly half the panes have one, drawn down from the head by its own amount, in slats.
    const pane = thash(floor(p.x.div(WALL.bay)).mul(23.0).add(fk.mul(59.0)).add(4.0));
    const gh = WALL.floor - WALL.sill;
    const gy = p.y.sub(fk.mul(WALL.floor)).sub(WALL.sill).div(gh);
    const drop = select(pane.greaterThan(0.55), pane.sub(0.55).div(0.45).mul(0.85).add(0.1), float(0));
    const slat = fract(gy.mul(gh / 0.045)).sub(0.5).abs().mul(2);
    // Seen from out of doors, a blind is a grey backlit screen, darker than the room.
    const blind = vec3(0.36, 0.36, 0.35).mul(float(1).sub(slat.mul(slat).mul(0.45))).mul(level).mul(lamp).mul(0.55);
    return mix(room, blind, step(float(1).sub(drop), gy).mul(step(0.001, drop)));
  });

  return {
    rooms: (p, d) => rooms(p, d),
    level,
    set({ canvas, cols, rows, count }) {
      tex?.dispose();
      tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = 8;
      atlas.value = tex;
      grid.value.set(cols, rows, count);
    },
    dispose() { black.dispose(); tex?.dispose(); }
  };
}
