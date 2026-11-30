// Tarp wrap: mid-rise blocks for the far city, at full detail.
// The bench (lab.html) lists them under Mid-rises. Units are metres.
import { Group, Mesh, BoxGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial, Color } from 'three';
import { struts, boxes, rng, curtainWall, siteCranes, turnAll, makeTower } from './models.js';

/** Mid-rise variants. `tower` entries build with makeTower. */
export const MIDRISES = {
  frame: { label: 'Frame', tower: { floors: 12, wide: 46, deep: 18, done: 0.34, wraps: 1, podium: false, seed: 5 } },
  scaffold: { label: 'Scaffold', kind: 'scaffold' },
  steel: { label: 'Steel', kind: 'steel' },
  carpark: { label: 'Car park', kind: 'carpark' },
  precast: { label: 'Precast', kind: 'precast' },
  balcony: { label: 'Balcony repair', kind: 'balcony' },
  timber: { label: 'Timber frame', kind: 'timber' },
  slipform: { label: 'Slip-form cores', kind: 'slipform' },
  podium: { label: 'Podium only', kind: 'podium' },
  gutted: { label: 'Gutted shell', kind: 'gutted' },
  topdown: { label: 'Top-down demolition', kind: 'topdown' },
  mastclimb: { label: 'Mast-climber re-clad', kind: 'mastclimb' },
  modular: { label: 'Modular stack', kind: 'modular' },
  brick: { label: 'Brick with scaffold', kind: 'brick' },
  roofext: { label: 'Roof extension', kind: 'roofext' },
};

/**
 * A mid-rise block, at some stage of building, repair or demolition.
 * `top` turns every crane.
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {{ kind?: string, tower?: object, paint?: number, seed?: number, cranes?: number | null }} [o]
 */
export function makeMidrise(keep, { kind = 'scaffold', tower = null, paint = 0xc9c6bb, seed = 311, cranes: craneN = null } = {}) {
  if (tower) return makeTower(keep, { ...tower, paint, ...(craneN == null ? {} : { cranes: craneN }) });
  const r = rng(seed), group = new Group();
  const std = (color, roughness, metalness = 0) => keep(new MeshStandardMaterial({ color, roughness, metalness }));
  const glow = (cr, cg, cb, k) => keep(new MeshBasicMaterial({ color: new Color(cr, cg, cb).multiplyScalar(k) }));
  const sheeting = k => keep(new MeshStandardMaterial({ color: 0xa9a59a, roughness: 0.9, emissive: new Color(1, 0.62, 0.3), emissiveIntensity: k }));
  const concrete = std(0x77756e, 0.95), steel = std(paint, 0.55, 0.35), dark = std(0x23262a, 0.7, 0.4);
  const brickMat = std(0x6b4636, 0.95), blockMat = std(0x8f8d86, 0.95), woodMat = std(0xb08a55, 0.8), cladMat = std(0xb4b8bc, 0.5, 0.3);
  const insMat = std(0xa88f3a, 0.95), rust = std(0x4a2c1e, 0.9), glassMat = std(0x10161d, 0.15, 0.7);
  const sheetMat = sheeting(0.07);
  const warm = glow(1, 0.66, 0.34, 3.2), cold = glow(0.8, 0.9, 1, 4), red = glow(1, 0.07, 0.03, 5);
  const one = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const con = boxes(keep), drk = boxes(keep), stl = boxes(keep), sheet = boxes(keep), lampW = boxes(keep), lampC = boxes(keep), lampR = boxes(keep);
  const brick = boxes(keep), blk = boxes(keep), wood = boxes(keep), clad = boxes(keep), ins = boxes(keep), pane = boxes(keep);
  const tube = struts(keep), dtube = struts(keep), bars = struts(keep), woodT = struts(keep);
  // plan is the block's footprint; the cranes stand round it.
  let note = '', H = 0, plan = [30, 19], def = 0, copt = { jib: 44, clear: 16 };

  // Scaffold along one face, from a to b; n points away from the wall.
  const scaf = (ax, az, bx, bz, nx, nz, y1, { y0 = 0, o = 1.3, lift = 2, bay = 2.4, cover = 0.8, from = y0 + lift, lamps = 0.3 } = {}) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / bay)), lifts = Math.ceil((y1 - y0) / lift), top = y0 + lifts * lift;
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      tube.add([x, y0, z], [x, top + 1, z], 0.035);
      tube.add([x - nx * (o - 0.2), y0, z - nz * (o - 0.2)], [x - nx * (o - 0.2), top, z - nz * (o - 0.2)], 0.035);
    }
    // The sheeting is one cloth with torn-out patches, or a few loose patches.
    const full = cover >= 0.5, cell = Array.from({ length: lifts + 1 }, () => new Array(n).fill(full));
    for (let k = 0, left = Math.round((full ? 1 - cover : cover) * n * lifts); left > 0 && k < 40; k++) {
      const w = 1 + Math.floor(r() * 4), h = 2 + Math.floor(r() * 4), i0 = Math.floor(r() * n), l0 = 1 + Math.floor(r() * lifts);
      for (let l = l0; l < l0 + h && l <= lifts; l++) for (let i = i0; i < i0 + w && i < n; i++) if (cell[l][i] === full) { cell[l][i] = !full; left--; }
    }
    for (let l = 1; l <= lifts; l++) {
      const y = y0 + l * lift;
      tube.add([ax, y, az], [bx, y, bz], 0.03);
      tube.add([ax, y + 1, az], [bx, y + 1, bz], 0.022);
      drk.add((ax + bx) / 2 - nx * o / 2, y + 0.04, (az + bz) / 2 - nz * o / 2, nx ? o - 0.3 : len, 0.05, nz ? o - 0.3 : len);
      // Each sheet meets the next, so the cloth shows no seams.
      for (let i = 0; i < n; i++) {
        if (!cell[l][i] || y - lift < from) continue;
        const t = (i + 0.5) / n;
        sheet.add(ax + (bx - ax) * t + nx * 0.06, y - lift / 2, az + (bz - az) * t + nz * 0.06, nx ? 0.05 : len / n, lift, nz ? 0.05 : len / n);
      }
      if (r() < lamps) { const t = r(); lampW.add(ax + (bx - ax) * t - nx * 0.7, y + 1.5, az + (bz - az) * t - nz * 0.7, 0.4, 0.3, 0.4); }
    }
    // A zigzag brace climbs every sixth bay.
    for (let i = 0; i + 1 <= n; i += 6) for (let l = 0; l < lifts; l++) {
      const t0 = (i + (l % 2)) / n, t1 = (i + 1 - (l % 2)) / n;
      tube.add([ax + (bx - ax) * t0, y0 + l * lift, az + (bz - az) * t0], [ax + (bx - ax) * t1, y0 + (l + 1) * lift, az + (bz - az) * t1], 0.022);
    }
  };
  // Scaffold on all four faces of a W by D block.
  const ring = (W, D, y1, opt = {}) => {
    const o = opt.o ?? 1.3, hw = W / 2 + o, hd = D / 2 + o;
    scaf(-hw, hd, hw, hd, 0, 1, y1, opt); scaf(hw, -hd, -hw, -hd, 0, -1, y1, opt); scaf(hw, hd, hw, -hd, 1, 0, y1, opt); scaf(-hw, -hd, -hw, hd, -1, 0, y1, opt);
  };
  // A lattice mast: four chords, and a zigzag on two faces.
  const mast = (x, z, top, hw = 0.38) => {
    for (const [ax, az] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) tube.add([x + ax, 0.2, z + az], [x + ax, top, z + az], 0.04);
    for (let y = 0.2, i = 0; y < top - 1.5; y += 1.5, i++) {
      const s = i % 2 ? hw : -hw;
      tube.add([x - hw, y, z + s], [x + hw, y + 1.5, z + s], 0.022);
      tube.add([x + s, y, z - hw], [x + s, y + 1.5, z + hw], 0.022);
    }
  };
  // A wall with real window holes: piers, and a band at each floor.
  // top(i) gives the wall's height at bay i.
  const pierced = (coll, ax, az, bx, bz, nb, F, top, { pier = 1.1, sill = 1, head = 0.5, t = 0.4 } = {}) => {
    const onX = az === bz, bw = Math.hypot(bx - ax, bz - az) / nb;
    const put = (u, y0, y1, w) => { if (y1 > y0) coll.add(ax + (bx - ax) * u, (y0 + y1) / 2, az + (bz - az) * u, onX ? w : t, y1 - y0, onX ? t : w); };
    for (let i = 0; i <= nb; i++) put(i / nb, 0, Math.max(top(Math.max(0, i - 1)), top(Math.min(nb - 1, i))), pier);
    for (let i = 0; i < nb; i++) for (let f = 0; f * F - head < top(i); f++) put((i + 0.5) / nb, Math.max(0, f * F - head), Math.min(top(i), f * F + sill), bw - pier);
  };
  // Bent starter bars stand on a point.
  const starters = (x, y, z, h, q = 0.25) => { for (const [ax, az] of [[-q, -q], [q, -q], [q, q], [-q, q]]) bars.add([x + ax, y, z + az], [x + ax, y + h, z + az], 0.022); };

  if (kind === 'scaffold') {
    // A lived-in block, wrapped in scaffold and sheeting for repair.
    const N = 10, F = 3.2, W = 38, D = 16, o = 1.3, lift = 2;
    H = N * F;
    one(curtainWall(keep, 14, N, r, { lit: 0.14, busyFloors: 0 }), W, H, D, 0, H / 2, 0);
    con.add(0, H + 0.4, 0, W + 0.4, 0.8, D + 0.4);
    drk.add(-W * 0.2, H + 1.9, 0, 6, 2.2, 4);
    ring(W, D, H + 1, { o, lift });
    // A stair tower stands at one end.
    const hw = W / 2 + o, lifts = Math.ceil((H + 1) / lift);
    for (let l = 0; l < lifts; l++) tube.add([hw + 0.2, l * lift, l % 2 ? -1.5 : 1.5], [hw + 0.2, (l + 1) * lift, l % 2 ? 1.5 : -1.5], 0.04);
    for (const z of [-1.7, 1.7]) tube.add([hw + 1.6, 0, z], [hw + 1.6, lifts * lift + 1, z], 0.035);
    plan = [W + 4, D + 4];
    note = `${N} floors · ${Math.round(H)} m · scaffold and sheeting`;
  } else if (kind === 'steel') {
    // A steel frame going up: decks on the low floors, bare beams above.
    const N = 9, F = 4, W = 40, D = 22, nx = 6, nz = 4, decked = 5;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    con.add(-W / 2 + 5, (H + 5) / 2, 0, 8, H + 5, 6);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = -W / 2 + i * W / (nx - 1), z = -D / 2 + j * D / (nz - 1);
      // The last columns stand a storey short, or a storey proud.
      const top = H - (r() < 0.25 ? F : 0) + (r() < 0.2 ? F * 0.6 : 0);
      stl.add(x, top / 2, z, 0.42, top, 0.42);
    }
    for (let f = 1; f <= N; f++) {
      const y = f * F;
      for (let j = 0; j < nz; j++) if (f < N || r() < 0.6) stl.add(0, y - 0.3, -D / 2 + j * D / (nz - 1), W, 0.55, 0.26);
      for (let i = 0; i < nx; i++) if (f < N || r() < 0.6) stl.add(-W / 2 + i * W / (nx - 1), y - 0.3, 0, 0.26, 0.55, D);
      if (f <= decked) drk.add(0, y, 0, W + 0.3, 0.14, D + 0.3);
      else if (f < N) for (let k = 0; k < 6; k++) stl.add(-W / 2 + (k + 0.5) * W / 6, y - 0.2, 0, 0.16, 0.3, D);
      for (let k = 0, m = 1 + Math.floor(r() * 3); k < m; k++) (r() < 0.5 ? lampC : lampW).add((r() - 0.5) * (W - 3), y - 0.9, (r() < 0.5 ? -1 : 1) * (D / 2 - 1), 0.45, 0.2, 0.45);
    }
    // Steel waits in stacks on the ground.
    for (let k = 0; k < 4; k++) stl.add(W / 2 + 5, 0.8 + k * 0.5, -6 + k * 0.6, 1.2, 0.45, 11);
    plan = [W, D]; def = 1; copt = { jib: 46, clear: 16 };
    note = `${N} floors · ${Math.round(H)} m · steel frame, decks to floor ${decked}`;
  } else if (kind === 'carpark') {
    // A car park going up: open decks, edge walls, cold strip lights.
    const N = 7, F = 3, W = 52, D = 32, nx = 8, nz = 4, poured = 5;
    H = N * F;
    one(concrete, W + 14, 0.4, D + 14, 0, 0.2, 0);
    for (let f = 1; f <= N; f++) {
      const y = f * F, bare = f > poured;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) con.add(-W / 2 + 1 + i * (W - 2) / (nx - 1), y - F / 2, -D / 2 + 1 + j * (D - 2) / (nz - 1), 0.6, F, 0.6);
      if (bare) {
        // Above the pour line: formwork on a forest of props.
        if (f === poured + 1) { drk.add(0, y - 0.1, 0, W, 0.16, D); for (let i = 0; i < 22; i++) for (let j = 0; j < 12; j++) tube.add([-W / 2 + 1.2 + i * (W - 2.4) / 21, y - F + 0.2, -D / 2 + 1.3 + j * (D - 2.6) / 11], [-W / 2 + 1.2 + i * (W - 2.4) / 21, y - 0.2, -D / 2 + 1.3 + j * (D - 2.6) / 11], 0.04); }
        continue;
      }
      con.add(0, y - 0.22, 0, W, 0.44, D);
      for (const s of [-1, 1]) { con.add(0, y + 0.55, s * (D / 2 - 0.1), W, 1.1, 0.2); con.add(s * (W / 2 - 0.1), y + 0.55, 0, 0.2, 1.1, D); }
      for (let k = 0; k < 5; k++) lampC.add(-W / 2 + (k + 0.5) * W / 5, y - 0.52, 0, 0.18, 0.08, D * 0.72);
    }
    // Ramps climb one long side, floor to floor.
    for (let f = 0; f < poured; f++) { const m = one(concrete, 15, 0.36, 4.2, (f % 2 ? 1 : -1) * 8, f * F + F / 2 + 0.2, D / 2 + 2.3); m.rotation.z = (f % 2 ? -1 : 1) * Math.atan2(F, 15); }
    con.add(W / 2 - 4, (H + 3) / 2, -D / 2 - 2.6, 6, H + 3, 5);
    plan = [W, D]; def = 1; copt = { jib: 50, clear: 16 };
    note = `${N} decks · ${Math.round(H)} m · car park, poured to deck ${poured}`;
  } else if (kind === 'precast') {
    // A precast block: wall panels stand up bay by bay, held by props.
    const N = 11, F = 3, W = 34, D = 15, bays = 10, bw = W / bays;
    H = N * F;
    one(concrete, W + 14, 0.4, D + 14, 0, 0.2, 0);
    // The panel line steps down from one end to the other.
    const upTo = i => Math.round(N - 1 - i * 0.55);
    for (let f = 0; f <= N; f++) if (f <= upTo(0) + 1) con.add(-W / 2 + (W * Math.min(1, (upTo(0) + 2 - f) / (0.55 * bays) + 0.1)) / 2, f * F + 0.12, 0, W * Math.min(1, (upTo(0) + 2 - f) / (0.55 * bays) + 0.1), 0.24, D);
    // A wall panel: concrete, with a dark window recess; a few are lit.
    const panel = (x, y, z, w, onX) => {
      con.add(x, y, z, onX ? w - 0.06 : 0.22, F - 0.06, onX ? 0.22 : w - 0.06);
      const s = Math.sign(onX ? z : x);
      (r() < 0.1 ? lampW : drk).add(x + (onX ? 0 : s * 0.04), y + 0.2, z + (onX ? s * 0.04 : 0), onX ? w * 0.5 : 0.22, F * 0.42, onX ? 0.22 : w * 0.5);
    };
    for (let i = 0; i < bays; i++) for (let f = 0; f < upTo(i); f++) for (const s of [-1, 1]) {
      const x = -W / 2 + (i + 0.5) * bw, y = f * F + F / 2 + 0.2;
      panel(x, y, s * D / 2, bw, true);
      // The newest panels still lean on their props.
      if (f === upTo(i) - 1) tube.add([x, y + 0.9, s * (D / 2 - 0.2)], [x, y - F / 2, s * (D / 2 - 2.6)], 0.045);
    }
    // Each end wall is four panels wide, as high as its own end.
    for (const s of [-1, 1]) for (let f = 0; f < upTo(s < 0 ? 0 : bays - 1); f++) for (let k = 0; k < 4; k++) panel(s * W / 2, f * F + F / 2 + 0.2, -D / 2 + (k + 0.5) * D / 4, D / 4, false);
    // Panels wait on racks; one hangs from the hook.
    for (let k = 0; k < 6; k++) { const m = one(concrete, bw - 0.06, F - 0.06, 0.22, W / 2 + 6 + k * 0.5, 1.9, -3); m.rotation.y = Math.PI / 2; m.rotation.x = 0.12; }
    con.add(W * 0.28, H + 7, -D / 2 - 9, bw - 0.06, F - 0.06, 0.22);
    for (const q of [-1.2, 1.2]) tube.add([W * 0.28 + q, H + 8.4, -D / 2 - 9], [W * 0.28, H + 12, -D / 2 - 9], 0.02);
    plan = [W, D]; def = 1; copt = { luff: true, clear: 20 };
    note = `${N} floors · ${Math.round(H)} m · precast panels`;
  } else if (kind === 'balcony') {
    // A lived-in block: its balconies come off and go back, stack by stack.
    const N = 14, F = 3.1, W = 30, D = 17, zf = D / 2;
    H = N * F;
    one(curtainWall(keep, 12, N, r, { lit: 0.3, busyFloors: 0 }), W, H, D, 0, H / 2, 0);
    con.add(0, H + 0.45, 0, W + 0.5, 0.9, D + 0.5);
    drk.add(-5, H + 2.2, -1, 7, 2.6, 5);
    // Five stacks, each at its own stage of the work.
    ['new', 'scaf', 'cut', 'old', 'old'].forEach((st, k) => {
      const x = -W / 2 + (k + 0.5) * W / 5;
      for (let f = 1; f < N; f++) {
        const y = f * F;
        if (st === 'cut') {
          // The high slabs are cut off; their bars stay in the wall.
          if (f > 5) { for (const q of [-1.2, -0.4, 0.4, 1.2]) bars.add([x + q, y, zf], [x + q, y - 0.2 * r(), zf + 0.5 + r() * 0.4], 0.03); continue; }
          // The low slabs wait on props.
          for (const q of [-1.3, 1.3]) tube.add([x + q, y - F + 0.07, zf + 1], [x + q, y - 0.07, zf + 1], 0.05);
        }
        // An old balcony has a concrete front; a new one is pale, with glass.
        (st === 'new' ? clad : con).add(x, y, zf + 0.65, 3.2, 0.2, 1.3);
        if (st === 'new') pane.add(x, y + 0.65, zf + 1.28, 3.2, 1.05, 0.03);
        else if (st === 'old') con.add(x, y + 0.55, zf + 1.25, 3.2, 1, 0.1);
      }
      if (st === 'scaf') scaf(x - 2.4, zf + 2.9, x + 2.4, zf + 2.9, 0, 1, H, { o: 2.7, cover: 0.9 });
      if (st === 'cut') {
        // A rubbish chute drops to a skip.
        for (let y = 3; y < H; y += 1.5) drk.add(x + 2.3, y, zf + 0.6, 0.7, 1.3, 0.7);
        stl.add(x + 2.3, 0.9, zf + 1.8, 2.2, 1.6, 4.2);
      }
    });
    // A swing stage hangs from roof davits, in front of the old stacks.
    const sx = W * 0.3, sy = H * 0.58;
    drk.add(sx, sy, zf + 2.1, 8, 0.2, 1); drk.add(sx, sy + 0.6, zf + 2.6, 8, 1, 0.04);
    for (const q of [-3.6, 3.6]) { dtube.add([sx + q, sy, zf + 2.1], [sx + q, H + 1.6, zf + 2.1], 0.02); tube.add([sx + q, H + 0.9, zf - 2.5], [sx + q, H + 1.6, zf + 2.1], 0.07); }
    lampC.add(sx, sy + 1.9, zf + 2, 0.5, 0.2, 0.3);
    // The site: a fence, a cabin, a lit door canopy.
    drk.add(0, 1.2, zf + 9, W + 12, 2.4, 0.12);
    stl.add(-W / 2 - 3, 1.5, zf + 5, 2.5, 2.6, 6);
    con.add(sx, 3.2, zf + 1.4, 6, 0.2, 2.8); lampW.add(sx, 3.05, zf + 1.4, 4.4, 0.06, 0.5);
    lampR.add(-5, H + 3.9, -1, 0.4, 0.4, 0.4);
    plan = [W, D + 6];
    note = `${N} floors · ${Math.round(H)} m · balcony repair, five stacks`;
  } else if (kind === 'timber') {
    // A mass-timber frame: posts, beams and floor panels on a concrete storey.
    const N = 7, F = 3.3, W = 36, D = 18, nx = 7, nz = 4, bx = W / (nx - 1), bz = D / (nz - 1);
    H = N * F;
    one(concrete, W + 14, 0.4, D + 14, 0, 0.2, 0);
    // The frame steps down toward one end.
    const top = i => N - Math.max(0, i - 2), both = i => Math.min(top(i), top(i + 1));
    con.add(-W / 2 + 4.5, (H + 4) / 2, 0, 7, H + 4, 7);
    con.add(0, F, 0, W + 0.4, 0.3, D + 0.4);
    for (let i = 0; i < nx; i++) {
      const x = -W / 2 + i * bx;
      for (let j = 0; j < nz; j++) {
        const z = -D / 2 + j * bz;
        con.add(x, F / 2, z, 0.6, F, 0.6);
        wood.add(x, (top(i) + 1) * F / 2, z, 0.42, (top(i) - 1) * F, 0.42);
        for (let f = 2; f <= top(i); f++) if (i < nx - 1 && f <= both(i)) wood.add(x + bx / 2, f * F - 0.35, z, bx, 0.6, 0.3);
      }
      for (let f = 2; f <= top(i); f++) wood.add(x, f * F - 0.35, 0, 0.3, 0.6, D);
      // A raking prop holds the newest posts.
      tube.add([x, (top(i) - 1) * F + 0.2, -D / 2 + bz], [x, top(i) * F - 0.7, -D / 2], 0.05);
      if (i === nx - 1) continue;
      for (let f = 2; f <= both(i); f++) {
        // The newest floor is part laid.
        if (f < both(i) || r() < 0.55) wood.add(x + bx / 2, f * F + 0.1, 0, bx - 0.06, 0.2, D + 0.3);
        if (r() < 0.8) lampW.add(x + bx / 2, f * F - 0.9, (r() < 0.5 ? -1 : 1) * (D / 2 - 1.2), 0.45, 0.2, 0.45);
      }
      // A weather membrane closes the low floors; glass follows it.
      for (let f = 1; f < both(i) - 2; f++) for (const s of [-1, 1]) if (r() < 0.88) {
        sheet.add(x + bx / 2, f * F + F / 2 + 0.05, s * (D / 2 + 0.3), bx, F - 0.3, 0.06);
        if (f === 1) pane.add(x + bx / 2, f * F + F / 2 + 0.2, s * (D / 2 + 0.35), bx * 0.55, 1.7, 0.05);
      }
    }
    // Floor panels and beams wait in stacks.
    for (let k = 0; k < 6; k++) wood.add(W / 2 + 5, 0.6 + k * 0.26, -3, 3, 0.22, 10);
    for (let k = 0; k < 3; k++) wood.add(W / 2 + 4.3 + k * 0.7, 0.75, 7, 0.5, 0.7, 6);
    plan = [W, D]; def = 1; copt = { jib: 44, clear: 16 };
    note = `${N} floors · ${Math.round(H)} m · timber frame, stepping down`;
  } else if (kind === 'slipform') {
    // Three bare cores rise by slip-form, long before any floor.
    const CORES = [[-17, 1, 9, 11, 54], [8, -3, 8, 8, 40], [24, 5, 7, 9, 27]];
    H = 54;
    one(concrete, 78, 0.5, 46, 0, 0.25, 0);
    for (const [x, z, w, d, h] of CORES) {
      con.add(x, h / 2, z, w, h, d);
      // Door holes mark each floor.
      for (let y = 2; y < h - 4; y += 3.4) { drk.add(x - w * 0.2, y, z + d / 2, 1.2, 2.2, 0.12); drk.add(x + w * 0.22, y, z - d / 2, 1.2, 2.2, 0.12); }
      // The form: steel panels round the wall top, under a wide work deck.
      for (const s of [-1, 1]) { stl.add(x + s * (w / 2 + 0.12), h - 0.3, z, 0.1, 1.4, d + 0.4); stl.add(x, h - 0.3, z + s * (d / 2 + 0.12), w + 0.4, 1.4, 0.1); }
      const a = w / 2 + 2.4, b = d / 2 + 2.4;
      drk.add(x, h + 0.5, z, a * 2, 0.1, b * 2);
      tube.run([[x - a, h + 1.6, z - b], [x + a, h + 1.6, z - b], [x + a, h + 1.6, z + b], [x - a, h + 1.6, z + b], [x - a, h + 1.6, z - b]], 0.025);
      for (const [px, pz] of [[-a, -b], [a, -b], [a, b], [-a, b], [0, -b], [0, b], [-a, 0], [a, 0]]) tube.add([x + px, h - 3.2, z + pz], [x + px, h + 1.6, z + pz], 0.03);
      // A hanging deck trails below, behind a lit skirt of sheeting.
      for (const s of [-1, 1]) {
        drk.add(x + s * (w / 2 + 1.2), h - 3.2, z, 2.4, 0.08, b * 2); drk.add(x, h - 3.2, z + s * (d / 2 + 1.2), w, 0.08, 2.4);
        sheet.add(x + s * a, h - 1.35, z, 0.06, 3.7, b * 2); sheet.add(x, h - 1.35, z + s * b, a * 2, 3.7, 0.06);
        lampC.add(x + s * (a - 0.4), h + 2.7, z + s * (b - 0.4), 0.6, 0.25, 0.5);
        lampW.add(x + s * (w / 2 + 1.2), h - 4.1, z, 0.4, 0.2, 0.4);
      }
      // Yokes span the walls; jack rods climb through them.
      for (let t = -w / 2 + 0.6; t <= w / 2 - 0.5; t += 2) {
        for (const s of [-1, 1]) { tube.add([x + t, h + 0.5, z + s * d / 2], [x + t, h + 2.8, z + s * d / 2], 0.06); bars.add([x + t, h + 0.5, z + s * (d / 2 - 0.2)], [x + t, h + 5.2, z + s * (d / 2 - 0.2)], 0.025); }
        tube.add([x + t, h + 2.8, z - d / 2], [x + t, h + 2.8, z + d / 2], 0.06);
      }
      lampR.add(x, h + 5.6, z, 0.5, 0.5, 0.5);
      // A scaffold stair climbs one side of each core.
      scaf(x - w / 2 - 1.7, z - 2.4, x - w / 2 - 1.7, z + 2.4, -1, 0, h - 4, { o: 1.6, cover: 0, lamps: 0.15 });
    }
    // On the raft: column starters, and a mat of bars for the first slab.
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      const x = -30 + i * 10, z = -15 + j * 15;
      if (CORES.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 3 && Math.abs(z - cz) < d / 2 + 3)) continue;
      con.add(x, 1, z, 0.7, 1.5, 0.7);
      starters(x, 1.7, z, 1.8);
    }
    for (let j = 0; j < 12; j++) bars.add([-6, 0.62, -19 + j * 0.9], [20, 0.62, -19 + j * 0.9], 0.03);
    plan = [58, 32]; def = 1; copt = { luff: true, clear: 14 };
    note = 'three cores · 27, 40 and 54 m · slip-form, no floors yet';
  } else if (kind === 'podium') {
    // A podium alone: three wide floors, and the footprint of a tower to come.
    const N = 3, F = 4.5, W = 64, D = 40, nx = 9, nz = 6;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    for (let f = 1; f <= N; f++) {
      con.add(0, f * F - 0.2, 0, W, 0.4, D);
      for (let k = 0; k < 7; k++) (r() < 0.6 ? lampC : lampW).add(W * (0.02 + r() * 0.46), f * F - 0.75, (r() < 0.5 ? -1 : 1) * (D / 2 - 1.5 - r() * 6), 0.5, 0.2, 0.5);
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) con.add(-W / 2 + 1 + i * (W - 2) / (nx - 1), H / 2, -D / 2 + 1 + j * (D - 2) / (nz - 1), 0.8, H, 0.8);
    // One half is closed and lit: shops at fit-out.
    one(curtainWall(keep, 10, N, r, { lit: 0.3, busyFloors: 1 }), W * 0.44, H - 0.5, D + 0.3, -W * 0.28, H / 2 - 0.2, 0);
    // The tower's footprint: a core stub, column starters, half a table form.
    const tx = W * 0.2, tw = 26, td = 22;
    con.add(tx - 4, H + 4, 0, 8, 8, 9);
    for (let t = -4; t <= 4; t += 0.7) for (const s of [-1, 1]) { bars.add([tx - 4 + t * 0.95, H + 8, s * 4.3], [tx - 4 + t * 0.95, H + 10, s * 4.3], 0.025); bars.add([tx - 4 + s * 3.8, H + 8, t], [tx - 4 + s * 3.8, H + 10, t], 0.025); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (i === 0 || i === 4 || j === 0 || j === 3) {
      const x = tx - tw / 2 + i * tw / 4, z = -td / 2 + j * td / 3;
      con.add(x, H + (i > 2 ? F / 2 : 0.7), z, 0.8, i > 2 ? F : 1.4, 0.8);
      starters(x, H + (i > 2 ? F : 1.4), z, 1.7);
    }
    drk.add(tx + tw * 0.3, H + F - 0.1, 0, tw * 0.5, 0.16, td + 1);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) tube.add([tx + tw * 0.07 + i * tw * 0.092, H, -td / 2 + j * td / 8], [tx + tw * 0.07 + i * tw * 0.092, H + F - 0.2, -td / 2 + j * td / 8], 0.04);
    // A second footprint has starters only.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) starters(-W * 0.38 + i * 6, H, -8 + j * 8, 1.6);
    // Rails guard the roof edge; stores and a cabin stand on it.
    tube.run([[-W / 2, H + 1.1, -D / 2], [W / 2, H + 1.1, -D / 2], [W / 2, H + 1.1, D / 2], [-W / 2, H + 1.1, D / 2], [-W / 2, H + 1.1, -D / 2]], 0.03);
    for (let t = -W / 2; t <= W / 2; t += 4) for (const s of [-1, 1]) tube.add([t, H, s * D / 2], [t, H + 1.1, s * D / 2], 0.03);
    for (let t = -D / 2; t <= D / 2; t += 4) for (const s of [-1, 1]) tube.add([s * W / 2, H, t], [s * W / 2, H + 1.1, t], 0.03);
    for (let k = 0; k < 6; k++) stl.add(-W * 0.1 + (r() - 0.5) * 10, H + 0.5, (r() - 0.5) * D * 0.7, 2 + r() * 5, 0.9, 1.3);
    stl.add(-W * 0.42, H + 1.3, D * 0.3, 6, 2.6, 2.5); lampW.add(-W * 0.42, H + 1.5, D * 0.3 + 1.28, 1.6, 0.9, 0.06);
    // A ramp climbs the back to the first deck.
    one(concrete, 19, 0.4, 5, W * 0.2, F / 2 - 0.1, -D / 2 - 2.7).rotation.z = Math.atan2(F, 18.5);
    for (const s of [-1, 1]) { drk.add(0, 1.4, s * (D / 2 + 7.5), W + 15, 2.4, 0.12); drk.add(s * (W / 2 + 7.5), 1.4, 0, 0.12, 2.4, D + 15); }
    plan = [W, D]; def = 1; copt = { jib: 52, clear: 30 };
    note = `podium only · ${N} floors · ${W} by ${D} m · a tower to come`;
  } else if (kind === 'gutted') {
    // An old brick shell: the walls are kept, the inside is gone.
    const N = 8, F = 3.6, W = 34, D = 18, hw = W / 2, hd = D / 2;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    // The front and both ends stand whole; the back is down to a stump.
    const BACK = [3, 3, 2.4, 2, 1.2, 1, 1, 2, 3.4, 5];
    pierced(brick, -hw, hd, hw, hd, 10, F, () => H);
    pierced(brick, -hw, -hd, hw, -hd, 10, F, i => F * BACK[i]);
    pierced(brick, hw, -hd, hw, hd, 5, F, i => (i ? H : F * 5.5));
    pierced(brick, -hw, -hd, -hw, hd, 5, F, i => (i ? H : F * 3.2));
    con.add(0, H + 0.3, hd + 0.15, W + 1, 0.6, 0.8);
    for (const s of [-1, 1]) con.add(s * (hw + 0.15), H + 0.3, 2, 0.8, 0.6, D - 4);
    // A retention frame holds the front: towers, walers, weights.
    for (const y of [2, 4, 6]) stl.add(0, y * F, hd + 0.4, W, 0.45, 0.3);
    for (let k = 0; k < 5; k++) {
      const x = -hw + 2 + k * (W - 4) / 4, z0 = hd + 0.7, z1 = hd + 4.6, top = F * 6.6;
      for (const q of [-0.7, 0.7]) { tube.add([x + q, 0, z0], [x + q, top, z0], 0.11); tube.add([x + q, 0, z1], [x + q, top * 0.75, z1], 0.11); tube.add([x + q, top * 0.75, z1], [x + q, top, z0], 0.09); }
      for (let y = 0, i = 0; y < top * 0.75 - 1; y += F, i++) { tube.add([x, y + F, z0], [x, y + F, z1], 0.06); tube.add([x, y, i % 2 ? z0 : z1], [x, y + F, i % 2 ? z1 : z0], 0.05); }
      con.add(x, 0.9, z1 + 0.4, 3, 1.4, 2.6);
    }
    // Raking shores hold the front from inside; a truss ties the ends.
    for (let k = 0; k < 4; k++) { const x = -hw + 6 + k * (W - 12) / 3; tube.add([x, 0.4, -hd + 5], [x, F * 5, hd - 0.4], 0.14); tube.add([x, 0.4, -hd + 9], [x, F * 2.6, hd - 0.4], 0.1); }
    for (let i = 0; i < 12; i++) {
      const x0 = -hw + i * W / 12, x1 = x0 + W / 12, y = F * 6.4;
      for (const dy of [0, 1.8]) tube.add([x0, y + dy, 3], [x1, y + dy, 3], 0.1);
      tube.add([x0, y + (i % 2 ? 1.8 : 0), 3], [x1, y + (i % 2 ? 0 : 1.8), 3], 0.06);
    }
    // A new steel frame starts inside.
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      const x = -hw + 4 + i * (W - 8) / 4, z = -hd + 3.5 + j * 6, top = F * (i < 3 ? 3 : 2);
      stl.add(x, top / 2, z, 0.36, top, 0.36);
      for (let f = 1; f * F <= top; f++) { if (i < 4 && f * F <= F * (i < 2 ? 3 : 2)) stl.add(x + (W - 8) / 8, f * F - 0.25, z, (W - 8) / 4, 0.5, 0.24); if (!j) stl.add(x, f * F - 0.25, z + 3, 0.24, 0.5, 6); }
    }
    // Rubble lies where the back wall fell; work lamps burn low inside.
    for (let k = 0; k < 7; k++) { const m = one(brickMat, 1.5 + r() * 3, 0.5 + r() * 1.2, 1.2 + r() * 2, (r() - 0.5) * W * 0.6, 0.7, -hd - 1 - r() * 5); m.rotation.set(r() * 0.5, r() * 3, r() * 0.5); }
    for (const x of [-10, 1, 11]) lampW.add(x, 2.6, 0, 0.6, 0.3, 0.6);
    lampC.add(-hw + 4, F * 3 + 0.4, -hd + 3.5, 0.6, 0.3, 0.5);
    scaf(hw + 1.3, hd, hw + 1.3, -hd, 1, 0, H + 1, { cover: 0.45 });
    plan = [W + 6, D + 12];
    note = `${N} floors · ${Math.round(H)} m · gutted shell, the front is held`;
  } else if (kind === 'topdown') {
    // A block comes down from the top, floor by floor.
    const N = 12, F = 3.3, W = 32, D = 18, nx = 6, nz = 4, shut = 4, cut = 10, edge = -W * 0.06;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    // The low floors keep a dark wall; above, the frame is stripped bare.
    one(curtainWall(keep, 12, shut, r, { lit: 0, busyFloors: 0 }), W, shut * F, D, 0, shut * F / 2, 0);
    for (let f = shut; f <= cut; f++) con.add(0, f * F - 0.15, 0, W + 0.4, 0.3, D + 0.4);
    con.add(W / 2 - 4.5, (shut + cut) * F / 2, 0, 7, (cut - shut) * F, 6);
    // Half of one more slab hangs on; its broken edge shows the bars.
    const y11 = (cut + 1) * F;
    con.add((edge + W / 2) / 2, y11 - 0.15, 0, W / 2 - edge, 0.3, D + 0.4);
    for (let z = -D / 2 + 0.4; z < D / 2; z += 0.5) bars.add([edge, y11 - 0.1, z], [edge - 0.5 - r() * 0.9, y11 - 0.2 - r() * 0.7, z + (r() - 0.5) * 0.4], 0.025);
    one(concrete, 5, 0.3, 4.4, edge - 2, y11 - 2, 3.5).rotation.z = 0.75;
    // A stump: a short column with bent bars.
    const stump = (x, y, z) => { const h = 0.4 + r() * 1.5; con.add(x, y + h / 2, z, 0.7, h, 0.7); for (const q of [-0.2, 0.2]) bars.add([x + q, y + h, z + q], [x + q + (r() - 0.5) * 1.2, y + h + 0.5 + r() * 0.9, z + (r() - 0.5) * 1.2], 0.03); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = -W / 2 + 0.9 + i * (W - 1.8) / (nx - 1), z = -D / 2 + 0.9 + j * (D - 1.8) / (nz - 1);
      con.add(x, (shut + cut) * F / 2, z, 0.7, (cut - shut) * F, 0.7);
      if (x > edge) { con.add(x, cut * F + F / 2, z, 0.7, F, 0.7); stump(x, y11, z); } else stump(x, cut * F, z);
    }
    // A small excavator with a breaker works on the top slab.
    const ex = -W * 0.3, ey = cut * F;
    for (const s of [-1, 1]) drk.add(ex, ey + 0.35, s * 1.1, 3.2, 0.7, 0.6);
    stl.add(ex - 0.3, ey + 1.5, 0, 2.6, 1.5, 2.2);
    tube.add([ex + 0.8, ey + 1.6, 0], [ex + 3.4, ey + 4.8, 0], 0.2); tube.add([ex + 3.4, ey + 4.8, 0], [ex + 5.8, ey + 3, 0], 0.16);
    dtube.add([ex + 5.8, ey + 3, 0], [ex + 6.1, ey + 1.1, 0], 0.14);
    lampW.add(ex + 0.9, ey + 2.4, 0.8, 0.3, 0.3, 0.3); lampC.add(ex - 6, ey + 3.4, -D / 2 + 1, 0.6, 0.3, 0.5); lampC.add(W / 2 - 2, y11 + 3.4, D / 2 - 1, 0.6, 0.3, 0.5);
    // Scaffold and sheeting screen two faces; two stay open.
    const hw = W / 2 + 1.5, hd = D / 2 + 1.5;
    scaf(-hw, hd, hw, hd, 0, 1, cut * F + 2, { cover: 0.92 }); scaf(-hw, -hd, -hw, hd, -1, 0, cut * F + 2, { cover: 0.92 });
    scaf(hw, -hd, -hw, -hd, 0, -1, cut * F, { cover: 0.12 }); scaf(hw, hd, hw, -hd, 1, 0, cut * F, { cover: 0.12 });
    // A chute and a heap of rubble at the back.
    for (let y = 3; y < cut * F; y += 1.5) drk.add(-4, y, -hd - 0.9, 0.8, 1.3, 0.8);
    for (let k = 0; k < 8; k++) { const m = one(concrete, 1.5 + r() * 3.5, 0.4 + r() * 1.4, 1.2 + r() * 2.4, -4 + (r() - 0.5) * 9, 0.6 + r() * 1.2, -hd - 4 - r() * 4); m.rotation.set(r() * 0.6, r() * 3, r() * 0.6); }
    plan = [W + 5, D + 5];
    note = `${N} floors · ${Math.round(H)} m · top-down demolition, at floor ${cut}`;
  } else if (kind === 'mastclimb') {
    // A slab block gets a new face from three mast-climbing platforms.
    const N = 13, F = 3, W = 45, D = 14, nb = 15, bw = W / nb, zf = D / 2, DONE = [9, 5, 2];
    H = N * F;
    one(curtainWall(keep, nb, N, r, { lit: 0.22, busyFloors: 0 }), W, H, D, 0, H / 2, 0);
    con.add(0, H + 0.4, 0, W + 0.4, 0.8, D + 0.4);
    drk.add(W * 0.2, H + 1.9, 0, 6, 2.2, 4);
    DONE.forEach((done, k) => {
      const x0 = -W / 2 + k * W / 3, zw = W / 3, xc = x0 + zw / 2, py = done * F + 0.9;
      for (let i = 0; i < 5; i++) for (let f = 0; f < N; f++) {
        const x = x0 + (i + 0.5) * bw, y = f * F;
        // New panels band the done floors; glass shows between them.
        if (f < done) { clad.add(x, y + 0.55, zf + 0.2, bw - 0.06, 1.1, 0.14); clad.add(x, y + F - 0.3, zf + 0.2, bw - 0.06, 0.6, 0.14); }
        // Above the platform the old face is off; insulation shows.
        else if (f < done + 2 && r() < 0.85) ins.add(x, y + 0.55, zf + 0.1, bw - 0.02, 1.1 + (r() < 0.5 ? 1.9 : 0), 0.1);
      }
      // Two masts carry one long platform, tied back to the wall.
      for (const q of [-0.3, 0.3]) {
        const mx = xc + q * zw;
        mast(mx, zf + 1.15, H + 2);
        for (let y = 6; y < H; y += 6) tube.add([mx, y, zf + 0.75], [mx, y, zf], 0.035);
        stl.add(mx, py + 1, zf + 1.15, 1, 1.9, 1.05);
      }
      drk.add(xc, py, zf + 1.15, zw - 0.8, 0.15, 1.8);
      for (const dy of [0.55, 1.1]) tube.add([xc - zw / 2 + 0.4, py + dy, zf + 2.05], [xc + zw / 2 - 0.4, py + dy, zf + 2.05], 0.022);
      for (let t = -zw / 2 + 0.4; t <= zw / 2 - 0.3; t += 2.36) tube.add([xc + t, py, zf + 2.05], [xc + t, py + 1.1, zf + 2.05], 0.022);
      clad.add(xc + 1.2, py + 0.7, zf + 1.3, 2.4, 1.1, 0.5);
      for (const q of [-0.18, 0.18]) lampC.add(xc + q * zw, py + 2.3, zf + 1.6, 0.5, 0.2, 0.3);
    });
    // New panels wait on pallets; a stair scaffold stands at one end.
    for (let k = 0; k < 5; k++) clad.add(-W / 2 + 4 + k * 3.4, 0.9, zf + 6, 2.6, 1.3, 1.2);
    drk.add(0, 1.4, zf + 9, W + 10, 2.4, 0.12);
    stl.add(W / 2 - 4, 1.5, zf + 6, 6, 2.6, 2.5);
    scaf(W / 2 + 1.5, 3, W / 2 + 1.5, -3, 1, 0, H + 1, { o: 1.5, cover: 0.5 });
    plan = [W + 5, D + 6];
    note = `${N} floors · ${Math.round(H)} m · re-clad from three mast climbers`;
  } else if (kind === 'modular') {
    // Room-size modules stack up on a podium, round a concrete core.
    const MW = 3.5, MH = 3, MD = 7.6, nx = 9, P = 4.6, cor = 1.8, W = nx * MW, D = MD * 2 + cor, UP = [10, 10, 9, 9, 0, 7, 5, 4, 2];
    H = P + 10 * MH;
    one(concrete, W + 18, 0.4, D + 16, 0, 0.2, 0);
    one(curtainWall(keep, 9, 1, r, { lit: 0.3, busyFloors: 0 }), W + 2, P, D + 2, 0, P / 2, 0);
    con.add(0, P + 0.15, 0, W + 2.4, 0.3, D + 2.4);
    const cx = -W / 2 + 4.5 * MW;
    con.add(cx, (H + 5) / 2, 0, MW, H + 5, D - 2);
    lampR.add(cx, H + 5.4, 0, 0.5, 0.5, 0.5);
    for (const s of [-1, 1]) lampC.add(cx, H + 4, s * (D / 2 - 1.2), 0.6, 0.3, 0.5);
    // A module: a pale box with one window in its outer end.
    const module = (x, y, z, s, wrapped) => {
      clad.add(x, y, z, MW - 0.1, MH - 0.1, MD - 0.05);
      // The newest keep their white wrap; a few of the rest are lit.
      if (wrapped) sheet.add(x, y, z + s * (MD / 2 + 0.02), MW - 0.3, MH - 0.3, 0.05);
      else (r() < 0.14 ? lampW : pane).add(x, y + 0.1, z + s * (MD / 2 + 0.01), MW - 1.2, 1.5, 0.06);
    };
    for (let i = 0; i < nx; i++) for (const s of [-1, 1]) {
      const n = Math.max(0, UP[i] - (s < 0 && i % 2 ? 1 : 0));
      for (let f = 0; f < n; f++) module(-W / 2 + (i + 0.5) * MW, P + 0.3 + f * MH + MH / 2, s * (cor / 2 + MD / 2), s, f >= n - 2);
    }
    // One module hangs from a spreader beam on four slings.
    const hx = -W / 2 + 6.5 * MW, hz = cor / 2 + MD / 2, hy = P + UP[6] * MH + 9;
    module(hx, hy, hz, 1, true);
    stl.add(hx, hy + 4.2, hz, 0.3, 0.3, MD * 0.9);
    for (const s of [-1, 1]) { for (const q of [-1, 1]) dtube.add([hx + q * (MW / 2 - 0.2), hy + MH / 2, hz + s * (MD / 2 - 0.3)], [hx, hy + 4.2, hz + s * MD * 0.42], 0.02); dtube.add([hx, hy + 4.2, hz + s * MD * 0.42], [hx, hy + 8.5, hz], 0.022); }
    // Two more wait on trailers.
    for (let k = 0; k < 2; k++) {
      const tx = W / 2 + 6 + k * 4.6, tz = -3 + k * 2;
      drk.add(tx, 1, tz, 2.8, 0.4, 12); drk.add(tx, 0.45, tz - 4, 2.8, 0.9, 2.6);
      clad.add(tx, 2.75, tz + 1, MW - 0.1, MH - 0.1, MD); sheet.add(tx, 2.75, tz + 1 + MD / 2 + 0.03, MW - 0.3, MH - 0.3, 0.05);
    }
    plan = [W, D]; def = 1; copt = { jib: 46, clear: 22 };
    note = `ten storeys of modules · ${Math.round(H)} m · one on the hook`;
  } else if (kind === 'brick') {
    // A brick block: blockwork leads, the brick face follows, scaffold all round.
    const N = 6, F = 3, W = 30, D = 14, hw = W / 2, hd = D / 2;
    H = N * F;
    one(concrete, W + 16, 0.4, D + 16, 0, 0.2, 0);
    for (let f = 1; f < N; f++) con.add(0, f * F - 0.12, 0, W - 0.6, 0.24, D - 0.6);
    // The inner leaf is near full height; its top is uneven.
    const inner = n => { const t = Array.from({ length: n }, () => H - Math.floor(r() * 3) * 0.6); return i => t[i]; };
    // The brick is high at the corners and low between them.
    const outer = n => i => Math.round(F * (2.5 + 1.7 * Math.abs(2 * i / (n - 1) - 1)) / 0.3) * 0.3;
    const o = { pier: 1.3, t: 0.25 };
    for (const [ax, az, bx, bz, n] of [[-hw, hd, hw, hd, 10], [-hw, -hd, hw, -hd, 10], [hw, -hd, hw, hd, 4], [-hw, -hd, -hw, hd, 4]]) {
      const k = 1 - 0.45 / Math.max(Math.abs(ax), Math.abs(bx)), kz = 1 - 0.45 / hd;
      pierced(blk, ax * (az === bz ? 1 : k), az * (az === bz ? kz : 1), bx * (az === bz ? 1 : k), bz * (az === bz ? kz : 1), n, F, inner(n), o);
      pierced(brick, ax, az, bx, bz, n, F, outer(n), o);
    }
    ring(W, D, F * 4.8, { cover: 0, lamps: 0.25 });
    // Pallets of brick stand on the decks and on the ground.
    for (let k = 0; k < 16; k++) { const s = r() < 0.5 ? -1 : 1, l = 1 + Math.floor(r() * 6); brick.add((r() - 0.5) * (W - 2), l * 2 + 0.45, s * (hd + 0.65), 0.9, 0.7, 0.8); }
    for (let k = 0; k < 10; k++) brick.add(-hw + 2 + (k % 5) * 1.5, 0.9, hd + 6 + Math.floor(k / 5) * 1.5, 1, 1, 1);
    // A mortar silo stands on legs at one end.
    const silo = new Mesh(keep(new CylinderGeometry(1.3, 1.3, 5, 16)), steel);
    silo.position.set(hw + 5.5, 5.5, -2);
    group.add(silo);
    for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube.add([hw + 5.5 + ax, 0.4, -2 + az], [hw + 5.5 + ax, 3.2, -2 + az], 0.07);
    // A hoist climbs the other end.
    mast(-hw - 2.3, 2, F * 5.6);
    stl.add(-hw - 2.3, F * 2.4, 3.2, 1.5, 2.4, 1.5);
    // The first roof trusses stand at one end; more lie in a stack.
    for (let k = 0; k < 8; k++) {
      const x = -hw + 0.6 + k * 1.2;
      woodT.add([x, H, -hd], [x, H, hd], 0.07); woodT.add([x, H, 0], [x, H + 3.2, 0], 0.05);
      for (const s of [-1, 1]) { woodT.add([x, H, s * hd], [x, H + 3.2, 0], 0.07); woodT.add([x, H, s * hd * 0.5], [x, H + 1.6, s * hd * 0.5], 0.04); woodT.add([x, H, s * hd * 0.5], [x, H + 3.2, 0], 0.04); }
    }
    for (const z of [-hd * 0.5, 0, hd * 0.5]) woodT.add([-hw + 0.6, H + (z ? 1.6 : 3.2), z], [-hw + 9, H + (z ? 1.6 : 3.2), z], 0.04);
    for (let k = 0; k < 5; k++) wood.add(hw - 8, H - F + 0.4 + k * 0.14, 0, 0.12, 0.12, D - 2);
    plan = [W + 5, D + 5];
    note = `${N} floors · ${Math.round(H)} m · brick and block, the roof is next`;
  } else {
    // An old block gains two storeys under a lit temporary roof.
    const N = 7, F = 3.2, W = 32, D = 15, hw = W / 2, hd = D / 2, F2 = 3.4, R = N * F, E = Math.ceil((R + 2 * F2 + 1.6) / 2) * 2, rise = 4.2, zE = hd + 1.5;
    H = E + 1 + rise;
    one(curtainWall(keep, 12, N, r, { lit: 0.3, busyFloors: 0 }), W, R, D, 0, R / 2, 0);
    con.add(0, R + 0.3, 0, W + 0.6, 0.6, D + 0.6);
    // The new storeys: a steel frame, one deck, the first wall panels.
    const y0 = R + 0.6, bx = (W - 3) / 6;
    for (let i = 0; i < 7; i++) {
      const x = -hw + 1.5 + i * bx;
      for (let j = 0; j < 3; j++) stl.add(x, y0 + F2, -hd + 1.5 + j * (D - 3) / 2, 0.3, 2 * F2, 0.3);
      for (const f of [1, 2]) stl.add(x, y0 + f * F2 - 0.25, 0, 0.22, 0.45, D - 3);
      if (i < 3) for (const s of [-1, 1]) clad.add(x + bx / 2, y0 + F2 / 2, s * (hd - 1.3), bx - 0.1, F2 - 0.2, 0.12);
    }
    for (const f of [1, 2]) for (let j = 0; j < 3; j++) stl.add(0, y0 + f * F2 - 0.25, -hd + 1.5 + j * (D - 3) / 2, W - 3, 0.45, 0.22);
    drk.add(0, y0 + F2, 0, W - 2.6, 0.12, D - 2.6);
    for (let k = 0; k < 6; k++) lampW.add(-hw + 3 + k * (W - 6) / 5, E + 0.4, (k % 2 ? -1 : 1) * 2.5, 0.5, 0.25, 0.5);
    // Scaffold wraps the block; sheets close it only at the new storeys.
    ring(W, D, E, { o: 1.5, cover: 0.95, from: R - 1, lamps: 0.12 });
    // The temporary roof: trussed ribs, eaves to ridge, under a lit sheet.
    for (let k = 0; k <= 14; k++) {
      const x = -hw - 1.5 + k * (W + 3) / 14;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const p = t => [x, E + 1 + rise * t, s * zE * (1 - t)], q = t => [x, E + rise * t, s * zE * (1 - t)];
        tube.add(p(i / 5), p((i + 1) / 5), 0.045); tube.add(q(i / 5), q((i + 1) / 5), 0.035);
        tube.add(i % 2 ? p(i / 5) : q(i / 5), i % 2 ? q((i + 1) / 5) : p((i + 1) / 5), 0.025);
      }
    }
    // One end bay is open: the ribs show there.
    const tent = sheeting(0.24), slope = Math.hypot(zE, rise), a = Math.atan2(rise, zE);
    for (const s of [-1, 1]) one(tent, W - 2.2, 0.08, slope, -2.6, E + 1.14 + rise / 2, s * zE / 2).rotation.x = s * a;
    // A hoist climbs one end, to the new floor.
    mast(hw + 3.6, 0, E - 2);
    stl.add(hw + 3.6, R * 0.55, 1.2, 1.5, 2.4, 1.5); lampW.add(hw + 3.6, R * 0.55 + 0.3, 1.97, 0.9, 0.5, 0.05);
    drk.add(0, 1.4, hd + 8, W + 12, 2.4, 0.12);
    plan = [W + 6, D + 6];
    note = `${N} old floors and 2 new · ${Math.round(H)} m · a temporary roof`;
  }

  const sets = [[con, concrete], [drk, dark], [stl, steel], [sheet, sheetMat], [brick, brickMat], [blk, blockMat], [wood, woodMat], [clad, cladMat], [ins, insMat], [pane, glassMat], [lampW, warm], [lampC, cold], [lampR, red], [tube, steel], [dtube, dark], [bars, rust], [woodT, woodMat]];
  // An empty set draws nothing: leave it out.
  for (const [c, mat] of sets) if (c.count) group.add(c.mesh(mat));
  const cranes = siteCranes(keep, group, craneN ?? def, plan[0], plan[1], H, { paint, ...copt });
  const parts = sets.reduce((n, [c]) => n + c.count, 0) + cranes.reduce((n, c) => n + c.parts, 0);
  const paints = { set: c => { steel.color.set(c); cranes.forEach(k => k.steel.color.set(c)); } };
  return { group, top: turnAll(cranes), steel: { color: paints }, parts, h: H + (cranes.length ? 34 + cranes.length * 12 : 22), note: `${note} · ${cranes.length} crane${cranes.length === 1 ? '' : 's'}` };
}
