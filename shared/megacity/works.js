// @ts-check
// Megacity: civil works for the far city, at full detail.
// The bench (lab.html) lists them under Works. Units are metres.
import { Mesh, CylinderGeometry } from 'three';
import { makeCrane } from './models.js';
import { makeKit, result, girder } from './parts.js';

/** Works variants. */
export const WORKS = {
  viaduct: { label: 'Viaduct piers', kind: 'viaduct' },
  launch: { label: 'Bridge deck launch', kind: 'launch' },
  station: { label: 'Elevated station', kind: 'station' },
  portal: { label: 'Tunnel portal', kind: 'portal' },
  batching: { label: 'Batching plant', kind: 'batching' },
  silo: { label: 'Tower silo', kind: 'silo' },
  substation: { label: 'Substation', kind: 'substation' },
  pylons: { label: 'Transmission pylons', kind: 'pylons' },
  watertower: { label: 'Water tower', kind: 'watertower' },
  chimney: { label: 'Chimney in scaffold', kind: 'chimney' },
  railyard: { label: 'Rail yard gantry', kind: 'railyard' },
  dock: { label: 'Dock crane row', kind: 'dock' },
  gasholder: { label: 'Gas holder frame', kind: 'gasholder' },
  ramp: { label: 'Overpass ramp', kind: 'ramp' },
  pump: { label: 'Pump station', kind: 'pump' },
};

const TAU = Math.PI * 2;

/**
 * A piece of civil works, part built or part taken down.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ kind?: string, paint?: number, seed?: number }} [o]
 */
export function makeWorks(keep, { kind = 'viaduct', paint = 0xc9c6bb, seed = 9173 } = {}) {
  const K = makeKit(keep, paint, seed + kind.length * 17);
  const { r, group, one, con, drk, stl, sheet, lampW, lampC, lampR, blk, wood, clad, pane, dirt, plant, tarp, tube, dtube, bars, scaf, ring, mast, starters, cyl, tubeTo, digger } = K;
  let H = 20, rad = 40, note = '', crane = null;
  const lot = (w, d, mat = K.earth, x = 0, z = 0) => one(mat, w, 0.3, d, x, 0.15, z);
  const pole = (x, z, h = 9, y = 0.3) => { tube.add([x, y, z], [x, y + h, z], 0.07); lampC.add(x, y + h + 0.15, z, 0.8, 0.3, 0.6); };
  // A wire that sags between two points.
  const sag = (st, a, b, drop, rad2, n = 8) => { for (let i = 0; i < n; i++) { const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; st.add(p(i / n), p((i + 1) / n), rad2); } };
  // Part of a cylinder wall, open at both ends.
  const arc = (mat, rr, h, x, y, z, from, len, seg = 24) => { const m = new Mesh(keep(new CylinderGeometry(rr, rr, h, seg, 1, true, from, len)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const fenceLine = (ax, az, bx, bz, h = 2.2) => drk.add((ax + bx) / 2, 0.3 + h / 2, (az + bz) / 2, Math.abs(bx - ax) + 0.1, h, Math.abs(bz - az) + 0.1);

  if (kind === 'viaduct') {
    // A viaduct in the making: piers lead, the deck follows span by span.
    const SP = 32, PH = 28, DONE = [1, 1, 1, 1, 0.6, 0.2], X = i => (i - 2.5) * SP;
    lot(SP * 6 + 20, 40);
    DONE.forEach((k, i) => {
      const x = X(i), h = PH * k;
      con.add(x, 0.8, 0, 9, 1.2, 12);
      con.add(x, h / 2 + 1, 0, 2.6, h, 6);
      if (k === 1) { con.add(x, PH + 1.8, 0, 3.4, 1.8, 11); return; }
      // An unfinished pier: bars, a steel form, a scaffold round it.
      for (let q = -2.7; q <= 2.7; q += 0.45) for (const s of [-1, 1]) bars.add([x + s * 1.1, h + 1, q], [x + s * 1.1, h + 4, q], 0.025);
      for (const s of [-1, 1]) { stl.add(x + s * 1.45, h - 0.6, 0, 0.12, 3.4, 6.6); stl.add(x, h - 0.6, s * 3.15, 3, 3.4, 0.12); }
      ring(3.2, 6.6, h + 1.5, { c: [x, 0], cover: 0.25, lamps: 0.3 });
      lampW.add(x + 2.6, h + 2.4, 0, 0.4, 0.25, 0.4);
    });
    // Two spans carry the deck; the third is on falsework.
    for (let i = 0; i < 2; i++) { con.add(X(i) + SP / 2, PH + 3.9, 0, SP - 0.1, 2.4, 6); con.add(X(i) + SP / 2, PH + 5.25, 0, SP - 0.1, 0.4, 11.5); for (const s of [-1, 1]) con.add(X(i) + SP / 2, PH + 5.9, s * 5.6, SP - 0.1, 0.9, 0.3); lampC.add(X(i) + SP / 2, PH + 2.6, 0, 0.5, 0.2, 0.5); }
    for (const z of [-2.6, 2.6]) girder(tube, [X(2) + 1.8, PH + 3.4, z], [X(3) - 1.8, PH + 3.4, z], 0.5, 1.1, 10, 0.07);
    wood.add(X(2) + SP * 0.4, PH + 4.7, 0, SP * 0.75, 0.12, 11.5);
    for (let z = -5; z <= 5; z += 0.6) bars.add([X(2) + 1, PH + 5, z], [X(2) + SP * 0.75, PH + 5, z], 0.02);
    con.add(X(0) - 9, PH / 2 + 2.6, 0, 18, PH + 5.2, 12); dirt.add(X(0) - 26, PH / 2, 0, 16, PH, 16);
    pole(X(1), 9); pole(X(4) + 6, -9);
    digger(X(5) - 6, 0.3, 8, 0.4, 0.9);
    H = PH + 8; rad = SP * 3.2; note = `a viaduct · six piers, ${PH} m · two spans decked, one on falsework`;
  } else if (kind === 'launch') {
    // A bridge deck pushed out from its yard, a steel nose in front.
    const PH = 22, P = [-30, 15, 60], Y = PH + 1.6;
    lot(200, 44);
    dirt.add(-88, PH / 2, 0, 46, PH, 20); con.add(-64, PH / 2 + 0.4, 0, 4, PH + 0.8, 14);
    P.forEach((x, i) => { con.add(x, 0.8, 0, 8, 1.2, 11); con.add(x, PH / 2 + 0.8, 0, 2.6, PH, 5.5); con.add(x, PH + 1, 0, 3.2, 0.9, 9); if (i === 2) starters(x, PH + 1.4, 0, 1.4, 0.6); });
    // The deck: a box girder, as far as the first pier and a little past.
    con.add(-52, Y + 1.5, 0, 104, 2.6, 5.6); con.add(-52, Y + 3, 0, 104, 0.4, 11);
    for (let x = -100; x < 0; x += 8) con.add(x, Y + 1.5, 0, 0.12, 2.7, 5.7);
    // The nose: two plate girders that taper to a point.
    for (const z of [-2.5, 2.5]) for (let i = 0; i < 9; i++) {
      const x0 = i * 4.2, x1 = x0 + 4.2, h = t => 2.6 * (1 - t * 0.8);
      tube.add([x0, Y + 3, z], [x1, Y + 3, z], 0.1); tube.add([x0, Y + 3 - h(i / 9), z], [x1, Y + 3 - h((i + 1) / 9), z], 0.1);
      tube.add([x0, Y + 3, z], [x0, Y + 3 - h(i / 9), z], 0.06); tube.add([x0, Y + 3 - h(i / 9), z], [x1, Y + 3, z], 0.05);
      if (z < 0) tube.add([x0, Y + 3, -2.5], [x1, Y + 3, 2.5], 0.05);
    }
    lampR.add(38, Y + 3.4, 0, 0.4, 0.4, 0.4);
    // A temporary pier halves the first span.
    for (const z of [-2.5, 2.5]) mast(-48, z, PH + 1.4, 0.9);
    for (let y = 5; y < PH; y += 5) tube.add([-48, y, -2.5], [-48, y, 2.5], 0.06);
    // The casting yard: a shed over the next segment, behind the abutment.
    for (let k = 0; k < 5; k++) { const x = -108 + k * 5.5; for (const s of [-1, 1]) tube.add([x, PH, s * 7.5], [x, PH + 9, s * 7.5], 0.12); tube.add([x, PH + 9, -7.5], [x, PH + 9, 7.5], 0.12); }
    sheet.add(-97, PH + 9.2, 0, 23, 0.08, 15.6);
    plant.add(-97, PH + 1.8, 3.2, 20, 3, 0.1); plant.add(-97, PH + 1.8, -3.2, 20, 3, 0.1);
    for (let x = -106; x < -88; x += 0.6) bars.add([x, PH + 0.5, -2.8], [x, PH + 3.4, -2.8], 0.02);
    for (let k = 0; k < 3; k++) lampW.add(-104 + k * 7, PH + 8.6, 0, 0.5, 0.25, 0.5);
    plant.add(-63, Y + 0.3, 0, 2.4, 0.9, 3);
    pole(-20, 10); pole(40, -10);
    H = PH + 12; rad = 105; note = 'a bridge deck on launch · a steel nose reaches for the next pier';
  } else if (kind === 'station') {
    // An elevated station: the deck is in, the canopy is half on.
    const L = 72, Y = 9, N = 10, bay = L / N;
    lot(L + 20, 40, K.dark);
    for (let x = -L / 2 + 6; x <= L / 2; x += 12) { for (const s of [-1, 1]) con.add(x, Y / 2, s * 5, 1.4, Y, 1.4); con.add(x, Y - 0.6, 0, 1.6, 1.2, 15); }
    con.add(0, Y + 0.5, 0, L, 1, 8);
    for (const s of [-1, 1]) {
      con.add(0, Y + 1.1, s * 6.6, L, 2.2, 5.2);
      for (const q of [0.9, 2.4]) dtube.add([-L / 2, Y + 1.2, s * q], [L / 2, Y + 1.2, s * q], 0.07);
      // Canopy ribs: a post and an arm at each bay; sheets on the first half.
      for (let i = 0; i <= N; i++) { const x = -L / 2 + i * bay; tube.add([x, Y + 2.2, s * 8.4], [x, Y + 6.4, s * 8.4], 0.14); tube.add([x, Y + 6.4, s * 8.4], [x, Y + 7.6, s * 3.2], 0.12); tube.add([x, Y + 4.6, s * 8.4], [x, Y + 7, s * 5.6], 0.06); }
      for (const q of [8.4, 5.8, 3.2]) tube.add([-L / 2, Y + 6.45 + (8.4 - q) * 0.23, s * q], [L / 2 - (s > 0 ? 0 : bay * 3), Y + 6.45 + (8.4 - q) * 0.23, s * q], 0.05);
      const done = s > 0 ? 6 : 3;
      one(K.cladMat, done * bay, 0.08, 5.5, -L / 2 + done * bay / 2, Y + 7.15, s * 5.8).rotation.x = -s * 0.225;
      for (let i = 0; i < done; i++) lampC.add(-L / 2 + (i + 0.5) * bay, Y + 6.5, s * 6.2, 1.6, 0.1, 0.2);
    }
    // The concourse below: half glazed and lit, half bare studs.
    pane.add(-L / 4, 2.6, 4.4, L / 2 - 2, 4.6, 0.08); pane.add(-L / 4, 2.6, -4.4, L / 2 - 2, 4.6, 0.08);
    lampW.add(-L / 4, 4.9, 0, L / 2 - 4, 0.1, 0.4);
    for (let x = 1; x < L / 2 - 2; x += 0.8) for (const s of [-1, 1]) tube.add([x, 0.3, s * 4.4], [x, Y - 1.2, s * 4.4], 0.035);
    // Two stairs climb to the platform; one is still in scaffold.
    for (const [x, sc] of [[-20, 0], [18, 1]]) { one(K.concrete, 13, 0.4, 3, x, Y / 2 + 0.6, 10.6).rotation.z = Math.atan2(Y + 1.6, 12); if (sc) scaf(x - 6.5, 13.6, x + 6.5, 13.6, 0, 1, Y + 3, { cover: 0.4 }); }
    con.add(L / 2 - 4, (Y + 9) / 2, -11, 3.4, Y + 9, 3.4); starters(L / 2 - 4, Y + 9, -11, 1.6, 1.2);
    pole(-L / 2 - 4, 14); pole(L / 2 + 4, -14);
    for (const s of [-1, 1]) fenceLine(-L / 2 - 8, s * 18, L / 2 + 8, s * 18);
    H = Y + 9; rad = 50; note = `an elevated station · ${L} m of platform · the canopy half on`;
  } else if (kind === 'portal') {
    // A twin tunnel portal, cut into a stepped slope.
    lot(110, 70, K.earth, 0, 22);
    for (let t = 0; t < 5; t++) one(K.earth, 96 - t * 9, 7, 46 - t * 7, 0, 3.5 + t * 7, -24 - t * 3.5);
    con.add(0, 7, -0.6, 40, 14, 1.6);
    // Anchor plates stud each cut face.
    for (let t = 1; t < 5; t++) for (let x = -(40 - t * 4.5); x <= 40 - t * 4.5; x += 4.5) for (const y of [2, 5]) stl.add(x, t * 7 + y, -24 - t * 3.5 + (46 - t * 7) / 2 + 0.1, 0.5, 0.5, 0.1);
    for (const [x, done] of [[-9.5, 1], [9.5, 0]]) {
      cyl(K.concrete, 5.6, 5.6, 2.4, x, 5.4, 0.4, 28, 'z');
      cyl(K.dark, 4.8, 4.8, 2.5, x, 5.4, 0.5, 28, 'z');
      // A canopy of steel arches stands out from the unfinished bore.
      if (!done) for (let k = 0; k < 5; k++) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI, z = 2 + k * 1.6; tube.add([x + Math.cos(a) * 5.8, 0.4 + Math.sin(a) * 10.4, z], [x + Math.cos(b) * 5.8, 0.4 + Math.sin(b) * 10.4, z], 0.1); }
      for (const q of [-0.7, 0.7]) dtube.add([x + q, 0.45, 0], [x + q, 0.45, 40], 0.06);
      for (let k = 0; k < 4; k++) lampW.add(x + 3.6, 6.4, 1.4 - k * 0.01, 0.4, 0.3, 0.3);
    }
    // A vent duct feeds the done bore; a conveyor carries spoil to a heap.
    tubeTo(K.plantMat, [-9.5, 9, 0.5], [-9.5, 9, 16], 0.8); cyl(K.plantMat, 1.3, 1.3, 2.4, -9.5, 9, 17, 16, 'z');
    for (const z of [5, 15]) for (const q of [-1.2, 1.2]) tube.add([-9.5 + q, 0.3, z], [-9.5, 8.2, z], 0.07);
    girder(tube, [9.5, 1.6, 4], [34, 11, 32], 0.7, 0.6, 12, 0.05);
    for (const t of [0.35, 0.7]) for (const q of [-0.8, 0.8]) tube.add([9.5 + 24.5 * t + q, 0.3, 4 + 28 * t], [9.5 + 24.5 * t, 1.6 + 9.4 * t - 0.6, 4 + 28 * t], 0.06);
    cyl(K.earth, 11, 0.4, 9, 37, 4.8, 35, 14);
    // Lining segments wait in stacks; a gantry lifts them.
    for (let s = 0; s < 4; s++) for (let k = 0; k < 5; k++) con.add(-34 + s * 4.4, 0.6 + k * 0.5, 22, 3.6, 0.4, 1.5);
    for (const x of [-38, -18]) for (const z of [18, 26]) stl.add(x, 4, z, 0.4, 7.4, 0.4);
    for (const z of [18, 26]) stl.add(-28, 7.9, z, 20.6, 0.6, 0.4);
    stl.add(-26, 8.3, 22, 1.4, 0.8, 8.4); dtube.add([-26, 7.8, 22], [-26, 4, 22], 0.03); con.add(-26, 3.8, 22, 3.6, 0.4, 1.5);
    for (const x of [-16, 0, 16]) lampC.add(x, 14.3, 0.2, 0.8, 0.3, 0.5);
    pole(-44, 40); pole(44, 12);
    H = 36; rad = 62; note = 'a twin tunnel portal · one bore lined, one under steel arches';
  } else if (kind === 'batching') {
    // A concrete batching plant, with a fourth silo still on the ground.
    lot(70, 50, K.blockMat);
    // Silos on legs; the last one is only legs and a cone.
    for (let i = 0; i < 4; i++) {
      const x = -6 + i * 4.6, z = -8;
      for (const [ax, az] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) tube.add([x + ax, 0.3, z + az], [x + ax, 8.4, z + az], 0.1);
      cyl(K.steel, 0.4, 2, 2.6, x, 7.1, z, 16);
      if (i < 3) { cyl(K.steel, 2, 2, 11, x, 13.9, z, 16); cyl(K.steel, 2, 0.6, 0.8, x, 19.8, z, 16); for (const q of [-0.2, 0.2]) dtube.add([x + q, 0.3, z + 2.05], [x + q, 19.6, z + 2.05], 0.03); lampR.add(x, 20.4, z, 0.3, 0.3, 0.3); }
      else for (let k = 0; k < 3; k++) cyl(K.steel, 2, 2, 3.4, 18 + k * 4.6, 2, -14, 16);
    }
    // The mixer tower: a steel frame, clad at the top; a truck stands under it.
    const tx = -14, tz = -4;
    for (const [ax, az] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) { tube.add([tx + ax, 0.3, tz + az], [tx + ax, 15, tz + az], 0.14); tube.add([tx + ax, 0.3, tz + az], [tx - ax, 6.4, tz + az], 0.06); }
    for (const y of [6.4, 10, 15]) tube.run([[tx - 3, y, tz - 3], [tx + 3, y, tz - 3], [tx + 3, y, tz + 3], [tx - 3, y, tz + 3], [tx - 3, y, tz - 3]], 0.08);
    clad.add(tx, 12.5, tz, 6.3, 5, 6.3); cyl(K.steel, 1.8, 0.5, 2.6, tx, 8.4, tz, 12);
    drk.add(tx, 1.2, tz + 1, 2.5, 0.5, 8); stl.add(tx, 2.5, tz + 4.2, 2.4, 2.2, 2); tubeTo(K.steel, [tx, 2.2, tz + 2.4], [tx, 3.9, tz - 2.6], 1.4, 0.8, 14);
    for (const q of [-2, 0, 2.6]) for (const s of [-1, 1]) cyl(K.dark, 0.55, 0.55, 0.4, tx + s * 1.2, 0.85, tz + 1 + q, 10, 'x');
    // Aggregate bins feed an inclined conveyor.
    for (let k = 0; k < 4; k++) { cyl(K.plantMat, 0.5, 2.2, 3, -34, 4.6, 4 + k * 4.6, 4).rotation.y = Math.PI / 4; for (const q of [-1.5, 1.5]) for (const p of [-1.5, 1.5]) tube.add([-34 + q, 0.3, 4 + k * 4.6 + p], [-34 + q, 5.6, 4 + k * 4.6 + p], 0.08); }
    girder(tube, [-34, 2.6, 10], [tx - 1, 15.6, tz], 0.6, 0.5, 12, 0.05);
    for (const t of [0.4, 0.75]) for (const q of [-0.9, 0.9]) tube.add([-34 + 19 * t + q, 0.3, 10 - 14 * t], [-34 + 19 * t, 2.2 + 13 * t, 10 - 14 * t], 0.06);
    // Stockpiles between concrete walls; a loader works them.
    for (let k = 0; k < 3; k++) { cyl(k === 1 ? K.earth : K.blockMat, 6, 0.3, 5 + k, 8 + k * 14, 2.9 + k / 2, 12, 12); con.add(1 + k * 14, 1.8, 12, 0.4, 3, 14); }
    con.add(22, 1.8, 19, 42, 3, 0.4);
    digger(10, 0.3, 2, -1.2, 0.9);
    lampC.add(tx, 15.4, tz + 3.4, 0.8, 0.3, 0.5); pole(26, -18); pole(-30, 20);
    H = 22; rad = 44; note = 'a batching plant · three silos up, a fourth in rings on the ground';
  } else if (kind === 'silo') {
    // Four silos by slip-form: two done, one rising, one just begun.
    const R = 7, HT = [58, 58, 41, 6];
    lot(96, 44);
    con.add(0, 1, 0, 70, 1.6, 20);
    HT.forEach((h, i) => {
      const x = -24 + i * 15.5;
      cyl(K.concrete, R, R, h, x, h / 2 + 1.8, 0, 28);
      if (i < 2) return;
      // The form deck rides the wall top, behind a lit skirt.
      const y = h + 1.8;
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; bars.add([x + Math.cos(a) * (R - 0.15), y, Math.sin(a) * (R - 0.15)], [x + Math.cos(a) * (R - 0.15), y + (i === 3 ? 2.4 : 4.6), Math.sin(a) * (R - 0.15)], 0.03); }
      if (i === 3) return;
      cyl(K.dark, R + 2.6, R + 2.6, 0.15, x, y + 0.6, 0, 28);
      arc(K.sheetMat, R + 2.6, 3.8, x, y - 1.3, 0, 0, TAU, 28);
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; tube.add([x + Math.cos(a) * R, y + 0.6, Math.sin(a) * R], [x + Math.cos(a) * R, y + 3, Math.sin(a) * R], 0.07); tube.add([x + Math.cos(a) * R, y + 3, Math.sin(a) * R], [x, y + 3.6, 0], 0.05); lampC.add(x + Math.cos(a) * (R + 2.2), y + 2.4, Math.sin(a) * (R + 2.2), 0.5, 0.25, 0.5); }
      lampR.add(x, y + 4.2, 0, 0.5, 0.5, 0.5);
    });
    // A head house frame spans the two done silos; half is clad.
    const hy = 59.8;
    for (let k = 0; k <= 6; k++) { const x = -31 + k * 5; for (const s of [-1, 1]) tube.add([x, hy, s * 3.5], [x, hy + 8, s * 3.5], 0.12); tube.add([x, hy + 8, -3.5], [x, hy + 8, 3.5], 0.1); }
    for (const s of [-1, 1]) for (const y of [hy, hy + 4, hy + 8]) tube.add([-31, y, s * 3.5], [-1, y, s * 3.5], 0.08);
    clad.add(-23.5, hy + 4, 0, 15, 8, 7.2); lampW.add(-23.5, hy + 5, 3.62, 2, 1, 0.05);
    // An elevator leg and a gallery feed it.
    mast(-37, 0, 72, 1.3);
    girder(tube, [-37, 70, 0], [-31, hy + 6, 0], 0.9, 0.9, 3, 0.06);
    lampR.add(-37, 72.6, 0, 0.5, 0.5, 0.5);
    scaf(8.5, -R - 1.6, 5.5, -R - 1.6, 0, -1, 41, { o: 1.5, cover: 0, lamps: 0.2 });
    pole(-44, 14); pole(36, -14);
    H = 74; rad = 52; note = 'four silos by slip-form · 58, 58, 41 and 6 m · a head house going on';
  } else if (kind === 'substation') {
    // A substation: one bay is live, one is half built, one is bare pads.
    lot(76, 54, K.blockMat);
    // Gantries: lattice posts with a beam across; the far row has posts only.
    const GX = [-24, -8, 8, 24];
    for (const [z, beams] of [[-14, 3], [2, 1]]) GX.forEach((x, i) => {
      mast(x, z, 14, 0.5);
      lampR.add(x, 14.4, z, 0.3, 0.3, 0.3);
      if (i < beams) { girder(tube, [x, 13, z], [GX[i + 1], 13, z], 0.5, 0.5, 8, 0.04); for (const q of [4, 8, 12]) { dtube.add([x + q, 12.5, z], [x + q, 10.4, z], 0.07); if (z < 0 && i < 1) tube.add([x + q, 10.4, z], [x + q, 10.4, 2], 0.05); } }
    });
    girder(tube, [-6, 0.9, 12], [10, 0.9, 12], 0.5, 0.5, 8, 0.04);
    // Transformers stand between fire walls; the third has only its pad.
    for (let k = 0; k < 3; k++) {
      const x = -22 + k * 14, z = -4;
      con.add(x, 0.5, z, 8, 0.5, 6);
      if (k < 2) con.add(x + 7, 3.4, z, 0.4, 6.2, 8);
      if (k === 2) { starters(x - 2, 0.75, z, 1, 0.3); starters(x + 2, 0.75, z, 1, 0.3); continue; }
      drk.add(x, 2.6, z, 5, 3.6, 3);
      for (let q = -2; q <= 2; q += 0.5) for (const s of [-1, 1]) stl.add(x + q, 2.5, z + s * 2, 0.1, 2.6, 1);
      for (const q of [-1.5, 0, 1.5]) { tubeTo(K.blockMat, [x + q, 4.4, z], [x + q * 1.3, 6.8, z - 0.6], 0.22, 0.12, 8); if (k === 0) dtube.add([x + q * 1.3, 6.8, z - 0.6], [x + q * 1.3 + 2, 10.4, -8], 0.03); }
      cyl(K.steel, 0.55, 0.55, 3.6, x, 5.2, z + 1.2, 12, 'x');
    }
    // The next transformer arrives on a long trailer, in its wrap.
    drk.add(8, 1.1, 20, 22, 0.5, 3); stl.add(21, 1.9, 20, 3, 2.4, 2.6);
    for (let q = -9; q <= 9; q += 1.6) for (const s of [-1, 1]) cyl(K.dark, 0.5, 0.5, 0.5, 6 + q, 0.8, 20 + s * 1.3, 10, 'z');
    sheet.add(6, 3.3, 20, 5.2, 3.8, 3.1);
    // Breakers in a row; a control house in scaffold.
    for (let k = 0; k < 9; k++) { const x = -26 + k * 3.2; con.add(x, 0.6, 8, 0.8, 0.6, 0.8); cyl(K.blockMat, 0.2, 0.16, 3, x, 2.4, 8, 8); if (k < 5) stl.add(x, 4.1, 8, 0.7, 0.4, 0.4); }
    blk.add(27, 2.4, -16, 9, 4.2, 6); con.add(27, 4.65, -16, 9.6, 0.3, 6.6); lampW.add(24, 1.6, -12.95, 1, 2, 0.06);
    scaf(22, -11.5, 32, -11.5, 0, 1, 5, { cover: 0.3 });
    for (const s of [-1, 1]) { fenceLine(-36, s * 25, 36, s * 25); fenceLine(s * 36, -25, s * 36, 25); }
    for (const [x, z] of [[-33, -22], [33, 22], [-33, 22], [33, -22]]) pole(x, z, 10);
    H = 16; rad = 46; note = 'a substation · one bay live, one half built, one bare · a transformer arrives';
  } else if (kind === 'pylons') {
    // A new power line: one tower strung, one half up, one only feet.
    const TH = 57, hwAt = y => (y < 40 ? 6 - 4.8 * y / 40 : 1.2), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], ARMS = [[41, 9], [48, 7.5], [55, 6]];
    lot(250, 60);
    // A length of tower between two heights; xf places it.
    const pylon = (xf, y0, y1) => {
      const L = [];
      for (let y = y0; y < y1 - 0.1; y += 5) L.push(y);
      L.push(y1);
      for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < 4; j++) {
        const a = L[i], b = L[i + 1], wa = hwAt(a), wb = hwAt(b), p = C[j], q = C[(j + 1) % 4];
        tube.add(xf([p[0] * wa, a, p[1] * wa]), xf([p[0] * wb, b, p[1] * wb]), 0.09); tube.add(xf([p[0] * wb, b, p[1] * wb]), xf([q[0] * wb, b, q[1] * wb]), 0.05);
        tube.add(xf([p[0] * wa, a, p[1] * wa]), xf([q[0] * wb, b, q[1] * wb]), 0.045); tube.add(xf([q[0] * wa, a, q[1] * wa]), xf([p[0] * wb, b, p[1] * wb]), 0.045);
      }
      for (const [y, w] of ARMS) if (y >= y0 && y <= y1) for (const s of [-1, 1]) for (const q of [-1.2, 1.2]) { tube.add(xf([q, y, s * 1.2]), xf([0, y + 0.4, s * w]), 0.06); tube.add(xf([q, y + 2.2, s * 1.2]), xf([0, y + 0.4, s * w]), 0.05); }
    };
    const at = x => p => [x + p[0], p[1] + 0.3, p[2]];
    for (const x of [-90, 0, 90]) for (const [cx, cz] of C) con.add(x + cx * 6, 0.6, cz * 6, 2.2, 1, 2.2);
    pylon(at(-90), 0, TH);
    lampR.add(-90, TH + 0.8, 0, 0.5, 0.5, 0.5);
    // The strung tower carries six conductors off to the next span.
    for (const [y, w] of ARMS) for (const s of [-1, 1]) { dtube.add([-90, y + 0.7, s * w], [-90, y - 2.4, s * w], 0.08); sag(dtube, [-90, y - 2.4, s * w], [-125, y - 9, s * w], 2, 0.035, 5); sag(dtube, [-90, y - 2.4, s * w], [0, 35 + (y - 41) * 0.2, s * 2], 5, 0.02, 10); }
    // The middle tower stands to 35 m; its top lies ready on the ground.
    pylon(at(0), 0, 35);
    pylon(p => [14 + (p[1] - 35), 1.6 + p[0] + 1.4, 16 + p[2]], 35, TH);
    tube.add([1.2, 35.3, 1.2], [3, 49, 2], 0.12); dtube.add([3, 49, 2], [10, 5, 14], 0.03); dtube.add([3, 49, 2], [-12, 0.6, -10], 0.03);
    lampC.add(0, 36, 0, 0.6, 0.3, 0.6);
    // The third is four stubs, and its steel in bundles.
    for (const [cx, cz] of C) tube.add([90 + cx * 6, 0.3, cz * 6], [90 + cx * 5.3, 6, cz * 5.3], 0.09);
    for (let k = 0; k < 6; k++) stl.add(78 + (k % 3) * 1.4, 0.7 + Math.floor(k / 3) * 0.5, 14, 1.1, 0.4, 9);
    digger(100, 0.3, -12, 2.2, 0.9);
    plant.add(-20, 1.5, -14, 5, 2.2, 2.4); cyl(K.dark, 1.2, 1.2, 2, -16, 2.8, -14, 14, 'z');
    H = TH + 4; rad = 130; note = `three pylons, ${TH} m · one strung, one to 35 m, one only feet`;
  } else if (kind === 'watertower') {
    // A water tower: the stem and bowl are cast, the tank is half plated.
    const SH = 34, R = 11, TY = SH + 9;
    lot(60, 60);
    con.add(0, 0.9, 0, 16, 1.2, 16);
    cyl(K.concrete, 3.6, 3, SH, 0, SH / 2 + 1.5, 0, 24);
    cyl(K.concrete, 3.2, R, 9, 0, SH + 6, 0, 32);
    // Ribs stand all round; plates cover a little over half.
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R; tube.add([x, TY + 1.5, z], [x, TY + 9.5, z], 0.1); tube.add([x, TY + 9.5, z], [0, TY + 13, 0], 0.07); }
    for (const y of [1.5, 5.5, 9.5]) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU; tube.add([Math.cos(a) * R, TY + y, Math.sin(a) * R], [Math.cos(b) * R, TY + y, Math.sin(b) * R], 0.07); }
    arc(K.steel, R + 0.1, 8, 0, TY + 5.5, 0, 0.4, TAU * 0.58, 32);
    lampR.add(0, TY + 13.5, 0, 0.5, 0.5, 0.5);
    // Scaffold hangs round the tank; a stair mast climbs the stem.
    ring(R * 2, R * 2, TY + 11, { y0: TY - 2, cover: 0.3, lamps: 0.4 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube.add([sx * (R + 1.3), TY - 2, sz * (R + 1.3)], [sx * 5, SH + 3.5, sz * 5], 0.1);
    mast(5.2, 0, TY - 2, 0.8);
    for (let y = 8; y < SH; y += 8) tube.add([4.4, y, 0], [3.4, y, 0], 0.06);
    stl.add(5.2, 14, 1.9, 1.5, 2.4, 1.5); lampW.add(5.2, 14.3, 2.67, 0.9, 0.5, 0.05);
    // A pump house and pipes at the foot.
    blk.add(-14, 2, 8, 7, 3.4, 5); con.add(-14, 3.85, 8, 7.6, 0.3, 5.6);
    for (let k = 0; k < 4; k++) cyl(K.dark, 0.5, 0.5, 9, 12 + (k % 2) * 1.1, 0.8 + Math.floor(k / 2) * 1, -10, 12, 'z');
    tubeTo(K.dark, [-10.5, 1.2, 8], [-2, 1.2, 2], 0.5);
    pole(-20, -16); pole(20, 18);
    H = TY + 14; rad = 34; note = `a water tower · stem ${SH} m · the tank a little over half plated`;
  } else if (kind === 'chimney') {
    // An old chimney comes down from the top, inside a scaffold.
    const HT = 124, R0 = 5.6, R1 = 3.3, rr = y => R0 + (R1 - R0) * y / 130;
    lot(60, 60);
    con.add(0, 1.4, 0, 16, 2.2, 16);
    cyl(K.concrete, R0, rr(HT), HT, 0, HT / 2 + 2.5, 0, 28);
    // The top six metres are half gone.
    arc(K.concrete, rr(HT + 3), 6, 0, HT + 5.5, 0, 0.6, Math.PI * 1.05, 20);
    for (let k = 0; k < 9; k++) { const a = 0.6 + Math.PI * 1.05 + k * 0.3; bars.add([Math.cos(a) * rr(HT), HT + 2.5, -Math.sin(a) * rr(HT)], [Math.cos(a) * rr(HT) * 1.05, HT + 3.5 + r() * 2, -Math.sin(a) * rr(HT) * 1.05], 0.04); }
    for (let y = 26; y < 100; y += 26) { cyl(K.dark, rr(y) + 1.3, rr(y) + 1.3, 0.2, 0, y, 0, 24); for (let k = 0; k < 3; k++) lampR.add(Math.cos(k * 2.1) * (rr(y) + 1.4), y + 0.6, Math.sin(k * 2.1) * (rr(y) + 1.4), 0.5, 0.5, 0.5); }
    // The scaffold cage: sixteen standards, a ring every 4 m, half sheeted.
    const y0 = 92, y1 = HT + 12;
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, b = (k + 1) / 16 * TAU, R = rr(y0) + 2;
      tube.add([Math.cos(a) * R, y0, Math.sin(a) * R], [Math.cos(a) * R, y1, Math.sin(a) * R], 0.06);
      tube.add([Math.cos(a) * R, y0, Math.sin(a) * R], [Math.cos(a) * rr(y0 - 7), y0 - 7, Math.sin(a) * rr(y0 - 7)], 0.05);
      for (let y = y0; y <= y1; y += 4) { tube.add([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(b) * R, y, Math.sin(b) * R], 0.04); if (k % 2 === 0 && y < y1) tube.add([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(b) * R, y + 4, Math.sin(b) * R], 0.03); }
    }
    for (let y = y0; y <= y1; y += 8) cyl(K.dark, rr(y0) + 2, rr(y0) + 2, 0.1, 0, y, 0, 16);
    arc(K.sheetMat, rr(y0) + 2.1, 20, 0, HT - 2, 0, 2, TAU * 0.55, 16);
    for (let k = 0; k < 4; k++) lampC.add(Math.cos(k * 1.6 + 0.4) * (rr(y0) + 1.6), y1 - 1, Math.sin(k * 1.6 + 0.4) * (rr(y0) + 1.6), 0.6, 0.3, 0.6);
    // A hoist mast climbs one side; rubble comes out at the foot.
    mast(R0 + 2.2, 0, y0 + 4, 0.6);
    for (let y = 13; y < y0; y += 13) tube.add([R0 + 1.6, y, 0], [rr(y), y, 0], 0.05);
    stl.add(R0 + 2.2, 40, 1.6, 1.4, 2.4, 1.4);
    drk.add(-R0 - 1, 2.6, 0, 3, 3, 3.4);
    for (let k = 0; k < 8; k++) { const m = one(K.concrete, 1 + r() * 2.5, 0.5 + r(), 1 + r() * 2, -R0 - 6 - r() * 6, 0.8 + r(), (r() - 0.5) * 9); m.rotation.set(r(), r() * 3, r()); }
    digger(-18, 0.3, 10, -0.6, 0.9);
    pole(20, 18); pole(-22, -18);
    H = y1 + 2; rad = 34; note = `a ${HT} m chimney · coming down from the top, in a scaffold cage`;
  } else if (kind === 'railyard') {
    // A rail yard relaid: new track panels, half the overhead line.
    const L = 96, TZ = [-10, -5, 0, 5, 10];
    lot(L + 16, 40, K.blockMat);
    TZ.forEach((z, i) => {
      // The last track is ballast only; its panels are still to come.
      if (i === 4) { for (let x = -L / 2; x < -10; x += 3) wood.add(x, 0.5, z, 0.25, 0.2, 2.6); for (const q of [-0.72, 0.72]) dtube.add([-L / 2, 0.7, z + q], [-10, 0.7, z + q], 0.07); return; }
      for (let x = -L / 2; x < L / 2; x += 3) wood.add(x, 0.5, z, 0.25, 0.2, 2.6);
      for (const q of [-0.72, 0.72]) dtube.add([-L / 2, 0.7, z + q], [L / 2, 0.7, z + q], 0.07);
    });
    // Portals for the overhead line: two whole, one without its beam, one post.
    [-36, -12, 12, 36].forEach((x, i) => {
      for (const s of [-1, 1]) { if (i === 3 && s > 0) { con.add(x, 0.7, s * 14, 1.4, 0.8, 1.4); continue; } stl.add(x, 4.6, s * 14, 0.35, 8.6, 0.35); }
      if (i < 2) { girder(tube, [x, 8.6, -14], [x, 8.6, 14], 0.4, 0.4, 10, 0.035); for (const z of TZ.slice(0, 4)) { dtube.add([x, 8.2, z], [x, 6.6, z], 0.03); tube.add([x, 6.6, z], [x + 1.2, 6.2, z], 0.03); } }
      else if (i === 2) girder(tube, [x + 3, 0.9, -12], [x + 3, 0.9, 16], 0.4, 0.4, 10, 0.035);
    });
    for (const z of TZ.slice(0, 4)) { sag(dtube, [-36, 6.9, z], [-12, 6.9, z], 0.35, 0.015); dtube.add([-36, 6.2, z], [-12, 6.2, z], 0.015); }
    // A rail gantry sets a track panel down on the bare ballast.
    const gx = 2;
    for (const s of [-1, 1]) for (const q of [-4, 4]) stl.add(gx + q, 3.4, 10 + s * 3.4, 0.3, 6.2, 0.3);
    for (const q of [-4, 4]) stl.add(gx + q, 6.6, 10, 0.4, 0.5, 7.4);
    for (const s of [-1, 1]) stl.add(gx, 6.9, 10 + s * 1.2, 9, 0.5, 0.3);
    for (const q of [-3, 3]) dtube.add([gx + q, 6.6, 10], [gx + q, 2.6, 10], 0.03);
    for (const q of [-0.72, 0.72]) dtube.add([gx - 8, 2.4, 10 + q], [gx + 8, 2.4, 10 + q], 0.07);
    for (let x = gx - 8; x <= gx + 8; x += 2) wood.add(x, 2.25, 10, 0.25, 0.2, 2.6);
    lampC.add(gx, 6.4, 10, 0.6, 0.25, 0.5);
    // Flat wagons bring more panels; a signal stands dark.
    for (let k = 0; k < 3; k++) { const x = 20 + k * 15; drk.add(x, 1.5, 5, 14, 0.4, 2.8); for (const q of [-4.5, 4.5]) drk.add(x + q, 0.95, 5, 2.4, 0.5, 2); for (let l = 0; l < 3 - k; l++) { for (const q of [-0.72, 0.72]) dtube.add([x - 6.5, 1.95 + l * 0.4, 5 + q], [x + 6.5, 1.95 + l * 0.4, 5 + q], 0.07); wood.add(x, 1.8 + l * 0.4, 5, 13, 0.1, 2.6); } }
    plant.add(-30, 2, 10, 9, 2.4, 2.8); drk.add(-30, 0.9, 10, 8, 0.5, 2);
    for (const x of [-44, 46]) { tube.add([x, 0.3, -13], [x, 6, -13], 0.08); drk.add(x, 6.4, -13, 0.5, 1.4, 0.4); lampR.add(x, 6.7, -12.75, 0.25, 0.25, 0.1); }
    cyl(K.blockMat, 5, 0.3, 3.4, 40, 2, 14, 12);
    pole(-46, 16, 11); pole(0, -17, 11); pole(46, 17, 11);
    H = 12; rad = 60; note = 'a rail yard relaid · four tracks down, one bare · half the overhead line';
  } else if (kind === 'dock') {
    // Three quay cranes, at three stages of going up.
    lot(150, 30, K.blockMat, 0, -22);
    con.add(0, 1.7, 0, 140, 3, 34);
    pane.add(0, 0.5, 34, 150, 0.1, 34);
    for (const z of [-9, 9]) dtube.add([-68, 3.3, z], [68, 3.3, z], 0.09);
    const Y = 3.2, LH = 34;
    // A quay crane; stage 1 is legs, 2 adds the frame, 3 adds the boom.
    const quay = (x, stage) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { stl.add(x + sx * 10, Y + LH / 2, sz * 9, 1.1, LH, 1.1); drk.add(x + sx * 10, Y + 0.6, sz * 9, 3, 1.2, 1.4); }
      for (const sz of [-1, 1]) { stl.add(x, Y + 3, sz * 9, 20, 1.2, 0.9); stl.add(x, Y + LH, sz * 9, 21, 1.4, 1); tube.add([x - 10, Y + 3, sz * 9], [x + 10, Y + 15, sz * 9], 0.16); }
      for (const sx of [-1, 1]) { stl.add(x + sx * 10, Y + 15, 0, 0.9, 1.2, 18); stl.add(x + sx * 10, Y + LH, 0, 1, 1.4, 19); }
      lampR.add(x, Y + LH + 1.2, 9, 0.5, 0.5, 0.5);
      if (stage < 2) return;
      // The A-frame, the machinery house, the back reach.
      const ay = Y + LH + 24;
      for (const sx of [-1, 1]) { tube.add([x + sx * 10, Y + LH, 9], [x + sx * 2, ay, 5], 0.3); tube.add([x + sx * 10, Y + LH, -9], [x + sx * 2, ay, 5], 0.25); }
      tube.add([x - 2, ay, 5], [x + 2, ay, 5], 0.25); lampR.add(x, ay + 0.8, 5, 0.5, 0.5, 0.5);
      clad.add(x, Y + LH + 4.2, -13, 9, 6, 9);
      girder(tube, [x, Y + LH + 2.4, -22], [x, Y + LH + 2.4, 9], 3, 1.6, 8, 0.12);
      for (const q of [-2, 2]) tube.add([x + q, ay, 5], [x + q, Y + LH + 4, -21], 0.12);
      if (stage < 3) return;
      // The boom reaches over the water; stays hold it; a spreader hangs.
      girder(tube, [x, Y + LH + 2.4, 9], [x, Y + LH + 2.4, 54], 3, 1.6, 11, 0.12);
      for (const q of [-2, 2]) for (const z of [30, 52]) tube.add([x + q, ay, 5], [x + q, Y + LH + 4, z], 0.1);
      stl.add(x, Y + LH + 0.4, 26, 5, 1.4, 4); stl.add(x, Y + 16, 26, 12.4, 0.5, 2.6);
      for (const q of [-5, 5]) for (const p of [-1, 1]) dtube.add([x + q * 0.4, Y + LH - 0.3, 26 + p], [x + q, Y + 16.2, 26 + p], 0.03);
      for (const z of [14, 30, 46]) lampC.add(x, Y + LH + 0.5, z, 1, 0.3, 0.7);
      lampR.add(x, Y + LH + 4.4, 54, 0.5, 0.5, 0.5);
    };
    quay(-42, 3); quay(0, 2); quay(42, 1);
    // The second crane's boom waits on the quay; the third's frame lies in parts.
    girder(tube, [-12, Y + 2, -14.5], [26, Y + 2, -14.5], 3, 1.6, 10, 0.12);
    for (let k = 0; k < 4; k++) tubeTo(K.steel, [34, Y + 0.6 + (k > 1 ? 0.8 : 0), -13 + (k % 2) * 1], [58, Y + 0.6 + (k > 1 ? 0.8 : 0), -13 + (k % 2) * 1], 0.3);
    // Boxes stand in short stacks behind the rails.
    const BOX = [stl, plant, tarp, clad, drk];
    for (let k = 0; k < 14; k++) { const col = Math.floor(k / 3); for (let l = 0; l <= k % 3; l++) BOX[(k + l) % 5].add(-64 + col * 13 + (k % 3 === 2 ? 0.2 : 0), 1.6 + l * 2.6, -22 - (k % 2) * 3, 12, 2.5, 2.4); }
    for (const x of [-60, -20, 22, 62]) pole(x, -16, 14, 3.2);
    H = Y + LH + 28; rad = 86; note = 'three quay cranes · one whole, one without its boom, one only legs';
  } else if (kind === 'gasholder') {
    // An old gas holder frame, part taken down; new flats rise inside it.
    const R = 28, N = 16, TIER = 15, UP = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 1, 1, 0];
    lot(86, 86);
    cyl(K.concrete, R - 1.5, R - 1.5, 1.6, 0, 1.1, 0, 40);
    const P = i => [Math.cos(i / N * TAU) * R, Math.sin(i / N * TAU) * R];
    for (let i = 0; i < N; i++) {
      const [x, z] = P(i), [x2, z2] = P((i + 1) % N), h = UP[i] * TIER, both = Math.min(UP[i], UP[(i + 1) % N]);
      con.add(x, 0.9, z, 2.4, 1.2, 2.4);
      if (h) { mast(x, z, h + 1.5, 0.7, 1.5); tube.add([x, h + 1.5, z], [x, h + 3.5, z], 0.12); }
      // A ring girder and a cross of rods in each bay, on each tier.
      for (let t = 1; t <= both; t++) {
        const y = t * TIER + 1.5;
        for (const dy of [0, -1.4]) tube.add([x, y + dy, z], [x2, y + dy, z2], 0.09);
        for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1) / 4; tube.add([x + (x2 - x) * a, y - (k % 2 ? 1.4 : 0), z + (z2 - z) * a], [x + (x2 - x) * b, y - (k % 2 ? 0 : 1.4), z + (z2 - z) * b], 0.04); }
        dtube.add([x, y - TIER + 0.6, z], [x2, y - 1.6, z2], 0.03); dtube.add([x2, y - TIER + 0.6, z2], [x, y - 1.6, z], 0.03);
      }
    }
    // The cut steel lies in a stack outside the ring.
    for (let k = 0; k < 6; k++) one(K.steel, 14, 0.9, 0.9, 36 + (k % 2) * 1.4, 0.9 + Math.floor(k / 2) * 1, -6 + (k % 3)).rotation.y = 1.5 + k * 0.04;
    // Inside: a core, three floors of frame, starters for the next.
    con.add(-4, 13, 0, 7, 22, 7);
    for (let f = 1; f <= 3; f++) { con.add(0, 2 + f * 3.4, 0, 30, 0.3, 24); lampW.add(6 + f * 2, 1.2 + f * 3.4, 10, 0.45, 0.2, 0.45); lampC.add(-8, 1.2 + f * 3.4, -10, 0.45, 0.2, 0.45); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -14 + i * 7, z = -11 + j * 7.3; con.add(x, 7.2, z, 0.6, 10.2, 0.6); starters(x, 12.35, z, 1.6, 0.2); }
    crane = makeCrane(keep, { mast: 44, jib: 32, paint });
    crane.group.position.set(16, 1.9, -14);
    group.add(crane.group);
    pole(-38, 30); pole(38, -30);
    H = 62; rad = 46; note = `a gas holder frame, ${R * 2} m across · part taken down · flats rise inside`;
  } else if (kind === 'ramp') {
    // An overpass ramp that climbs a curve and stops in the air.
    const R = 62, N = 14, TOP = 15, A = 1.75, W = 9, DECK = 8;
    lot(150, 110, K.earth, 30, -30);
    const P = i => { const a = i / N * A; return [Math.sin(a) * R, 1 + TOP * Math.min(1, i / 11), -R + Math.cos(a) * R, a]; };
    for (let i = 0; i < N; i++) {
      const p = P(i), q = P(i + 1), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, mz = (p[2] + q[2]) / 2, len = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = -Math.atan2(q[2] - p[2], q[0] - p[0]), tilt = Math.atan2(q[1] - p[1], len);
      const seg = (mat, w, h, d, dy, off = 0) => { const m = one(mat, w, h, d, mx - Math.sin(-yaw) * off, my + dy, mz + Math.cos(-yaw) * off); m.rotation.set(0, yaw, tilt); return m; };
      // A pier under each joint: whole, or half up with bars, or a footing.
      const ph = q[1] - 1.2, k = i < DECK + 2 ? 1 : i < DECK + 4 ? 0.55 : 0.08;
      if (i > 1) { con.add(q[0], ph * k / 2 + 0.3, q[2], 2, ph * k, 2); con.add(q[0], 0.6, q[2], 5, 0.8, 5); if (k < 1) starters(q[0], ph * k + 0.3, q[2], 2, 0.7); else con.add(q[0], ph, q[2], 3, 1, 3); }
      if (i < DECK) { seg(K.concrete, len + 0.3, 1.3, W, 0); for (const s of [-1, 1]) seg(K.concrete, len + 0.3, 0.9, 0.3, 1, s * (W / 2 - 0.2)); if (i % 3 === 1) { tube.add([mx, my + 0.6, mz], [mx, my + 8, mz], 0.07); lampC.add(mx, my + 8.1, mz, 0.8, 0.3, 0.6); } }
      else if (i < DECK + 2) {
        // Falsework: a forest of props under a timber deck and a bar mat.
        seg(K.woodMat, len, 0.12, W + 1, 0.4);
        for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const t = (a + 0.5) / 6, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, o = (b - 2) * 2.1; tube.add([x - Math.sin(-yaw) * o, 0.3, z + Math.cos(-yaw) * o], [x - Math.sin(-yaw) * o, p[1] + (q[1] - p[1]) * t + 0.2, z + Math.cos(-yaw) * o], 0.045); }
        for (let b = -4; b <= 4; b++) bars.add([p[0] - Math.sin(-yaw) * b, p[1] + 0.6, p[2] + Math.cos(-yaw) * b], [q[0] - Math.sin(-yaw) * b, q[1] + 0.6, q[2] + Math.cos(-yaw) * b], 0.025);
        lampW.add(mx, my + 2.4, mz, 0.4, 0.25, 0.4);
      }
    }
    // The approach is an earth bank; a road waits below.
    one(K.earth, 34, 2.4, 14, -17, 0.4, 0).rotation.z = 0.06;
    drk.add(46, 0.32, -34, 12, 0.05, 110);
    digger(70, 0.3, -70, 2, 0.9); cyl(K.blockMat, 6, 0.3, 4, 84, 2.2, -84, 12);
    for (let k = 0; k < 5; k++) plant.add(20 + k * 2.6, 1.2, 12, 2.4, 1.8, 0.1);
    H = TOP + 10; rad = 86; note = `an overpass ramp · ${DECK} spans cast, two on falsework, the rest only piers`;
  } else {
    // A pump station inside a ring of sheet piles.
    const W = 34, D = 24, hw = W / 2, hd = D / 2, PT = 3.6;
    lot(80, 60);
    // The piles: steel strips, in and out by turns.
    for (const [ax, az, bx, bz] of [[-hw, hd, hw, hd], [-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [-hw, -hd, -hw, hd]]) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.7), onX = az === bz;
      for (let i = 0; i < n; i++) { const o = (i % 2 ? 0.14 : -0.14), x = ax + (bx - ax) * (i + 0.5) / n, z = az + (bz - az) * (i + 0.5) / n; stl.add(x + (onX ? 0 : o), PT / 2 + 0.2 + (r() < 0.12 ? 0.5 : 0), z + (onX ? o : 0), onX ? 0.66 : 0.12, PT, onX ? 0.12 : 0.66); }
      stl.add((ax + bx) / 2 * (onX ? 1 : 0.97), PT - 0.6, (az + bz) / 2 * (onX ? 0.96 : 1), onX ? len : 0.4, 0.4, onX ? 0.4 : len);
    }
    for (const x of [-6, 7]) tubeTo(K.steel, [x, PT - 0.6, -hd + 0.6], [x, PT - 0.6, hd - 0.6], 0.25);
    // The pump house: three walls up, the roof half formed.
    con.add(-6, 0.6, 0, 18, 0.6, 12);
    con.add(-6, 3.9, -6, 18, 6, 0.4); con.add(-15, 3.9, 0, 0.4, 6, 12); con.add(3, 3.9, -3, 0.4, 6, 6);
    con.add(-10.5, 7.05, 0, 9, 0.3, 12.4); drk.add(-2, 6.9, 0, 9, 0.14, 12.4);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) tube.add([-5.5 + i * 1.8, 0.9, -5 + j * 2], [-5.5 + i * 1.8, 6.8, -5 + j * 2], 0.04);
    for (let x = -14.6; x < 3; x += 0.5) bars.add([x, 6.9, 6], [x, 8.3, 6], 0.02);
    // Three pumps on plinths; pipes run out through the piles.
    for (let k = 0; k < 3; k++) {
      const z = -3.6 + k * 3.6;
      con.add(-10, 1.2, z, 2, 0.8, 2); cyl(K.plantMat, 0.8, 0.8, 2.2, -10, 2.7, z, 14); cyl(K.dark, 0.5, 0.5, 1, -10, 4.3, z, 12);
      const end = k === 2 ? 9 : 40;
      tubeTo(K.dark, [-9, 1.6, z], [end, 1.6, z], 0.9, 0.9, 16);
      if (k === 2) { lampW.add(9.6, 2, z, 0.3, 0.3, 0.3); for (let l = 0; l < 3; l++) { tubeTo(K.dark, [22, 1.4 + (l > 1 ? 1.7 : 0), 12 + (l % 2) * 2 + (l > 1 ? 1 : 0)], [34, 1.4 + (l > 1 ? 1.7 : 0), 12 + (l % 2) * 2 + (l > 1 ? 1 : 0)], 0.9, 0.9, 16); } }
      con.add(24, 1, z, 2.4, 1.4, 2.4); tube.add([24, 1.7, z], [24, 3.6, z], 0.06); cyl(K.steel, 0.5, 0.5, 0.08, 24, 3.6, z, 12);
    }
    // A gantry over the pumps; a surge tank in scaffold.
    for (const x of [-13.5, -6.5]) for (const s of [-1, 1]) stl.add(x, 3.6, s * 5, 0.3, 5.4, 0.3);
    for (const s of [-1, 1]) stl.add(-10, 6.2, s * 5, 7.4, 0.4, 0.3);
    stl.add(-10, 6.2, 0, 0.5, 0.5, 10); dtube.add([-10, 6, 1], [-10, 4.9, 1], 0.03);
    cyl(K.steel, 3, 3, 12, 28, 6.6, -14, 24); cyl(K.steel, 3, 0.4, 1.2, 28, 13.2, -14, 24);
    ring(6, 6, 13, { c: [28, -14], cover: 0.4, lamps: 0.3 });
    lampR.add(28, 14.2, -14, 0.4, 0.4, 0.4);
    dirt.add(-26, 1.1, 8, 7, 1.8, 12); digger(-26, 0.3, -8, 0.2, 0.9);
    pole(-30, 22); pole(34, 22); pole(0, -24);
    H = 15; rad = 48; note = 'a pump station in a ring of sheet piles · two mains laid, one waiting';
  }
  const out = result(K, H, rad, note);
  // A works with a crane lets the bench swing and paint it.
  if (crane) { const c = crane; out.top = c.top; out.parts += c.parts; out.steel = { color: { set: v => { K.steel.color.set(v); c.steel.color.set(v); } } }; }
  return out;
}
