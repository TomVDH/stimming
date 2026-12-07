// One rig: a fixed jacket platform, in metres. The sea surface is y = 0.
// +x is the flare side, -x the quarters side; the camera looks at the +z face.
import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PointLight } from 'three';
import type { Boxes } from './struts.ts';
import { boxes, disposeShapes, rng, struts } from './struts.ts';
import type { P3 } from './struts.ts';
import { lattice, tower } from './lattice.ts';
import { BAY, LIFT, disposeTarp, tarpGlow, tarpMesh } from './tarp.ts';
import { disposeLamps, haloLevel, lampSet } from './lamps.ts';
import type { LampSet } from './lamps.ts';
import { addFlame, disposeFlames } from './flame.ts';
import { wear } from './wear.ts';
import { disposePrecip, precipMesh } from './precip.ts';

// Each instance carries its own colour, so the materials stay white.
// Wet steel: smooth, for the structure.
const steel = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.35 });
// Paint, rust and cladding: matt.
const paint = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05 });
const pad = new MeshStandardMaterial({ color: 0x2f3d36, roughness: 0.85, metalness: 0.05 });
// Both weather: steel rusts more; paint takes grime and some rust.
wear(steel, 'steel', 0.35, 0.35);
wear(paint, 'paint', 0.3, 0.25);
const padGeo = new CylinderGeometry(11.9, 11.9, 0.5, 8);
const pillarGeo = new CylinderGeometry(1, 1, 1, 28);
// Lamp glass: unlit, and brighter than white, for the tone map and a later bloom.
const LAMP_GAIN = 1.8;
// The four legs: x and z of the corners from the rig's middle, and the radius, in metres.
export const LEG = { x: 26, z: 20, r: 3.6 };
// The three decks: their heights, and their half widths in x and z.
export const DECK = { y: [20, 28, 36], x: 35, z: 30 };
const lamp = new MeshBasicMaterial({ color: 0xffffff });
lamp.color.setScalar(LAMP_GAIN);
haloLevel(LAMP_GAIN);
const lights: { light: PointLight; full: number }[] = [];
// Sets every rig lamp: 0 is off, 1 is full night strength.
export function lampLevel(k: number) {
  lamp.color.setScalar(LAMP_GAIN * k);
  haloLevel(LAMP_GAIN * k);
  tarpGlow(k);
  for (const l of lights) l.light.intensity = l.full * k;
}
// Sodium orange for every work lamp; red marks the high points (Tom, 2026-11-30).
const WARM = 0xff9a3c, RED = 0xff1c0c, ROOM = 0x7a5226;
export function disposeRigs() { lamp.dispose(); disposeLamps(); disposeFlames(); disposePrecip(); lights.length = 0; steel.dispose(); paint.dispose(); pad.dispose(); padGeo.dispose(); pillarGeo.dispose(); disposeShapes(); disposeTarp(); }

const DARK = 0x2b2f33, RUST = 0x5b3b27, WHITE = 0xd6d4ca, YELLOW = 0xc2961f, ORANGE = 0xb9521d;
const GREY = 0x6b7073, GREEN = 0x4b584f, GLASS = 0x0e1318, PALE = 0x9a9b94;
const CARGO = [0x2f4d66, 0x6a2c23, 0x3d5244, 0x77797a, 0x8a6a2a];

export interface RigParts {
  // The drill floor, the derrick and the crown block.
  derrick: Group;
  // The burner at the end of the flare boom.
  flareTip: Object3D;
  // Each crane turns about y.
  cranes: Group[];
  helideck: Mesh;
  // The scaffold sheet; userData.sim holds its wind and gusts.
  tarp: Mesh;
  // Named points; each one carries a lamp head.
  floodlights: Object3D[];
}
export interface Rig {
  group: Group;
  parts: RigParts;
}

// far: thick struts, no fine braces and no handrails, for the rig in the distance.
export function buildRig({ far = false }: { far?: boolean } = {}): Rig {
  const fine = !far, thick = far ? 1.6 : 1, floor = far ? 0.55 : 0;
  const group = new Group(), r = rng(239), lit = rng(41);
  const floodlights: Object3D[] = [];
  const spot = (parent: Object3D, name: string, x: number, y: number, z: number) => {
    const o = new Object3D();
    o.name = name;
    o.position.set(x, y, z);
    parent.add(o);
    floodlights.push(o);
    // Each point carries a lamp head; the name picks its colour.
    const red = name === 'crown' || name.endsWith('Tip');
    // The deck corner points stay dark: few lamps, a dark rig.
    if (name.startsWith('deck') || name.startsWith('quarters')) return o;
    // A halo and, on the close rig, a small dark housing.
    halos(parent).add(x, y, z, red ? 2.2 : name.startsWith('helideck') ? 1.6 : 3.4, red ? RED : WARM, red ? 'beacon' : 'flood');
    if (fine && parent === group) sb.add(x, y + 0.3, z, 0.5, 0.3, 0.5);
    return o;
  };
  // One lamp mesh for each parent, so a lamp moves with its crane.
  const halosBy = new Map<Object3D, LampSet>();
  const halos = (parent: Object3D) => { let h = halosBy.get(parent); if (!h) { h = lampSet(far ? 500 : 100 + halosBy.size * 37); halosBy.set(parent, h); } return h; };
  // Lit windows are plain bright boxes.
  const glows = new Map<Object3D, Boxes>();
  const glow = (parent: Object3D) => { let b = glows.get(parent); if (!b) { b = boxes(WARM); glows.set(parent, b); } return b; };
  // ss: steel struts. ps: painted struts. sb, pb: the same for boxes.
  const ss = struts(DARK, thick, floor), ps = struts(RUST, thick, floor), sb = boxes(DARK), pb = boxes(GREY);

  // A handrail: posts, a top rail and a knee rail.
  const rail = (a: P3, b: P3) => {
    if (!fine) return;
    const dx = b[0] - a[0], dz = b[2] - a[2], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 1.75));
    for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, y = a[1] + (b[1] - a[1]) * i / n, z = a[2] + dz * i / n; ss.add([x, y, z], [x, y + 1.1, z], 0.05); }
    for (const h of [0.55, 1.1]) ss.add([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.05);
  };
  const loop = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    rail([x0, y, z0], [x1, y, z0]); rail([x1, y, z0], [x1, y, z1]); rail([x1, y, z1], [x0, y, z1]); rail([x0, y, z1], [x0, y, z0]);
  };
  // One stair flight with a rail on each side.
  const flight = (a: P3, b: P3, w: number) => {
    sb.beam(a, b, 0.3, w);
    if (!fine) return;
    const along = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
    for (const s of [-1, 1]) {
      const o: P3 = along ? [0, 1, s * w / 2] : [s * w / 2, 1, 0];
      ss.add([a[0] + o[0], a[1] + o[1], a[2] + o[2]], [b[0] + o[0], b[1] + o[1], b[2] + o[2]], 0.05);
    }
  };

  /* ---------- legs ---------- */
  // Four plain round pillars stand straight, as in the block-out (Tom, 2026-11-30).
  const LX = [-27, -9, 9, 27], LZ = [-LEG.z, LEG.z], JT = 20, PX = LEG.x, PR = LEG.r;
  const legs = new InstancedMesh(pillarGeo, steel, 8), LM = new Matrix4(), LC = new Color();
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => {
    // The swell reaches 9 m, so each pillar goes on well below it.
    legs.setMatrixAt(i, LM.makeScale(PR, 44, PR).setPosition(sx * PX, -2, sz * LZ[1]));
    legs.setColorAt(i, LC.setHex(DARK));
    // The splash zone rusts first.
    legs.setMatrixAt(i + 4, LM.makeScale(PR + 0.04, 13, PR + 0.04).setPosition(sx * PX, 0.5, sz * LZ[1]));
    legs.setColorAt(i + 4, LC.setHex(0x3d2c22));
  });
  legs.frustumCulled = false;
  group.add(legs);
  // One ring of tubes ties the pillars, above the highest swell.
  const RY = 13;
  for (const z of LZ) ss.add([-PX, RY, z], [PX, RY, z], 0.8);
  for (const x of [-PX, PX]) ss.add([x, RY, -20], [x, RY, 20], 0.8);

  /* ---------- waterline ---------- */
  // Conductor pipes drop from the drill floor to the sea bed.
  const CX = 6;
  for (const dx of far ? [-2, 2] : [-3, -1, 1, 3]) for (const dz of far ? [-2, 2] : [-2.5, 0, 2.5]) {
    ps.add([CX + dx, -18, dz], [CX + dx, 7, dz], 0.4, RUST);
    ss.add([CX + dx, 7, dz], [CX + dx, 36, dz], 0.38);
  }
  for (const y of [RY, -6]) {
    ss.run([[CX - 4.2, y, -3.6], [CX + 4.2, y, -3.6], [CX + 4.2, y, 3.6], [CX - 4.2, y, 3.6], [CX - 4.2, y, -3.6]], 0.3);
    // The upper guide hangs on the ring; the lower one hangs on the pipes.
    if (y === RY) for (const z of [-3.6, 3.6]) for (const x of [CX - 4.2, CX + 4.2]) ss.add([x, y, z], [x, y, z < 0 ? -20 : 20], 0.3);
  }
  // Two risers climb the leg nearest the camera on the quarters side.
  for (const o of [1.9, 2.9]) {
    const x = -PX + (o - 2.4) * 1.6, z = 20 + PR + 0.5;
    ps.run([[x, -18, z], [x, 17, z], [x + 2.5, 19.2, z - 1]], 0.3, o < 2 ? RUST : 0x6f5a2a);
    if (fine) for (const y of [-10, 0, 10]) ss.add([x, y, 20], [x, y, z], 0.14);
  }
  // Pump caissons hang from the cellar deck into the sea.
  for (const [x, z] of [[31, -26], [-31, 26], [20, 27]]) { ss.add([x, 20, z], [x, 4, z], 0.55); ps.add([x, 4, z], [x, -13, z], 0.57, RUST); }
  // The boat landing: a fender frame on the +z face.
  const BZ = 26.2;
  for (const y of [-6, -2, 2, 5.5]) ps.add([8, y, BZ], [28, y, BZ], 0.3, RUST);
  for (let x = 9; x <= 27; x += far ? 6 : 2.25) ps.add([x, -7, BZ], [x, 5.5, BZ], 0.26, RUST);
  for (const y of [-6, 5.5]) ps.add([PX, y, 20], [PX, y, BZ], 0.3, RUST);
  ps.add([8, 5.5, BZ], [9, RY, 20], 0.3, RUST);
  sb.add(18, 5.7, BZ - 1.2, 20, 0.2, 2);
  rail([8, 5.8, BZ - 0.2], [28, 5.8, BZ - 0.2]);
  // Stairs climb from the landing to the cellar deck.
  for (let i = 0; i < 3; i++) {
    const y = 5.8 + i * 4.7, x0 = i % 2 ? 16 : 9, x1 = i % 2 ? 9 : 16;
    flight([x0, y, BZ - 1.2 - (i % 2) * 0.1], [x1, y + 4.7, BZ - 1.2], 1.2);
    if (fine) sb.add(x1 + (i % 2 ? -1 : 1), y + 4.7, BZ - 1.2, 2, 0.15, 2.4);
  }
  for (const x of [8, 17]) ss.add([x, 5.8, BZ - 2.4], [x, 20, BZ - 2.4], 0.14);

  /* ---------- decks ---------- */
  // Three open decks; the frame shows from below.
  const DY = DECK.y, HX = DECK.x, HZ = DECK.z;
  for (const [x, iz] of LX.flatMap(x => [[x, 0], [x, 1]])) ss.add([x, JT, LZ[iz]], [x, 36, LZ[iz]], 0.9);
  DY.forEach((y, d) => {
    sb.add(0, y, 0, 2 * HX, 0.25, 2 * HZ);
    const deep = far ? 1.6 : 1;
    for (const z of [-HZ, HZ]) sb.add(0, y - deep / 2, z, 2 * HX, deep, 0.6);
    for (const x of [-HX, HX]) sb.add(x, y - deep / 2, 0, 0.6, deep, 2 * HZ);
    for (const z of [-20, -10, 0, 10, 20]) sb.add(0, y - 0.55, z, 2 * HX, 0.9, 0.45);
    for (const x of [-27, -18, -9, 0, 9, 18, 27]) sb.add(x, y - 0.55, 0, 0.45, 0.9, 2 * HZ);
    // Joists between the girders, seen from the water.
    if (fine) for (let x = -33; x <= 33; x += 2.2) if (Math.abs((x + 36) % 9) > 0.5) sb.add(x, y - 0.3, 0, 0.18, 0.36, 2 * HZ);
    loop(-HX, HX, -HZ, HZ, y + 0.12);
    if (d === 2) return;
    // Columns and bay braces carry the deck above.
    const up = DY[d + 1];
    for (let i = 0; i <= 6; i++) {
      const x = -HX + i * (2 * HX / 6);
      for (const z of [-HZ, HZ]) {
        ss.add([x, y, z], [x, up, z], 0.32);
        if (fine && i < 6 && (i + d) % 2 === 0) ss.add([x, y, z], [x + 2 * HX / 6, up, z], 0.2);
      }
    }
    for (const x of [-HX, HX]) for (const z of [-10, 10]) {
      ss.add([x, y, z], [x, up, z], 0.32);
      if (fine) ss.add([x, y, z], [x, up, z + (z > 0 ? 20 : -20)], 0.2);
    }
  });

  /* ---------- modules ---------- */
  // Module boxes stand in the two lower decks, with open bays between.
  const TINT = [GREY, GREY, GREEN, PALE, 0x4a4d50, 0x5d4a3a];
  for (let d = 0; d < 2; d++) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const cx = -27.5 + i * 11, cz = -21 + j * 14;
    const w = 6 + r() * 4.2, dp = 7 + r() * 5.5, h = 3.4 + r() * 3.4, c = TINT[Math.floor(r() * TINT.length)], open = r() > 0.6;
    // The conductors pass through the well bay.
    if (open || (Math.abs(cx - CX) < 8 && Math.abs(cz) < 9)) continue;
    // The tank bay on the middle deck stays clear.
    if (d === 1 && j === 3 && (i === 1 || i === 2)) continue;
    const x = cx + (r() - 0.5) * 2, z = cz + (r() - 0.5) * 1.5, y = DY[d] + 0.12;
    pb.add(x, y + h / 2, z, w, h, dp, c);
    if (!fine) continue;
    // A dark louvre and a door give each module a scale.
    const face = z > 0 ? 1 : -1;
    pb.add(x - w * 0.18, y + h * 0.62, z + face * (dp / 2 + 0.04), w * 0.4, h * 0.3, 0.1, GLASS);
    pb.add(x + w * 0.32, y + 1.05, z + face * (dp / 2 + 0.04), 0.9, 2.1, 0.1, DARK);
    if (r() > 0.5) ss.add([x + w * 0.3, y + h, z], [x + w * 0.3, DY[d] + 7, z], 0.22);
  }
  // Three tanks lie on saddles at the open edge of the middle deck.
  for (const z of [17, 21.2, 25.4]) {
    ps.add([-21, 30.3, z], [-9, 30.3, z], 1.75, PALE);
    for (const x of [-18.5, -11.5]) sb.add(x, 28.6, z, 0.6, 1, 3.2);
  }
  // Pipe runs hang under the decks, along the edges.
  if (fine) {
    const RUN: [number, number, number, number][] = [[34.4, 27.6, 0.26, RUST], [34.5, 26.8, 0.15, YELLOW], [34.4, 26, 0.2, GREY], [34.4, -27.4, 0.3, GREY], [34.5, -26.5, 0.16, RUST], [26.4, 27.2, 0.22, GREY], [26.5, 26.4, 0.14, RUST], [26.4, -27, 0.24, RUST], [26.5, -26.2, 0.14, YELLOW]];
    for (const [y, z, rad, c] of RUN) {
      ps.add([-31, y, z], [33, y, z], rad, c);
      for (let x = -27; x <= 27; x += 9) ss.add([x, y, z], [x, y + 0.9, z], 0.06);
    }
    // Cable trays run across the ship, under the top deck.
    for (const x of [-22.5, 4.5, 22.5]) sb.add(x, 34.2, 0, 0.9, 0.12, 56);
  }
  // A pipe bridge runs along the flare side of the middle deck.
  for (let z = -28; z <= 28; z += 8) { ss.add([32, 28, z], [32, 33.4, z], 0.16); ss.add([34.4, 28, z], [34.4, 33.4, z], 0.16); for (const y of [30.4, 32.6]) ss.add([32, y, z], [34.4, y, z], 0.14); }
  for (const y of [30.7, 32.9]) for (const x of fine ? [32.4, 33, 33.6, 34.1] : [33.2]) ps.add([x, y, -29], [x, y, 29], fine ? 0.18 + (x * 7 % 1) * 0.1 : 0.5, x > 33.5 ? YELLOW : RUST);

  /* ---------- stair towers ---------- */
  // Stairs hang outside the +z face, deck to deck.
  for (const [sx, d] of [[-4, 0], [-4, 1], [-34, 0]]) {
    const y0 = DY[d], z = HZ + 1.5;
    flight([sx, y0, z], [sx + 7, y0 + 4, z], 1.3);
    flight([sx + 7, y0 + 4, z + 1.5], [sx, y0 + 8, z + 1.5], 1.3);
    sb.add(sx + 8, y0 + 4, z + 0.75, 2, 0.15, 3);
    sb.add(sx - 1, y0 + 8, z + 0.75, 2, 0.15, 3);
    for (const x of [sx - 2, sx + 9]) for (const dz of [-0.75, 2.25]) ss.add([x, y0, z + dz], [x, y0 + 8, z + dz], 0.13);
  }
  // A second tower stands on the far side, by the flare.
  for (let d = 0; d < 2; d++) {
    const y0 = DY[d], z = -HZ - 1.5;
    flight([14, y0, z], [21, y0 + 4, z], 1.3);
    flight([21, y0 + 4, z - 1.5], [14, y0 + 8, z - 1.5], 1.3);
    sb.add(22, y0 + 4, z - 0.75, 2, 0.15, 3);
    for (const x of [12, 23]) for (const dz of [0.75, -2.25]) ss.add([x, y0, z + dz], [x, y0 + 8, z + dz], 0.13);
  }

  /* ---------- scaffold and tarp ---------- */
  // A scaffold stands on the top deck, against the quarters' +z wall.
  // It does not hang over the sea (Tom, 2026-11-30).
  const TB = 7, TL = 8, TX = -30, TY = 36.12, TW = 14, TZ = TW + 1.5;
  for (let j = 0; j <= TB; j++) {
    const x = TX + (j - TB / 2) * BAY;
    if (far && j % 7) continue;
    for (const z of fine ? [TZ, TZ - 1.2] : [TZ]) ss.add([x, TY, z], [x, TY + TL * LIFT + 1.1, z], 0.06);
    if (fine) for (let i = 1; i <= TL; i++) ss.add([x, TY + i * LIFT, TZ], [x, TY + i * LIFT, TW], 0.05);
  }
  for (let i = 1; i <= TL; i++) {
    const y = TY + i * LIFT;
    if (far && i % 4) continue;
    for (const z of fine ? [TZ, TZ - 1.2] : [TZ]) ss.add([TX - TB * BAY / 2, y, z], [TX + TB * BAY / 2, y, z], 0.06);
    // Boards lie on each lift, behind the sheet.
    if (fine && i < TL) pb.add(TX, y + 0.08, TZ - 0.6, TB * BAY, 0.06, 1.1, 0x6a5a44);
  }
  // The bottom lift stays open; the hem hangs into it.
  const tarp = tarpMesh(TB, TL - 1, fine);
  tarp.position.set(TX, TY + LIFT, TZ);
  group.add(tarp);

  /* ---------- quarters ---------- */
  // Five storeys of white cladding at the end away from the flare.
  const QX = -30, QW = 18, QD = 28, FL = 3.3, QT = 36.12 + 5 * FL;
  pb.add(QX, 36.12 + 2.5 * FL, 0, QW, 5 * FL, QD, WHITE);
  // A dark recess shows where each floor meets the next.
  for (let f = 1; f < 5; f++) pb.add(QX, 36.12 + f * FL, 0, QW + 0.12, 0.14, QD + 0.12, 0x8e8d86);
  if (fine) for (let f = 0; f < 5; f++) {
    const y = 36.12 + f * FL + 1.9;
    for (const s of [-1, 1]) for (const x of [-35.4, -30, -24.6]) pb.add(x, y, s * (QD / 2 + 0.03), 3.6, 0.95, 0.1, GLASS);
    for (const z of [-9, -3, 3, 9]) pb.add(QX + QW / 2 + 0.03, y, z, 0.1, 0.95, 3.8, GLASS);
    // Some cabins have the light on.
    for (const z of [-9, -3, 3, 9]) if (lit() < 0.2) glow(group).add(QX + QW / 2 + 0.06, y, z, 0.1, 0.8, 3.5, ROOM);
    for (const x of [-35.4, -30, -24.6]) if (lit() < 0.2) glow(group).add(x, y, -(QD / 2 + 0.06), 3.3, 0.8, 0.1, ROOM);
  }
  // The roof carries plant, a mast and aerials.
  pb.add(-26, QT + 1.2, -8, 6, 2.4, 5, PALE);
  pb.add(-25, QT + 0.9, 6, 4, 1.8, 3, GREY);
  loop(QX - QW / 2 + 0.2, QX + QW / 2 - 0.2, -QD / 2 + 0.2, QD / 2 - 0.2, QT);
  lattice(ss, [-23, QT, 11], [-23, QT + 17, 11], 0.75, far ? 5 : 10, 0.07, { taper: false, hw1: 0.3, braces: fine });
  ps.add([-23, QT + 11.2, 12.4], [-23, QT + 13, 12.4], 1.2, WHITE);
  if (fine) {
    ss.add([-23, QT + 17, 11], [-23, QT + 22, 11], 0.04);
    for (const [x, z, h] of [[-27, -12, 7], [-22.5, -12.5, 5], [-22, 2, 6], [-25.5, 13, 4]]) ss.add([x, QT, z], [x, QT + h, z], 0.035);
    for (const z of [-11, 4]) ss.add([-22.4, QT + 2.5, z], [-22.4, QT + 4.2, z], 0.5);
  }
  spot(group, 'quartersRoofA', QX + QW / 2, QT + 1.2, -QD / 2);
  spot(group, 'quartersRoofB', QX + QW / 2, QT + 1.2, QD / 2);
  // Lifeboats hang on davits outside the deck edge.
  for (const s of [-1, 1]) for (const x of [-29, -16]) {
    const z = s * (HZ + 2.7);
    pb.add(x, 38.4, z, 8.6, 2.5, 3, ORANGE);
    pb.add(x - 0.6, 40.1, z, 5.4, 1, 2.3, ORANGE);
    for (const e of [-3.2, 3.2]) {
      ss.run([[x + e, 36, s * (HZ - 0.4)], [x + e, 42, s * (HZ - 0.2)], [x + e, 42.6, s * (HZ + 2.9)]], 0.2);
      if (fine) ss.add([x + e, 42.6, z], [x + e, 39.6, z], 0.04);
    }
  }

  /* ---------- helideck ---------- */
  // An octagon 22 m across; it stands out past the quarters on a truss.
  const HXC = -45, HY = QT + 3.1, R8 = 11.9;
  const helideck = new Mesh(padGeo, pad);
  helideck.name = 'helideck';
  helideck.position.set(HXC, HY, 0);
  helideck.rotation.y = Math.PI / 8;
  group.add(helideck);
  const oct = (i: number, rad: number, y: number): P3 => { const a = (i + 0.5) * Math.PI / 4; return [HXC + Math.cos(a) * rad, y, Math.sin(a) * rad]; };
  for (let i = 0; i < 8; i++) {
    ss.add(oct(i, R8 - 0.3, HY - 0.5), oct(i + 1, R8 - 0.3, HY - 0.5), 0.26);
    ss.add(oct(i, R8 - 0.3, HY - 0.5), [HXC, HY - 0.5, 0], 0.22);
    // The outboard corners take struts down to the quarters wall.
    const p = oct(i, R8 - 0.3, HY - 0.5);
    if (p[0] < QX - QW / 2 - 1) { ss.add(p, [QX - QW / 2, 41, p[2] * 0.85], 0.3); if (fine) ss.add([(p[0] + HXC) / 2, HY - 0.5, p[2] / 2], [QX - QW / 2, 46, p[2] * 0.5], 0.2); }
    else if (p[0] < QX + QW / 2) ss.add(p, [p[0], QT, p[2]], 0.26);
    // The safety net is a light frame round the edge.
    if (fine) {
      ss.add(oct(i, R8 + 1.5, HY - 0.1), oct(i + 1, R8 + 1.5, HY - 0.1), 0.05);
      ss.add(oct(i, R8, HY - 0.4), oct(i, R8 + 1.5, HY - 0.1), 0.05);
      const a = oct(i, R8, HY - 0.4), b = oct(i + 1, R8, HY - 0.4), c = oct(i, R8 + 1.5, HY - 0.1), e = oct(i + 1, R8 + 1.5, HY - 0.1);
      for (const t of [0.33, 0.66]) ss.add([a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t], [c[0] + (e[0] - c[0]) * t, c[1], c[2] + (e[2] - c[2]) * t], 0.04);
    }
    if (i % 2 === 0) spot(group, `helideck${i / 2}`, ...oct(i, R8, HY + 0.3));
  }
  flight([QX - 3, QT, 12.5], [HXC + 6, HY - 0.2, 12.5], 1.1);

  /* ---------- top deck ---------- */
  // The power module, with three exhaust stacks.
  pb.add(-13, 38.4, -23.5, 13, 4.5, 8, GREEN);
  for (const x of [-17, -13, -9]) { ss.add([x, 40.6, -24], [x, 56, -24], 0.75); if (fine) ps.add([x, 56, -24], [x, 56.9, -24], 0.9, 0x1c1e20); }
  if (fine) for (const y of [47, 54]) ss.run([[-17, y, -24], [-9, y, -24]], 0.12);
  // Two tanks stand by the flare corner.
  for (const x of [21.5, 27]) { ps.add([x, 36.1, -24.5], [x, 42.2, -24.5], 2.2, PALE); if (fine) ps.add([x, 42.2, -24.5], [x, 42.5, -24.5], 1.4, GREY); }
  // The pipe rack: drill pipe in layers, by the derrick.
  if (fine) {
    for (let l = 0; l < 3; l++) for (let i = 0; i < 14 - l; i++) ps.add([17, 37.05 + l * 0.3, -7.2 + i * 0.3 + l * 0.15 + (i > 6 ? 6.2 : 0)], [30, 37.05 + l * 0.3, -7.2 + i * 0.3 + l * 0.15 + (i > 6 ? 6.2 : 0)], 0.13, l === 2 ? 0x6d4a34 : RUST);
    for (const x of [18.5, 23.5, 28.5]) { sb.add(x, 36.5, 0, 0.3, 0.6, 16); for (const z of [-7.8, -4.4, -1.4, 1.6, 4.9, 7.9]) ss.add([x, 36.2, z], [x, 38.4, z], 0.07); }
  } else pb.add(23.5, 37, 0, 13, 1.4, 15, RUST);
  // Cargo containers stand where the crane sets them down.
  const CARGO_AT: [number, number, number, boolean][] = [[19, 36.12, 13.5, false], [19, 38.72, 13.6, false], [25.6, 36.12, 13.5, false], [-2, 36.12, 22, true], [-2.2, 38.72, 22.4, true], [-8, 36.12, 21, true], [24, 36.12, -14, false], [0, 36.12, -21, false], [-3, 20.12, -27.4, false], [14, 28.12, 27.6, false]];
  CARGO_AT.forEach(([x, y, z, turn], i) => {
    const w = turn ? 2.44 : 6.1, dp = turn ? 6.1 : 2.44;
    pb.add(x, y + 1.3, z, w, 2.6, dp, CARGO[i % CARGO.length]);
  });
  // Light masts stand at the deck corners.
  for (const [x, z] of [[HX - 0.6, HZ - 0.6], [HX - 0.6, -HZ + 0.6], [0, HZ - 0.6], [-12, -HZ + 0.6], [16, -HZ + 0.6]]) {
    ss.add([x, 36, z], [x, 44, z], 0.1);
    if (fine) sb.add(x, 44.1, z, 1.2, 0.3, 0.5);
    spot(group, `mast${floodlights.length}`, x, 44.3, z);
  }
  for (const [x, z] of [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ], [0, HZ], [0, -HZ]]) for (const y of [20, 28]) spot(group, `deck${floodlights.length}`, x, y + 6.5, z);
  // Work lamps hang under the deck edges, between the columns.
  for (const y of [20, 28]) for (const z of [-HZ + 0.6, HZ - 0.6]) for (let x = -HX + 11.6; x < HX; x += 23.34) spot(group, `under${floodlights.length}`, x, y + 6.7, z);
  // A few point lights put the lamps' light on the steel of the close rig.
  if (fine) for (const [x, y, z, c, full] of [[-14, 33.5, 22, WARM, 200], [16, 25.5, 22, WARM, 200], [CX + 4, 46, 5, WARM, 170]]) {
    const light = new PointLight(c, full, 70, 2);
    light.position.set(x, y, z);
    group.add(light);
    lights.push({ light, full });
  }

  /* ---------- flare boom ---------- */
  // The boom leans out over the sea, away from the quarters.
  const FL0: P3 = [HX, 34, -22], RAKE = 36 * Math.PI / 180, YAW = 0.3, FLEN = 72;
  const fdir: P3 = [Math.cos(RAKE) * Math.cos(YAW), Math.sin(RAKE), -Math.cos(RAKE) * Math.sin(YAW)];
  const on = (t: number, lift = 0): P3 => [FL0[0] + fdir[0] * FLEN * t, FL0[1] + fdir[1] * FLEN * t + lift, FL0[2] + fdir[2] * FLEN * t];
  lattice(ss, FL0, on(1), 2.1, far ? 10 : 22, 0.2, { taper: false, hw1: 0.75, braces: fine });
  // The flare pipe runs up the boom to the burner.
  ps.run([[HX - 2, 30, -22], on(0.02, 0.4), on(1, 0.2), on(1, 4.2)], 0.3, RUST);
  ps.add(on(1, 4.2), on(1, 5.4), 0.55, 0x1c1e20);
  if (fine) sb.add(...on(1, 0.9), 2.6, 0.2, 2.6);
  // A walkway rail runs up the boom's top face.
  rail(on(0, 2.6), on(1, 0.95));
  for (const z of [-29, -13]) { ss.add(on(0.38, -1.5), [HX, 20, z], 0.34); if (fine) ss.add(on(0.18, -1), [HX, 28, z], 0.22); }
  sb.add(HX - 0.5, 33.2, -22, 3, 2.4, 5.5);
  const flareTip = new Object3D();
  flareTip.name = 'flareTip';
  flareTip.position.set(...on(1, 5.5));
  group.add(flareTip);
  // The flare burns at all hours; only the close flame lights the steel.
  addFlame(flareTip, fine);
  // The close rig carries the scene's one precipitation mesh.
  if (fine) group.add(precipMesh());
  spot(group, 'flareFoot', ...on(0.04, 2));

  /* ---------- derrick ---------- */
  const derrick = new Group();
  derrick.name = 'derrick';
  derrick.position.set(CX, 36.12, 0);
  const ds = struts(DARK, thick, floor), db = boxes(RUST);
  // The drill floor stands 6 m above the top deck, on a braced frame.
  const DF = 6, DH = 56;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ds.add([sx * 6.5, 0, sz * 6.5], [sx * 6.5, DF, sz * 6.5], 0.42);
    ds.add([sx * 6.5, 0, sz * 6.5], [-sz * 6.5, DF, sx * 6.5], 0.24);
    if (fine) ds.add([-sz * 6.5, 0, sx * 6.5], [sx * 6.5, DF, sz * 6.5], 0.24);
  }
  db.add(0, DF, 0, 15, 0.5, 15, DARK);
  // The doghouse and a wind wall close two sides of the floor.
  db.add(-5.4, DF + 1.9, 3, 3.6, 3.3, 7, PALE);
  db.add(0.5, DF + 3.6, -6.6, 12, 6.8, 0.25, 0x56493c);
  db.add(-6.6, DF + 2.4, -3, 0.25, 4.4, 7, 0x56493c);
  // The V-door ramp brings pipe up from the rack.
  db.beam([7.2, DF, 0], [12.5, 1, 0], 0.4, 2.4, DARK);
  // The derrick tapers from 12 m square to 3 m square.
  tower(ds, [0, DF + 0.25, 0], DH, 6, 1.5, far ? 7 : 13, 0.24, { cross: fine });
  // The crown block, its platform and a gin pole.
  const TOP = DF + 0.25 + DH;
  db.add(0, TOP + 0.15, 0, 5, 0.3, 5, DARK);
  db.add(0, TOP + 1.2, 0, 3.2, 1.8, 2.2, YELLOW);
  ds.run([[-1.6, TOP + 0.3, 0], [0, TOP + 6, 0], [1.6, TOP + 0.3, 0]], 0.12);
  if (fine) {
    for (const [a, b] of [[-2.5, -2.5], [2.5, -2.5], [2.5, 2.5], [-2.5, 2.5]].map((p, i, q) => [p, q[(i + 1) % 4]])) {
      for (const h of [0.55, 1.1]) ds.add([a[0], TOP + 0.3 + h, a[1]], [b[0], TOP + 0.3 + h, b[1]], 0.05);
      ds.add([a[0], TOP + 0.3, a[1]], [a[0], TOP + 1.4, a[1]], 0.05);
    }
    ds.add([0, TOP + 6, 0], [0, TOP + 9, 0], 0.03);
    // The monkey board and the pipe that stands in the derrick.
    db.add(-1.6, DF + 27, 0.8, 3, 0.2, 3.4, DARK);
    db.add(-3.4, DF + 28.4, 0.8, 0.15, 2.8, 4.2, 0x56493c);
    for (let i = 0; i < 16; i++) ds.add([-3.6 + (i % 4) * 0.36, DF + 0.3, 1.6 + Math.floor(i / 4) * 0.36], [-2.6 + (i % 4) * 0.2, DF + 27.4, 1 + Math.floor(i / 4) * 0.2], 0.07);
    // The travelling block hangs on its lines under the crown.
    db.add(0, DF + 31, 0, 1.3, 2.6, 1.1, YELLOW);
    for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [0.4, 0.3], [-0.4, 0.3]]) ds.add([x, DF + 32.3, z], [x, TOP + 0.3, z], 0.025);
    ds.add([0, DF + 29.7, 0], [0, DF + 0.3, 0], 0.09);
    for (const z of [-0.9, 0.9]) ds.add([1.1, DF + 0.3, z], [1.1, TOP - 4, z], 0.1);
    // A ladder climbs one leg.
    for (let i = 0; i < 13; i++) { const t0 = i / 13, t1 = (i + 1) / 13, w = (t: number) => 6 + (1.5 - 6) * t; ds.add([w(t0) - 0.3, DF + 0.25 + DH * t0, w(t0) - 1], [w(t1) - 0.3, DF + 0.25 + DH * t1, w(t1) - 1], 0.045); }
  }
  loop(-7.4 + CX, 7.4 + CX, -7.4, 7.4, 36.12 + DF + 0.25);
  for (const [i, h] of [[0, 20], [1, 20], [2, 42], [3, 42]]) { const w = 6 - 4.5 * h / DH, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i]; spot(derrick, `derrick${i}`, q[0] * w, DF + h, q[1] * w); }
  spot(derrick, 'crown', 0, TOP + 9, 0);
  derrick.add(ds.mesh(steel), db.mesh(paint));
  group.add(derrick);

  /* ---------- cranes ---------- */
  // A pedestal crane: slew is its heading, luff the boom's angle.
  const crane = (name: string, x: number, z: number, slew: number, luff: number, len: number, drop: number) => {
    const PH = 12;
    ps.add([x, 36, z], [x, 36 + PH, z], 1.35, PALE);
    ps.add([x, 36 + PH - 0.6, z], [x, 36 + PH, z], 1.9, DARK);
    const top = new Group(), cs = struts(YELLOW, thick, floor), cb = boxes(YELLOW);
    top.name = name;
    top.position.set(x, 36 + PH, z);
    top.rotation.y = slew;
    // The machinery house sits behind the boom foot; the cab hangs at one side.
    cb.add(-1.8, 2.3, 0, 5.6, 3.4, 3.8);
    cb.add(1.9, 2.6, 2.3, 2.4, 2.4, 1.7, WHITE);
    if (fine) { cb.add(3.12, 2.9, 2.3, 0.08, 1.2, 1.4, GLASS); cb.add(-1.8, 2.6, 1.93, 3, 1, 0.08, DARK); }
    // The A-frame carries the boom's pendant lines.
    const apex: P3 = [-2.6, 11.5, 0];
    for (const s of [-1, 1]) { cs.add([-4.2, 4, s * 1.5], [apex[0], apex[1], s * 0.4], 0.16); cs.add([0.2, 4, s * 1.5], [apex[0], apex[1], s * 0.4], 0.16); }
    const foot: P3 = [1.4, 1.8, 0], tip: P3 = [foot[0] + Math.cos(luff) * len, foot[1] + Math.sin(luff) * len, 0];
    lattice(cs, foot, tip, 0.95, far ? 8 : 18, 0.095, { braces: fine });
    if (fine) {
      for (const s of [-1, 1]) cs.add([apex[0], apex[1], s * 0.4], [tip[0], tip[1], s * 0.3], 0.04, DARK);
      // The hook block hangs on two falls.
      for (const s of [-1, 1]) cs.add([tip[0], tip[1], s * 0.2], [tip[0], tip[1] - drop, s * 0.1], 0.025, DARK);
      cb.add(tip[0], tip[1] - drop - 0.6, 0, 0.7, 1.2, 0.5);
    }
    spot(top, `${name}Tip`, tip[0], tip[1], 0);
    spot(top, `${name}Cab`, 2, 4.2, 2.3);
    top.add(cs.mesh(paint), cb.mesh(paint));
    group.add(top);
    return top;
  };
  // One boom stands high; the other rests low over the sea.
  const cranes = [crane('craneA', 27, 23.5, -0.45, 1.02, 40, 14), crane('craneB', 9, -24, 2.55, 0.3, 34, 5)];

  group.add(ss.mesh(steel), ps.mesh(paint), sb.mesh(steel), pb.mesh(paint));
  for (const [parent, b] of glows) parent.add(b.mesh(lamp));
  for (const [parent, h] of halosBy) parent.add(h.mesh());
  return { group, parts: { derrick, flareTip, cranes, helideck, tarp, floodlights } };
}
