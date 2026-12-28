// @ts-check
// Use the near kit's residential functions on the rasterizer's hit.
import { GLOBALS, roomFns } from '../../shared/megacity/near/rooms-tsl-fns.js';
import { parts, maker } from '../../shared/megacity/near/tsl-parts.js';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';
import { KINDS, turned } from '../../shared/megacity/near/turned.js';
import { SILL_ROW } from '../../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';

// Negative IDs distinguish the shell from the layout's furniture codes.
export const WALL = -1, DOOR = -2, TRIM = -3, HALL = -4, PROP = -5, LAMP = -6, CLOCK = -7, BULB = -8, EXIT = -9;

function roomKit(THREE, T, R, mesh = undefined) {
  const { global, ret, call, pick } = parts(THREE, T);
  const G = {}, F = {}, make = maker(T, call);
  for (const [name, type, count] of GLOBALS) G[name] = global(type, name, count);
  // The mesh already has the open door leaf. Its contact table is read-only.
  const bind = (name, type, args, body) => F[name] = mesh && name === 'rmBx' ? () => {} : make(name, type, args, body);
  roomFns(T, R, G, bind, ret, pick, false, '', mesh);
  return { G, F, global };
}

/** Ask the room kit once. CPU sine changes the room seed.
 * @param {any} THREE @param {any} T @param {any} renderer
 * @param {any} uniforms @param {number[]} requests @param {Float32Array} [angles] */
export async function profilePicks(THREE, T, renderer, uniforms, requests, angles) {
  const count = requests.length / 8;
  if (!count) return new Uint8Array();
  // A row of 64 RGBA pixels fits WebGPU's readback alignment.
  const width = 64, height = Math.ceil(count / width);
  const data = new Float32Array(width * height * 8);
  data.set(requests);
  const table = new THREE.DataTexture(data, width * 2, height, THREE.RGBAFormat, THREE.FloatType);
  table.needsUpdate = true;
  const target = new THREE.RenderTarget(width, height, { depthBuffer: false });
  const material = new THREE.MeshBasicNodeMaterial();
  const { F } = roomKit(THREE, T, uniforms);
  material.fragmentNode = T.Fn(() => {
    const pixel = T.ivec2(T.screenCoordinate);
    const at = T.ivec2(pixel.x.mul(2), pixel.y);
    const address = T.textureLoad(table, at).toVar();
    const pos = T.textureLoad(table, at.add(T.ivec2(1, 0))).xyz;
    const seed = F.rmHash(address.xy).mul(97).toVar();
    const wi = address.z, group = address.w;
    const sd = T.select(wi.lessThan(0), seed, seed.add(wi.mul(3.71)).add(0.5)).toVar();
    T.If(group.equal(turned('succulent') - 50), () => {
      sd.addAssign(T.floor(pos.x.mul(9)).mul(1.7).add(T.floor(pos.y.mul(5))));
    });
    const kind = T.floor(F.rmPick(sd, group.add(80)).mul(KINDS));
    const shelf = T.floor(F.rmHash(T.vec2(wi.add(3.7), seed)).mul(SILL_ALTS));
    const angle = T.fract(pos.x.mul(3.7).add(pos.z.mul(5.3)).add(seed.mul(0.31)));
    const turn = T.floor(angle.mul(65536));
    return T.vec4(T.select(group.lessThan(0), shelf, kind).div(255), T.floor(turn.div(256)).div(255), T.mod(turn, 256).div(255), 1);
  })();
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    new THREE.QuadMesh(material).render(renderer);
    renderer.setRenderTarget(previous);
    const bytes = await renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height);
    const picks = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      // WebGL reads from the bottom. TSL counts from the top.
      const row = Math.floor(i / width);
      const y = renderer.backend.isWebGLBackend ? height - 1 - row : row;
      const p = (y * width + i % width) * 4;
      const limit = requests[i * 8 + 3] < 0 ? SILL_ALTS : KINDS;
      if (bytes[p + 3] !== 255 || bytes[p] >= limit) throw Error('Invalid room profile lookup');
      picks[i] = bytes[p];
      if (angles) angles[i] = (bytes[p + 1] * 256 + bytes[p + 2]) * 6.2832 / 65536;
    }
    return picks;
  } finally {
    if (renderer.getRenderTarget() === target) renderer.setRenderTarget(previous);
    table.dispose();
    target.dispose();
    material.dispose();
  }
}

// Project the hit back towards the eye through this room's windows.
function onGlass(T, R, point, ray, row) {
  const read = i => R.load(R.table, T.ivec2(i, row));
  const shape = read(0).toVar(), range = read(2).toVar();
  const distance = T.float(1000).toVar(), cell = T.int(3).toVar(), fraction = T.float(0).toVar();
  const cross = (a, b) => a.x.mul(b.y).sub(a.y.mul(b.x));
  T.Loop({ start: T.int(0), end: T.int(range.x), type: 'int', name: 'bay' }, ({ bay }) => {
    const index = bay.mul(3).add(3).toVar(), edge = read(index).toVar();
    const delta = point.xz.sub(edge.xy), den = cross(ray.xz, edge.zw);
    const t = cross(delta, edge.zw).div(den).toVar();
    const k = cross(ray.xz, delta).div(den).toVar();
    T.If(den.greaterThan(0.00001).and(k.greaterThanEqual(0)).and(k.lessThanEqual(1))
      .and(t.greaterThanEqual(0)).and(t.lessThan(distance)), () => {
      distance.assign(t); cell.assign(index); fraction.assign(k);
    });
  });
  const span = read(cell.add(1)).toVar(), axis = read(cell.add(2)).toVar();
  const hit = point.sub(ray.mul(distance)).toVar();
  const pane = T.vec3(T.mix(span.x, span.y, fraction), hit.y, axis.z.add(axis.w.mul(fraction))).toVar();
  const grid = T.vec4(span.z, span.z.sub(0.28), R.uRoomGrid.zw);
  const slot = T.vec4(span.w, R.uRoomSlot.y, T.ceil(span.y.div(span.z)), range.w);
  const dir = T.vec3(cross(ray.xz, axis.xy), ray.y, T.dot(ray.xz, axis.xy));
  return { pane, shape, range, distance, dir, grid, slot, axis };
}

/** Clip to the bay before running the expensive paint.
 * @param {any} THREE @param {any} T @param {any} R
 */
export function depthMaterial(THREE, T, R) {
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const point = T.varying(T.positionGeometry), uv = T.varying(T.uv());
  material.colorNode = T.Fn(() => {
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const { pane, shape, distance } = onGlass(T, R, point, T.normalize(point.sub(eye)), T.int(T.round(uv.x)));
    const y = pane.y.sub(shape.w.mul(FLOOR_H));
    distance.greaterThan(100).or(y.lessThan(0.1)).or(y.greaterThan(FLOOR_H - 0.32)).discard();
    return T.vec3(0);
  })();
  return material;
}

/** @param {any} THREE @param {any} T @param {any} R Shared room uniforms.
 * @param {boolean} corner Two clear faces can show the city behind them. */
export function surfaceMaterial(THREE, T, R, corner = false) {
  const material = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide,
    depthFunc: corner ? THREE.LessEqualDepth : THREE.EqualDepth, depthWrite: corner });
  const point = T.varying(T.positionGeometry), normal = T.varying(T.normalGeometry);
  const piece = T.varying(T.attribute('aPiece', 'vec4').mul(32767));
  const size = T.varying(T.attribute('aSize', 'vec4').xw.mul(32767));
  const uv = T.varying(T.uv());
  const glow = parts(THREE, T).global('vec3', 'rmGlowOut');
  material.emissiveNode = glow;
  material.roughnessNode = T.float(0.1);
  material.metalnessNode = R.uMetal;
  material.colorNode = T.Fn(() => {
    // A layout function cannot see the material's varyings. Pass the hit
    // through globals, in the same frame rmRoom uses after its corner turn.
    const kit = { ...R };
    const { G, F, global } = roomKit(THREE, T, kit, { contacts, hit: furniture });
    const row = global('int', 'roomRow'), count = global('int', 'contactCount');
    const q = global('vec3', 'hitPoint'), n = global('vec3', 'hitNormal');
    const info = global('vec3', 'hitPiece'), contact = global('int', 'hitBox');
    const finish = global('vec2', 'hitFinish');
    const offset = global('int', 'sillOffset');
    function box(i, k) {
      const index = T.select(i.lessThan(count), i, i.add(offset));
      return R.load(R.table, T.ivec2(index.mul(2).add(R.firstBox + k), row));
    }
    G.rmBoxMin = { element: i => box(i, 0) };
    G.rmB1 = { element: i => box(i, 1).xyz };
    function contacts({ wi }) {
      const alt = T.mod(T.max(0, G.rmSillSet.w.sub(SILL_ROW)), SILL_ALTS);
      const index = T.int(T.clamp(wi, 0, 7).mul(SILL_ALTS).add(alt));
      const shelf = R.load(R.table, T.ivec2(index.add(R.firstShelf), row)).toVar();
      offset.assign(T.int(shelf.x));
      G.rmSillFrom.assign(count);
      G.rmSillTo.assign(count.add(T.int(shelf.y)));
      G.rmNB.assign(T.select(G.rmSillSet.w.lessThan(0), count, count.add(T.int(shelf.z))));
    }
    function furniture({ p, d, tf, mf, nf, hit, seed, paintProfile }) {
      // Wall, trim and doorway polygons leave the kit's wall hit intact.
      const depth = T.dot(q.sub(p), d).toVar();
      const prop = info.z.equal(PROP);
      T.If(info.z.greaterThanEqual(0).or(prop).and(depth.greaterThan(0)).and(depth.lessThan(tf)), () => {
        tf.assign(depth);
        nf.assign(n);
        hit.assign(contact);
        mf.assign(info.z);
        T.If(contact.greaterThanEqual(0), () => {
          // Full precision also preserves fractional and mirrored finishes.
          const lo = box(contact, 0).toVar();
          mf.assign(lo.w);
          T.If(prop, () => {
            const e = box(contact, 1).xyz.sub(lo.xyz).mul(0.5).toVar();
            const at = lo.xyz.add(T.vec3(e.x, 0, e.z)).toVar();
            const local = q.sub(at).toVar(), H = e.y.mul(2);
            const hq = T.vec3(T.dot(local.xz, info.xy), local.y, local.z.mul(info.x).sub(local.x.mul(info.y))).toVar();
            const group = T.floor(mf.add(0.05)).sub(50);
            const pair = T.select(group.equal(2).or(group.equal(6)), group.sub(1), group);
            const hs = seed.toVar();
            T.If(group.equal(turned('succulent') - 50), () => {
              hs.addAssign(T.floor(at.x.mul(9)).mul(1.7).add(T.floor(at.y.mul(5))));
            });
            const own = T.vec4(finish.x, hq.y.div(H), pair, finish.y).toVar();
            paintProfile({ own, hq, nn: n, hR: T.min(e.x, e.z), H, hs, seed, d });
          });
        });
      });
      return T.int(R.load(R.table, T.ivec2(1, row)).x);
    }
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const ray = T.normalize(point.sub(eye)).toVar();
    row.assign(T.int(T.round(uv.x)));
    const { pane, dir, grid, slot, range, axis, shape, distance } = onGlass(T, R, point, ray, row);
    const y = pane.y.sub(shape.w.mul(FLOOR_H));
    const inside = T.dot(normal, ray).greaterThan(0);
    if (corner) {
      distance.greaterThan(100).or(y.lessThan(0.1)).or(y.greaterThan(FLOOR_H - 0.32))
        .or(T.round(piece.w).equal(EXIT).and(inside.not())).discard();
      // Keep the order of the hits just inside the entry glass. A pier on
      // the far facade must not cut through a lamp in front of that facade.
      const len = T.length(point.sub(eye));
      const z = T.positionView.z.mul(len.sub(distance.mul(0.99))).div(len);
      T.depth.assign(T.viewZToPerspectiveDepth(z, T.cameraNear, T.cameraFar)).toStack();
    }
    // A batch may enter through a different face from its owner's.
    kit.uRoomShell = global('vec3', 'entryShell');
    kit.uRoomShell.assign(R.uRoomShell.add(T.vec3(slot.x.sub(R.uRoomSlot.x).mul(2), 0, 0)));
    kit.uRoomTurn = global('float', 'entryTurn');
    const basis = T.modelWorldMatrix.element(T.int(0)).xz;
    const face = T.vec2(basis.x.mul(axis.y).add(basis.y.mul(axis.x)), basis.y.mul(axis.y).sub(basis.x.mul(axis.x))).toVar();
    kit.uRoomTurn.assign(T.round(T.atan(face.y.negate(), face.x).div(Math.PI / 2)));
    count.assign(T.int(range.y));
    G.vRoomP.assign(pane); G.vRoomV.assign(dir.mul(T.length(point.sub(eye)).sub(distance))); G.vRoomA.assign(face);
    G.rmPx.assign(T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015));
    q.assign(point);
    n.assign(T.normalize(T.select(inside, normal.negate(), normal)));
    info.assign(T.vec3(piece.xy.div(2048), T.round(piece.w)));
    contact.assign(T.int(T.round(size.y)));
    finish.assign(T.vec2(T.round(size.x).div(512), T.select(inside, 1, 0)));
    const wet = F.rmWetAt(pane, grid).toVar();
    const view = T.normalize(dir.add(T.vec3(wet.xy, 0))).toVar();
    const win = F.rmWindow(pane, view, slot, grid).toVar();
    G.rmOpen.greaterThan(0.5).discard();
    const reflection = F.rmGlass(pane, view, grid, R.uSheen).toVar();
    glow.assign(win.rgb.mul(R.uGlassT).mul(wet.z).mul(T.float(1).sub(reflection.a)).add(reflection.rgb.mul(R.uGlassR).mul(win.a)));
    return T.vec4(T.vec3(R.uPaint).mul(T.float(1).sub(win.a.mul(0.8))), 1);
  })();
  return material;
}
