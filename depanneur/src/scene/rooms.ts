// The flat above the shop: Sonder's rooms behind its windows.
// shared/megacity/near/ draws them; this file gives them walls, lamps and curtains.
import * as GPU from 'three/webgpu';
import * as TSL from 'three/tsl';
import { fxPreset } from '../../../shared/fx-presets.js';
import { ok } from '../color.ts';
import { LEVEL } from '../light.ts';
import { HOUSE } from '../measures.ts';
import { COVER, FLOOR, GLASS as INSET, HOMES, SILL } from './flat.ts';
import type { Pane } from './building.ts';
import { shade } from './sills.ts';

/** The rooms' values: the shared rows `rooms`. A missing one takes the module's default. */
export const ROOMV: Record<string, number> = fxPreset('depanneur', 'rooms');

/** Seconds that the lamps take to come up. */
const RISE = 1.4;

export interface Rooms {
  /** Takes the values from ROOMV and the sky's level. */
  dim(): void;
  step(dt: number): void;
}

/** Loads the rooms and puts them behind the panes. still: the lamps and the TV hold one level. late: awaited right before their shader joins the street. */
export async function createRooms(renderer: GPU.WebGPURenderer, panes: Pane[], still: boolean, late: () => Promise<void>): Promise<Rooms> {
  // The shader is large: it loads as a file of its own.
  // esbuild keeps a path that it cannot read; the browser resolves it from dist/.
  const D = '../../shared/megacity/', part = (n: string): Promise<any> => import(D + n + '.js');
  const [{ makeRoomBook, roomUniforms, tvLevel, GLASS, glassSync }, { makeRooms }, { planRooms }] = await Promise.all(['near/rooms', 'near/rooms-tsl', 'vancouver'].map(part));
  const cols = panes.length, book = makeRoomBook(64), slot = book.alloc(cols, 1);
  const sky = ok(0.3, 0.02, 265).multiplyScalar(0.25), U = { uRoomT: TSL.uniform(0), uSheen: TSL.uniform(sky.clone()) };
  // Each window is a face of its own, one column wide.
  const faces = panes.map(({ open: { wall, x, w } }, i) => {
    const side = wall === 'side', a = x - w / 2;
    return {
      origin: side ? new GPU.Vector3(-INSET, HOUSE.floor2, -a) : new GPU.Vector3(a, HOUSE.floor2, -INSET),
      tangent: side ? new GPU.Vector3(0, 0, -1) : new GPU.Vector3(1, 0, 0), normal: side ? new GPU.Vector3(1, 0, 0) : new GPU.Vector3(0, 0, 1),
      rotY: side ? Math.PI / 2 : 0, pitch: w, floors: 1, pent: 0, col0: i, cols: [{ at: w / 2, kind: 'win' }],
    };
  });
  const plan = Object.assign(new Float32Array(cols * 4).fill(-1), { shell: new Float32Array(cols * 8), homes: [] as never[], seed: 11 });
  planRooms({ out: plan, shell: plan.shell, homes: plan.homes, cols }, faces, HOMES.map(h => ({ ...h, suite: 1 })), HOMES.map((_, i) => i), 0);
  const first = book.setPlan(slot, plan);
  // Each window knows its room by the column that owns it.
  const home = faces.map(({ origin: o, normal: n, tangent: t, pitch }) => HOMES.find(({ rect: [x0, z0, x1, z1] }) => {
    const x = o.x + t.x * pitch / 2 - n.x * 0.05, z = o.z + t.z * pitch / 2 - n.z * 0.05;
    return x > x0 && x < x1 && z > z0 && z < z1;
  })!);
  let t = 0, up = still ? 1 : 0;
  const light = () => home.forEach(({ kind, level }, i) => {
    const k = level * up * (kind === 3 && !still ? tvLevel(t, 5) : 1);
    if (panes[i].open.sill === 'reading') shade.color.setScalar(k * (ROOMV.light ?? 1));
    if (Math.abs(book.get(slot, 0, i).level - k) > 0.004) book.set(slot, 0, i, { level: k });
  });
  home.forEach(({ kind }, i) => book.set(slot, 0, i, { kind, blind: 0, curtain: 0, ...COVER[i] }));
  book.furnish(slot, plan);
  const rooms = makeRooms(GPU, TSL, U, { book });
  const dim = () => {
    Object.assign(GLASS, ROOMV);
    light();
    glassSync();
    (U.uSheen.value as GPU.Color).copy(sky).multiplyScalar(LEVEL.sky.value);
    rooms.update();
  };
  dim();
  await late();
  panes.forEach(({ mesh, open: { wall, w } }, i) => {
    const at = new GPU.Vector4(slot.x0 + i, slot.y0, 1, 1), grid = new GPU.Vector4(w, w, FLOOR, SILL), texel = new GPU.Vector3(first.x + i * 2, first.y, slot.x0);
    mesh.userData.rooms = { ...roomUniforms(book, U.uRoomT, at, grid, U.uSheen, wall === 'side' ? 1 : 0, texel), uMains: { value: 1 }, uPaint: { value: new GPU.Color(0.02, 0.02, 0.022) }, uRough: { value: 0.5 }, uMetal: { value: 0 } };
    mesh.material = rooms.lite;
  });
  rooms.upload(renderer);
  return {
    dim,
    step(dt) {
      if (still) return;
      t += dt;
      U.uRoomT.value = t;
      up = Math.min(1, up + dt / RISE);
      light();
      rooms.upload(renderer);
    },
  };
}
