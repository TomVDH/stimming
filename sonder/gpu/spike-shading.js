// @ts-check
// Use the near kit's living-room functions on the rasterizer's hit.
import { GLOBALS, roomFns } from '../../shared/megacity/near/rooms-tsl-fns.js';
import { parts, maker } from '../../shared/megacity/near/tsl-parts.js';
import { REC } from '../../shared/megacity/near/layout.js';
import { FLOOR_H } from '../../shared/megacity/vancouver.js';

// Negative IDs distinguish the shell from the layout's furniture codes.
export const WALL = -1, DOOR = -2, TRIM = -3, HALL = -4, PROP = -5, LAMP = -6, CLOCK = -7;

// A layout function cannot see material varyings. Use the kit's globals to
// pass in the interpolated hit, and its named swap to skip the room search.
function livingKit(THREE, T, R, swap = {}) {
  const { global, ret, call, pick } = parts(THREE, T);
  const G = {}, F = {}, make = maker(T, call, swap);
  for (const [name, type, count] of GLOBALS) G[name] = global(type, name, count);
  const bind = (name, type, args, body) => F[name] = make(name, type, args, body);
  roomFns(T, R, G, bind, ret, pick, false, 'living');
  return { G, F, global, ret };
}

// Project each visible surface onto the four facets of this bay's glass.
function onGlass(T, point, ray, pitch, profile) {
  const slope = ray.div(ray.z).toVar(), flat = point.sub(slope.mul(point.z)).toVar();
  const z = T.float(0).toVar();
  for (let i = 0; i + 1 < profile.length; i++) {
    const k = (profile[i + 1] - profile[i]) / pitch;
    const at = flat.x.sub(pitch * i).mul(k).add(profile[i]).div(T.float(1).sub(slope.x.mul(k)));
    if (!i) z.assign(at);
    else T.If(flat.x.add(slope.x.mul(profile[i])).greaterThanEqual(pitch * i), () => { z.assign(at); });
  }
  return flat.add(slope.mul(z)).toVar();
}

/** Clip to the bay and cut the open weave before running the expensive paint.
 * @param {any} THREE @param {any} T @param {any} R @param {any} home @param {number[]} glass
 */
export function depthMaterial(THREE, T, R, home, glass) {
  const { width, f, pitch } = home.room;
  const [, x, y, z] = home.layout.lamp;
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const point = T.varying(T.positionGeometry);
  const piece = T.varying(T.attribute('aPiece', 'vec4'));
  const size = T.varying(T.attribute('aSize', 'vec4'));
  const part = T.varying(T.uv().y);
  material.colorNode = T.Fn(() => {
    const { G, F } = livingKit(THREE, T, R);
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const pane = onGlass(T, point, point.sub(eye), pitch, glass);
    const px = T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015).toVar();
    const floor = T.floor(pane.y.div(R.uRoomGrid.z));
    floor.notEqual(f).or(pane.x.lessThan(0)).or(pane.x.greaterThan(width)).or(point.z.greaterThan(pane.z)).discard();
    T.If(T.round(piece.w).equal(LAMP).and(size.x.greaterThan(29.5)), () => {
      F.rmLampRead(T.float(home.layout.lamp[0]));
      const h = point.sub(T.vec3(x, R.uRoomGrid.z.mul(f).add(y), z)).add(G.rmLk1.xyz);
      F.rmLampGap(size.x, h, px, part).discard();
    });
    return T.vec3(0);
  })();
  return material;
}

/**
 * @param {any} THREE @param {any} T @param {any} R Shared room uniforms.
 * @param {any} home @param {number[][]} contacts @param {number[]} glass
 */
export function surfaceMaterial(THREE, T, R, home, contacts, glass) {
  const { width, depth } = home.room;
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthFunc: THREE.EqualDepth, depthWrite: false });
  const bottom = home.room.f * FLOOR_H;
  // The contact loop only reads the box record. Bind it once per room.
  const mins = T.uniformArray(contacts.map(([a, , l, , f, , m]) => new THREE.Vector4(a, l + bottom, f, m)));
  const maxs = T.uniformArray(contacts.map(([, b, , h, , t]) => new THREE.Vector3(b, h + bottom, t)));
  const point = T.varying(T.positionGeometry);
  const piece = T.varying(T.attribute('aPiece', 'vec4'));
  const size = T.varying(T.attribute('aSize', 'vec4'));
  const normal = T.varying(T.normalGeometry);
  const part = T.varying(T.uv().y);
  material.colorNode = T.Fn(() => {
    const { G, F, global, ret } = livingKit(THREE, T, R, { rmRoom: shade });
    const q = global('vec3', 'hitPoint'), n = global('vec3', 'hitNormal');
    const info = global('vec4', 'hitPiece'), bounds = global('vec4', 'hitSize');
    const profile = global('vec2', 'hitProfile');
    G.rmBoxMin = mins;
    G.rmB1 = maxs;

    // Keep rmWindow's lookup, seed, glass and lighting state.
    // Replace only rmRoom. No furniture search runs in this path.
    function shade([p, d, , , , foot, height, state, seed]) {
      const at = i => F.rmRec(T.int(i)).toVar();
      const top = foot.add(height).toVar(), y = q.y.sub(foot).toVar();
      const m = T.round(info.w.mul(10)).mul(0.1).toVar();
      const centre = info.xyz.add(T.vec3(0, foot, 0)).toVar(), e = bounds.xyz;
      const cx = T.float(width / 2), hw = cx.sub(0.12);
      const lo = T.vec3(0.12, foot, -depth), hi = T.vec3(width - 0.12, top, 0);
      G.rmX0.assign(lo.x); G.rmX1.assign(hi.x); G.rmZ0.assign(lo.z);
      G.rmF.assign(foot); G.rmCeil.assign(top); G.rmSeed.assign(seed);
      G.rmShade.assign(0); G.rmHot.assign(T.vec2(0));
      G.rmCounter.assign(at(5).w);
      const dr = at(0), lr = at(2), art = at(3), spot = at(REC - 1);
      G.rmDr.assign(dr.xyz); G.rmBkUse.assign(dr.w);
      G.rmDoorK.assign(T.vec2(F.rmKey(T.float(48.9)), F.rmKey(T.float(49.3))));
      const lightAt = T.vec3(lr.y, foot.add(lr.z), lr.w).toVar();
      const tint = F.rmTint(state.x, seed).mul(F.rmHash(T.vec2(seed, 21.7)).mul(0.45).add(0.55)).toVar();
      F.rmLampRead(lr.x);
      T.If(m.equal(HALL), () => {
        ret(F.rmBehind(q, d, seed, tint, state.w), 'vec3');
      });
      T.If(m.equal(LAMP), () => {
        const h = q.sub(lightAt).add(G.rmLk1.xyz).toVar();
        ret(F.rmLampSkin(e.x, h, n, d, profile.x, profile.y, G.rmLk1.xyz, tint.mul(state.w), seed), 'vec3');
      });
      const paint = F.rmWallPaint(T.floor(F.rmKey(T.float(3.1)).mul(12))).toVar();
      const fab = F.rmHash(T.vec2(seed, 15.5)).toVar();
      const alb = paint.toVar(), glow = T.vec3(0).toVar(), gloss = T.float(0).toVar();
      // Only the contact test needs the furniture bounds.
      G.rmNB.assign(T.int(contacts.length));
      const ao = F.rmContact(q, T.int(T.round(bounds.w))).toVar();
      T.If(m.equal(WALL), () => {
        T.If(n.y.greaterThan(0.5), () => {
          const plank = T.floor(q.x.sub(lo.x).div(0.19).add(T.floor(q.z.div(1.4)).mul(0.5)));
          const oak = T.vec3(0.36, 0.24, 0.15).mul(F.rmHash(T.vec2(plank, seed)).mul(0.35).add(0.75));
          const rug = F.rmRug(q.xz, spot.w, seed).toVar();
          alb.assign(T.mix(oak, rug.rgb, rug.a));
          ao.mulAssign(F.rmAo(q.xz, lo.xz, hi.xz));
        }).ElseIf(n.y.lessThan(-0.5), () => {
          const edge = T.min(T.min(q.x.sub(lo.x), hi.x.sub(q.x)), T.min(q.z.add(depth), q.z.negate()));
          alb.assign(F.rmCeiling(q, q.xz.sub(T.vec2(cx, -depth / 2)), edge, F.rmKey(T.float(43.7)), seed));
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
        const sillSeed = seed.add(T.floor(centre.x.div(home.room.pitch)).mul(3.71)).add(0.5);
        const finish = F.rmGadget(q, n, centre, e, m, sillSeed).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a); glow.assign(G.rmKitG);
      }).ElseIf(m.greaterThan(30.5).and(m.lessThan(34.45)), () => {
        const finish = F.rmKitchen(q, n, centre, e, m, seed, cx).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a); glow.assign(G.rmKitG);
      }).ElseIf(m.greaterThan(89.95).and(m.lessThan(95.5)), () => {
        const finish = F.rmFurnPaint(d, q, n, centre, e, m, seed).toVar();
        alb.assign(finish.rgb); gloss.assign(finish.a);
      }).Else(() => {
        alb.assign(F.rmFurn(m, q, fab, seed));
        T.If(m.equal(28), () => { glow.assign(T.vec3(1.5, 1.2, 0.6)); });
      });
      T.If(m.greaterThan(0), () => { ao.mulAssign(T.smoothstep(0, 0.3, y).mul(0.45).add(0.55)); });

      const light = tint.mul(F.rmFixLight(q, n, lr.x, lightAt, cx, hw, top, T.float(depth))).toVar();
      const second = T.vec3(spot.x, top.sub(0.12), spot.y);
      light.addAssign(F.rmKelvin(T.float(1)).mul(spot.z).mul(F.rmLamp(q, n, second, T.float(2.4))));
      // rmRoom combines the floor and wall bounce inline.
      const fade = (dist, k) => T.exp(T.max(dist, 0).mul(-k));
      const floor = T.mix(T.vec3(0.36, 0.24, 0.15), F.rmMat(T.float(0), fab), 0.3);
      const ground = floor.mul(1.6).mul(T.float(0.6).sub(n.y.mul(0.4))).mul(fade(y, 0.75).mul(0.55).add(0.45));
      const side = fade(T.min(q.x.sub(lo.x), hi.x.sub(q.x)), 1.4).mul(T.float(1).sub(T.abs(n.x)));
      const back = fade(q.z.add(depth), 1.1).mul(T.float(1).sub(T.abs(n.z)));
      const bounce = ground.add(paint.mul(side.add(back).mul(0.4).add(0.2)));
      light.addAssign(tint.mul(bounce.mul(0.34).mul(R.uBounce).add(0.03)));
      const shine = T.pow(T.max(T.dot(T.reflect(d, n), T.normalize(lightAt.sub(q))), 0), 40);
      const toLamp = lightAt.sub(p), along = T.dot(toLamp, d);
      const off = toLamp.sub(d.mul(along));
      const near = T.max(T.float(1).div(T.max(T.dot(off, off), 0.05)).sub(8), 0);
      const air = G.rmLk2.z.mul(near).mul(near).div(near.add(6)).mul(T.step(along, T.length(q.sub(p))));
      return alb.mul(light).mul(ao).add(glow).add(tint.mul(gloss.mul(0.6).mul(shine).add(air))).mul(state.w);
    }
    const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz;
    const ray = T.normalize(point.sub(eye)).toVar();
    const pane = onGlass(T, point, ray, home.room.pitch, glass);
    G.vRoomP.assign(pane); G.vRoomV.assign(point.sub(eye)); G.vRoomA.assign(T.vec2(1, 0));
    G.rmPx.assign(T.max(T.length(T.fwidth(pane)).mul(0.5), 0.0015));
    q.assign(point); info.assign(piece); bounds.assign(size);
    const back = T.dot(normal, ray).greaterThan(0);
    n.assign(T.normalize(T.select(back, normal.negate(), normal)));
    profile.assign(T.vec2(part, T.select(back, 1, 0)));
    const win = F.rmWindow(pane, ray, R.uRoomSlot, R.uRoomGrid).toVar();
    const reflection = F.rmGlass(pane, ray, R.uRoomGrid, R.uSheen).toVar();
    return win.rgb.mul(R.uGlassT).mul(T.float(1).sub(reflection.a)).add(reflection.rgb.mul(R.uGlassR).mul(win.a));
  })();
  return material;
}
