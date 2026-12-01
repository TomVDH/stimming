// @ts-check
// Megacity: giants for the far city, at full detail.
// The bench (lab.html) lists them under Giants. Units are metres.
import { Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, LatheGeometry, Vector2, Vector3, Quaternion, MeshStandardMaterial, MeshBasicMaterial, Color, DoubleSide } from 'three';
import { struts, boxes, rng, curtainWall, makeCrane, makeGiant as firstGiant, GIANTS as FIRST } from './models.js';
import { girder } from './parts.js';

/** Giant variants. The first four build in models.js. */
export const GIANTS = {
  ...FIRST,
  ring: { label: 'Ring', kind: 'ring' },
  spire: { label: 'Spire', kind: 'spire' },
  wall: { label: 'Wall', kind: 'wall' },
  dish: { label: 'Dish', kind: 'dish' },
  stack: { label: 'Stack', kind: 'stack' },
  arch: { label: 'Arch', kind: 'arch' },
  dam: { label: 'Dam face', kind: 'dam' },
  tripod: { label: 'Tripod', kind: 'tripod' },
  helix: { label: 'Helix', kind: 'helix' },
  cube: { label: 'Cube frame', kind: 'cube' },
  mastfarm: { label: 'Mast farm', kind: 'mastfarm' },
};

const UP = new Vector3(0, 1, 0), TAU = Math.PI * 2;

/**
 * A giant: a structure some hundreds of metres tall, not yet finished.
 * `top` turns every crane at once.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ kind?: string, paint?: number, seed?: number }} [o]
 */
export function makeGiant(keep, { kind = 'legged', paint = 0xc9c6bb, seed = 7723 } = {}) {
  if (kind in FIRST) return firstGiant(keep, { kind, paint, seed });
  const r = rng(seed + kind.length * 7), group = new Group();
  const concrete = keep(new MeshStandardMaterial({ color: 0x5f5e59, roughness: 0.95, side: DoubleSide }));
  const steel = keep(new MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.35, side: DoubleSide }));
  const dark = keep(new MeshStandardMaterial({ color: 0x1d2024, roughness: 0.7, metalness: 0.4 }));
  const rock = keep(new MeshStandardMaterial({ color: 0x34302b, roughness: 1 }));
  const wrapMat = keep(new MeshStandardMaterial({ color: 0x8d877b, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: 0.08 }));
  const warm = keep(new MeshBasicMaterial({ color: new Color(1, 0.66, 0.34).multiplyScalar(3.2) }));
  const cold = keep(new MeshBasicMaterial({ color: new Color(0.8, 0.9, 1).multiplyScalar(4) }));
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(5) }));
  let loose = 0;
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); loose++; return m; };
  const cyl = (mat, r0, r1, h, x, y, z, seg = 28) => { const m = new Mesh(keep(new CylinderGeometry(r1, r0, h, seg)), mat); m.position.set(x, y, z); group.add(m); loose++; return m; };
  // A round member from a to b, r0 thick at a and r1 at b.
  const tubeTo = (mat, a, b, r0, r1 = r0, seg = 20) => {
    const A = new Vector3(...a), D = new Vector3(...b).sub(A), m = new Mesh(keep(new CylinderGeometry(r1, r0, D.length(), seg)), mat);
    m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, D.clone().normalize()));
    m.position.copy(A).addScaledVector(D, 0.5);
    group.add(m); loose++;
    return m;
  };
  const mass = boxes(keep), deck = boxes(keep), stl = boxes(keep), wrap = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const frame = struts(keep), fine = struts(keep);
  const cranes = [];
  const craneAt = (x, y, z, k, mast = 26, type = 'saddle') => {
    const c = makeCrane(keep, { mast, jib: type === 'luffing' ? 52 : 70, paint, type });
    c.group.position.set(x, y, z);
    c.group.scale.setScalar(k);
    c.group.rotation.y = r() * TAU;
    group.add(c.group);
    cranes.push(c);
  };
  // A string of red lamps from a to b, one every 45 m.
  const string = (a, b, s = 2.6) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 45)); for (let i = 1; i <= n; i++) lampR.add(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n, s, s, s); };
  // Floods scattered on a deck, w by d, at height y.
  const floods = (n, x, y, z, w, d) => { for (let i = 0; i < n; i++) (r() < 0.65 ? lampC : lampW).add(x + (r() - 0.5) * w, y, z + (r() - 0.5) * d, 2, 0.9, 2); };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  let h = 0, rad = 0, note = '';

  if (kind === 'ring') {
    // A loop in the sky on twelve piers; the last third is not there yet.
    const R = 430, Y = 520, N = 12, BUILT = [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.7, 0.4, 0.12];
    const P = i => [Math.cos(i / N * TAU) * R, Y, Math.sin(i / N * TAU) * R];
    one(concrete, R * 2 + 260, 1, R * 2 + 260, 0, 0.5, 0);
    const wall = curtainWall(keep, 16, 6, r, { lit: 0.12, busyFloors: 1 });
    for (let i = 0; i < N; i++) {
      const [x, , z] = P(i), ph = (Y - 24) * BUILT[i];
      mass.add(x, ph / 2, z, 46, ph, 46);
      mass.add(x, 8, z, 90, 16, 90);
      string([x * 1.06, 0, z * 1.06], [x * 1.06, ph, z * 1.06]);
      if (BUILT[i] < 1) { deck.add(x, ph + 1.5, z, 70, 3, 70); floods(6, x, ph + 4.5, z, 60, 60); craneAt(x + 14, ph + 3, z + 14, 1.9, 24, i % 2 ? 'luffing' : 'saddle'); continue; }
      if (i === 8) continue;
      // The ring: a lattice girder pier to pier; the first spans are closed in.
      const a = P(i), b = P(i + 1), mid = lerp(a, b, 0.5), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      girder(frame, a, b, 30, 24, 8, 1.6);
      if (i < 5) { one(wall, L - 4, 44, 56, mid[0], Y, mid[2]).rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]); if (i % 2) craneAt(mid[0], Y + 23, mid[2], 1.8, 22); }
      else { deck.add(mid[0], Y + 25, mid[2], 60, 2, 60); floods(5, mid[0], Y + 28, mid[2], 50, 50); }
      // A pylon on each second pier holds the spans by stays.
      if (i % 2 === 0) { mass.add(x, Y + 24 + 80, z, 16, 160, 16); lampR.add(x, Y + 188, z, 3, 3, 3); for (const t of [0.3, 0.7]) { const q = lerp(a, b, t), q0 = lerp(P(i - 1), a, 1 - t); frame.add([x, Y + 180, z], [q[0], Y + 24, q[2]], 1); if (i) frame.add([x, Y + 180, z], [q0[0], Y + 24, q0[2]], 1); } }
    }
    // Each open end reaches on as a bare stub, with a crane at its tip.
    for (const [i, j] of [[8, 9], [0, 11]]) { const tip = lerp(P(i), P(j), 0.42); girder(frame, P(i), tip, 30, 24, 3, 1.6); craneAt(tip[0], Y + 25, tip[2], 1.9, 22, 'luffing'); lampR.add(tip[0], Y + 30, tip[2], 3, 3, 3); }
    h = Y + 230; rad = R + 110; note = `a ring ${R * 2} m across, ${Y} m up · eight of twelve spans`;
  } else if (kind === 'spire') {
    // A needle: a concrete shaft, a lattice top, guys still going on.
    const SH = 880, R0 = 34, R1 = 14, LT = 1300, rr = y => R0 + (R1 - R0) * y / SH;
    one(concrete, 1500, 1, 1500, 0, 0.5, 0);
    mass.add(0, 7, 0, 170, 14, 170);
    cyl(concrete, R0, R1, SH, 0, SH / 2, 0);
    for (let y = 110; y <= SH; y += 110) cyl(dark, rr(y) + 11, rr(y) + 11, 3, 0, y, 0);
    for (const y of [330, 700]) cyl(wrapMat, rr(y) + 1.5, rr(y + 40) + 1.5, 44, 0, y + 20, 0);
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4; string([Math.cos(a) * (R0 + 2), 0, Math.sin(a) * (R0 + 2)], [Math.cos(a) * (R1 + 2), SH, Math.sin(a) * (R1 + 2)]); }
    girder(frame, [0, SH, 0], [0, LT, 0], 11, 11, 14, 1.3);
    deck.add(0, LT, 0, 60, 2, 60);
    floods(8, 0, LT + 3, 0, 54, 54);
    for (const [ax, az] of [[-11, -11], [11, -11], [11, 11], [-11, 11]]) frame.add([ax, LT, az], [ax * 0.7, LT + 60, az * 0.7], 1.1);
    string([13, SH, 13], [13, LT, 13]);
    lampR.add(0, LT + 64, 0, 4, 4, 4);
    craneAt(20, LT + 1, -20, 1.6, 20, 'luffing'); craneAt(-20, LT + 1, 20, 1.6, 20);
    // Guys at three levels; the top set is half strung.
    [[480, 400], [SH, 560], [1240, 700]].forEach(([y, d], l) => {
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU + l * 0.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
        mass.add(x, 9, z, 40, 18, 40);
        if (l === 2 && k % 2) { lampC.add(x, 20, z, 3, 1.4, 3); continue; }
        frame.add([Math.cos(a) * 12, y, Math.sin(a) * 12], [x, 16, z], 0.85);
        lampR.add(x * 0.5, y * 0.5 + 12, z * 0.5, 2.4, 2.4, 2.4);
      }
    });
    h = LT + 110; rad = 730; note = `a ${SH} m shaft · lattice to ${LT} m · the top guys half strung`;
  } else if (kind === 'wall') {
    // A slab a kilometre long: closed at one end, a bare frame at the other.
    const D = 64, HT = 430;
    one(concrete, 1240, 1, 360, 0, 0.5, 0);
    const closed = (x0, x1, y0, y1) => one(curtainWall(keep, Math.round((x1 - x0) / 14), Math.round((y1 - y0) / 8), r, { lit: 0.06, busyFloors: 2 }), x1 - x0, y1 - y0, D, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    // An open frame: megacolumns, decks every 40 m, a brace in each bay.
    const open = (x0, x1, y0, y1) => {
      const n = Math.round((x1 - x0) / 55);
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) mass.add(x0 + (x1 - x0) * i / n, (y0 + y1) / 2, s * (D / 2 - 5), 9, y1 - y0, 9);
      for (let y = y0 + 40; y <= y1; y += 40) { deck.add((x0 + x1) / 2, y, 0, x1 - x0 + 6, 2, D + 4); floods(3, (x0 + x1) / 2, y - 3, 0, x1 - x0, D); }
      for (let i = 0; i < n; i++) for (let y = y0, j = 0; y + 80 <= y1; y += 80, j++) for (const s of [-1, 1]) frame.add([x0 + (x1 - x0) * (i + (j + i) % 2) / n, y, s * (D / 2 + 1)], [x0 + (x1 - x0) * (i + 1 - (j + i) % 2) / n, y + 80, s * (D / 2 + 1)], 1.5);
    };
    closed(-520, -300, 0, HT); closed(-300, -236, 150, HT); closed(-236, 20, 0, HT);
    closed(84, 300, 0, 200); open(20, 84, 150, HT); open(84, 300, 200, 360); open(300, 410, 0, 240); open(410, 520, 0, 120);
    deck.add(-250, HT + 1.5, 0, 548, 3, D + 16);
    floods(22, -250, HT + 4.5, 0, 540, D + 10);
    // Fins brace the back; red lamp strings mark the front.
    for (let x = -500; x <= 520; x += 127.5) {
      const top = x < 30 ? HT : x < 300 ? 360 : x < 410 ? 240 : 120;
      mass.add(x, top * 0.3, -D / 2 - 34, 14, top * 0.6, 68);
      string([x, 0, D / 2 + 4], [x, top, D / 2 + 4]);
    }
    for (const [x, y, t] of [[-440, HT, 0], [-130, HT, 1], [-40, HT, 0], [52, HT, 1], [190, 360, 0], [355, 240, 1], [465, 120, 0]]) craneAt(x, y + 3, t ? 14 : -14, 1.9, 24, t ? 'luffing' : 'saddle');
    h = HT + 110; rad = 600; note = `a slab 1,040 m long, ${HT} m high · two portals · closed for half its length`;
  } else if (kind === 'dish') {
    // A bowl 600 m across on a truss; a third of its skin is still off.
    const PH = 360, RS = 520, AL = 0.62, SKIN = 0.64;
    one(concrete, 900, 1, 900, 0, 0.5, 0);
    cyl(concrete, 28, 24, PH, 0, PH / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { girder(frame, [sx * 175, 8, sz * 175], [sx * 52, PH, sz * 52], 14, 14, 10, 1.6); mass.add(sx * 175, 6, sz * 175, 60, 12, 60); string([sx * 190, 0, sz * 190], [sx * 62, PH, sz * 62]); }
    for (const y of [120, 240, PH]) { const w = 400 - y * 0.66; deck.add(0, y, 0, w, 3, w); floods(10, 0, y + 3, 0, w, w); }
    cyl(dark, 44, 40, 44, 0, PH + 22, 0);
    const hub = new Group();
    hub.position.set(0, PH + 44, 0);
    hub.rotation.x = -0.42;
    group.add(hub);
    const ribs = struts(keep), on = (ph, th, k = 0) => [(RS + k) * Math.sin(th) * Math.cos(ph), RS + (RS + k) * Math.cos(th), (RS + k) * Math.sin(th) * Math.sin(ph)];
    // Ribs and rings carry the skin; a second layer makes them a truss.
    for (let i = 0; i < 28; i++) for (let j = 0; j < 8; j++) {
      const p0 = i / 28 * TAU, p1 = (i + 1) / 28 * TAU, t0 = Math.PI - AL * j / 8, t1 = Math.PI - AL * (j + 1) / 8;
      ribs.add(on(p0, t0), on(p0, t1), 1.1); ribs.add(on(p0, t1), on(p1, t1), 0.8);
      ribs.add(on(p0, t0, 16), on(p0, t1, 16), 0.9); ribs.add(on(p0, t0, 16), on(p0, t1), 0.6); ribs.add(on(p0, t1, 16), on(p0, t1), 0.6);
      if (j % 2) ribs.add(on(p0, t1, 16), on(p1, t1, 16), 0.6);
    }
    // The feed hangs over the bowl on three legs.
    const focus = [0, RS * 0.52, 0];
    for (let k = 0; k < 3; k++) ribs.add(on(k / 3 * TAU + 0.5, Math.PI - AL), focus, 1.5);
    hub.add(ribs.mesh(steel));
    const skin = new Mesh(keep(new SphereGeometry(RS - 1, 40, 10, 0, TAU * SKIN, Math.PI - AL, AL)), steel);
    skin.position.y = RS;
    hub.add(skin);
    const feed = new Mesh(keep(new BoxGeometry(26, 20, 26)), dark), tipLamp = new Mesh(keep(new BoxGeometry(4, 4, 4)), red);
    feed.position.fromArray(focus); tipLamp.position.set(0, focus[1] + 14, 0);
    hub.add(feed, tipLamp);
    loose += 3;
    craneAt(70, PH + 2, 70, 2, 30); craneAt(-70, PH + 2, -70, 2, 30, 'luffing'); craneAt(300, 1, -260, 3, 60, 'luffing');
    h = PH + 420; rad = 420; note = `a bowl 600 m across · a ${PH} m truss · the skin two-thirds on · ${ribs.count} ribs`;
  } else if (kind === 'stack') {
    // Cooling towers: one whole and in scaffold, one half cast, one just begun.
    const HT = 520, rr = y => 105 * Math.sqrt(1 + ((y - 380) / 241) ** 2);
    one(concrete, 1250, 1, 900, 0, 0.5, 0);
    [[-280, 40, HT], [120, -70, 330], [400, 230, 70]].forEach(([x, z, top], t) => {
      const pts = [];
      for (let y = 30; y <= top; y += 20) pts.push(new Vector2(rr(y), y));
      const shell = new Mesh(keep(new LatheGeometry(pts, 48)), concrete);
      shell.position.set(x, 0, z);
      group.add(shell);
      loose++;
      cyl(concrete, 215, 215, 6, x, 3, z, 48);
      // Raking legs carry the shell; red strings climb it.
      for (let k = 0; k < 36; k++) for (const s of [-1, 1]) { const a = k / 36 * TAU, b = a + s * TAU / 72; frame.add([x + Math.cos(a) * 198, 6, z + Math.sin(a) * 198], [x + Math.cos(b) * rr(30), 30, z + Math.sin(b) * rr(30)], 1.5); }
      for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + t; for (let y = 45; y < top; y += 45) lampR.add(x + Math.cos(a) * (rr(y) + 2), y, z + Math.sin(a) * (rr(y) + 2), 2.6, 2.6, 2.6); }
      // A band of scaffold: standards and rings, standing off the shell.
      const band = (y0, y1, off) => {
        for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; for (let y = y0; y < y1; y += 20) fine.add([x + Math.cos(a) * (rr(y) + off), y, z + Math.sin(a) * (rr(y) + off)], [x + Math.cos(a) * (rr(y + 20) + off), y + 20, z + Math.sin(a) * (rr(y + 20) + off)], 0.5); }
        for (let y = y0; y <= y1; y += 20) for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, b = (k + 1) / 48 * TAU; fine.add([x + Math.cos(a) * (rr(y) + off), y, z + Math.sin(a) * (rr(y) + off)], [x + Math.cos(b) * (rr(y) + off), y, z + Math.sin(b) * (rr(y) + off)], 0.4); }
      };
      if (t === 0) { band(300, 460, 6); for (let k = 0; k < 14; k++) { const a = r() * TAU, y = 310 + r() * 140; lampW.add(x + Math.cos(a) * (rr(y) + 6), y, z + Math.sin(a) * (rr(y) + 6), 2, 1, 2); } }
      else {
        // The form rides the rim; a crane stands in the middle.
        band(top - 40, top + 20, 5); band(top - 40, top + 20, -5);
        for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; lampC.add(x + Math.cos(a) * rr(top), top + 22, z + Math.sin(a) * rr(top), 2.2, 1, 2.2); }
        craneAt(x, 6, z, 3.3, Math.round((top + 70) / 3.3), t === 1 ? 'saddle' : 'luffing');
      }
    });
    // A flue stands by them, banded with lamps.
    cyl(concrete, 24, 13, 640, -20, 320, 330);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; string([-20 + Math.cos(a) * 25, 0, 330 + Math.sin(a) * 25], [-20 + Math.cos(a) * 14, 640, 330 + Math.sin(a) * 14]); }
    for (const y of [210, 420, 630]) cyl(dark, 28 - y * 0.017, 28 - y * 0.017, 3, -20, y, 330);
    h = 700; rad = 640; note = `three cooling towers, ${HT} m · one in scaffold, one half cast, one begun · a 640 m flue`;
  } else if (kind === 'arch') {
    // Two half arches lean out to meet; the crown is still open.
    const S = 450, RISE = 720, ZR = 45, at = x => RISE * (1 - (x / S) ** 2);
    one(concrete, 1700, 1, 420, 0, 0.5, 0);
    for (const s of [-1, 1]) {
      const end = s < 0 ? 70 : 150, n = 13;
      mass.add(s * (S + 20), 22, 0, 140, 44, 190);
      const node = i => { const x = s * (S - (S - end) * i / n); return [x, at(x)]; };
      for (let i = 0; i < n; i++) {
        const [x0, y0] = node(i), [x1, y1] = node(i + 1);
        for (const z of [-ZR, ZR]) girder(frame, [x0, y0, z], [x1, y1, z], 13, 15, 3, 1.5);
        frame.add([x1, y1, -ZR + 13], [x1, y1, ZR - 13], 1.1); frame.add([x0, y0, -ZR + 13], [x1, y1, ZR - 13], 0.8);
        if (i % 3 === 2) lampR.add(x1, y1 + 19, 0, 2.8, 2.8, 2.8);
      }
      // A stay tower at each foot holds the half arch back.
      const tx = s * (S + 90), TH = 600;
      for (const z of [-ZR, ZR]) {
        mass.add(tx, TH / 2, z, 15, TH, 15);
        string([tx + s * 9, 0, z], [tx + s * 9, TH, z]);
        for (const i of [4, 7, 10, 13]) { const [x, y] = node(i); frame.add([tx, TH - 10 - (13 - i) * 22, z], [x, y + 15, z], 0.9); }
        for (const k of [0, 1, 2]) frame.add([tx, TH - 10 - k * 60, z], [s * (S + 400), 20, z], 1);
      }
      for (let y = 150; y < TH; y += 150) deck.add(tx, y, 0, 15, 5, ZR * 2);
      mass.add(s * (S + 400), 12, 0, 80, 24, 150);
      // The deck hangs from the built part, as far as it goes.
      const d0 = S - 30, d1 = end + 110;
      deck.add(s * (d0 + d1) / 2, 150, 0, d0 - d1, 5, ZR * 2 + 16);
      for (let x = d1; x < d0 - 20; x += 40) if (at(x) > 170) for (const z of [-ZR, ZR]) frame.add([s * x, 152, z], [s * x, at(x) - 15, z], 0.5);
      floods(8, s * (d0 + d1) / 2, 154, 0, d0 - d1, ZR * 2);
      const [tipX, tipY] = node(n);
      craneAt(tipX + s * 14, tipY + 17, 0, 2, 22, 'luffing');
      craneAt(tx, TH + 1, 0, 1.8, 22);
      lampR.add(tipX, tipY + 22, 0, 4, 4, 4);
    }
    h = RISE + 110; rad = 880; note = `an arch of ${S * 2} m span, ${RISE} m high · a 220 m gap at the crown`;
  } else if (kind === 'dam') {
    // A curved dam, cast in blocks of uneven height, under a cableway.
    const R = 700, N = 22, SPAN = 1.32, CREST = 400, T = 70;
    one(concrete, 1300, 1, 760, 0, 0.5, 0);
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5 - N / 2) / N * SPAN, x = Math.sin(a) * R, z = R - Math.cos(a) * R - 80, w = R * SPAN / N + 1;
      // The middle blocks lead; the others follow at their own pace.
      const top = Math.round(CREST - (Math.abs(i - 9) < 3 ? 0 : 40 + r() * 170));
      const put = (mat, bw, bh, bd, y, off) => { const m = one(mat, bw, bh, bd, x + Math.sin(a) * off, y, z - Math.cos(a) * off); m.rotation.y = -a; return m; };
      put(concrete, w, top, T, top / 2, 0);
      put(concrete, w, top * 0.5, T, top * 0.25, T * 0.8); put(concrete, w, top * 0.22, T, top * 0.11, T * 1.6);
      // Steel forms and a lit deck crown each block.
      put(steel, w - 2, 9, T + 4, top + 4.5, 0);
      floods(2, x, top + 11, z, 30, 40);
      if (i % 3 === 0) string([x - Math.sin(a) * (T / 2 + 3), 0, z + Math.cos(a) * (T / 2 + 3)], [x - Math.sin(a) * (T / 2 + 3), top, z + Math.cos(a) * (T / 2 + 3)]);
      if (Math.abs(i - 9) < 2) put(dark, w * 0.55, 46, T + 2, CREST - 60, 0);
      if (i % 5 === 2) craneAt(x, top + 10, z, 2, 24, i % 2 ? 'luffing' : 'saddle');
    }
    // Rock at each end; a cableway runs between two towers on it.
    for (const s of [-1, 1]) {
      const x = s * 560, z = 40;
      one(rock, 300, 430, 420, x + s * 40, 215, z).rotation.y = s * 0.3; one(rock, 240, 300, 300, x + s * 10, 150, z - 250).rotation.y = -s * 0.5;
      girder(frame, [x, 430, z], [x, 560, z], 9, 9, 6, 1.1);
      lampR.add(x, 566, z, 4, 4, 4);
    }
    for (const dz of [-6, 0, 6]) frame.add([-560, 556, 40 + dz], [560, 556, 40 + dz], 0.6);
    stl.add(80, 470, 40, 14, 12, 14); lampC.add(80, 462, 40, 5, 2, 5);
    for (const q of [-5, 5]) fine.add([80 + q, 476, 40], [80, 556, 40], 0.3);
    // The power house at the toe, and four penstocks down the face.
    one(curtainWall(keep, 18, 4, r, { lit: 0.25, busyFloors: 1 }), 260, 44, 70, 0, 22, -330);
    for (let k = 0; k < 4; k++) tubeTo(dark, [-90 + k * 60, 210, -150], [-90 + k * 60, 40, -300], 9);
    h = 600; rad = 720; note = `a dam ${Math.round(R * SPAN)} m round the crest, ${CREST} m high · cast in ${N} blocks`;
  } else if (kind === 'tripod') {
    // Three legs lean in to carry a pod; one leg has yet to arrive.
    const TOP = 860, FR = 430, FRAC = [[1, 1], [0.62, 1], [0.38, 0.74]];
    one(concrete, 1100, 1, 1100, 0, 0.5, 0);
    FRAC.forEach(([tube, lat], k) => {
      const a = k / 3 * TAU + 0.5, foot = [Math.cos(a) * FR, 10, Math.sin(a) * FR], head = [Math.cos(a) * 46, TOP, Math.sin(a) * 46];
      mass.add(foot[0], 10, foot[2], 120, 20, 120);
      const p = lerp(foot, head, tube), q = lerp(foot, head, lat);
      tubeTo(concrete, foot, p, 36, 36 - 16 * tube);
      if (lat > tube) girder(frame, p, q, 15, 15, Math.round((lat - tube) * 22), 1.5);
      string([foot[0], foot[1] + 40, foot[2]], [q[0], q[1] + 22, q[2]]);
      if (lat < 1) { deck.add(q[0], q[1] + 4, q[2], 50, 3, 50); craneAt(q[0], q[1] + 6, q[2], 2, 22, 'luffing'); floods(5, q[0], q[1] + 8, q[2], 44, 44); }
      if (tube < 1) { deck.add(p[0], p[1], p[2], 70, 3, 70); floods(4, p[0], p[1] + 4, p[2], 60, 60); }
    });
    // A falsework tower holds the pod until the last leg comes.
    girder(frame, [0, 10, 0], [0, TOP - 30, 0], 22, 22, 20, 1.5);
    string([24, 0, 24], [24, TOP - 30, 24]);
    // The pod: three ring decks, a ring of columns, half a wrap.
    for (let l = 0; l < 3; l++) { cyl(dark, 150 - l * 14, 150 - l * 14, 4, 0, TOP + l * 44, 0, 40); floods(10, 0, TOP + l * 44 + 4, 0, 200, 200); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; for (let l = 0; l < 2; l++) mass.add(Math.cos(a) * (128 - l * 14), TOP + l * 44 + 22, Math.sin(a) * (128 - l * 14), 9, 44, 9); }
    const half = new Mesh(keep(new CylinderGeometry(124, 138, 40, 40, 1, true, 0, Math.PI * 1.1)), keep(new MeshStandardMaterial({ color: 0x8d877b, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: 0.1, side: DoubleSide })));
    half.position.y = TOP + 22;
    group.add(half);
    loose++;
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 1.5; craneAt(Math.cos(a) * 90, TOP + 90, Math.sin(a) * 90, 2, 24, k === 1 ? 'luffing' : 'saddle'); }
    lampR.add(0, TOP + 100, 0, 4, 4, 4);
    h = TOP + 220; rad = 520; note = `three legs to a pod at ${TOP} m · two legs landed · a falsework tower under it`;
  } else if (kind === 'helix') {
    // Two ramps wind up a core; one is far ahead of the other.
    const HT = 1000, RC = 30, RH = 125, PITCH = 250, SEG = 16;
    one(concrete, 620, 1, 620, 0, 0.5, 0);
    mass.add(0, 8, 0, 300, 16, 300);
    cyl(concrete, RC, RC - 4, HT, 0, HT / 2, 0);
    for (let y = 100; y <= HT; y += 100) cyl(dark, RC + 9, RC + 9, 3, 0, y, 0);
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4; string([Math.cos(a) * (RC + 2), 0, Math.sin(a) * (RC + 2)], [Math.cos(a) * (RC - 2), HT, Math.sin(a) * (RC - 2)]); }
    [[0, 830, 0.55], [Math.PI, 470, 0.3]].forEach(([ph, top, shut]) => {
      const n = Math.round((top - 40) / PITCH * SEG), P = i => { const a = ph + i / SEG * TAU; return [Math.cos(a) * RH, 40 + i * PITCH / SEG, Math.sin(a) * RH]; };
      for (let i = 0; i < n; i++) {
        girder(frame, P(i), P(i + 1), 10, 8, 2, 1);
        // The low turns are closed in and lit.
        if (i < n * shut) tubeTo(wrapMat, P(i), P(i + 1), 12.5, 12.5, 10);
        // An arm and a strut reach from the core at each quarter turn.
        if (i % 4 === 0) { const p = P(i), k = RC / RH; frame.add([p[0] * k, p[1], p[2] * k], p, 1.5); frame.add([p[0] * k, p[1] - 50, p[2] * k], p, 1); lampR.add(p[0] * 1.1, p[1] + 10, p[2] * 1.1, 2.6, 2.6, 2.6); }
      }
      const tip = P(n);
      deck.add(tip[0], tip[1] + 9, tip[2], 40, 2, 40);
      floods(5, tip[0], tip[1] + 12, tip[2], 34, 34);
      craneAt(tip[0], tip[1] + 10, tip[2], 1.9, 22, 'luffing');
    });
    // A jump form and a crane crown the core.
    for (const s of [-1, 1]) { stl.add(s * (RC - 2), HT + 6, 0, 1, 14, RC * 2); stl.add(0, HT + 6, s * (RC - 2), RC * 2, 14, 1); }
    deck.add(0, HT - 2, 0, RC * 2 + 26, 1, RC * 2 + 26);
    craneAt(0, HT + 14, 0, 2, 20);
    lampR.add(0, HT + 20, 20, 4, 4, 4);
    h = HT + 130; rad = 230; note = `a ${HT} m core · two ramps round it, to 830 and 470 m`;
  } else if (kind === 'cube') {
    // A megaframe cube; city blocks slot into it, cell by cell.
    const G = 220, L = 165, top = (i, j) => (i < 3 ? 4 : j < 2 ? 3 : 2), X = i => (i - 1.5) * G;
    one(concrete, 900, 1, 900, 0, 0.5, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const t = top(i, j);
      mass.add(X(i), t * L / 2, X(j), 22, t * L, 22);
      for (const [ax, az] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) frame.add([X(i) + ax, t * L, X(j) + az], [X(i) + ax, t * L + 16, X(j) + az], 0.5);
      if ((i % 3 === 0) && (j % 3 === 0)) string([X(i) + Math.sign(X(i)) * 13, 0, X(j) + Math.sign(X(j)) * 13], [X(i) + Math.sign(X(i)) * 13, t * L, X(j) + Math.sign(X(j)) * 13]);
      // Beams run to the next column on each level both columns reach.
      for (let l = 1; l <= 4; l++) for (const [di, dj] of [[1, 0], [0, 1]]) {
        const i2 = i + di, j2 = j + dj;
        if (i2 > 3 || j2 > 3 || l > Math.min(t, top(i2, j2))) continue;
        const edge = (di ? j % 3 === 0 : i % 3 === 0);
        // The outer beams are lattice girders; the inner ones are plain.
        if (edge) girder(frame, [X(i), l * L - 12, X(j)], [X(i2), l * L - 12, X(j2)], 8, 12, 5, 1.3);
        else stl.add((X(i) + X(i2)) / 2, l * L - 12, (X(j) + X(j2)) / 2, di ? G : 9, 14, dj ? G : 9);
        if (edge && l < 3) { frame.add([X(i), (l - 1) * L, X(j)], [X(i2), l * L - 24, X(j2)], 2); frame.add([X(i2), (l - 1) * L, X(j2)], [X(i), l * L - 24, X(j)], 2); }
      }
    }
    // Nine cells are filled; the rest wait.
    const wall = curtainWall(keep, 14, 17, r, { lit: 0.07, busyFloors: 2 });
    for (const [i, j, l] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [2, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [0, 0, 2]]) {
      one(wall, G - 30, L - 30, G - 30, X(i) + G / 2, l * L + (L - 30) / 2, X(j) + G / 2);
      deck.add(X(i) + G / 2, (l + 1) * L - 28, X(j) + G / 2, G - 24, 3, G - 24);
      floods(4, X(i) + G / 2, (l + 1) * L - 24, X(j) + G / 2, G - 40, G - 40);
    }
    for (const [i, j] of [[0, 0], [2, 3], [0, 3], [2, 0], [3, 1], [3, 3], [1, 2]]) craneAt(X(i) + 16, top(i, j) * L + 2, X(j) + 16, 2, 24, (i + j) % 2 ? 'luffing' : 'saddle');
    h = 4 * L + 130; rad = 560; note = `a cube frame ${G * 3} m a side · 9 of 36 cells filled`;
  } else {
    // A field of guyed masts, each at its own height; two are still rising.
    const M = [[-260, -250, 1100], [20, -280, 760], [270, -230, 940], [-290, 10, 520, 1], [0, 0, 1240], [250, 30, 430], [-240, 270, 880], [30, 250, 300, 1], [280, 280, 640]];
    one(concrete, 1500, 1, 1500, 0, 0.5, 0);
    M.forEach(([x, z, H, rising], m) => {
      girder(frame, [x, 8, z], [x, H, z], 7, 7, Math.round(H / 44), 0.9);
      mass.add(x, 5, z, 26, 10, 26);
      string([x + 9, 0, z + 9], [x + 9, H, z + 9]);
      // Guys run from three levels to three anchors.
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU + m * 0.7, d = Math.min(240, H * 0.3), ax = x + Math.cos(a) * d, az = z + Math.sin(a) * d;
        mass.add(ax, 4, az, 14, 8, 14);
        for (let l = 1; l <= (rising ? 2 : 3); l++) fine.add([x, H * l / 3 - (rising && l === 2 ? H * 0.1 : 0), z], [ax, 8, az], 0.45);
      }
      if (rising) { deck.add(x, H + 1, z, 22, 1.5, 22); craneAt(x, H + 2, z, 1.3, 12, 'luffing'); floods(4, x, H + 4, z, 18, 18); }
      else { lampR.add(x, H + 4, z, 4, 4, 4); for (let y = H * 0.55; y < H - 20; y += 90) { cyl(dark, 11, 11, 4, x, y, z, 16); lampC.add(x + 12, y + 4, z, 2, 1, 2); } }
    });
    // A catwalk sets out between two masts and stops half way.
    girder(frame, [0, 400, 0], [-150, 400, 5], 4, 4, 8, 0.6);
    lampR.add(-150, 406, 5, 3, 3, 3);
    h = 1320; rad = 620; note = 'nine guyed masts · 300 to 1,240 m · two still rising';
  }

  group.add(mass.mesh(concrete), deck.mesh(dark), stl.mesh(steel), wrap.mesh(wrapMat), lampW.mesh(warm), lampC.mesh(cold), lampR.mesh(red), frame.mesh(steel), fine.mesh(steel));
  const parts = loose + mass.count + deck.count + stl.count + wrap.count + lampW.count + lampC.count + lampR.count + frame.count + fine.count + cranes.reduce((n, c) => n + c.parts, 0);
  // One value turns every crane, each by its own share.
  const top = { rotation: { set y(v) { cranes.forEach((c, i) => { c.top.rotation.y = v * (0.6 + 0.4 * ((i * 0.37) % 1)) + i; }); } } };
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top, steel: { color: paints }, parts, h, r: rad, note: `${note} · ${cranes.length} cranes` };
}
