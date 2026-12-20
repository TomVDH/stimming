// @ts-check
// Sonder on WebGPU: the far and middle towers, one node material for the instanced towers.
// The GLSL twins are FAR_VS and FAR_FS in sonder/field.js, with rmFarWindow in rooms.js.
// The material needs aCell, aGlass and aBay; farGeometry adds the instance data.
// No InstancedMesh: three compiles a shader for each one.
// A module imports no three.js code: the page passes THREE and TSL.
import { makeHaze } from './sky.js';

/**
 * Draws one tower model many times, with no InstancedMesh.
 * @param {any} THREE three/webgpu
 * @param {any} base The model's geometry; its buffers are shared.
 * @param {{ x: number, z: number, turn: number, height: number, slot: { x0: number, y0: number, cols: number, floors: number }, cut: number, podiumH: number, tint: number }[]} list
 */
export function farGeometry(THREE, base, list) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(base.index);
  for (const k of Object.keys(base.attributes)) geo.setAttribute(k, base.attributes[k]);
  // One interleaved buffer keeps the vertex buffer count low.
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(list.length * 11), 11);
  base.boundingBox ?? base.computeBoundingBox();
  const b = base.boundingBox, r = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z));
  const box = new THREE.Box3(), at = new THREE.Vector3();
  list.forEach((it, j) => {
    data.array.set([it.x, it.z, Math.sin(it.turn), Math.cos(it.turn), it.slot.x0, it.slot.y0, it.slot.cols, it.slot.floors, it.cut, it.podiumH, it.tint], j * 11);
    box.expandByPoint(at.set(it.x - r, 0, it.z - r)).expandByPoint(at.set(it.x + r, it.height + 10, it.z + r));
  });
  geo.setAttribute('aPlace', new THREE.InterleavedBufferAttribute(data, 4, 0));
  geo.setAttribute('aSlot', new THREE.InterleavedBufferAttribute(data, 4, 4));
  geo.setAttribute('aShape', new THREE.InterleavedBufferAttribute(data, 3, 8));
  geo.instanceCount = list.length;
  // The cull needs the box of all instances.
  geo.boundingBox = box;
  geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return geo;
}

/**
 * @param {any} THREE three/webgpu
 * @param {any} T three/tsl
 * @param {Record<string, any>} U Shared uniforms: uFogC, uAmb, uSheen, uHazeD, uHazeH, uRoomT.
 * @param {{ book: any, paint: Record<'glass' | 'slab' | 'stone' | 'roof' | 'wall' | 'spandrel', number>, glassU?: Record<string, { value: any }>, haze?: (cam: any, p: any) => any }} opts
 * book: from makeRoomBook. paint: VAN_PAINT. glassU: the records of rooms.js. haze: another haze, in place of sky.js.
 */
export function makeFar(THREE, T, U, opts) {
  const { Fn, float, vec2, vec3, vec4, ivec2, int, select, floor, fract, mix, smoothstep, abs, length, dot, sin, exp, clamp, max, min, mod, pow, step, normalize, fwidth, attribute, varying, positionGeometry, positionWorld, normalGeometry, modelWorldMatrix, cameraPosition } = T;
  const { book, paint } = opts, GU = opts.glassU ?? {};
  const col = hex => T.uniform(new THREE.Color(hex));
  const uGlass = col(paint.glass), uSlab = col(paint.slab), uStone = col(paint.stone), uRoof = col(paint.roof), uWall = col(paint.wall), uSpan = col(paint.spandrel);
  const uGlassT = T.uniform(new THREE.Vector3(1, 1, 1)), uGlassR = T.uniform(new THREE.Vector3(1, 1, 1)), uFarK = T.uniform(1), uRoomK = T.uniform(1), uRoomSize = T.uniform(book.size);
  const tRooms = T.texture(book.texture);
  // smoothstep needs edge0 below edge1 on WebGPU: a falling edge is one minus a rising one.
  const fall = (hi, lo, x) => float(1).sub(smoothstep(lo, hi, x));

  /* ---------- the room book ---------- */
  const hash = Fn(([p]) => fract(sin(p.x.mul(41.3).add(p.y.mul(289.1))).mul(15731.743)));
  const tpHash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
  const tpNoise = Fn(([p]) => {
    const i = floor(p), f = fract(p).toVar();
    f.assign(f.mul(f).mul(float(3).sub(f.mul(2))));
    return mix(mix(tpHash(i), tpHash(i.add(vec2(1, 0))), f.x), mix(tpHash(i.add(vec2(0, 1))), tpHash(i.add(vec2(1, 1))), f.x), f.y);
  });
  const load = (c, f, slot) => tRooms.sample(ivec2(int(slot.x.add(c)), int(slot.y.add(f)))).setSampler(false);
  // One room's texel: kind, blind, curtain, level.
  const fetch = (slot, c, f) => { const t = load(c, f, slot).toVar(); return vec4(floor(floor(t.x.mul(255).add(0.5)).div(64)), t.y, t.z, t.w.mul(uRoomK)); };
  // A room's shape: its place in the room, its width in windows, its depth class.
  const shape = (slot, c, f) => {
    const s = mod(floor(load(c, f, slot).x.mul(255).add(0.5)), 64);
    return vec3(mod(s, 4), mod(floor(s.div(4)), 4).add(1), floor(s.div(16)));
  };
  const kelvin = i => select(i.lessThan(0.5), vec3(1, 0.42, 0.12), select(i.lessThan(1.5), vec3(1, 0.53, 0.22), select(i.lessThan(2.5), vec3(1, 0.6, 0.3), select(i.lessThan(3.5), vec3(1, 0.68, 0.42), select(i.lessThan(4.5), vec3(1, 0.77, 0.56), select(i.lessThan(5.5), vec3(1, 0.88, 0.78), vec3(0.86, 0.92, 1)))))));
  const accent = h => select(h.lessThan(0.18), vec3(0.2, 0.9, 0.85), select(h.lessThan(0.34), vec3(0.9, 0.25, 0.85), select(h.lessThan(0.5), vec3(0.55, 0.3, 1), select(h.lessThan(0.62), vec3(1, 0.15, 0.12), select(h.lessThan(0.74), vec3(0.3, 1, 0.35), select(h.lessThan(0.87), vec3(1, 0.3, 0.6), vec3(0.25, 0.45, 1)))))));
  const tv = seed => {
    const s = U.uRoomT.mul(1.3).add(seed.mul(7)), cut = floor(s);
    return float(0.7).add(mix(hash(vec2(cut, seed)), hash(vec2(cut.add(1), seed)), smoothstep(0.6, 1, fract(s))).mul(0.3));
  };
  // A room's lamp colour; the far field has no shop, lobby or office rooms.
  const tint = (kind, seed) => {
    const h = hash(vec2(seed, 8.4)), a = hash(vec2(seed, 31.7));
    const cool = kelvin(select(h.lessThan(0.15), float(3), select(h.lessThan(0.5), float(4), select(h.lessThan(0.8), float(5), float(6)))));
    const warm = kelvin(select(h.lessThan(0.1), float(0), select(h.lessThan(0.5), float(1), select(h.lessThan(0.8), float(2), select(h.lessThan(0.93), float(3), float(4))))));
    const lamp = select(a.lessThan(0.07), mix(warm, accent(hash(vec2(seed, 33.1))), 0.75), warm);
    const screen = mix(vec3(0.25, 0.42, 0.9), vec3(0.6, 0.66, 0.9), hash(vec2(floor(U.uRoomT.mul(1.3).add(seed.mul(7))), 4))).mul(tv(seed));
    return select(kind.greaterThan(2.5), screen, select(kind.greaterThan(1.5), cool, lamp));
  };
  // The windows of one far room share one seed: its first column's.
  const farSeed = (slot, id) => hash(vec2(slot.x.add(id.x).sub(shape(slot, id.x, id.y).x), slot.y.add(id.y))).mul(97);
  const farTint = (kind, seed) => {
    const c = tint(kind, seed), a = hash(vec2(seed, 43.9)), b = hash(vec2(seed, 47.3));
    const cloth = c.mul(select(b.lessThan(0.3), vec3(1, 0.62, 0.6), select(b.lessThan(0.55), vec3(0.8, 1.05, 0.75), select(b.lessThan(0.8), vec3(0.7, 0.95, 1.5), vec3(1.05, 0.95, 0.5)))));
    const v = select(a.lessThan(0.5), c, select(a.lessThan(0.66), kelvin(select(b.lessThan(0.6), float(0), float(1))), select(a.lessThan(0.78), kelvin(select(b.lessThan(0.5), float(5), float(6))).mul(0.85), select(a.lessThan(0.93), cloth, mix(c, accent(b), 0.7)))));
    return select(kind.greaterThan(2.5), c, v);
  };
  // The ids stay inside the tower's slot, so a fetch never leaves it.
  const inside = (id, slot) => id.x.greaterThanEqual(0).and(id.y.greaterThanEqual(0)).and(id.x.lessThan(slot.z)).and(id.y.lessThan(slot.w));
  const clampId = (id, slot) => vec2(clamp(id.x, 0, slot.z.sub(1)), clamp(id.y, 0, slot.w.sub(1)));
  // A far room's light with no glass mask: it lights the slab edge above it.
  const farLight = (cell, slot) => {
    const id = clampId(floor(cell), slot), room = fetch(slot, id.x, id.y).toVar(), seed = farSeed(slot, id);
    const on = select(room.x.greaterThan(0.5), room.w, float(0));
    return select(inside(floor(cell), slot), farTint(room.x, seed).mul(on).mul(hash(vec2(seed, 21.7)).mul(0.6).add(0.15)), vec3(0));
  };
  const farWindow = (cell, foot, slot) => {
    const id0 = floor(cell), q = fract(cell), id = clampId(id0, slot), w = max(foot.x, foot.y);
    // Glass inside each cell: the slab band and the frame are dark.
    const e = max(vec2(0.04), foot);
    const glass = smoothstep(float(0.08).sub(e.x), e.x.add(0.08), q.x).mul(fall(e.x.add(0.92), float(0.92).sub(e.x), q.x)).mul(smoothstep(float(0.05).sub(e.y), e.y.add(0.05), q.y)).mul(fall(e.y.add(0.86), float(0.86).sub(e.y), q.y));
    const room = fetch(slot, id.x, id.y).toVar(), seed = farSeed(slot, id);
    const lit = select(room.x.greaterThan(0.5), room.w, float(0));
    // Blinds and curtains dim a window, not black it.
    const near = farTint(room.x, seed).mul(lit).mul(float(1).sub(max(room.y, room.z.mul(0.7)).mul(0.6))).mul(hash(vec2(seed, 21.7)).mul(0.6).add(0.15)).mul(uRoomK);
    // Small on the screen, a window blurs into its neighbours' average.
    const avg = tRooms.sample(slot.xy.add(cell).div(uRoomSize)).level(max(w, 1).log2());
    // Each tower leans a little warmer or cooler.
    const far = mix(vec3(1, 0.56, 0.25), vec3(0.92, 0.74, 0.52), hash(slot.xy)).mul(avg.w).mul(uRoomK).mul(float(1).sub(avg.y.mul(0.5))).mul(0.3);
    const k = smoothstep(0.35, 0.9, w);
    const out = vec4(mix(near.mul(glass), far, k).mul(uGlassT).mul(uFarK), mix(glass, 0.7, k));
    return select(inside(id0, slot), out, vec4(0));
  };

  /* ---------- the vertex ---------- */
  const aCell = attribute('aCell', 'vec2'), aGlass = attribute('aGlass', 'float'), aBay = attribute('aBay', 'float'), aSlot = attribute('aSlot', 'vec4'), aShape = attribute('aShape', 'vec3'), aPlace = attribute('aPlace', 'vec4');
  // aShape: floors cut from the middle, podium height, glass tint.
  const pl = positionGeometry, g = pl.y.sub(aShape.y).div(3), cut = g.greaterThan(2.01);
  const material = new THREE.MeshBasicNodeMaterial();
  material.name = 'far-towers';
  material.fog = false;
  // aPlace: x, z, then sine and cosine of the turn about y.
  const turn = p => vec3(p.x.mul(aPlace.w).add(p.z.mul(aPlace.z)), p.y, p.z.mul(aPlace.w).sub(p.x.mul(aPlace.z)));
  material.positionNode = turn(vec3(pl.x, select(cut, pl.y.sub(aShape.x.mul(3)), pl.y), pl.z)).add(vec3(aPlace.x, 0, aPlace.y));
  const vNormal = varying(modelWorldMatrix.mul(vec4(turn(normalGeometry), 0)).xyz, 'vFarNormal');
  // Only a face that starts on the podium loses cells; a top stack drops whole.
  const cellV = vec2(aCell.x, select(cut.and(aCell.y.greaterThanEqual(0)).and(g.sub(aCell.y).lessThan(1)), aCell.y.sub(aShape.x), aCell.y));
  const vCell = varying(cellV, 'vFarCell'), vGlass = varying(aGlass, 'vFarGlass'), vBay = varying(aBay, 'vFarBay'), vTint = varying(aShape.z, 'vFarTint'), vSlotRaw = varying(aSlot, 'vFarSlot');

  /* ---------- the fragment ---------- */
  // Slice C's twin of skHaze, unless the page gives another.
  const skHaze = makeHaze(T);
  const haze = opts.haze ?? ((cam, p) => skHaze(cam, p, U.uHazeD, U.uHazeH));
  // A soft box: 1 inside lo to hi, eased over e.
  const fBox = (q, lo, hi, e) => smoothstep(lo.x.sub(e.x), lo.x.add(e.x), q.x).mul(fall(hi.x.add(e.x), hi.x.sub(e.x), q.x)).mul(smoothstep(lo.y.sub(e.y), lo.y.add(e.y), q.y)).mul(fall(hi.y.add(e.y), hi.y.sub(e.y), q.y));

  material.fragmentNode = Fn(() => {
    // Interpolation can leave a constant a hair off, so the slot and the kinds round.
    const slot = floor(vSlotRaw.add(0.5)).toVar(), bayK = floor(vBay.add(0.5));
    const n = normalize(vNormal), v = normalize(cameraPosition.sub(positionWorld));
    const foot = fwidth(vCell).toVar(), q = fract(vCell).toVar(), e = max(foot, vec2(0.03)).toVar();
    const far = smoothstep(0.35, 0.9, max(foot.x, foot.y)).toVar();
    const tower = vGlass.greaterThan(0.75);
    // Bay kinds: 0 balcony glass, 1 punched window, 2 solid wall.
    const bay = select(tower, bayK, float(0)).toVar();
    const punched = bay.greaterThan(0.5);
    const lo = select(punched, vec2(0.16, 0.3), vec2(0.05, 0.04)).toVar(), hi = select(punched, vec2(0.84, 0.82), vec2(0.95, 0.86)).toVar();
    // Windows of one room run on as one band of light.
    const cid = floor(vCell).toVar();
    const cidc = clampId(cid, slot);
    const sh = shape(slot, cidc.x, cidc.y);
    const run = bay.lessThan(0.5).and(cid.x.greaterThanEqual(0)).and(cid.x.lessThan(slot.z)).and(cid.y.greaterThanEqual(0)).and(cid.y.lessThan(slot.w));
    lo.x.assign(select(run.and(sh.x.greaterThan(0.5)), float(0), lo.x));
    hi.x.assign(select(run.and(sh.x.lessThan(sh.y.sub(1.5))), float(1), hi.x));
    const glass = select(bay.greaterThan(1.5), float(0), fBox(q, lo, hi, e)).toVar();
    const w = farWindow(vCell, foot, slot).toVar();
    // The lamp sits off-centre: the window is brightest round it.
    const h1 = hash(cid.add(slot.xy.mul(1.7))), h2 = hash(cid.yx.add(slot.yx.mul(2.3)));
    const lamp = vec2(mix(lo.x, hi.x, h1.mul(0.5).add(0.25)), mix(lo.y, hi.y, h2.mul(0.35).add(0.55)));
    const dl = q.sub(lamp).mul(vec2(1.6, 2.2));
    const spot = exp(dot(dl, dl).mul(-6)).mul(1.1).add(0.45).toVar();
    // The room's floor and lower wall sit darker than the ceiling.
    spot.mulAssign(smoothstep(lo.y, hi.y, q.y).mul(0.45).add(0.55));
    // Most homes glow warm white; strong colours are rare.
    const lum = dot(w.rgb, vec3(0.3, 0.55, 0.15));
    const room = mix(w.rgb, vec3(1.15, 0.92, 0.7).mul(lum), 0.65).mul(mix(spot.mul(glass), float(1), far)).toVar();
    // A balcony's frosted rail dims the lower third, with a bright top bar.
    const balc = bay.lessThan(0.5).and(tower);
    const rail = select(balc, float(1).sub(smoothstep(float(0.33).sub(e.y), e.y.add(0.33), q.y)), float(0));
    const bar = select(balc, fBox(q, vec2(0, 0.33), vec2(1, 0.355), e), float(0));
    room.mulAssign(float(1).sub(rail.mul(float(1).sub(far)).mul(0.6)));
    // The slab edge: deeper on a balcony floor.
    const sT = select(bay.lessThan(0.5), float(0.86), float(0.9));
    const slab0 = select(tower, smoothstep(sT.sub(e.y), sT.add(e.y), q.y), float(0));
    const slab = mix(slab0, select(tower, float(0.3), float(0)), far).toVar();
    // Glass tint per tower: green, blue-green, blue, grey.
    const tn = select(vTint.lessThan(0.55), vec3(0.08, 0.15, 0.15), select(vTint.lessThan(0.8), vec3(0.1, 0.13, 0.14), select(vTint.lessThan(0.93), vec3(0.07, 0.13, 0.16), vec3(0.06, 0.11, 0.16))));
    const skin = select(bay.greaterThan(1.5), uWall, select(punched, uSpan, tn));
    const base = select(tower, mix(skin, tn, glass.mul(float(1).sub(step(1.5, bay)))), uStone).toVar();
    // Thin dark mullions part the window wall.
    const mul = select(tower.and(bay.lessThan(1.5)), float(1).sub(smoothstep(0, e.x.mul(2), min(q.x, float(1).sub(q.x)))).mul(float(1).sub(far)), float(0));
    base.mulAssign(float(1).sub(mul.mul(0.5)));
    // White slab edges catch the city glow.
    base.assign(mix(base, uSlab.mul(3), max(slab, bar.mul(0.6).mul(float(1).sub(far)))));
    const fres = pow(float(1).sub(max(dot(n, v), 0)), 4);
    const show = mix(glass, select(bay.greaterThan(1.5), float(0), select(punched, float(0.35), float(0.7))), far);
    const roomGain = select(bay.greaterThan(1.5), float(0), mix(float(1), select(punched, float(0.5), float(1)), far));
    const c = base.mul(U.uAmb).mul(n.y.mul(0.3).add(0.7)).mul(float(1).sub(show.mul(w.a).mul(0.7))).add(room.mul(roomGain)).add(U.uSheen.mul(uGlassR).mul(fres).mul(glass).mul(float(1).sub(slab)).mul(0.5)).toVar();
    // The glass shows the sky; the slab edges catch the city's glow.
    c.addAssign(U.uFogC.mul(fres.mul(2.5).add(0.6)).mul(glass).mul(step(bay, 0.5)).mul(float(1).sub(slab)).mul(float(1).sub(w.a.mul(0.5))));
    c.addAssign(uSlab.mul(slab).mul(0.014).mul(step(bay, 1.5)));
    // The room below lights the slab edge from under it.
    c.addAssign(uSlab.mul(farLight(vCell, slot)).mul(slab).mul(0.35).mul(step(bay, 1.5)));
    // One tower in six has a run of floors under a scaffold sheet.
    const wh = hash(slot.xy.mul(0.37).add(5));
    const a = floor(slot.w.mul(fract(wh.mul(71)).mul(0.5).add(0.1))), b = min(a.add(6).add(floor(fract(wh.mul(171)).mul(11))), slot.w);
    const in1 = smoothstep(a.sub(e.y), a.add(e.y), vCell.y).mul(fall(b.add(e.y), b.sub(e.y), vCell.y));
    const m = vCell.mul(vec2(3.2, 2.9)), uv = vec2(vCell.x.div(12), vCell.y.sub(a).div(max(b.sub(a), 1)));
    const grime = tpNoise(vec2(uv.x.mul(46), uv.y.mul(5))).mul(0.6).add(tpNoise(uv.mul(vec2(9, 7))).mul(0.4));
    // Lapped seams, grime and the scrim cut the light through the sheet.
    const seam = float(1).sub(smoothstep(0, 0.012, abs(fract(uv.x.mul(3).add(0.25)).sub(0.5)).sub(0.006)));
    const gg = uv.mul(vec2(280, 190)), fw = fwidth(gg);
    const scrim = max(smoothstep(0.42, 0.5, abs(fract(gg.x).sub(0.5))), smoothstep(0.42, 0.5, abs(fract(gg.y).sub(0.5)))).mul(clamp(float(1).sub(max(fw.x, fw.y).mul(2.2)), 0, 1));
    const thick = float(1).sub(seam.mul(0.3)).sub(grime.mul(0.22)).sub(scrim.mul(0.12));
    // The sheet bellies between its ties and creases down from them.
    const bv = m.div(vec2(2.5, 2)), by = fract(bv), bw = fwidth(bv);
    const belly = sin(by.x.mul(3.14159)).mul(sin(by.y.mul(3.14159)));
    const crease = tpNoise(vec2(m.x.mul(2.6).add(tpNoise(m.mul(0.5)).mul(3)), m.y.mul(0.35).add(wh.mul(90))));
    const tb = min(by, float(1).sub(by)).mul(vec2(2.5, 2));
    const tube = float(1).sub(float(1).sub(min(smoothstep(0.03, bw.x.mul(2.5).add(0.12), tb.x), smoothstep(0.03, bw.y.mul(2).add(0.12), tb.y))).mul(0.3));
    // Work lamps stand behind it here and there.
    const lc = m.div(vec2(7.5, 6)), lq = fract(lc).sub(0.5), lg = lq.mul(vec2(1.5, 1.9));
    const lampW = step(0.62, hash(floor(lc).add(wh.mul(50)))).mul(exp(dot(lg, lg).mul(-9)));
    const sheet = vec3(0.5, 0.52, 0.5).mul(U.uAmb.mul(crease.mul(0.5).add(0.55).add(belly.mul(0.25))).add(U.uSheen.mul(0.25).mul(crease))).mul(float(1).sub(grime.mul(0.35))).mul(tube).toVar();
    sheet.addAssign(vec3(1, 0.97, 0.9).mul(vec3(1, 0.74, 0.42).mul(lampW).mul(0.55).add(room.mul(0.12))).mul(thick).mul(tube));
    const glassC = mix(c, sheet, select(tower.and(wh.lessThan(0.17)), in1, float(0)));
    // The parapet: the white slab edge round the roof.
    const parapet = uSlab.mul(U.uAmb).mul(2).mul(n.y.mul(0.3).add(0.7));
    const roofC = uRoof.mul(U.uAmb);
    const surf = select(vGlass.greaterThan(0.25), glassC, select(vGlass.greaterThan(0.1), parapet, roofC));
    return vec4(mix(surf, U.uFogC, haze(cameraPosition, positionWorld)), 1);
  })();

  return {
    material,
    uniforms: { uGlass, uSlab, uStone, uRoof, uWall, uSpan, uGlassT, uGlassR, uFarK, uRoomK },
    /** Takes the room records from the page. Call before each drawn frame. */
    update() {
      if (GU.uGlassT) uGlassT.value.set(GU.uGlassT.value[0], GU.uGlassT.value[1], GU.uGlassT.value[2]);
      if (GU.uGlassR) uGlassR.value.set(GU.uGlassR.value[0], GU.uGlassR.value[1], GU.uGlassR.value[2]);
      if (GU.uFarK) uFarK.value = GU.uFarK.value;
      if (GU.uRoomK) uRoomK.value = GU.uRoomK.value;
    },
    dispose() { material.dispose(); },
  };
}
