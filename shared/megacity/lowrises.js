// @ts-check
// Megacity: low-rise sites for the far city's near streets, at full detail.
// The bench (lab.html) lists them under Low-rises. Units are metres.
import { boxes } from './models.js';
import { makeKit, result } from './parts.js';

/** Low-rise variants. */
export const LOWRISES = {
  lifted: { label: 'Lifted house', kind: 'lifted' },
  tarped: { label: 'Tarped roof', kind: 'tarped' },
  stick: { label: 'Stick frame', kind: 'stick' },
  storefront: { label: 'Gutted storefront', kind: 'storefront' },
  laneway: { label: 'Laneway house', kind: 'laneway' },
  walkup: { label: 'Walk-up in scaffold', kind: 'walkup' },
  pit: { label: 'Foundation pit', kind: 'pit' },
  basement: { label: 'Formwork basement', kind: 'basement' },
  reroof: { label: 'Row under re-roof', kind: 'reroof' },
  stripmall: { label: 'Strip mall refit', kind: 'stripmall' },
  shed: { label: 'Shed frame', kind: 'shed' },
  church: { label: 'Church in scaffold', kind: 'church' },
  portables: { label: 'Portable stack', kind: 'portables' },
  burnt: { label: 'Burnt shell', kind: 'burnt' },
  yard: { label: 'Site office yard', kind: 'yard' },
};

/**
 * A low-rise site: a house, a shop or a yard, at some stage of work.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ kind?: string, paint?: number, seed?: number }} [o]
 */
export function makeLowrise(keep, { kind = 'lifted', paint = 0xc9c6bb, seed = 4409 } = {}) {
  const K = makeKit(keep, paint, seed + kind.length * 13);
  const { r, group, one, con, drk, stl, sheet, lampW, lampC, lampR, brick, blk, wood, clad, pane, dirt, side, char, plant, tarp, tube, dtube, bars, woodT, scaf, ring, mast, shell, pierced, starters, cyl, tubeTo, prism, rafters, digger } = K;
  const F = 2.9, room = boxes(keep);
  let H = 10, rad = 16, note = '';
  // The lot: a slab of bare ground.
  const lot = (w, d, x = 0, z = 0) => one(K.earth, w, 0.3, d, x, 0.15, z);
  // A fence of posts and two rails round a w by d lot.
  const fence = (w, d, x = 0, z = 0, h = 2) => {
    const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]].map(([a, b]) => [x + a, z + b]);
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i], [bx, bz] = c[i + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / 3.5);
      for (const y of [0.4, h]) dtube.add([ax, y, az], [bx, y, bz], 0.025);
      for (let k = 0; k < n; k++) dtube.add([ax + (bx - ax) * k / n, 0.3, az + (bz - az) * k / n], [ax + (bx - ax) * k / n, h, az + (bz - az) * k / n], 0.03);
    }
  };
  // A house: pierced walls, rooms that may be lit, a pitched roof.
  const home = (coll, cx, cz, w, d, n, { base = 0, lit = 0, roof = K.roofMat, rise = Math.min(w, d) * 0.36, inside = true, top = n * F } = {}) => {
    const onX = w >= d;
    shell(coll, cx, cz, w, d, F, top, { base, t: 0.25, pier: 1.3 });
    if (inside) for (let f = 0; f < n; f++) (r() < lit ? room : drk).add(cx, base + f * F + 1.5, cz, w - 0.8, 1.9, d - 0.8);
    if (roof) prism(roof, (onX ? d : w) + 0.9, rise, (onX ? w : d) + 0.9, cx, base + n * F, cz, onX);
    return base + n * F + rise;
  };
  // A flood lamp on a pole.
  const pole = (x, z, h = 7) => { tube.add([x, 0.3, z], [x, h, z], 0.06); lampC.add(x, h + 0.15, z, 0.7, 0.3, 0.5); };
  // A stack of boards or panels.
  const stack = (coll, x, z, w, d, n = 5, t = 0.22) => { for (let k = 0; k < n; k++) coll.add(x + (r() - 0.5) * 0.2, 0.4 + k * (t + 0.03), z, w, t, d); };
  // A skip, with rubble heaped in it.
  const skip = (x, z) => { stl.add(x, 0.95, z, 2.2, 1.3, 4.4); dirt.add(x, 1.7, z, 1.8, 0.5, 3.8); };

  if (kind === 'lifted') {
    // An old house, jacked up on cribbing while a new basement goes under it.
    const W = 9, D = 12, up = 3.2, y0 = up + 0.9;
    lot(22, 26);
    for (const x of [-3, 3]) for (const z of [-4.5, 0, 4.5]) for (let l = 0; l < 8; l++) for (const q of [-0.5, 0.5]) wood.add(x + (l % 2 ? q : 0), l * 0.4 + 0.5, z + (l % 2 ? 0 : q), l % 2 ? 0.3 : 1.4, 0.4, l % 2 ? 1.4 : 0.3);
    // Two long steel beams carry it; cross beams sit on them.
    for (const x of [-3, 3]) stl.add(x, up + 0.55, 0, 0.35, 0.5, D + 4);
    for (const z of [-5, -1.7, 1.7, 5]) stl.add(0, up + 0.75, z, W + 2.5, 0.3, 0.25);
    H = home(side, 0, 0, W, D, 2, { base: y0, lit: 0 });
    // The old porch steps stay on the ground; the door hangs in the air.
    for (let k = 0; k < 3; k++) con.add(0, 0.4 + k * 0.25, D / 2 + 2.6 - k * 0.4, 2.4, 0.25, 0.4);
    // New footings and one wall are cast; forms stand for the next.
    con.add(-W / 2, 1, 0, 0.3, 1.6, D); con.add(0, 1, -D / 2, W, 1.6, 0.3);
    for (const q of [-0.25, 0.25]) wood.add(W / 2 + q, 1, 0, 0.05, 1.7, D);
    for (let z = -D / 2 + 0.3; z < D / 2; z += 0.45) bars.add([W / 2, 0.3, z], [W / 2, 2.3, z], 0.02);
    for (let z = -5; z <= 5; z += 2.5) tube.add([W / 2 + 0.3, 1.7, z], [W / 2 + 1.9, 0.3, z], 0.04);
    lampW.add(0, up - 0.3, 2, 0.4, 0.25, 0.4);
    pole(-9, 10);
    digger(7.5, 0.3, -7, 2.4, 0.7);
    dirt.add(8, 0.9, 6, 4, 1.4, 5);
    fence(21, 25);
    note = 'a house lifted 3 m on cribbing · a new basement under it';
  } else if (kind === 'tarped') {
    // A house with half its roof off, under a blue tarp.
    const W = 11, D = 8, rise = D * 0.36, top = 2 * F;
    lot(22, 20);
    H = home(side, 0, 0, W, D, 2, { lit: 0.5, rise });
    prism(K.tarpMat, D + 1.5, rise + 0.2, W * 0.62, W * 0.2, top + 0.05, 0);
    // Sandbags and battens hold the tarp down.
    for (let k = 0; k < 7; k++) dirt.add(W * 0.2 + (k - 3) * 1, top + rise + 0.25, 0, 0.6, 0.25, 0.35);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) woodT.add([W * 0.2 - 3.2 + k * 2.1, top + 0.3, s * (D / 2 + 0.7)], [W * 0.2 - 3.2 + k * 2.1, top + rise + 0.25, s * 0.1], 0.03);
    // Roofers' scaffold stands at the eaves; a ladder leans on it.
    scaf(-W / 2 - 0.5, D / 2 + 1.5, W / 2 + 0.5, D / 2 + 1.5, 0, 1, top, { cover: 0, lamps: 0.4 });
    for (const q of [-0.25, 0.25]) tube.add([-W / 2 + 1 + q, 0.3, D / 2 + 4], [-W / 2 + 1 + q, top + 1, D / 2 + 1.7], 0.03);
    for (let k = 0; k < 5; k++) drk.add(1 + k * 1.1, top + 0.3, D / 2 + 0.9, 0.9, 0.35, 0.5);
    skip(-8, -4);
    for (let k = 0; k < 4; k++) one(K.roofMat, 1 + r(), 0.3, 1 + r(), -5 + r() * 3, 0.5, D / 2 + 5 + r() * 2).rotation.y = r() * 3;
    note = 'a house under a blue tarp · half the roof is off';
  } else if (kind === 'stick') {
    // A house at framing: studs, joists, the first trusses, some sheathing.
    const W = 11, D = 9, hw = W / 2, hd = D / 2, rise = 3.2;
    lot(24, 22);
    con.add(0, 0.5, 0, W + 0.3, 0.5, D + 0.3);
    H = 0.75 + 2 * F + rise;
    for (let f = 0; f < 2; f++) {
      const y = 0.75 + f * F;
      for (const [ax, az, bx, bz] of [[-hw, hd, hw, hd], [-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [-hw, -hd, -hw, hd]]) {
        const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.6), onX = az === bz;
        for (let i = 0; i <= n; i++) {
          // A gap in the studs is a window or a door.
          if (i % 7 > 3 && i % 7 < 6 && i < n) continue;
          woodT.add([ax + (bx - ax) * i / n, y, az + (bz - az) * i / n], [ax + (bx - ax) * i / n, y + F - 0.1, az + (bz - az) * i / n], 0.045);
        }
        for (const dy of [0.05, F - 0.1]) wood.add((ax + bx) / 2, y + dy, (az + bz) / 2, onX ? len : 0.14, 0.1, onX ? 0.14 : len);
        // Sheathing covers part of the ground floor; wrap covers one wall.
        if (f === 0) for (let i = 0; i < n; i += 2) if (r() < 0.55) wood.add(ax + (bx - ax) * (i + 1) / n + (onX ? 0 : Math.sign(ax) * 0.08), y + 1.25, az + (bz - az) * (i + 1) / n + (onX ? Math.sign(az) * 0.08 : 0), onX ? 1.2 : 0.03, 2.4, onX ? 0.03 : 1.2);
      }
      for (let x = -hw; x <= hw; x += 0.6) wood.add(x, y + F + 0.02, 0, 0.06, 0.24, D);
    }
    sheet.add(-hw - 0.12, 0.75 + F * 1.5, 0, 0.03, F - 0.2, D);
    wood.add(-hw * 0.4, 0.75 + F + 0.16, 0, W * 0.6, 0.04, D);
    // The trusses start at one end; the rest wait in a bundle.
    rafters(woodT, -hw, 0, 0.6, 0.75 + 2 * F + 0.15, hd + 0.3, rise);
    for (let x = -hw; x <= 0; x += 0.6) woodT.add([x, 0.75 + 2 * F + 0.15, 0], [x, 0.75 + 2 * F + 0.15 + rise, 0], 0.03);
    for (let k = 0; k < 5; k++) one(K.woodMat, 0.1, 0.1, D + 1, hw - 2 + k * 0.2, 0.75 + 2 * F + 0.4 + k * 0.12, 0);
    stack(wood, 9, -5, 1.2, 5, 6); stack(wood, 9, 3, 2.4, 1.2, 8, 0.05);
    pole(-10, 8);
    note = 'a house at framing · studs, joists, the first trusses';
  } else if (kind === 'storefront') {
    // A shop gutted behind its upper wall; needle beams carry the brick.
    const W = 14, D = 20, FS = 4, hw = W / 2, hd = D / 2;
    one(K.dark, 44, 0.3, 30, 0, 0.15, 0);
    H = 2 * FS + 1;
    for (const s of [-1, 1]) brick.add(s * hw, H / 2, 0, 0.4, H, D);
    pierced(brick, -hw, -hd, hw, -hd, 4, FS, () => H);
    // The front: brick above, nothing below but props.
    pierced(brick, -hw, hd, hw, hd, 4, FS, () => FS + 1, { base: FS, sill: 1.2 });
    stl.add(0, FS - 0.3, hd, W, 0.6, 0.5);
    for (let k = 0; k < 4; k++) { const x = -hw + 2 + k * (W - 4) / 3; stl.add(x, FS - 0.75, hd, 0.3, 0.3, 4.5); for (const q of [-1.9, 1.9]) tube.add([x, 0.3, hd + q], [x, FS - 0.9, hd + q], 0.09); }
    con.add(0, H - 0.2, 0, W, 0.3, D);
    // Inside: bare joists, new studs, two work lamps.
    for (let z = -hd + 1; z < hd; z += 1.2) wood.add(0, FS - 0.05, z, W - 0.5, 0.3, 0.1);
    for (let z = -hd + 2; z < 2; z += 0.6) woodT.add([-2, 0.3, z], [-2, FS - 0.3, z], 0.04);
    lampW.add(2, 2.6, -2, 0.5, 0.3, 0.5); lampW.add(-4, 2.2, 5, 0.5, 0.3, 0.5);
    drk.add(0, 2, -hd + 0.6, W - 1, 3.6, 0.2);
    // A covered walkway keeps the pavement open.
    scaf(-hw - 1, hd + 3.2, hw + 1, hd + 3.2, 0, 1, 4, { o: 2.6, cover: 0, lamps: 0.6 });
    wood.add(0, 4.15, hd + 1.9, W + 2, 0.08, 2.9); drk.add(0, 1.3, hd + 3.25, W + 2, 2.2, 0.08);
    // The shops on each side are whole and lit.
    for (const s of [-1, 1]) { const x = s * (hw + 6.2); brick.add(x, 2.6, 0, 12, 5.2, D - 2); room.add(x, 1.9, hd - 0.95, 9, 2.6, 0.2); for (const q of [-3, 0, 3]) drk.add(x + q, 1.9, hd - 0.82, 0.3, 2.6, 0.1); drk.add(x, 3.9, hd - 0.9, 10.5, 0.9, 0.3); con.add(x, 5.3, 0, 12.3, 0.3, D - 1.7); }
    skip(-2, hd + 8);
    rad = 24; note = 'a shop gutted behind its front · needle beams hold the brick';
  } else if (kind === 'laneway') {
    // A small new house goes up behind an old one, on the lane.
    lot(16, 44);
    home(side, 0, 13, 9, 10, 2, { lit: 0.7 });
    con.add(0, 0.4, -20.5, 16, 0.25, 3);
    // The new house: sheathed walls, wrap on two, a roof half boarded.
    const W = 7, D = 9, z0 = -12, top = F * 1.6;
    con.add(0, 0.5, z0, W + 0.3, 0.5, D + 0.3);
    shell(wood, 0, z0, W, D, F * 1.6, top, { base: 0.75, t: 0.14, pier: 1.6, sill: 1.1, head: 0.6 });
    for (const s of [-1, 1]) sheet.add(s * (W / 2 + 0.1), 0.75 + top / 2, z0 - 1.5, 0.03, top - 0.3, D - 3.4);
    rafters(woodT, z0 - D / 2, z0 + D / 2, 0.6, 0.75 + top, W / 2 + 0.3, 2.6, false);
    const a = Math.atan2(2.6, W / 2 + 0.3), sl = Math.hypot(2.6, W / 2 + 0.3);
    one(K.woodMat, sl, 0.05, D * 0.55, -(W / 2 + 0.3) / 2, 0.75 + top + 1.36, z0 - D * 0.2).rotation.z = a;
    H = 0.75 + top + 2.6;
    scaf(W / 2 + 1.4, z0 + D / 2, W / 2 + 1.4, z0 - D / 2, 1, 0, top, { cover: 0, lamps: 0.5 });
    // A service trench runs from the old house to the new.
    drk.add(-5.5, 0.31, 0, 0.9, 0.04, 20); dirt.add(-6.9, 0.7, 1, 1.6, 0.8, 16);
    digger(-5.5, 0.3, -6, 1.57, 0.55);
    fence(15.6, 22, 0, -8.5, 1.8);
    stack(wood, 4.5, -3, 1.2, 3, 6); lampW.add(0, 2.4, z0, 0.4, 0.25, 0.4);
    rad = 24; note = 'a laneway house at framing · behind a lived-in house';
  } else if (kind === 'walkup') {
    // A three-storey walk-up, in scaffold for a new skin.
    const W = 18, D = 11, FW = 3;
    lot(30, 24);
    H = 3 * FW + 0.6;
    shell(blk, 0, 0, W, D, FW, 3 * FW, { t: 0.3 });
    for (let f = 0; f < 3; f++) for (let k = 0; k < 2; k++) (r() < 0.55 ? room : drk).add((k - 0.5) * W / 2, f * FW + 1.5, 0, W / 2 - 0.6, 2, D - 0.8);
    con.add(0, 3 * FW + 0.15, 0, W + 0.5, 0.3, D + 0.5);
    for (const s of [-1, 1]) { con.add(0, 3 * FW + 0.6, s * D / 2, W + 0.5, 0.6, 0.3); con.add(s * W / 2, 3 * FW + 0.6, 0, 0.3, 0.6, D); }
    ring(W, D, 3 * FW + 1, { cover: 0.7 });
    // New insulation boards show where the sheet is open.
    for (let k = 0; k < 9; k++) K.ins.add(-W / 2 + 1 + k * 2, 3 + (k % 3) * 2.4, D / 2 + 0.2, 1.8, 2.2, 0.1);
    // A stair tower stands at one end.
    for (let l = 0; l < 5; l++) tube.add([W / 2 + 1.7, l * 2, l % 2 ? -1.3 : 1.3], [W / 2 + 1.7, (l + 1) * 2, l % 2 ? 1.3 : -1.3], 0.04);
    skip(-W / 2 - 4, 4); stack(K.ins, 6, D / 2 + 5, 2.4, 1.2, 6, 0.1);
    drk.add(0, 1.3, D / 2 + 8, W + 10, 2.2, 0.1);
    rad = 20; note = 'a three-storey walk-up · scaffold and sheeting, a new skin';
  } else if (kind === 'pit') {
    // A shored pit, 6 m deep; the street stands round it as a block.
    const W = 34, D = 24, Z = 6, hw = W / 2, hd = D / 2, E = 9;
    for (const s of [-1, 1]) { one(K.earth, W + E * 2, Z, E, 0, Z / 2, s * (hd + E / 2)); one(K.earth, E, Z, D, s * (hw + E / 2), Z / 2, 0); }
    one(K.earth, W, 0.4, D, 0, 0.2, 0);
    H = Z + 6;
    // Soldier piles and timber lagging line the pit; a waler rings it.
    for (const [ax, az, bx, bz] of [[-hw, hd, hw, hd], [-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [-hw, -hd, -hw, hd]]) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.4), onX = az === bz, k = 1 - 0.3 / (onX ? hd : hw);
      for (let i = 0; i <= n; i++) stl.add((ax + (bx - ax) * i / n) * (onX ? 1 : k), Z / 2 + 0.3, (az + (bz - az) * i / n) * (onX ? k : 1), 0.3, Z + 0.6, 0.3);
      wood.add((ax + bx) / 2 * (onX ? 1 : 0.995), Z / 2 + 0.6, (az + bz) / 2 * (onX ? 0.995 : 1), onX ? len : 0.1, Z - 1.2, onX ? 0.1 : len);
      stl.add((ax + bx) / 2 * (onX ? 1 : k * k), Z - 2, (az + bz) / 2 * (onX ? k * k : 1), onX ? len : 0.35, 0.4, onX ? 0.35 : len);
    }
    // Struts cross the corners and the short span.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tubeTo(K.steel, [sx * (hw - 7), Z - 2, sz * (hd - 0.6)], [sx * (hw - 0.6), Z - 2, sz * (hd - 7)], 0.25);
    for (const x of [-4, 6]) tubeTo(K.steel, [x, Z - 2, -hd + 0.6], [x, Z - 2, hd - 0.6], 0.3);
    // On the floor: footing forms, bar mats, starters, a pump and its puddle.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = -hw + 6 + i * 7.3, z = -hd + 5 + j * 7;
      for (const q of [-1, 1]) { wood.add(x + q * 1.3, 0.75, z, 0.06, 0.7, 2.6); wood.add(x, 0.75, z + q * 1.3, 2.6, 0.7, 0.06); }
      if (i < 2) { con.add(x, 0.7, z, 2.5, 0.6, 2.5); starters(x, 1, z, 1.6); } else for (let k = -2; k <= 2; k++) bars.add([x - 1.2, 0.6, z + k * 0.5], [x + 1.2, 0.6, z + k * 0.5], 0.02);
    }
    pane.add(hw - 5, 0.42, -hd + 4, 6, 0.04, 4.5); plant.add(hw - 2, 0.9, -hd + 2, 1.4, 1, 1);
    dtube.add([hw - 2, 1, -hd + 2], [hw - 1, Z + 0.5, -hd + 1], 0.08);
    digger(-6, 0.4, 3, 0.6, 0.8);
    // A ramp of earth runs down one end.
    one(K.earth, 13, 0.6, 6, -hw + 5.6, Z / 2 - 0.2, hd - 3.6).rotation.z = Math.atan2(Z, 12);
    // At street level: a fence, a cabin, floods that look in.
    for (const s of [-1, 1]) { drk.add(0, Z + 1.2, s * (hd + 1.6), W + 3.2, 2.2, 0.1); drk.add(s * (hw + 1.6), Z + 1.2, 0, 0.1, 2.2, D + 3.2); }
    stl.add(-hw - 5, Z + 1.4, 0, 2.5, 2.6, 6); lampW.add(-hw - 3.72, Z + 1.6, 1, 0.06, 0.9, 1.6);
    for (const [x, z] of [[hw + 3, hd + 3], [-hw - 3, -hd - 3]]) { tube.add([x, Z, z], [x, Z + 6, z], 0.07); lampC.add(x, Z + 6.2, z, 0.8, 0.3, 0.6); }
    rad = 30; note = `a shored pit · ${W} by ${D} m, ${Z} m deep · footings going in`;
  } else if (kind === 'basement') {
    // Basement walls between their forms; half is cast, half is bars.
    const W = 26, D = 18, hw = W / 2, hd = D / 2, WH = 3.2;
    lot(40, 32);
    con.add(0, 0.45, 0, W + 2, 0.3, D + 2);
    H = WH + 2;
    // A form: two faces of panels, walers, a raking prop at each joint.
    const form = (ax, az, bx, bz, nx, nz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.4), onX = az === bz;
      for (let i = 0; i < n; i++) for (const q of [-0.3, 0.3]) plant.add(ax + (bx - ax) * (i + 0.5) / n + nx * q, 0.6 + WH / 2, az + (bz - az) * (i + 0.5) / n + nz * q, onX ? len / n - 0.05 : 0.08, WH, onX ? 0.08 : len / n - 0.05);
      for (const y of [1.2, 2.9]) stl.add((ax + bx) / 2 + nx * 0.42, y, (az + bz) / 2 + nz * 0.42, onX ? len : 0.12, 0.14, onX ? 0.12 : len);
      for (let i = 0; i <= n; i++) tube.add([ax + (bx - ax) * i / n + nx * 0.5, 0.6 + WH * 0.8, az + (bz - az) * i / n + nz * 0.5], [ax + (bx - ax) * i / n + nx * 2.6, 0.6, az + (bz - az) * i / n + nz * 2.6], 0.04);
    };
    // A cage: wall bars, waiting for their form.
    const cage = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.4);
      for (let i = 0; i <= n; i++) bars.add([ax + (bx - ax) * i / n, 0.6, az + (bz - az) * i / n], [ax + (bx - ax) * i / n, 0.6 + WH + 0.9, az + (bz - az) * i / n], 0.02);
      for (let y = 1; y < WH + 0.6; y += 0.5) bars.add([ax, y, az], [bx, y, bz], 0.018);
    };
    con.add(0, 0.6 + WH / 2, -hd, W, WH, 0.3); con.add(-hw, 0.6 + WH / 2, -hd / 2, 0.3, WH, hd);
    for (let x = -hw + 0.4; x < hw; x += 0.5) bars.add([x, 0.6 + WH, -hd], [x, 0.6 + WH + 0.9, -hd], 0.02);
    form(-hw, 0, -hw, hd, -1, 0); form(-hw, hd, 2, hd, 0, 1);
    cage(2, hd, hw, hd); cage(hw, hd, hw, -hd);
    con.add(2, 0.6 + WH / 2, -hd / 2, 0.3, WH, hd); cage(2, 0, 2, hd * 0.7);
    // Column forms stand in two rows; a bucket of concrete waits.
    for (let i = 0; i < 4; i++) for (const z of [-3, 4]) { const x = -hw + 4 + i * 6; if (i < 2) plant.add(x, 0.6 + WH / 2, z, 0.7, WH, 0.7); else starters(x, 0.6, z, WH + 0.6, 0.2); }
    cyl(K.steel, 0.6, 0.9, 1.6, hw + 4, 1.4, -4, 12);
    stack(plant, hw + 5, 4, 2.4, 3.2, 6, 0.1); stack(wood, -hw - 5, -4, 1.2, 5, 5);
    pole(-hw - 4, hd + 4); pole(hw + 4, -hd - 4);
    lampW.add(-4, 2.2, 0, 0.4, 0.25, 0.4);
    rad = 26; note = `a basement between forms · ${W} by ${D} m · half cast, half bars`;
  } else if (kind === 'reroof') {
    // A row of six houses under one scaffold; each roof is at its own stage.
    const N = 6, HW = 5, D = 9, W = N * HW, top = 2 * F, rise = 3.2;
    lot(W + 12, 26);
    shell(brick, 0, 0, W, D, F, top, { nbx: 12, t: 0.3, pier: 1.2 });
    ['new', 'new', 'felt', 'bare', 'bare', 'old'].forEach((st, i) => {
      const x = -W / 2 + (i + 0.5) * HW;
      for (let f = 0; f < 2; f++) (r() < 0.6 ? room : drk).add(x, f * F + 1.5, 0, HW - 0.5, 1.9, D - 0.8);
      brick.add(x - HW / 2, top + rise * 0.5, 0, 0.3, rise + 0.9, D * 0.5); brick.add(x - HW / 2 + 0.6, top + rise + 0.9, 0, 0.8, 1.6, 0.8);
      if (st === 'bare') {
        // Stripped to the rafters; battens go on from the eaves.
        rafters(woodT, x - HW / 2 + 0.5, x + HW / 2 - 0.4, 0.6, top, D / 2 + 0.3, rise);
        for (const s of [-1, 1]) for (let k = 1; k < 4; k++) woodT.add([x - HW / 2, top + rise * k / 6, s * (D / 2 + 0.3) * (1 - k / 6)], [x + HW / 2, top + rise * k / 6, s * (D / 2 + 0.3) * (1 - k / 6)], 0.025);
      } else prism(st === 'felt' ? K.sheetMat : K.roofMat, D + 0.9, rise + (st === 'old' ? -0.05 : 0), HW - 0.3, x, top, 0);
    });
    brick.add(W / 2, top + rise * 0.5, 0, 0.3, rise + 0.9, D * 0.5);
    H = top + rise + 1.7;
    for (const s of [-1, 1]) scaf(-s * (W / 2 + 0.5), s * (D / 2 + 1.5), s * (W / 2 + 0.5), s * (D / 2 + 1.5), 0, s, top + 0.4, { cover: 0, lamps: 0.25 });
    // Pallets of tile wait on the top deck; old tile goes down a chute.
    for (let k = 0; k < 6; k++) brick.add(-W / 2 + 2 + k * 2.2, top + 0.9, D / 2 + 0.9, 0.9, 0.6, 0.7);
    for (let y = 1.6; y < top; y += 1.3) drk.add(W / 2 - 3, y, D / 2 + 2.1, 0.6, 1.1, 0.6);
    skip(W / 2 - 3, D / 2 + 3.5);
    rad = 22; note = 'a row of six houses · two roofs new, one felted, two bare, one old';
  } else if (kind === 'stripmall') {
    // A strip mall, refitted unit by unit, from one end.
    const N = 8, UW = 7.5, W = N * UW, D = 16, HT = 5.5, hd = D / 2;
    one(K.dark, W + 14, 0.3, 46, 0, 0.15, 8);
    blk.add(0, HT / 2, -hd, W, HT, 0.3);
    for (let i = 0; i <= N; i++) blk.add(-W / 2 + i * UW, HT / 2, 0, 0.3, HT, D);
    con.add(-UW * 0.75, HT + 0.15, 0, W - UW * 1.5, 0.3, D + 0.6);
    H = HT + 2;
    for (let i = 0; i < N; i++) {
      const x = -W / 2 + (i + 0.5) * UW;
      if (i < 3) {
        // Done: glass, a lit shop, a sign band, a canopy.
        room.add(x, 1.9, hd - 0.4, UW - 1, 3, 0.1); pane.add(x, 1.9, hd, UW - 0.6, 3.4, 0.06);
        drk.add(x, 4.5, hd + 0.1, UW - 0.2, 1.4, 0.3); con.add(x, 3.7, hd + 1.6, UW, 0.2, 3); tube.add([x, 0.3, hd + 2.9], [x, 3.6, hd + 2.9], 0.08);
        stl.add(x, HT + 0.9, -2, 2.4, 1.2, 1.8);
      } else if (i < 6) {
        // Gutted: an open front, new steel studs, a work lamp.
        for (let q = -UW / 2 + 0.6; q < UW / 2; q += 0.6) if (r() < 0.75) tube.add([x + q, 0.3, hd], [x + q, HT - 0.2, hd], 0.035);
        tube.add([x - UW / 2, 3.6, hd], [x + UW / 2, 3.6, hd], 0.04); tube.add([x, 0.3, hd + 2.9], [x, 3.6, hd + 2.9], 0.08); tube.add([x, 3.6, hd], [x, 3.6, hd + 2.9], 0.06);
        lampW.add(x + 1, 2.4, 1, 0.5, 0.3, 0.5);
        if (i === 4) sheet.add(x, 2.6, hd + 0.1, UW - 0.4, 4.4, 0.04);
      } else {
        // Stripped: the roof is off; props hold what is left.
        for (const q of [-2.4, 0, 2.4]) tube.add([x + q, 0.3, hd - 0.5], [x + q, HT - 0.3, hd - 0.5], 0.07);
        for (let z = -hd + 1; z < hd; z += 1.5) stl.add(x, HT - 0.2, z, UW - 0.4, 0.3, 0.12);
        one(K.blockMat, 2 + r() * 2, 0.6, 1.5, x, 0.6, hd + 2 + r() * 2).rotation.y = r() * 3;
      }
    }
    // A pylon sign stands by the road: its frame, and one panel of three.
    for (const q of [-1.6, 1.6]) tube.add([-W / 2 + 4 + q, 0.3, 26], [-W / 2 + 4 + q, 13, 26], 0.12);
    for (const y of [7, 9, 11, 13]) tube.add([-W / 2 + 2.4, y, 26], [-W / 2 + 5.6, y, 26], 0.06);
    room.add(-W / 2 + 4, 12, 26, 3, 1.8, 0.2); lampR.add(-W / 2 + 4, 13.3, 26, 0.3, 0.3, 0.3);
    // A scissor lift, a skip, a fence across the lot.
    plant.add(8, 0.8, hd + 6, 2.6, 1, 1.4); plant.add(8, 4.4, hd + 6, 2.6, 0.2, 1.4);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) dtube.add([8 - s * 1.1, 1.3 + k, hd + 6], [8 + s * 1.1, 2.3 + k, hd + 6], 0.04);
    for (const q of [-1.2, 1.2]) for (const p of [-0.6, 0.6]) dtube.add([8 + q, 4.5, hd + 6 + p], [8 + q, 5.5, hd + 6 + p], 0.02);
    skip(18, hd + 5);
    dtube.add([-6, 2, hd + 12], [W / 2 + 4, 2, hd + 12], 0.025); for (let x = -6; x <= W / 2 + 4; x += 3.5) dtube.add([x, 0.3, hd + 12], [x, 2, hd + 12], 0.03);
    for (let k = 0; k < 3; k++) pole(-W / 2 + 10 + k * 20, 20, 9);
    rad = 40; note = `a strip mall of ${N} units · three done, three gutted, two stripped`;
  } else if (kind === 'shed') {
    // A portal-frame shed: the frames lead, the sheeting follows.
    const W = 40, D = 24, hw = W / 2, hd = D / 2, EV = 9, rise = 3, NF = 9, bay = W / (NF - 1);
    lot(54, 38);
    con.add(0, 0.42, 0, W + 1, 0.25, D + 1);
    H = EV + rise;
    for (let i = 0; i < NF; i++) {
      const x = -hw + i * bay, up = i < 7;
      for (const s of [-1, 1]) {
        stl.add(x, 0.55 + EV / 2, s * hd, 0.3, EV, 0.45);
        if (up) tube.add([x, EV + 0.4, s * hd], [x, EV + 0.4 + rise, 0], 0.2);
        // Purlins and wall rails run on as far as the frames go.
        if (up && i > 0) { for (let k = 0; k < 5; k++) tube.add([x - bay, EV + 0.7 + rise * k / 5, s * hd * (1 - k / 5)], [x, EV + 0.7 + rise * k / 5, s * hd * (1 - k / 5)], 0.06); for (const y of [2.5, 5, 7.5]) tube.add([x - bay, y, s * (hd + 0.3)], [x, y, s * (hd + 0.3)], 0.06); }
      }
    }
    // Cross braces stiffen the first bay.
    for (const s of [-1, 1]) { dtube.add([-hw, 0.6, s * hd], [-hw + bay, EV, s * hd], 0.03); dtube.add([-hw + bay, 0.6, s * hd], [-hw, EV, s * hd], 0.03); }
    // Sheets cover four bays of roof, the back wall, part of the front.
    const sl = Math.hypot(hd + 0.5, rise), a = Math.atan2(rise, hd + 0.5);
    for (const s of [-1, 1]) one(K.cladMat, bay * 4 + 0.6, 0.06, sl, -hw + bay * 2, EV + 0.85 + rise / 2, s * hd / 2).rotation.x = s * a;
    clad.add(-hw + bay * 3, 0.6 + EV / 2, -hd - 0.4, bay * 6, EV, 0.06); clad.add(-hw + bay * 1.5, 0.6 + EV / 2, hd + 0.4, bay * 3, EV, 0.06);
    clad.add(-hw - 0.3, 0.6 + EV / 2, 0, 0.06, EV, D);
    // The last rafters lie on the slab; sheets wait in packs.
    for (let k = 0; k < 4; k++) one(K.steel, sl, 0.4, 0.3, hw - 6, 0.8 + (k > 1 ? 0.5 : 0), -3 + (k % 2) * 6);
    stack(clad, 10, hd + 4, 6, 1.1, 5, 0.12);
    // A boom lift works at the leading frame.
    plant.add(8, 1, 3, 3, 1.2, 1.8); tubeTo(K.plantMat, [8, 1.6, 3], [10.5, EV + 0.5, 1], 0.2); plant.add(10.7, EV + 1, 1, 1.2, 1.1, 0.9); lampW.add(10.7, EV + 1.8, 1, 0.3, 0.2, 0.3);
    pole(-hw - 4, hd + 4, 9); pole(hw + 4, -hd - 4, 9);
    lampC.add(-hw + bay * 2, EV - 0.2, 0, 0.6, 0.2, 0.6);
    rad = 34; note = `a portal-frame shed · ${W} by ${D} m · seven of nine frames up`;
  } else if (kind === 'church') {
    // A church with its tower and spire in scaffold, and half its roof bare.
    const L = 26, W = 11, WH = 9, rise = 7, TX = -L / 2 - 3, TH = 22;
    lot(46, 30);
    shell(blk, 0, 0, L, W, WH, WH, { nbx: 6, nbz: 2, sill: 2.2, head: 1.6, pier: 1.8, t: 0.5 });
    room.add(0, 3.2, 0, L - 1.2, 5, W - 1.2);
    for (let k = 0; k <= 6; k++) for (const s of [-1, 1]) blk.add(-L / 2 + k * L / 6, WH * 0.4, s * (W / 2 + 0.7), 0.9, WH * 0.8, 1.1);
    // The west half keeps its roof; the east half is down to rafters.
    prism(K.roofMat, W + 1, rise, L / 2 + 0.5, -L / 4, WH, 0);
    rafters(woodT, 0.6, L / 2, 0.9, WH, W / 2 + 0.5, rise, true, 0, 0.08);
    for (let x = 0.6; x <= L / 2; x += 2.7) woodT.add([x, WH + rise * 0.45, -W * 0.3], [x, WH + rise * 0.45, W * 0.3], 0.06);
    woodT.add([0, WH + rise, 0], [L / 2, WH + rise, 0], 0.08);
    blk.add(L / 2, WH + rise * 0.3, 0, 0.5, rise * 0.6, W * 0.62); blk.add(L / 2, WH + rise * 0.75, 0, 0.5, rise * 0.34, W * 0.26);
    cyl(K.glow(1, 0.62, 0.3, 1.2), 1.5, 1.5, 0.15, L / 2 + 0.3, WH + rise * 0.3, 0, 20, 'x');
    // The tower, its spire, and the scaffold that wraps them both.
    shell(blk, TX, 0, 6, 6, 5.5, TH, { nbx: 1, nbz: 1, sill: 2.4, head: 1.2, pier: 2, t: 0.5 });
    drk.add(TX, TH / 2, 0, 5, TH - 1, 5);
    cyl(K.roofMat, 4.4, 0.1, 13, TX, TH + 6.5, 0, 4).rotation.y = Math.PI / 4;
    tube.add([TX, TH + 13, 0], [TX, TH + 15.5, 0], 0.06); tube.add([TX - 0.7, TH + 14.6, 0], [TX + 0.7, TH + 14.6, 0], 0.06);
    ring(6, 6, TH + 12, { c: [TX, 0], cover: 0.6, lamps: 0.2 });
    lampR.add(TX, TH + 15.8, 0, 0.3, 0.3, 0.3);
    H = TH + 16;
    scaf(0, W / 2 + 2, L / 2 + 1, W / 2 + 2, 0, 1, WH, { cover: 0, lamps: 0.3 });
    stack(wood, 8, -W / 2 - 5, 6, 1.2, 6); skip(14, W / 2 + 6);
    fence(44, 28);
    rad = 30; note = 'a church · tower and spire in scaffold · half the nave roof is bare';
  } else if (kind === 'portables') {
    // Portable classrooms, stacked two high; the top row is half placed.
    const UL = 9, UW = 3.2, UH = 3;
    one(K.dark, 40, 0.3, 34, 0, 0.15, 0);
    // A unit: a pale box on blocks, with a lit or dark window strip.
    const unit = (x, y, z, lit = r() < 0.45) => {
      clad.add(x, y + UH / 2, z, UL - 0.1, UH - 0.12, UW - 0.1);
      for (const s of [-1, 1]) (lit ? lampC : pane).add(x + s * (UL / 2 - 0.02), y + UH / 2 + 0.2, z, 0.06, 1.2, UW - 1);
    };
    for (let k = 0; k < 5; k++) {
      const z = (k - 2) * UW;
      for (const q of [-3.5, 3.5]) con.add(q, 0.5, z, 0.5, 0.4, 0.5);
      unit(0, 0.7, z);
      if (k < 3) unit(0, 0.7 + UH, z);
      else for (const q of [-4, 4]) tube.add([q, 0.7 + UH, z - 1.2], [q, 0.7 + UH + 0.5, z - 1.2], 0.05);
    }
    H = 0.7 + 2 * UH;
    // A steel walkway and a stair serve the upper row.
    const wx = UL / 2 + 0.9, wy = 0.7 + UH;
    drk.add(wx, wy, -UW, 1.6, 0.08, UW * 3);
    tube.add([wx + 0.8, wy + 1.1, -UW * 2.5], [wx + 0.8, wy + 1.1, UW * 0.5], 0.03);
    for (let z = -UW * 2.5; z <= UW * 0.5; z += 1.6) tube.add([wx + 0.8, 0.3, z], [wx + 0.8, wy + 1.1, z], 0.04);
    one(K.dark, 1.4, 0.1, 6.5, wx, wy / 2 + 0.15, UW * 0.5 + 3).rotation.x = Math.atan2(wy, 6);
    // One more unit waits on a flatbed; a third row has only its blocks.
    drk.add(-14, 1.1, 2, 2.7, 0.35, 12); stl.add(-14, 1.8, -5.3, 2.5, 2.4, 2.2); drk.add(-14, 0.5, 5, 2.6, 0.9, 2.4);
    clad.add(-14, 1.3 + UH / 2, 3, UW - 0.1, UH - 0.12, UL - 0.1); sheet.add(-14, 1.3 + UH / 2, 7.52, UW - 0.4, UH - 0.4, 0.04);
    for (let k = 0; k < 3; k++) for (const q of [-3.5, 3.5]) con.add(13 + q * 0.4, 0.5, (k - 1) * UW, 0.5, 0.4, 0.5);
    fence(38, 32, 0, 0, 2.4);
    pole(12, -12); pole(-10, 13);
    rad = 26; note = 'portable classrooms · five below, three above · one on a flatbed';
  } else if (kind === 'burnt') {
    // A burnt-out house, fenced off; the one beside it is whole and lit.
    const W = 9, D = 11, hw = W / 2, hd = D / 2, top = 2 * F;
    lot(34, 24);
    // The walls stand, black; one corner is down.
    shell(char, -6, 0, W, D, F, (f, i) => (f === 2 && i > 1 ? F * 0.7 : f === 0 && i > 1 ? F * 1.3 : top), { t: 0.25, pier: 1.3 });
    // A few charred rafters hang on; the rest lie inside.
    for (let k = 0; k < 6; k++) { const z = -hd + 0.6 + k * 1.1; dtube.add([-6 - hw, top, z], [-6 - (k % 3) * 0.6, top + 3 - (k % 2), z + (r() - 0.5)], 0.07); }
    for (let k = 0; k < 7; k++) dtube.add([-6 - hw + 1 + r() * 3, 0.5 + r() * 2.5, -hd + 1 + r() * (D - 2)], [-6 + hw - 1 - r() * 3, 0.4 + r() * 1.2, -hd + 1 + r() * (D - 2)], 0.07);
    for (let k = 0; k < 4; k++) { const m = one(K.charMat, 2 + r() * 3, 0.2, 2 + r() * 2, -6 + (r() - 0.5) * 5, 1 + r() * 1.8, (r() - 0.5) * 7); m.rotation.set((r() - 0.5) * 1.2, r() * 3, (r() - 0.5) * 1.2); }
    for (let k = 0; k < 6; k++) char.add(-6 + (r() - 0.5) * 6, 0.6, (r() - 0.5) * 8, 1 + r() * 2, 0.6, 1 + r() * 2);
    // Raking props hold the front; a tarp covers the back corner.
    for (const q of [-3, 0, 3]) tube.add([-6 + q, top * 0.7, hd + 0.2], [-6 + q, 0.3, hd + 3.6], 0.06);
    one(K.tarpMat, 5, 0.05, 6, -6 - hw + 2, top + 0.2, -hd + 2.6).rotation.z = -0.25;
    fence(W + 8, D + 9, -6, 0.5);
    H = home(side, 8, 0, 8, 10, 2, { lit: 0.8 });
    pole(-13, 9, 6);
    note = 'a burnt shell · walls propped, the roof gone · a lit house beside it';
  } else {
    // A site office yard: cabins two high, stores, a flood mast, machines.
    one(K.earth, 44, 0.3, 36, 0, 0.15, 0);
    // A cabin; one in three has a lit window.
    const cabin = (x, y, z, onX = true) => {
      clad.add(x, y + 1.3, z, onX ? 6 : 2.5, 2.5, onX ? 2.5 : 6);
      const lit = r() < 0.4;
      (lit ? lampW : pane).add(x + (onX ? 0.8 : 1.27), y + 1.5, z + (onX ? 1.27 : 0.8), onX ? 1.6 : 0.06, 0.9, onX ? 0.06 : 1.6);
    };
    for (let k = 0; k < 4; k++) for (let l = 0; l < 2; l++) cabin(-15 + k * 6.1, 0.4 + l * 2.6, -14);
    for (let k = 0; k < 3; k++) for (let l = 0; l < (k < 2 ? 2 : 1); l++) cabin(-19, 0.4 + l * 2.6, -9.5 + k * 6.1, false);
    // An upper walkway and a stair.
    drk.add(-6, 3.05, -12.2, 24.4, 0.08, 1.2); tube.add([-18, 4.1, -11.6], [6.2, 4.1, -11.6], 0.03);
    for (let x = -18; x <= 6.2; x += 2.2) tube.add([x, 0.3, -11.6], [x, 4.1, -11.6], 0.035);
    one(K.dark, 5.4, 0.1, 1.1, 8.6, 1.7, -12.2).rotation.z = -Math.atan2(2.7, 4.8);
    // Containers, pipe, timber, bar on a rack.
    stl.add(14, 1.6, -13, 6.1, 2.6, 2.5); stl.add(14, 4.2, -13, 6.1, 2.6, 2.5); plant.add(17, 1.6, -7, 2.5, 2.6, 6.1);
    for (let k = 0; k < 7; k++) cyl(K.dark, 0.45, 0.45, 8, 12 + (k % 4) * 0.95 + (k > 3 ? 0.47 : 0), 0.75 + (k > 3 ? 0.82 : 0), 6, 12, 'z');
    stack(wood, 4, 8, 1.2, 5, 7); stack(wood, 6, 8, 1.2, 5, 4);
    for (const z of [0, 3]) for (const q of [0, 4]) { tube.add([-4 + q, 0.3, z], [-4 + q, 2.4, z], 0.05); }
    for (const y of [1, 2.4]) for (const z of [0, 3]) tube.add([-4, y, z], [0, y, z], 0.04);
    for (let k = 0; k < 12; k++) bars.add([-3.6 + (k % 6) * 0.6, k < 6 ? 1.1 : 2.5, -1.5], [-3.6 + (k % 6) * 0.6, k < 6 ? 1.1 : 2.5, 4.5], 0.025);
    // A flood mast, a fuel tank, a telehandler, a row of toilets.
    mast(-2, -6, 14, 0.3, 0.3);
    for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lampC.add(-2 + ax * 0.6, 14.2, -6 + az * 0.6, 0.6, 0.3, 0.6);
    cyl(K.steel, 1, 1, 3.4, -12, 1.5, 6, 14, 'x'); for (const q of [-1, 1]) con.add(-12 + q, 0.5, 6, 0.3, 0.5, 2);
    plant.add(-10, 1.3, 12, 4.4, 1.3, 2); drk.add(-10.6, 2.4, 12.4, 1.3, 1.2, 1); tubeTo(K.plantMat, [-11.8, 2.2, 11.4], [-5, 4.6, 11.4], 0.2); drk.add(-4.6, 4.3, 11.4, 0.2, 0.8, 1.4);
    for (const q of [-1.4, 1.4]) for (const p of [-1, 1]) cyl(K.dark, 0.6, 0.6, 0.45, -10 + q, 0.7, 12 + p * 1.05, 12, 'z');
    for (let k = 0; k < 5; k++) tarp.add(19.5, 1.45, 4 + k * 1.3, 1.2, 2.3, 1.2);
    fence(42, 34, 0, 0, 2.4);
    H = 14; rad = 28; note = 'a site yard · eleven cabins, stores, a flood mast, a telehandler';
  }
  if (room.count) group.add(room.mesh(K.glow(1, 0.62, 0.3, 1.1)));
  const out = result(K, H, rad, note);
  out.parts += room.count;
  return out;
}
