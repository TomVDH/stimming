// The slicer: an enamel cabinet, a blade frame, a comb pusher and a lever.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Builds the machine into the scene.
 * @param {THREE.Scene} scene
 * @param {object} o
 * @param {(L: number, C: number, h: number) => THREE.Color} o.col OKLCH to a linear colour.
 * @param {number} o.TOP The deck height.
 * @param {number} o.SLICES
 * @param {number} o.T The blade pitch.
 * @param {{ rest: number, full: number, len: number }} o.LEVER
 * @param {number} o.BAG_Z
 */
export interface MachineOpts {
  col: (L: number, C: number, h: number) => THREE.Color;
  TOP: number; SLICES: number; T: number;
  LEVER: { rest: number; full: number; len: number };
  BAG_Z: number;
}
export function buildMachine(scene: THREE.Scene, { col, TOP, SLICES, T, LEVER, BAG_Z }: MachineOpts) {
  // Vitreous enamel: a cream coat under a clear glaze.
  const enamel = new THREE.MeshPhysicalMaterial({ color: col(0.86, 0.035, 92), roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const steel = new THREE.MeshStandardMaterial({ color: col(0.78, 0.008, 250), roughness: 0.3, metalness: 0.95 });
  const bright = new THREE.MeshStandardMaterial({ color: col(0.9, 0.005, 250), roughness: 0.14, metalness: 1 });
  const blade = new THREE.MeshStandardMaterial({ color: col(0.86, 0.006, 250), roughness: 0.16, metalness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: col(0.2, 0.01, 260), roughness: 0.55, metalness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: col(0.16, 0.005, 260), roughness: 0.9 });
  const pit = new THREE.MeshStandardMaterial({ color: col(0.08, 0.005, 260), roughness: 1 });
  const brass = new THREE.MeshStandardMaterial({ color: col(0.76, 0.1, 88), roughness: 0.32, metalness: 0.9 });
  const knobMat = new THREE.MeshPhysicalMaterial({ color: col(0.4, 0.16, 27), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const lamp = (L: number, C: number, h: number) => new THREE.MeshPhysicalMaterial({ color: col(L, C, h), roughness: 0.3, clearcoat: 1 });

  const m = new THREE.Group();
  scene.add(m);
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = m) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cyl = (r: number, h: number, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
  // A cylinder along x or along z.
  const alongX = (mesh: THREE.Mesh) => { mesh.rotation.z = Math.PI / 2; return mesh; };
  const alongZ = (mesh: THREE.Mesh) => { mesh.rotation.x = Math.PI / 2; return mesh; };
  const hex = cyl(0.011, 0.008, 6), slot = cyl(0.009, 0.005, 14);

  /* ---------- cabinet ---------- */
  const H = TOP - 0.06;
  part(new RoundedBoxGeometry(1.06, H, 1.0, 5, 0.045), enamel, 0, 0.05 + H / 2, 0);
  // A dark plinth sets the cabinet back from its feet.
  part(box(0.98, 0.03, 0.92), dark, 0, 0.045, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    part(cyl(0.045, 0.03, 20, 0.04), rubber, sx * 0.43, 0.015, sz * 0.4);
    part(cyl(0.03, 0.012, 20), steel, sx * 0.43, 0.036, sz * 0.4);
  }
  // A bright band runs round the waist.
  part(new RoundedBoxGeometry(1.068, 0.014, 1.008, 2, 0.006), bright, 0, TOP - 0.05, 0);
  // The mouth of the crumb drawer: a dark opening. The drawer is in tray.js.
  part(box(0.56, 0.12, 0.002), pit, -0.14, 0.05 + H * 0.46, 0.5008);
  // Two push buttons in steel collars, and a blank brass plate.
  // Each button keeps its cap, its own material and a wide unseen target.
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const buttons = ([[0.3, lamp(0.62, 0.17, 150), col(0.8, 0.22, 150)], [0.39, lamp(0.5, 0.19, 27), col(0.7, 0.24, 27)]] as [number, THREE.MeshPhysicalMaterial, THREE.Color][]).map(([x, mat, glow]) => {
    alongZ(part(cyl(0.03, 0.012, 24), bright, x, 0.05 + H * 0.6, 0.503));
    const cap = alongZ(part(cyl(0.02, 0.022, 24), mat, x, 0.05 + H * 0.6, 0.512));
    mat.emissive = glow; mat.emissiveIntensity = 0;
    const hit = alongZ(part(cyl(0.042, 0.03, 12), unseen, x, 0.05 + H * 0.6, 0.512));
    hit.castShadow = false;
    return { cap, mat, hit, z: 0.512 };
  });
  // The power switch: a rocker in a black bezel on the lever side, with a lamp in it.
  part(box(0.006, 0.084, 0.06), dark, 0.532, 0.2, -0.04);
  const rockMat = new THREE.MeshPhysicalMaterial({ color: col(0.42, 0.17, 27), roughness: 0.25, clearcoat: 1, emissive: col(0.7, 0.24, 30), emissiveIntensity: 0 });
  const rocker = part(box(0.016, 0.062, 0.04), rockMat, 0.536, 0.2, -0.04);
  const powerHit = part(box(0.05, 0.13, 0.11), unseen, 0.545, 0.2, -0.04);
  powerHit.castShadow = false;
  part(new RoundedBoxGeometry(0.15, 0.04, 0.004, 2, 0.002), brass, 0.345, 0.05 + H * 0.26, 0.501);
  for (const sx of [-1, 1]) alongZ(part(slot, bright, 0.345 + sx * 0.062, 0.05 + H * 0.26, 0.503));
  // Motor vents on the lever side.
  for (let i = 0; i < 6; i++) part(box(0.004, 0.012, 0.2), pit, 0.531, 0.1 + i * 0.026, 0.27);
  // The mains cable leaves at the back and lies on the counter.
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.3, 0.14, -0.5), new THREE.Vector3(0.32, 0.12, -0.6), new THREE.Vector3(0.42, 0.013, -0.78),
    new THREE.Vector3(0.9, 0.013, -1.0), new THREE.Vector3(1.5, 0.013, -0.95), new THREE.Vector3(2.4, 0.013, -1.5), new THREE.Vector3(4, 0.013, -2.4),
  ]);
  part(new THREE.TubeGeometry(cable, 60, 0.013, 8), rubber, 0, 0, 0);
  alongZ(part(cyl(0.022, 0.03, 16), rubber, 0.3, 0.14, -0.505));

  /* ---------- deck ---------- */
  part(box(0.98, 0.012, 0.94), steel, 0, TOP - 0.006, 0);
  // Slide ribs: the loaf rides on them in and out.
  const rib = box(0.008, 0.004, 0.43);
  for (let i = 0; i < 7; i++) for (const z of [-0.25, 0.24]) part(rib, bright, (i - 3) * 0.095, TOP + 0.002, z);
  // The slot the blades run in.
  part(box(0.68, 0.002, 0.036), pit, 0, TOP + 0.0012, 0);
  // Side guides with a rolled top edge.
  for (const sx of [-1, 1]) {
    part(box(0.012, 0.1, 0.44), steel, sx * 0.345, TOP + 0.05, -0.27);
    alongZ(part(cyl(0.009, 0.44, 10), bright, sx * 0.345, TOP + 0.1, -0.27));
    part(box(0.012, 0.045, 0.4), steel, sx * 0.485, TOP + 0.022, 0.26);
  }
  // A rolled lip stops the slices at the front.
  part(box(0.98, 0.022, 0.01), steel, 0, TOP + 0.011, 0.47);
  alongX(part(cyl(0.011, 0.98, 12), bright, 0, TOP + 0.024, 0.47));

  /* ---------- blade frame ---------- */
  for (const sx of [-1, 1]) {
    part(new RoundedBoxGeometry(0.075, 0.6, 0.11, 3, 0.022), enamel, sx * 0.43, TOP + 0.3, 0);
    // A foot flange, bolted to the deck.
    part(new RoundedBoxGeometry(0.12, 0.022, 0.2, 2, 0.008), dark, sx * 0.43, TOP + 0.011, 0);
    for (const sz of [-1, 1]) part(hex, bright, sx * 0.43, TOP + 0.026, sz * 0.08);
    // A steel wear strip faces the blades.
    part(box(0.004, 0.5, 0.05), steel, sx * 0.3905, TOP + 0.29, 0);
  }
  // The head: the crank lives in here.
  part(new RoundedBoxGeometry(0.96, 0.13, 0.15, 4, 0.03), enamel, 0, TOP + 0.645, 0);
  part(box(0.8, 0.012, 0.05), pit, 0, TOP + 0.578, 0);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) alongZ(part(hex, bright, x, TOP + 0.645, 0.077));
  // The crank cover bulges at the lever end.
  alongX(part(cyl(0.085, 0.07, 28), enamel, 0.5, TOP + 0.645, 0));
  alongX(part(cyl(0.05, 0.02, 24), bright, 0.54, TOP + 0.645, 0));
  alongX(part(hex, dark, 0.553, TOP + 0.645, 0));
  // Two blade banks; each hangs from its own carrier bar.
  const bankA = new THREE.Group(), bankB = new THREE.Group();
  m.add(bankA, bankB);
  const bladeGeo = box(0.004, 0.62, 0.022), pin = cyl(0.005, 0.03, 8);
  for (let i = 0; i < SLICES - 1; i++) {
    const odd = i % 2, bank = odd ? bankA : bankB, x = (i - (SLICES - 2) / 2) * T;
    part(bladeGeo, blade, x, TOP + 0.26, 0, bank);
    part(pin, dark, x, TOP + 0.545, odd ? 0.016 : -0.016, bank);
  }
  for (const [bank, z] of [[bankA, 0.016], [bankB, -0.016]] as [THREE.Group, number][]) part(box(0.66, 0.028, 0.014), steel, 0, TOP + 0.525, z, bank);

  /* ---------- pusher ---------- */
  // A comb: its fingers pass between the blades.
  const pusher = new THREE.Group();
  m.add(pusher);
  part(new RoundedBoxGeometry(0.62, 0.18, 0.022, 2, 0.008), enamel, 0, TOP + 0.1, -0.16, pusher);
  const finger = box(T - 0.012, 0.15, 0.16);
  for (let i = 0; i < SLICES; i++) part(finger, steel, (i - (SLICES - 1) / 2) * T, TOP + 0.09, -0.08, pusher);
  // An outrigger carries the push from the lever side.
  part(box(0.31, 0.022, 0.022), steel, 0.455, TOP + 0.15, -0.16, pusher);
  alongX(part(cyl(0.012, 0.03, 12), bright, 0.6, TOP + 0.15, -0.16, pusher));

  /* ---------- lever ---------- */
  const PIVOT = new THREE.Vector3(0.6, TOP - 0.07, -0.1);
  alongX(part(cyl(0.085, 0.05, 28, 0.07), enamel, 0.55, PIVOT.y, PIVOT.z));
  const lever = new THREE.Group();
  lever.position.copy(PIVOT);
  m.add(lever);
  alongX(part(cyl(0.06, 0.03, 28), steel, 0, 0, 0, lever));
  alongX(part(cyl(0.022, 0.04, 6), bright, 0.005, 0, 0, lever));
  part(cyl(0.021, LEVER.len - 0.06, 14, 0.013), steel, 0, (LEVER.len - 0.06) / 2, 0, lever);
  part(cyl(0.02, 0.035, 16, 0.024), bright, 0, LEVER.len - 0.055, 0, lever);
  part(new THREE.SphereGeometry(0.058, 28, 18), knobMat, 0, LEVER.len, 0, lever);
  // The pin the link rod turns on.
  const PIN_R = 0.25;
  alongX(part(cyl(0.012, 0.05, 12), bright, 0.01, PIN_R, 0, lever));
  // A wide unseen ball makes the knob easy to grab.
  const knobHit = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  knobHit.position.y = LEVER.len - 0.03;
  lever.add(knobHit);
  // The link rod: from the lever pin to the outrigger.
  const rod = part(box(0.012, 1, 0.024), steel, 0.625, 0, 0);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** Sets the rod between the lever pin and the pusher, for lever angle th. */
  function link(th: number) {
    A.set(0.625, PIVOT.y + Math.cos(th) * PIN_R, PIVOT.z + Math.sin(th) * PIN_R);
    B.set(0.625, TOP + 0.15, pusher.position.z - 0.16);
    rod.position.copy(A).add(B).multiplyScalar(0.5);
    rod.scale.y = A.distanceTo(B);
    rod.quaternion.setFromUnitVectors(UP, B.sub(A).normalize());
  }

  /* ---------- bag shelf ---------- */
  part(box(1.02, 0.012, 0.44), steel, -1.02, TOP - 0.006, BAG_Z);
  for (const sz of [-1, 1]) {
    part(box(1.02, 0.03, 0.01), steel, -1.02, TOP + 0.009, BAG_Z + sz * 0.215);
    alongX(part(cyl(0.008, 1.02, 10), bright, -1.02, TOP + 0.024, BAG_Z + sz * 0.215));
  }
  // Two struts brace the shelf from the cabinet side.
  const run = 0.62, drop = TOP - 0.14;
  for (const sz of [-1, 1]) {
    const strut = part(box(Math.hypot(run, drop), 0.022, 0.022), enamel, -0.53 - run / 2, 0.12 + drop / 2, BAG_Z + sz * 0.15);
    strut.rotation.z = -Math.atan2(drop, run);
    alongX(part(hex, bright, -0.534, 0.12, BAG_Z + sz * 0.15));
  }
  part(box(0.03, 0.03, 0.34), enamel, -0.53 - run, TOP - 0.028, BAG_Z);

  return { group: m, steel, bright, drawerY: 0.05 + H * 0.46, bankA, bankB, pusher, lever, knobHit, link, pivot: PIVOT, bladeMat: blade, green: buttons[0], red: buttons[1], power: { rocker, mat: rockMat, hit: powerHit } };
}
