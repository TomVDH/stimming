// @ts-check
// Sonder: the slow TV cuts. Each shot is a start, an end and a length.
// The rare rooms come from the furniture layouts.
import { baysAt, gardenFloor } from '../shared/megacity/vancouver.js';
import { Vector3 } from 'three';

/**
 * The rooms of a tower that hold a rare find, and those with someone to see.
 * @param {{ room: import('../shared/megacity/near/layout.js').RoomPlan, layout: import('../shared/megacity/near/layout.js').Layout }[]} homes
 * @returns {{ rare: { floor: number, col: number }[], folk: { floor: number, col: number, u: number }[] }} `u`: metres along the face to the figure.
 */
export function rareRooms(homes) {
  const at = ({ room }) => ({ floor: room.f, col: room.col });
  return {
    rare: homes.filter(h => h.layout.rare).map(at),
    // The lit fir is nobody, and a figure deep in the room does not read.
    folk: homes.filter(({ room, layout }) => room.ahead && layout.who[0] >= 0 && layout.who[0] !== 40 && layout.who[2] > -1.8).map(h => ({ ...at(h), u: h.room.at0 + h.layout.who[1] })),
  };
}

/** Every shot runs this many times its own length. */
const SLOW = 2.4;
/** The order of the cuts: a wide or moving shot sits between two tight ones. */
// The 'garden' cut is parked with the sky garden.
const ORDER = ['rise', 'room', 'below', 'rare', 'along', 'room', 'orbit', 'rare', 'crest', 'room', 'down', 'rare', 'rack'];
const DEG = 180 / Math.PI;
/**
 * The cutter. Each call gives the next shot.
 * y: metres; yaw: degrees; mm: the lens; px: metres aside; low: 1 puts the eye at the street.
 * @param {{ tower: any, top: number, low: number, hx: number, hz: number, life: any, rooms: ReturnType<typeof rareRooms>, frame: () => { w: number, h: number }, dist: number, rise: number, rng?: () => number }} o
 */
export function makeCutter({ tower, top, low, hx, hz, life, rooms, frame, dist, rise, rng = Math.random }) {
  const { rare, folk } = rooms;
  const slot = tower.slot, glass = tower.faces.filter(f => f.cols.length > 0 && !f.podium && (f.lone || f.width > 5));
  const V = new Vector3(), pick = a => a[Math.floor(rng() * a.length)], side = () => rng() < 0.5 ? -1 : 1;
  let at = Math.floor(rng() * ORDER.length), seen = [];
  // A window, as the camera's own numbers: turn, height, metres aside.
  const aimAt = (face, floor, col) => {
    const u = (col - face.col0 + 0.5) * face.pitch;
    V.copy(face.normal).transformDirection(tower.group.matrixWorld);
    const yaw = Math.atan2(V.x, V.z);
    V.copy(face.origin).addScaledVector(face.tangent, u);
    tower.group.localToWorld(V);
    return { yaw: yaw * DEG, y: V.y + (floor + 0.5) * face.floorH, px: (V.x - hx) * Math.cos(yaw) - (V.z - hz) * Math.sin(yaw) };
  };
  const faceOf = col => glass.find(f => col >= f.col0 && col < f.col0 + f.cols.length);
  const litRoom = () => {
    for (let k = 0; k < 300; k++) {
      const f = pick(glass), floor = Math.floor(rng() * f.floors), col = f.col0 + Math.floor(rng() * f.cols.length), id = `${floor}/${col}`;
      if (life.state(slot, floor, col) !== 'lit' || life.shut(slot, floor, col) || seen.includes(id)) continue;
      seen = [id, ...seen].slice(0, 12);
      return aimAt(f, floor, col);
    }
    return null;
  };
  const rareRoom = () => {
    const open = rare.filter(r => faceOf(r.col) && !seen.includes(`${r.floor}/${r.col}`));
    if (!open.length) return null;
    const r = pick(open), f = faceOf(r.col);
    seen = [`${r.floor}/${r.col}`, ...seen].slice(0, 12);
    // Its light comes on and its shutters open before the cut.
    life.tap(slot, r.floor, r.col, true);
    life.blind(slot, r.floor, r.col, false);
    return aimAt(f, r.floor, r.col);
  };
  // A slow drift over a room, from just beside it.
  const tight = (r, mm, secs) => { const s = side(); return { from: { ...r, px: r.px + s * 1.1, mm }, to: { ...r, px: r.px - s * 0.7, y: r.y + 0.25, mm: mm * 1.07 }, secs }; };
  const make = {
    garden: () => { const f = pick(glass.filter(g => !g.nook)), n = f.cols.length, floor = gardenFloor(f.floors), s = side(), r = aimAt(f, floor, f.col0 + Math.floor(n / 2)); return f.floors < 30 ? null : { from: { ...r, px: r.px - s * 4, mm: 560 }, to: { ...r, px: r.px + s * 4, mm: 600 }, secs: 17 }; },
    room: () => { const r = litRoom(); return r && tight(r, 720 + rng() * 380, 11 + rng() * 4); },
    rare: () => { const r = rareRoom(); return r && tight(r, 1000 + rng() * 300, 13); },
    rise: () => { const r = litRoom(), mm = 380 + rng() * 120; return r && { from: { ...r, y: r.y - 5, mm }, to: { ...r, y: r.y + 5, mm }, secs: 15 }; },
    down: () => { const r = litRoom(), mm = 380 + rng() * 120; return r && { from: { ...r, y: r.y + 5, mm }, to: { ...r, y: r.y - 5, mm }, secs: 15 }; },
    along: () => { const r = litRoom(), s = side(), mm = 480 + rng() * 120; return r && { from: { ...r, px: -s * 8, mm }, to: { ...r, px: s * 8, mm }, secs: 17 }; },
    orbit: () => { const r = litRoom(), s = side(), yaw = (r?.yaw ?? 0) + s * 34, y = low + (top - low) * (0.35 + rng() * 0.4); return { from: { y, yaw, px: 0, mm: 210 }, to: { y: y + 3, yaw: yaw - s * 13, px: 0, mm: 220 }, secs: 16 }; },
    below: () => { const s = side(), yaw = (pick(glass) ? rng() * 360 : 0), y = low + (top - low) * 0.5; return { from: { y, yaw, px: 0, mm: 190, low: 1 }, to: { y: y + 14, yaw: yaw + s * 5, px: 0, mm: 215, low: 1 }, secs: 16 }; },
    crest: () => { const yaw = rng() * 360, s = side(); return { from: { y: top - 20, yaw, px: 0, mm: 270 }, to: { y: top - 2, yaw: yaw + s * 8, px: 0, mm: 250 }, secs: 18 }; },
    rack: () => { const r = litRoom(), s = side(); return { from: { y: r?.y ?? 80, yaw: (r?.yaw ?? 0) + 24 * s, px: -11 * s, mm: 300 }, to: { y: (r?.y ?? 80) + 1, yaw: (r?.yaw ?? 0) + 21 * s, px: -10 * s, mm: 310 }, secs: 14, rack: true }; },
  };
  // The opening: a dark window with someone home, on the crossing of two thirds.
  // The light comes on; then the view draws back to the whole tower.
  const opening = () => {
    const homes = folk.map(r => {
      const f = faceOf(r.col);
      if (!f || f.nook || r.floor >= f.floors) return null;
      const u = r.u, c = Math.floor(u / f.pitch), off = Math.abs(u / f.pitch - c - 0.5);
      if (!f.cols[c] || baysAt(f, r.floor)[c].kind === 'wall' || off > 0.36 || !life.bare(slot, r.floor, f.col0 + c)) return null;
      const mid = Math.abs(r.floor / f.floors - 0.5), sill = baysAt(f, r.floor)[c].kind === 'win' ? 0 : 0.3;
      return { f, r, u, score: mid + sill + (life.state(slot, r.floor, r.col) === 'dark' ? 0 : 0.15) + rng() * 0.25 };
    }).filter(h => h && Math.abs(h.r.floor / h.f.floors - 0.5) < 0.36).sort((a, b) => a.score - b.score);
    if (!homes.length) return null;
    const { f, r, u } = homes[0], MM0 = 560, MM1 = 71, a = aimAt(f, r.floor, r.col);
    const ownerOf = (fl, c) => { const w = tower.plans?.[(fl * slot.cols + c) * 4 + 3] ?? c; return w < 0 ? -1 : w % 1024; };
    // Lone faces share one wall: all that look the same way light up.
    const home = ownerOf(r.floor, r.col), front = f.lone ? glass.filter(g => g.normal.dot(f.normal) > 0.9) : [f];
    const dimmed = [], dimWas = [[r.floor, r.col, life.state(slot, r.floor, r.col) !== 'dark']];
    life.tap(slot, r.floor, r.col, false);
    // The rooms round it start dark, a few of them lit; the share rises to the night's with the distance, so the pull back shows no hole.
    for (let fl = Math.max(0, r.floor - 16); fl <= Math.min(slot.floors - 1, r.floor + 16); fl++) {
      const near = Math.min(1, Math.max(0, (Math.abs(fl - r.floor) - 2) / 14));
      for (let c = 0; c < slot.cols; c++) {
        // A room counts once, at the window that owns it, or its own light is lost.
        if (ownerOf(fl, c) !== c || (fl === r.floor && c === home)) continue;
        if (life.state(slot, fl, c) === 'none' || rng() < 0.05 + 0.3 * near * near) continue;
        dimWas.push([fl, c, life.state(slot, fl, c) !== 'dark']);
        life.tap(slot, fl, c, false);
        if (front.some(g => c >= g.col0 && c < g.col0 + g.cols.length)) dimmed.push([fl, c]);
      }
    }
    // The first frame shows them dark: no lamp fades out in view.
    life.snap();
    // The face stands nearer than the aim point, so both offsets scale.
    V.copy(f.origin).addScaledVector(f.tangent, u);
    tower.group.localToWorld(V);
    const yaw = a.yaw / DEG, near = (V.x - hx) * Math.sin(yaw) + (V.z - hz) * Math.cos(yaw), ux = (V.x - hx) * Math.cos(yaw) - (V.z - hz) * Math.sin(yaw);
    const s = frame(), w = s.w / MM0, h = s.h / MM0, left = 1 - near / dist;
    const px = (ux + 0.18 * w * left) / (0.3 + 0.7 * left), y = a.y - f.floorH / 2 + 1.2 + 0.1 * h * left + rise * h / 2 * near / dist;
    const mid = f.floors < 30 ? (low + top) / 2 : aimAt(f, gardenFloor(f.floors), f.col0).y + 4;
    const DARK = 2.5, HOLD = 3, PULL = 10, END = 1.5;
    return {
      from: { y, yaw: a.yaw, px, mm: MM0 }, to: { y: mid, yaw: a.yaw - 25, px: -6, mm: MM1 }, secs: DARK + HOLD + PULL + END,
      // The name waits until the tower clears the left side.
      mark: [DARK + HOLD + PULL * 0.75, DARK + HOLD + PULL + END - 0.2],
      light: { at: DARK, on: () => life.tap(slot, r.floor, r.col, true) },
      // The dark rooms belong to this shot alone: when it ends or is broken off, the tower's own lighting returns.
      restore: () => { for (const [fl, c, on] of dimWas.splice(0)) life.release(slot, fl, c, on); },
      // As the view draws back, more rooms on this face light up, a few at first and then faster.
      sparks: dimmed.filter(() => rng() < 0.5).map(([fl, c]) => ({ at: DARK + HOLD + (PULL + END - 1) * Math.sqrt(rng()), on: () => life.tap(slot, fl, c, true) })).sort((a, b) => a.at - b.at),
      // The lens opens by even steps; the aim follows the picture's width.
      ease: t => {
        const x = Math.min(1, Math.max(0, (t - DARK - HOLD) / PULL)), e = x * x * x * (x * (x * 6 - 15) + 10), mm = MM0 * (MM1 / MM0) ** e;
        return { mm, aim: (1 / mm - 1 / MM0) / (1 / MM1 - 1 / MM0), turn: e };
      },
    };
  };
  let first = true;
  return () => {
    if (first) { first = false; const shot = opening(); if (shot) return { kind: 'opening', ...shot }; }
    for (let k = 0; k < ORDER.length; k++) {
      const kind = ORDER[at++ % ORDER.length], shot = make[kind]();
      if (shot) return { kind, ...shot, secs: shot.secs * SLOW };
    }
    return { kind: 'orbit', ...make.orbit() };
  };
}
