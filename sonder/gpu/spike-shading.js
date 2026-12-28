// @ts-check
// Use the near kit's residential functions on the rasterizer's hit.
import { GLOBALS, roomFns } from '../../shared/megacity/near/rooms-tsl-fns.js';
import { parts, maker } from '../../shared/megacity/near/tsl-parts.js';
import { REC } from '../../shared/megacity/near/layout.js';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';
import { LAMP_FROM } from '../../shared/megacity/near/lamps.js';
import { KINDS, turned } from '../../shared/megacity/near/turned.js';
import { SILL_ALTS } from '../../shared/megacity/near/sill.js';

// Negative IDs distinguish the shell from the layout's furniture codes.
export const WALL = -1, DOOR = -2, TRIM = -3, HALL = -4, PROP = -5, LAMP = -6, CLOCK = -7, BULB = -8;

// A layout function cannot see material varyings. Use the kit's globals to
// pass in the interpolated hit, and its named swap to skip the room search.
function roomKit(THREE, T, R, swap = {}) {
  const { global, ret, call, pick } = parts(THREE, T);
  const G = {}, F = {}, make = maker(T, call, swap);
  for (const [name, type, count] of GLOBALS) G[name] = global(type, name, count);
  const bind = (name, type, args, body) => F[name] = make(name, type, args, body);
  roomFns(T, R, G, bind, ret, pick, false, '');
  return { G, F, global, ret };
}

/** Ask the room kit once. CPU sine changes the room seed.
 * @param {any} THREE @param {any} T @param {any} renderer
 * @param {any} uniforms @param {number[]} requests */
export async function profilePicks(THREE, T, renderer, uniforms, requests) {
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
    const pos = T.textureLoad(table, at.add(T.ivec2(1, 0))).xy;
    const seed = F.rmHash(address.xy).mul(97).toVar();
    const wi = address.z, group = address.w;
    const sd = T.select(wi.lessThan(0), seed, seed.add(wi.mul(3.71)).add(0.5)).toVar();
    T.If(group.equal(turned('succulent') - 50), () => {
      sd.addAssign(T.floor(pos.x.mul(9)).mul(1.7).add(T.floor(pos.y.mul(5))));
    });
    const kind = T.floor(F.rmPick(sd, group.add(80)).mul(KINDS));
    const shelf = T.floor(F.rmHash(T.vec2(wi.add(3.7), seed)).mul(SILL_ALTS));
    return T.vec4(T.select(group.lessThan(0), shelf, kind).div(255), 0, 0, 1);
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
  const grid = T.vec4(span.z, span.z.sub(0.28), FLOOR_H, 0.1);
  const slot = T.vec4(span.w, range.z, T.ceil(span.y.div(span.z)), range.w);
  const dir = T.vec3(cross(ray.xz, axis.xy), ray.y, T.dot(ray.xz, axis.xy));
  return { pane, shape, range, distance, hit, dir, grid, slot, read };
}

// Decode the signed 16-bit attributes before interpolation.
function hitAttributes(T) {
  const piece = T.attribute('aPiece', 'vec4').mul(32767);
  const size = T.attribute('aSize', 'vec4').mul(32767);
  const id = T.select(piece.w.greaterThan(96.5), piece.w.sub(96).div(1000).add(96), piece.w);
  return {
    piece: T.varying(T.vec4(piece.xyz.div(2048), id)),
    size: T.varying(T.vec4(size.x.div(512), size.yz.div(2048), size.w)),
  };
}

/** Clip to the bay and cut the open weave before running the expensive paint.
 * @param {any} THREE @param {any} T @param {any} R
 */
export function depthMaterial(THREE, T, R) {
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const point = T.varying(T.positionGeometry);
  const { piece, size } = hitAttributes(T);
  const uv = T.varying(T.uv());
  material.colorNode = T.Fn(() => {
    const { G, F } = roomKit(THREE, T, R);
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const { pane, shape, distance, read } = onGlass(T, R, point, T.normalize(point.sub(eye)), T.int(T.round(uv.x)));
    const px = T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015).toVar();
    const y = pane.y.sub(shape.w.mul(FLOOR_H));
    distance.greaterThan(100).or(y.lessThan(0.1)).or(y.greaterThan(FLOOR_H - 0.32)).discard();
    T.If(T.round(piece.w).equal(LAMP).and(size.x.greaterThan(29.5)), () => {
      const lamp = read(1).toVar();
      F.rmLampRead(lamp.x);
      const h = point.sub(lamp.yzw).sub(T.vec3(0, shape.w.mul(FLOOR_H), 0)).add(G.rmLk1.xyz);
      F.rmLampGap(size.x, h, px, uv.y).discard();
    });
    return T.vec3(0);
  })();
  return material;
}

/**
 * @param {any} THREE @param {any} T @param {any} R Shared room uniforms.
 */
export function surfaceMaterial(THREE, T, R) {
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthFunc: THREE.EqualDepth, depthWrite: false });
  const point = T.varying(T.positionGeometry);
  const { piece, size } = hitAttributes(T);
  const normal = T.varying(T.normalGeometry);
  const uv = T.varying(T.uv());
  material.colorNode = T.Fn(() => {
    const { G, F, global, ret } = roomKit(THREE, T, R, { rmRoom: shade });
    const q = global('vec3', 'hitPoint'), n = global('vec3', 'hitNormal');
    const info = global('vec4', 'hitPiece'), bounds = global('vec4', 'hitSize');
    const profile = global('vec2', 'hitProfile');
    const row = global('int', 'roomRow'), shape = global('vec4', 'roomSize');
    const p = global('vec3', 'entryPoint'), d = global('vec3', 'roomRay');
    // Supply the shared contact loop with this room's box records.
    const box = (i, k) => R.load(R.table, T.ivec2(i.mul(2).add(R.firstBox + k), row));
    G.rmBoxMin = { element: i => box(i, 0) };
    G.rmB1 = { element: i => box(i, 1).xyz };

    // Keep rmWindow's lookup, seed, glass and lighting state.
    // Replace only rmRoom. No furniture search runs in this path.
    function shade([, , , , , foot, height, state, seed]) {
      const width = shape.x, depth = shape.y;
      const at = i => F.rmRec(T.int(i)).toVar();
      const top = foot.add(height).toVar(), y = q.y.sub(foot).toVar();
      // Integer IDs need exact equality on both backends.
      const m = T.select(info.w.lessThan(96.5), T.round(info.w), T.round(info.w.mul(1000)).div(1000)).toVar();
      const centre = info.xyz.add(T.vec3(0, foot, 0)).toVar(), e = bounds.xyz;
      const cx = width.mul(0.5), hw = cx.sub(0.12);
      const lo = T.vec3(0.12, foot, depth.negate()), hi = T.vec3(width.sub(0.12), top, 0);
      G.rmX0.assign(lo.x); G.rmX1.assign(hi.x); G.rmZ0.assign(lo.z);
      G.rmF.assign(foot); G.rmCeil.assign(top); G.rmSeed.assign(seed);
      G.rmShade.assign(0); G.rmHot.assign(T.vec2(0));
      G.rmCounter.assign(at(5).w);
      const dr = at(0), lr = at(2), art = at(3), spot = at(REC - 1);
      G.rmDr.assign(dr.xyz); G.rmBkUse.assign(dr.w);
      G.rmDoorK.assign(T.vec2(F.rmKey(T.float(48.9)), F.rmKey(T.float(49.3))));
      const lightAt = T.vec3(lr.y, foot.add(lr.z), lr.w).toVar();
      const tv = state.x.greaterThan(2.5);
      const tint = F.rmTint(T.select(tv, 1, state.x), seed).mul(F.rmHash(T.vec2(seed, 21.7)).mul(0.45).add(0.55)).toVar();
      G.rmLk2.assign(T.vec4(0));
      T.If(lr.x.greaterThanEqual(LAMP_FROM), () => {
        F.rmLampRead(lr.x);
        T.If(G.rmLk2.w.greaterThan(0.5), () => { tint.assign(F.rmNeonHue(G.rmLk2.w.sub(1)).mul(0.8)); });
      });
      T.If(m.equal(BULB), () => { ret(tint.mul(state.w).mul(3.5), 'vec3'); });
      T.If(m.equal(HALL), () => {
        const side = e.x.lessThan(e.z), s = T.sign(n.x);
        const atDoor = T.select(side, T.vec3(q.z.negate(), q.y, q.x.mul(s)), q);
        const through = T.select(side, T.vec3(d.z.negate(), d.y, d.x.mul(s)), d);
        T.If(bounds.w.lessThan(-1.5), () => {
          const mid = T.select(side, centre.z.negate(), centre.x), half = T.max(e.x, e.z);
          G.rmDr.assign(T.vec3(mid.sub(half), mid.add(half), 2));
          G.rmBkUse.assign(T.round(bounds.w).negate().sub(2));
          G.rmZ0.assign(atDoor.z);
        });
        ret(F.rmBehind(atDoor, through, seed, tint, state.w), 'vec3');
      });
      T.If(m.equal(LAMP), () => {
        const h = q.sub(lightAt).add(G.rmLk1.xyz).toVar();
        ret(F.rmLampSkin(e.x, h, n, d, profile.x, profile.y, G.rmLk1.xyz, tint.mul(state.w), seed), 'vec3');
      });
      const paint = F.rmWallPaint(T.floor(F.rmKey(T.float(3.1)).mul(12))).toVar();
      const fab = F.rmHash(T.vec2(seed, 15.5)).toVar();
      const alb = paint.toVar(), glow = T.vec3(0).toVar(), gloss = T.float(0).toVar();
      const contact = T.int(T.round(bounds.w)).toVar();
      const ao = F.rmContact(q, contact).toVar();
      T.If(m.equal(WALL), () => {
        T.If(n.y.greaterThan(0.5), () => {
          const plank = T.floor(q.x.sub(lo.x).div(0.19).add(T.floor(q.z.div(1.4)).mul(0.5)));
          const oak = T.vec3(0.36, 0.24, 0.15).mul(F.rmHash(T.vec2(plank, seed)).mul(0.35).add(0.75));
          const rug = F.rmRug(q.xz, spot.w, seed).toVar();
          alb.assign(T.mix(oak, rug.rgb, rug.a));
          ao.mulAssign(F.rmAo(q.xz, lo.xz, hi.xz));
        }).ElseIf(n.y.lessThan(-0.5), () => {
          const edge = T.min(T.min(q.x.sub(lo.x), hi.x.sub(q.x)), T.min(q.z.add(depth), q.z.negate()));
          alb.assign(F.rmCeiling(q, q.xz.sub(T.vec2(cx, depth.mul(-0.5))), edge, F.rmKey(T.float(43.7)), seed));
          ao.assign(F.rmAo(q.xz, lo.xz, hi.xz));
        }).ElseIf(n.z.greaterThan(0.5).and(q.x.lessThan(hi.x)), () => {
          const style = F.rmKey(T.float(45.1)).toVar();
          alb.assign(F.rmSkirt(paint, y));
          T.If(style.lessThan(0.4).and(y.greaterThan(0.122)), () => {
            const feature = F.rmFeature(paint, T.vec2(q.x.sub(cx), y), T.vec2(G.rmPx.mul(1.6)),
              T.floor(style.mul(30)), F.rmHash(T.vec2(seed, 41.9)), seed).toVar();
            alb.assign(feature.rgb); gloss.assign(feature.a);
          });
          alb.assign(F.rmHang(T.vec2(q.x.sub(art.y), y.sub(1.55)), d, art.x, seed, alb));
          ao.mulAssign(F.rmAo(q.xy, lo.xy, hi.xy));
        }).Else(() => {
          alb.assign(F.rmSkirt(paint.mul(0.92), y));
          ao.mulAssign(F.rmAo(q.zy, lo.zy, hi.zy));
        });
      }).ElseIf(m.equal(DOOR), () => {
        const side = e.x.lessThan(e.z);
        const u = T.select(side, centre.z.sub(q.z), q.x.sub(centre.x));
        const door = F.rmDoor(T.vec2(u, y), T.max(e.x, e.z).mul(2), G.rmDoorK.x, G.rmDoorK.y, seed).toVar();
        alb.assign(door.rgb); gloss.assign(door.a);
      }).ElseIf(m.equal(TRIM), () => {
        alb.assign(F.rmArchitrave(T.vec2(T.abs(q.x.sub(centre.x)), y.sub(2.05))));
      }).ElseIf(m.equal(CLOCK), () => {
        const v = q.xy.sub(centre.xy), r = T.length(v);
        const tick = T.abs(T.fract(T.atan(v.x, v.y).mul(12 / (2 * Math.PI))).sub(0.5)).lessThan(0.09);
        const rim = r.greaterThan(0.1).or(tick.and(r.greaterThan(0.078)).and(r.lessThan(0.092)));
        const hand = (turn, length) => {
          const angle = turn.mul(2 * Math.PI), dir = T.vec2(T.sin(angle), T.cos(angle));
          const t = T.clamp(T.dot(v, dir), 0, length);
          return T.length(v.sub(dir.mul(t))).lessThan(0.005);
        };
        const ink = rim.or(hand(R.uClock.x, 0.052)).or(hand(R.uClock.y, 0.08));
        alb.assign(T.select(ink, T.vec3(0.03), T.vec3(0.85, 0.83, 0.78)));
      }).ElseIf(m.equal(PROP), () => {
        alb.assign(info.xyz);
        gloss.assign(0.4);
      }).ElseIf(m.greaterThan(44.5).and(m.lessThan(49.5)), () => {
        const sillSeed = seed.add(T.floor(centre.x.div(shape.z)).mul(3.71)).add(0.5);
        const finish = F.rmGadget(q, n, centre, e, m, sillSeed).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a); glow.assign(G.rmKitG);
      }).ElseIf(m.greaterThan(30.5).and(m.lessThan(34.45)), () => {
        const finish = F.rmKitchen(q, n, centre, e, m, seed, cx).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a); glow.assign(G.rmKitG);
      }).ElseIf(m.greaterThan(89.95).and(m.lessThan(95.5)), () => {
        // Use the original box centre for the cushion's cloth choice.
        const cushion = m.equal(91).and(T.max(e.x, e.z).lessThan(0.45));
        T.If(cushion.and(contact.greaterThanEqual(0)).and(contact.lessThan(G.rmNB)), () => {
          centre.assign(box(contact, 0).xyz.add(box(contact, 1).xyz).mul(0.5));
        });
        const finish = F.rmFurnPaint(d, q, n, centre, e, m, seed).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a);
      }).ElseIf(m.greaterThan(34.5).and(m.lessThan(36.5)), () => {
        alb.assign(F.rmDrawers(q, n, centre, e, m, seed));
      }).ElseIf(m.greaterThan(96.5), () => {
        const finish = T.vec4(0).toVar();
        T.If(m.greaterThan(98.975), () => { finish.assign(F.rmShopKit(q, n, centre, e, m, seed)); })
          .ElseIf(m.greaterThan(98.55), () => { finish.assign(F.rmBedKit(q, n, centre, e, m, seed)); })
          .ElseIf(m.lessThan(97.95), () => { finish.assign(F.rmTech(q, n, centre, e, m, seed, F.rmTvCell(seed))); })
          .Else(() => { finish.assign(F.rmOfficeKit(q, n, centre, e, m, seed)); });
        alb.assign(finish.rgb); gloss.assign(finish.a); glow.assign(G.rmKitG);
      }).Else(() => {
        alb.assign(F.rmFurn(m, q, fab, seed));
        T.If(m.equal(6), () => { glow.assign(T.vec3(0.66, 0.84, 1.2)); });
        T.If(m.equal(10), () => { glow.assign(F.rmHue(R.uRoomT.mul(0.12).add(q.x.add(q.z).mul(0.6))).mul(1.6)); });
        T.If(m.equal(28), () => { glow.assign(T.vec3(1.5, 1.2, 0.6)); });
      });
      T.If(m.greaterThan(0), () => { ao.mulAssign(T.smoothstep(0, 0.3, y).mul(0.45).add(0.55)); });

      const light = tint.mul(F.rmFixLight(q, n, lr.x, lightAt, cx, hw, top, T.float(depth))).toVar();
      const second = T.vec3(spot.x, top.sub(0.12), spot.y);
      light.addAssign(F.rmKelvin(T.float(1)).mul(spot.z).mul(F.rmLamp(q, n, second, T.float(2.4))));
      const reflected = tint.toVar();
      T.If(tv, () => {
        const screen = R.lod(R.tTv, F.rmTvCell(seed).add(T.vec2(0.125, 0.25)), 6).rgb.mul(1.8).add(0.05);
        const pos = T.vec3(cx, foot.add(1), depth.mul(-0.6));
        light.assign(light.mul(0.3).add(screen.mul(F.rmLamp(q, n, pos, T.float(2.2)).add(0.12))));
        reflected.assign(screen.mul(0.6));
      });
      // rmRoom combines the floor and wall bounce inline.
      const fade = (dist, k) => T.exp(T.max(dist, 0).mul(-k));
      const floor = T.mix(T.vec3(0.36, 0.24, 0.15), F.rmMat(T.float(0), fab), 0.3);
      const ground = floor.mul(1.6).mul(T.float(0.6).sub(n.y.mul(0.4))).mul(fade(y, 0.75).mul(0.55).add(0.45));
      const side = fade(T.min(q.x.sub(lo.x), hi.x.sub(q.x)), 1.4).mul(T.float(1).sub(T.abs(n.x)));
      const back = fade(q.z.add(depth), 1.1).mul(T.float(1).sub(T.abs(n.z)));
      const bounce = ground.add(paint.mul(side.add(back).mul(0.4).add(0.2)));
      light.addAssign(reflected.mul(bounce.mul(0.34).mul(R.uBounce).add(0.03)));
      const shine = T.pow(T.max(T.dot(T.reflect(d, n), T.normalize(lightAt.sub(q))), 0), 40);
      const toLamp = lightAt.sub(p), along = T.dot(toLamp, d);
      const off = toLamp.sub(d.mul(along));
      const near = T.max(T.float(1).div(T.max(T.dot(off, off), 0.05)).sub(8), 0);
      const air = G.rmLk2.z.mul(near).mul(near).div(near.add(6)).mul(T.step(along, T.length(q.sub(p))));
      const night = T.vec3(0.03, 0.035, 0.045).mul(T.exp(q.z.mul(0.7)).mul(0.6).add(0.4));
      const lit = T.mix(night, light, state.w);
      return alb.mul(lit).mul(ao).add(glow.add(tint.mul(gloss.mul(0.6).mul(shine).add(air))).mul(state.w));
    }
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const ray = T.normalize(point.sub(eye)).toVar();
    row.assign(T.int(T.round(uv.x)));
    const bay = onGlass(T, R, point, ray, row);
    const { pane, dir, grid, slot } = bay;
    shape.assign(bay.shape); p.assign(bay.hit); d.assign(ray);
    G.rmNB.assign(T.int(bay.range.y));
    G.vRoomP.assign(pane); G.vRoomV.assign(point.sub(eye)); G.vRoomA.assign(T.modelWorldMatrix.element(T.int(0)).xz);
    G.rmPx.assign(T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015));
    q.assign(point); info.assign(piece); bounds.assign(size);
    const back = T.dot(normal, ray).greaterThan(0);
    n.assign(T.normalize(T.select(back, normal.negate(), normal)));
    profile.assign(T.vec2(uv.y, T.select(back, 1, 0)));
    const win = F.rmWindow(pane, dir, slot, grid).toVar();
    const reflection = F.rmGlass(pane, dir, grid, R.uSheen).toVar();
    return win.rgb.mul(R.uGlassT).mul(T.float(1).sub(reflection.a)).add(reflection.rgb.mul(R.uGlassR).mul(win.a));
  })();
  return material;
}
