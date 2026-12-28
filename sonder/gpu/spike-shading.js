// @ts-check
// Use the near kit's residential functions on the rasterizer's hit.
import { GLOBALS, roomFns } from '../../shared/megacity/near/rooms-tsl-fns.js';
import { parts, maker } from '../../shared/megacity/near/tsl-parts.js';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';
import { REC, REC_ROW, MAX_BOXES } from '../../shared/megacity/near/layout.js';
import { KINDS, turned } from '../../shared/megacity/near/turned.js';
import { SILL_ROW } from '../../shared/megacity/near/sets.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';

// Negative IDs distinguish the shell from the layout's furniture codes.
export const WALL = -1, DOOR = -2, TRIM = -3, HALL = -4, PROP = -5, LAMP = -6, CLOCK = -7, BULB = -8;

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

// Only keep a hit seen through a window of its own room. Otherwise a
// piece above a slab can hide the furniture one floor below it.
function onGlass(T, R, point, ray, row) {
  const read = i => R.load(R.table, T.ivec2(i, row));
  const range = read(0).toVar();
  const distance = T.float(1000).toVar();
  const cross = (a, b) => a.x.mul(b.y).sub(a.y.mul(b.x));
  T.Loop({ start: T.int(0), end: T.int(range.x), type: 'int', name: 'bay' }, ({ bay }) => {
    const edge = read(bay.add(1)).toVar();
    const delta = point.xz.sub(edge.xy), den = cross(ray.xz, edge.zw);
    const t = cross(delta, edge.zw).div(den).toVar();
    const k = cross(ray.xz, delta).div(den).toVar();
    T.If(den.greaterThan(0.00001).and(k.greaterThanEqual(0)).and(k.lessThanEqual(1))
      .and(t.greaterThanEqual(0)).and(t.lessThan(distance)), () => {
      distance.assign(t);
    });
  });
  const y = point.y.sub(ray.y.mul(distance)).sub(range.w);
  return distance.lessThan(100).and(y.greaterThanEqual(0.1)).and(y.lessThanEqual(FLOOR_H - 0.32));
}

// The half-float target stores integers through 2048 exactly. The first
// group has no contact (balls and simple distant shapes).
const stride = MAX_BOXES + 1, fractionalPaint = 40;
/** @param {number} kind @param {number} paint @param {number} contact */
export function hitKey(kind, paint, contact) {
  if (contact < 0) return kind + 1;
  const finish = kind === PROP ? (Math.fround(paint) === Math.fround(10.4) ? fractionalPaint : paint) : 0;
  return (finish + 1) * stride + contact;
}

/** Record the nearest furniture surface. A clear pixel has no room number.
 * @param {any} THREE @param {any} T @param {any} R
 */
export function hitMaterial(THREE, T, R) {
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const point = T.varying(T.positionGeometry), uv = T.varying(T.uv());
  const normal = T.varying(T.normalGeometry);
  material.fragmentNode = T.Fn(() => {
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const ray = T.normalize(point.sub(eye)), row = T.round(uv.x);
    onGlass(T, R, point, ray, T.int(row)).not().discard();
    const n = T.normalize(normal);
    // The signs carry the missing normal component's sign and the back face.
    return T.vec4(n.xy, T.select(n.z.lessThan(0), row.negate(), row),
      T.select(T.dot(normal, ray).greaterThan(0), T.round(uv.y).negate(), T.round(uv.y)));
  })();
  return material;
}

/** @param {any} THREE @param {any} T @param {any} R Shared room uniforms. */
export function surfaceMaterial(THREE, T, R) {
  const material = new THREE.MeshStandardNodeMaterial();
  const pane = T.varying(T.positionGeometry);
  const ray = T.varying(T.positionGeometry.sub(T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz));
  const { global: output } = parts(THREE, T);
  const glow = output('vec3', 'rmGlowOut'), win = output('vec4', 'rmW');
  material.emissiveNode = glow;
  material.roughnessNode = T.mix(R.uRough, 0.1, win.a);
  material.metalnessNode = R.uMetal;
  material.colorNode = T.Fn(({ renderer }) => {
    // A layout function cannot see the material's varyings.
    const { G, F, global } = roomKit(THREE, T, R, { contacts, hit: furniture, webgpu: renderer.backend.isWebGPUBackend });
    const row = global('int', 'roomRow'), count = global('int', 'contactCount');
    const sample = global('vec4', 'hitSample'), distance = global('float', 'hitDistance');
    const offset = global('int', 'sillOffset'), first = global('int', 'firstTraced');
    function box(i, k) {
      const index = T.select(i.lessThan(count), i, i.add(offset));
      return R.load(R.table, T.ivec2(index.mul(2).add(R.firstBox + k), row));
    }
    G.rmBoxMin = { element: i => box(i, 0) };
    G.rmB1 = { element: i => box(i, 1).xyz };
    function contacts({ wi }) {
      row.assign(G.rmAt.y.mul(T.int(REC_ROW)).add(G.rmAt.x.div(T.int(REC))));
      const header = R.load(R.table, T.ivec2(0, row)).toVar();
      count.assign(T.int(header.y));
      first.assign(T.int(header.z));
      const alt = T.mod(T.max(0, G.rmSillSet.w.sub(SILL_ROW)), SILL_ALTS);
      const index = T.int(T.clamp(wi, 0, 7).mul(SILL_ALTS).add(alt));
      const shelf = R.load(R.table, T.ivec2(index.add(R.firstShelf), row)).toVar();
      offset.assign(T.int(shelf.x));
      G.rmSillFrom.assign(count);
      G.rmSillTo.assign(count.add(T.int(shelf.y)));
      G.rmNB.assign(T.select(G.rmSillSet.w.lessThan(0), count, count.add(T.int(shelf.z))));
    }
    function furniture({ p, d, tf, mf, nf, hit, seed, paintProfile }) {
      // rmWindow advances a projecting pane's ray to the room's front plane.
      const depth = distance.sub(T.max(G.vRoomP.z, 0).div(T.max(0.02, T.normalize(G.vRoomV).z.negate()))).toVar();
      // A ray through two panes can meet furniture in a different room.
      T.If(row.greaterThan(0).and(T.abs(sample.z).equal(T.float(row))).and(depth.greaterThan(0)).and(depth.lessThan(tf)), () => {
        // Float division by 41 can put contact zero in the preceding group.
        const key = T.int(T.abs(sample.w)).toVar(), groupId = key.div(T.int(stride)).toVar();
        const contact = key.sub(groupId.mul(T.int(stride))).toVar();
        const nz = T.sqrt(T.max(0, T.float(1).sub(T.dot(sample.xy, sample.xy))));
        const n = T.normalize(T.vec3(sample.xy, T.sign(sample.z).mul(nz))).mul(T.sign(sample.w)).toVar();
        tf.assign(depth);
        nf.assign(n);
        hit.assign(T.int(-1));
        mf.assign(T.float(key).sub(1));
        T.If(groupId.greaterThan(0), () => {
          hit.assign(contact);
          // Full precision also preserves fractional and mirrored finishes.
          const lo = box(contact, 0).toVar();
          mf.assign(lo.w);
          T.If(groupId.greaterThan(1), () => {
            const hi = box(contact, 1).toVar();
            const e = hi.xyz.sub(lo.xyz).mul(0.5).toVar();
            const at = lo.xyz.add(T.vec3(e.x, 0, e.z)).toVar();
            const local = p.add(d.mul(depth)).sub(at).toVar(), H = e.y.mul(2);
            const axis = T.vec2(T.cos(hi.w), T.sin(hi.w));
            const hq = T.vec3(T.dot(local.xz, axis), local.y, local.z.mul(axis.x).sub(local.x.mul(axis.y))).toVar();
            const group = T.floor(mf.add(0.05)).sub(50);
            const pair = T.select(group.equal(2).or(group.equal(6)), group.sub(1), group);
            const hs = seed.toVar();
            T.If(group.equal(turned('succulent') - 50), () => {
              hs.addAssign(T.floor(at.x.mul(9)).mul(1.7).add(T.floor(at.y.mul(5))));
            });
            const paint = T.select(groupId.equal(fractionalPaint + 1), 10.4, T.float(groupId).sub(1));
            const own = T.vec4(paint, hq.y.div(H), pair, T.select(sample.w.lessThan(0), 1, 0)).toVar();
            paintProfile({ own, hq, nn: n, hR: T.min(e.x, e.z), H, hs, seed, d });
          });
        });
      });
      return first;
    }
    const grid = R.uRoomGrid, slot = R.uRoomSlot;
    sample.assign(R.hits.sample(T.screenUV));
    const z = T.perspectiveDepthToViewZ(R.depth.sample(T.screenUV).x, T.cameraNear, T.cameraFar);
    distance.assign(z.div(T.positionView.z).sub(1).mul(T.length(ray)));
    G.vRoomP.assign(pane); G.vRoomV.assign(ray); G.vRoomA.assign(T.modelWorldMatrix.element(T.int(0)).xz);
    G.rmPx.assign(T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015));
    const wet = F.rmWetAt(pane, grid).toVar();
    const view = T.normalize(T.normalize(ray).add(T.vec3(wet.xy, 0))).toVar();
    win.assign(F.rmWindow(pane, view, slot, grid));
    G.rmOpen.greaterThan(0.5).discard();
    const reflection = F.rmGlass(pane, view, grid, R.uSheen).toVar();
    glow.assign(win.rgb.mul(R.uGlassT).mul(wet.z).mul(T.float(1).sub(reflection.a)).add(reflection.rgb.mul(R.uGlassR).mul(win.a)));
    glow.addAssign(T.vec3(R.uSheen).mul(T.pow(T.float(1).sub(T.abs(view.z)), 4)).mul(0.3).mul(T.float(1).sub(win.a)).mul(T.float(1).sub(R.uRough)));
    return T.vec4(T.vec3(R.uPaint).mul(T.float(1).sub(win.a.mul(0.8))), 1);
  })();
  return material;
}
