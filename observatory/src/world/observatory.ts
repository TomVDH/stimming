// Load order: world/far runs first.
import './far.ts';
import { BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, FrontSide, Group, MathUtils, Mesh, MeshLambertMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Shape, TorusGeometry, Vector3 } from 'three';
import type { Object3D, Side } from 'three';
import type { AltAz } from '../core/sky.ts';
import { TUBE_PARK_ALT as PARK } from '../core/machine.ts';

/* ---------- one dome: render drum, white cupola, slit, shutter, tube ---------- */
const DEG = MathUtils.DEG2RAD;
// Sizes in metres at size 1.
// world/hero shares these sizes.
// The main dome is size 1.5: 9.54 m across the drum.
export const DRUM_R = 3.18, DRUM_H = 4.06;
// The drum is this much wider at its foot.
export const DRUM_BATTER = 1.04;
export const DOME_R = 3.3;
// The slit is 1.3 m wide.
export const SLIT_B = Math.asin(0.65 / DOME_R);
// The slit runs from the front foot to 20 degrees past the zenith.
export const SLIT_E = 110 * DEG;
// The shutter has two leaves that part at 45 degrees.
export const SPLIT_E = 45 * DEG;
// Open, the upper leaf slides over the back; the lower leaf drops down the drum.
export const UP_OPEN = Math.PI - SLIT_E - 3 * DEG;
export const LOW_OPEN = -SPLIT_E - 2 * DEG;
// The tube pivots this high over the dome's centre.
export const PIVOT_Y = 0.5;
// The tube reaches 2.6 m forward, so it stays inside the dome at any altitude.
export const TUBE_FRONT = 2.6, TUBE_BACK = 1.4;
export const TUBE_R = 0.36;
// The pier stands this tall under the drum's top.
export const PIER_H = 1.6;
// The door is 1 m wide; its arch springs at 1.6 m.
export const DOOR_HALF = 0.5, DOOR_SPRING = 1.6;
export const TUBE_REST_ALT = 45;
// The tube parks low under the shutter line.
// core/machine.ts holds the value.
export const TUBE_PARK_ALT = PARK;

// A piece of the dome's sphere in slit coordinates.
// b: angle across the slit, from -90 to 90 degrees.
// e: angle along the slit, from the front foot (0) over the top to the back foot (180).
// The slit looks along local -Z.
function domePatch(r: number, b0: number, b1: number, e0: number, e1: number, nb: number, ne: number): BufferGeometry {
  const p: number[] = [], n: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ne; j++) {
    const e = e0 + (e1 - e0) * (j / ne);
    for (let i = 0; i <= nb; i++) {
      const b = b0 + (b1 - b0) * (i / nb);
      const x = Math.sin(b), y = Math.cos(b) * Math.sin(e), z = -Math.cos(b) * Math.cos(e);
      p.push(r * x, r * y, r * z);
      n.push(x, y, z);
    }
  }
  const row = nb + 1;
  for (let j = 0; j < ne; j++) {
    for (let i = 0; i < nb; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new Float32BufferAttribute(n, 3));
  g.setIndex(idx);
  return g;
}

// A rail's side wall: a band at angle b across the slit, from r0 out to r1.
// It runs the full arc, front foot to back foot.
function railWall(b: number, r0: number, r1: number): BufferGeometry {
  const p: number[] = [], n: number[] = [], idx: number[] = [];
  const NE = 48, nx = Math.cos(b), sb = Math.sin(b);
  for (let j = 0; j <= NE; j++) {
    const e = Math.PI * j / NE, cb = Math.cos(b);
    for (const r of [r0, r1]) {
      p.push(r * sb, r * cb * Math.sin(e), -r * cb * Math.cos(e));
      // The wall faces across the slit.
      n.push(nx, -sb * Math.sin(e), sb * Math.cos(e));
    }
    if (j) idx.push(2 * j - 2, 2 * j - 1, 2 * j, 2 * j - 1, 2 * j + 1, 2 * j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new Float32BufferAttribute(n, 3));
  g.setIndex(idx);
  return g;
}

// Joins patches into one geometry.
function merge(parts: BufferGeometry[]): BufferGeometry {
  const p: number[] = [], n: number[] = [], idx: number[] = [];
  for (const g of parts) {
    const base = p.length / 3;
    p.push(...(g.attributes.position.array as Float32Array));
    n.push(...(g.attributes.normal.array as Float32Array));
    for (const i of g.index!.array) idx.push(i + base);
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new Float32BufferAttribute(n, 3));
  g.setIndex(idx);
  return g;
}

const lam = (color: number, side: Side = FrontSide) => new MeshLambertMaterial({ color, side });

// Stone courses: one canvas, 8 blocks across and 8 rows up.
// A seeded generator keeps the blocks the same on every load.
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stoneCanvas = (() => {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = 256; c.height = 128;
  // The mortar shows between the blocks.
  x.fillStyle = '#3a3733'; x.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 8; row++) {
    // Every other row shifts by half a block.
    const off = row % 2 ? 16 : 0;
    for (let col = -1; col < 8; col++) {
      const v = 118 + rnd() * 34, w = v - 6 + rnd() * 8;
      x.fillStyle = `rgb(${v},${w},${w - 10})`;
      x.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
    }
  }
  return c;
})();
// A stone map that repeats rx times across and ry times up.
export function stoneMap(rx: number, ry: number): CanvasTexture {
  const t = new CanvasTexture(stoneCanvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}
// The door glows cool white from the room behind it; the lights set its strength.
export const DOOR_GLOW = new Color(2.1, 0.83, 0.22);
// Painted steel for the pier and the fork.
const dark = () => new MeshLambertMaterial({ color: 0x2c2f33 });

// The machine pose the setters last set.
// az: the slit's azimuth; open: the shutter, 0 to 1; tube: alt and az.
export type DomePose = { az: number; open: number; tube: AltAz };

export type Dome = {
  root: Group;
  cupola: Group;
  shutter: Object3D;
  tube: Group;
  setCupola(az: number): void;
  setShutter(open01: number): void;
  setTube(a: AltAz): void;
  slitTop: Vector3;
  door: MeshLambertMaterial;
  glass?: MeshLambertMaterial;
  pose: DomePose;
  // Shows or hides the dome's own shapes; the lamps on it stay.
  show(on: boolean): void;
  // True for the Keck-style enclosure.
  big: boolean;
  // The cupola's turn height over the dome's root, at size 1.
  turnY: number;
};

// The big enclosure follows the Keck domes on Mauna Kea.
// Source: ESO's dome size chart on Wikimedia Commons, Keck pair measured.
// A low fixed base carries a turning skirt and a near-hemisphere cap.
// The opening is about 45% of the dome's width.
export const BIG_BASE_H = 1.7, BIG_SKIRT_H = 1.1;
export const BIG_SLIT_B = Math.asin(1.5 / DOME_R);
// The base's radius, a little wider than the dome.
export const BIG_WALL_R = DOME_R * 1.04;
// The big dome's door and lamps keep a human size.
export const BIG_DOOR_K = 0.42;

// Standing seams follow the two shell halves. Stop short of both shutter tracks.
export function capSeams(big: boolean): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const start = (big ? BIG_SLIT_B : SLIT_B) + 0.12;
  const count = big ? 6 : 5;
  for (const sign of [-1, 1]) {
    for (let i = 1; i < count; i++) {
      const b = sign * (start + (Math.PI / 2 - start) * i / count);
      const seam = new TorusGeometry(DOME_R * Math.cos(b), big ? 0.014 : 0.023, 6, 80, Math.PI);
      parts.push(seam.rotateY(Math.PI / 2).translate(DOME_R * Math.sin(b), 0, 0));
    }
  }
  return merge(parts);
}

// The fixed facade stays in place when the cuts swap in the detailed machinery.
// Keep the clerestory clear of the loading bay and the two ventilation grilles.
function facade(big: boolean): { group: Group; glass: MeshLambertMaterial } {
  const group = new Group();
  const steel: BufferGeometry[] = [], trim: BufferGeometry[] = [], panes: BufferGeometry[] = [];
  const bay = (a: number, r: number, y: number, w: number, h: number, d: number) =>
    new BoxGeometry(w, h, d).translate(0, y, -r).rotateY(-a * DEG);
  const band = (r: number, y: number, h: number, gap = 0) =>
    new CylinderGeometry(r, r, h, 144, 1, true, Math.PI + gap, 2 * (Math.PI - gap)).translate(0, y, 0);
  if (big) {
    const r = BIG_WALL_R;
    steel.push(band(r + 0.04, 0.081, 0.16, 0.085), band(r + 0.02, 1.47, 0.08));
    trim.push(band(r + 0.083, 1.61, 0.05));
    for (let a = -180; a < 180; a += 15) {
      if (a >= 45 && a <= 60) continue;
      steel.push(bay(a + 7.5, r + 0.018, 0.83, 0.048, 1.36, 0.082));
      if (Math.abs(a) < 30) continue;
      steel.push(bay(a, r + 0.012, 1.16, 0.76, 0.43, 0.05));
      for (const s of [-1, 1]) panes.push(bay(a + s * 2.9, r + 0.044, 1.16, 0.313, 0.343, 0.025));
      trim.push(bay(a, r + 0.047, 0.94, 0.78, 0.033, 0.11));
    }
  } else {
    // The old tower has leaded windows beneath its iron gallery.
    const r = DRUM_R * 1.022;
    trim.push(band(DRUM_R * DRUM_BATTER + 0.012, 0.47, 0.075, 0.22));
    for (let a = 36; a < 360; a += 36) {
      steel.push(bay(a, r, 1.76, 0.59, 1.43, 0.14));
      panes.push(bay(a, r + 0.075, 1.78, 0.43, 1.25, 0.035));
      steel.push(bay(a, r + 0.106, 1.78, 0.032, 1.28, 0.04),
        bay(a, r + 0.106, 1.98, 0.47, 0.045, 0.04));
      trim.push(bay(a, r + 0.04, 1.04, 0.77, 0.11, 0.24),
        bay(a, r + 0.008, 2.49, 0.71, 0.12, 0.2));
    }
  }
  const glass = lam(0x142132);
  glass.emissive.copy(DOOR_GLOW).multiplyScalar(big ? 0.25 : 0.42);
  glass.emissiveIntensity = 0;
  group.add(new Mesh(merge(steel), lam(0x29343d)), new Mesh(merge(trim), lam(big ? 0xaf8054 : 0xd8c4a0)),
    new Mesh(merge(panes), glass));
  return { group, glass };
}

// The distant tower needs only the outer rail, toe plate and supports.
function gallery(): Mesh {
  const parts: BufferGeometry[] = [];
  const r = DRUM_R + 0.65, y = DRUM_H - 0.6;
  parts.push(new CylinderGeometry(r, r, 0.116, 80).translate(0, y, 0));
  for (const h of [0.35, 0.7]) parts.push(new TorusGeometry(r, 0.025, 5, 80).rotateX(Math.PI / 2).translate(0, y + h, 0));
  for (let k = 0; k < 36; k++) {
    const a = k * Math.PI / 18;
    parts.push(new BoxGeometry(0.04, 0.7, 0.04).translate(0, y + 0.35, -r).rotateY(a),
      new BoxGeometry(0.06, 0.84, 0.065).rotateX(-0.8).translate(0, y - 0.32, -r + 0.33).rotateY(a));
  }
  return new Mesh(merge(parts), lam(0x374145));
}

// size scales the whole dome; 1 is a 6.6 m cupola.
// big: the Keck-style enclosure in place of the classic drum.
export function buildDome(size: number, big = false): Dome {
  const root = new Group();
  root.scale.setScalar(size);
  // The cupola turns at this height.
  const turnY = big ? BIG_BASE_H + BIG_SKIRT_H : DRUM_H;
  const slitB = big ? BIG_SLIT_B : SLIT_B;
  const wallR = big ? BIG_WALL_R : DRUM_R;

  // The classic dome has a render drum with a ledge where the dome sits.
  // The big dome has a low concrete base with a track ring on top.
  const drumH = big ? BIG_BASE_H : DRUM_H;
  const drum = new Mesh(new CylinderGeometry(wallR, big ? wallR : DRUM_R * DRUM_BATTER, drumH, 96), lam(big ? 0x76818a : 0xc2b297));
  drum.position.y = drumH / 2;
  const ledgeR = big ? DOME_R + 0.08 : DRUM_R + 0.18;
  const ledge = new Mesh(new CylinderGeometry(ledgeR, ledgeR, 0.22, 64), lam(0x353e48));
  ledge.position.y = drumH - 0.11;
  root.add(drum, ledge);

  // The door faces north, to the camera.
  const arch = new Shape();
  arch.moveTo(-DOOR_HALF, 0);
  arch.lineTo(-DOOR_HALF, DOOR_SPRING);
  arch.absarc(0, DOOR_SPRING, DOOR_HALF, Math.PI, 0, true);
  arch.lineTo(DOOR_HALF, 0);
  const doorMat = new MeshLambertMaterial({ color: big ? 0x393f43 : 0x2e4a3a });
  const door = new Mesh(big ? new BoxGeometry(1.18, 1.58, 0.12).translate(0, 0.79, 0.06)
    : new ExtrudeGeometry(arch, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }), doorMat);
  door.position.set(0, 0, -wallR - (big ? 0.02 : 0.11));
  door.rotation.y = Math.PI;
  if (big) door.scale.setScalar(BIG_DOOR_K);
  root.add(door);
  const light = new MeshLambertMaterial({ color: 0x30251a, emissive: DOOR_GLOW, emissiveIntensity: 0 });
  if (big) {
    for (const x of [-0.28, 0.28]) {
      door.add(new Mesh(new BoxGeometry(0.19, 0.43, 0.05).translate(x, 1.06, 0.13), light));
    }
    door.add(new Mesh(new BoxGeometry(1.87, 0.09, 0.78).translate(0, 1.85, 0.35), lam(0x657078)));
  } else {
    door.add(new Mesh(new CylinderGeometry(0.42, 0.42, 0.04, 24, 1, false, -Math.PI / 2, Math.PI)
      .rotateX(-Math.PI / 2).translate(0, DOOR_SPRING, 0.13), light));
  }
  const front = size > 1 ? facade(big) : null;
  if (front) root.add(front.group);

  // The cupola turns on the ledge.
  const cupola = new Group();
  cupola.position.y = turnY;
  root.add(cupola);
  const shell = merge([
    domePatch(DOME_R, -Math.PI / 2, -slitB, 0, Math.PI, 24, 48),
    domePatch(DOME_R, slitB, Math.PI / 2, 0, Math.PI, 24, 48),
    domePatch(DOME_R, -slitB, slitB, SLIT_E, Math.PI, 4, 20),
  ]);
  // White paint outside; the inside reads dark through the slit.
  const enamel = new MeshStandardMaterial({ color: 0xe4e2dc, roughness: 0.48, metalness: 0.1 });
  cupola.add(new Mesh(shell, enamel), new Mesh(shell, lam(0x111111, BackSide)));
  if (size > 1) cupola.add(new Mesh(capSeams(big), lam(0x899399)));
  if (!big) {
    for (const s of [-1, 1]) {
      const b = s * (slitB + 0.04);
      cupola.add(new Mesh(domePatch(DOME_R + 0.13, b - 0.03, b + 0.03, 0, Math.PI, 2, 48), lam(0x909ca2, DoubleSide)));
    }
  }
  if (big) {
    // The service bay and two air intakes match the detailed enclosure.
    const bay = new Group();
    bay.rotation.y = -58 * DEG;
    const parts = [new BoxGeometry(1.18, 1.27, 0.06).translate(0, 0.635, -wallR - 0.035),
      new BoxGeometry(1.27, 0.15, 0.17).translate(0, 1.35, -wallR - 0.09)];
    for (let i = 1; i < 11; i++) parts.push(new BoxGeometry(1.18, 0.024, 0.045).translate(0, i * 0.115, -wallR - 0.074));
    bay.add(new Mesh(merge(parts), lam(0x555e67)));
    for (const s of [-1, 1]) bay.add(new Mesh(new BoxGeometry(0.4, 0.32, 0.066)
      .translate(0, 1.14, -wallR - 0.02).rotateY((58 + 22 * s) * DEG), dark()));
    drum.add(bay);
    bay.position.y = -drumH / 2;
    // The skirt turns with the cap.
    const skirt = new CylinderGeometry(DOME_R, DOME_R, BIG_SKIRT_H, 96, 1, true).translate(0, -BIG_SKIRT_H / 2, 0);
    cupola.add(new Mesh(skirt, lam(0xb5c0c5)), new Mesh(skirt, lam(0x111111, BackSide)));
    // Two raised shutter rails arch over the dome beside the opening.
    // They run down the skirt to the base.
    const railMat = lam(0xcfcdc7, DoubleSide), RAIL_H = 0.16, RAIL_W = 0.07;
    for (const s of [-1, 1]) {
      const b0 = s < 0 ? -slitB - RAIL_W : slitB, b1 = b0 + RAIL_W;
      const bEdge = s < 0 ? -slitB : slitB, bOut = s < 0 ? b0 : b1;
      cupola.add(new Mesh(domePatch(DOME_R + RAIL_H, b0, b1, 0, Math.PI, 2, 48), railMat));
      cupola.add(new Mesh(railWall(bEdge, DOME_R, DOME_R + RAIL_H), railMat), new Mesh(railWall(bOut, DOME_R, DOME_R + RAIL_H), railMat));
      // The rail's leg on the skirt, at the front and at the back.
      for (const z of [-1, 1]) {
        const x = Math.sin((b0 + b1) / 2) * (DOME_R + RAIL_H / 2);
        const leg = new Mesh(new BoxGeometry(RAIL_W * DOME_R, BIG_SKIRT_H, RAIL_H), railMat);
        leg.position.set(x, -BIG_SKIRT_H / 2, z * Math.cos((b0 + b1) / 2) * (DOME_R + RAIL_H / 2));
        cupola.add(leg);
      }
    }
    // A ring of round vents runs along the skirt, clear of the opening.
    const vent = new CylinderGeometry(0.13, 0.13, 0.04, 16).rotateX(Math.PI / 2);
    const ventMat = lam(0x2a2c2f);
    for (let i = 0; i < 28; i++) {
      const a = (i + 0.5) / 28 * 2 * Math.PI;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < slitB + 0.12) continue;
      const v = new Mesh(vent, ventMat);
      v.position.set(Math.sin(a) * (DOME_R + 0.01), -BIG_SKIRT_H * 0.45, -Math.cos(a) * (DOME_R + 0.01));
      v.rotation.y = -a;
      cupola.add(v);
    }
  }

  // The shutter covers the slit.
  // Each leaf turns about the dome's east-west axis.
  const shutter = new Group();
  const leafMat = lam(0xadb7bd, DoubleSide);
  const leaf = (r: number, e0: number, e1: number) => new Mesh(domePatch(r, -slitB - 0.04, slitB + 0.04, e0, e1, 4, 24), leafMat);
  // The big dome's lower leaf rides inside, so it drops behind the skirt.
  // The tower's lower shutter rolls into a box above the gallery.
  const upper = leaf(DOME_R + 0.06, SPLIT_E, SLIT_E), lower = new Group();
  const slats = big ? 1 : 16;
  for (let i = 0; i < slats; i++) {
    lower.add(leaf(big ? DOME_R - 0.06 : DOME_R + 0.06, i * SPLIT_E / slats, (i + 1) * SPLIT_E / slats));
  }
  shutter.add(upper, lower);
  cupola.add(shutter);

  // The pier and the fork stand still; the fork turns in azimuth.
  const pier = new Mesh(new CylinderGeometry(0.45, 0.55, PIER_H, 24), dark());
  pier.position.y = turnY - PIER_H / 2;
  root.add(pier);
  const fork = new Group();
  fork.position.y = turnY;
  root.add(fork);
  const base = new Mesh(new CylinderGeometry(0.7, 0.7, 0.2, 24), dark());
  base.position.y = 0.1;
  fork.add(base);
  for (const s of [-1, 1]) {
    const arm = new Mesh(new BoxGeometry(0.16, PIVOT_Y + 0.2, 0.4), dark());
    arm.position.set(s * 0.62, 0.2 + (PIVOT_Y + 0.2) / 2 - 0.1, 0);
    fork.add(arm);
  }

  // The tube points along local -Z when its altitude is zero.
  const tube = new Group();
  tube.position.y = PIVOT_Y;
  fork.add(tube);
  // Brushed steel catches the door light and the sky.
  const steel = new MeshStandardMaterial({ color: 0xa8b0b8, metalness: 0.3, roughness: 0.42 });
  const body = new Mesh(new CylinderGeometry(TUBE_R, TUBE_R, TUBE_FRONT + TUBE_BACK, 24), steel);
  body.rotation.x = -Math.PI / 2;
  body.position.z = -(TUBE_FRONT - TUBE_BACK) / 2;
  tube.add(body);

  const slitTop = new Vector3();
  const slitLocal = new Vector3(0, DOME_R * Math.sin(SLIT_E), -DOME_R * Math.cos(SLIT_E));
  const pose: DomePose = { az: 0, open: 0, tube: { alt: 0, az: 0 } };
  // The dome's own shapes; lamps that other modules add stay out.
  const own: Object3D[] = [drum, ledge, door, cupola, pier, fork];
  if (!big) {
    const walk = gallery();
    own.push(walk);
    root.add(walk);
  }

  // Turns the slit to face an azimuth in degrees.
  // The parents' world matrices must be current.
  function setCupola(az: number): void {
    pose.az = az;
    cupola.rotation.y = -az * DEG;
    cupola.updateMatrixWorld(true);
    slitTop.copy(slitLocal).applyMatrix4(cupola.matrixWorld);
  }
  // 0 is shut, 1 is open.
  function setShutter(open01: number): void {
    const k = Math.min(1, Math.max(0, open01));
    pose.open = k;
    upper.rotation.x = k * UP_OPEN;
    lower.rotation.x = k * LOW_OPEN;
    if (!big) lower.children.forEach((slat, i) => { slat.visible = (i + 1) * SPLIT_E / slats + lower.rotation.x > 0; });
  }
  function setTube(a: AltAz): void {
    pose.tube.alt = a.alt; pose.tube.az = a.az;
    fork.rotation.y = -a.az * DEG;
    tube.rotation.x = a.alt * DEG;
  }
  setShutter(1);
  setTube({ alt: TUBE_REST_ALT, az: 0 });
  const show = (on: boolean): void => { for (const o of own) o.visible = on; };
  return { root, cupola, shutter, tube, setCupola, setShutter, setTube, slitTop, door: light, glass: front?.glass, pose, show, big, turnY };
}
