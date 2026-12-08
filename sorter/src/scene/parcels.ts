// The parcels: riding the belt, then falling into a cage.
import { Group, MeshStandardMaterial } from 'three';
import { posAt } from '../belts.ts';
import type { Arrival, Parcel } from '../belts.ts';
import { BELT_Y, block, mat, scene } from './world.ts';
import { CAGE_FLOOR, CAGES, INK, INK_CSS } from './cages.ts';
import { kraft, label } from './tex.ts';

const card = ['#b98a57', '#a97c4c', '#c59a66'].map(c => new MeshStandardMaterial({ map: kraft(c), roughness: 0.86 }));
const tape = mat(0x94713f, 0.28, 0.1);
// Matte and faintly lit: lamp glare never hides a colour.
const inks = INK.map((c, i) => {
  const map = label(INK_CSS[i]);
  const m = new MeshStandardMaterial({ map, roughness: 0.92, envMapIntensity: 0.4, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.2 });
  return m;
});

interface Box { g: Group, h: number, yaw: number }
function make(p: Parcel): Box {
  // The id picks the size, so a parcel keeps its shape.
  const n = (k: number) => (Math.sin(p.id * k) * 43758.5453 % 1 + 1) % 1;
  const w = 0.52 + n(12.9) * 0.12, h = 0.3 + n(78.2) * 0.12, d = 0.5 + n(37.7) * 0.12;
  const g = new Group();
  g.add(
    block(w, h, d, card[p.id % card.length]),
    block(w * 1.012, h * 1.012, 0.09, tape),
    // The label covers much of the lid and wraps the front.
    block(w * 0.7, 0.025, d * 0.7, inks[p.colour], 0, h / 2 + 0.008, 0),
    block(w * 0.66, h * 0.45, 0.02, inks[p.colour], 0, h * 0.1, d / 2 + 0.006),
  );
  scene.add(g);
  return { g, h, yaw: (n(5.3) - 0.5) * 0.3 };
}

const riding = new Map<number, Box>();

// A parcel in the air or at rest in a cage.
interface Drop { box: Box, cage: number, slot: number, x: number, z: number, vx: number, vz: number, vy: number, spin: number, tilt: number, hits: number, t: number, done: boolean }
const caged: Drop[][] = [[], [], []];
// A cage holds two layers of four.
const FULL = 8;
const GRAVITY = 9.8;

const slotX = (k: number) => (k % 2 ? 0.31 : -0.31);
const slotZ = (k: number) => (k % 4 < 2 ? -0.31 : 0.31);
const restY = (d: Drop) => CAGE_FLOOR + Math.floor(d.slot / 4) * 0.36 + d.box.h / 2;

function drop(a: Arrival, speed: number) {
  const box = riding.get(a.parcel.id) ?? make(a.parcel);
  riding.delete(a.parcel.id);
  const list = caged[a.cage];
  if (list.length >= FULL) {
    // The oldest layer leaves and the top layer settles down.
    for (const old of list.splice(0, 4)) scene.remove(old.box.g);
    for (const d of list) { d.slot -= 4; d.done = false; d.vy = 0; }
  }
  const at = posAt(a.parcel.leg, a.parcel.s);
  box.g.position.set(at.x, BELT_Y + box.h / 2, at.z);
  const slot = list.length, c = CAGES[a.cage];
  list.push({
    box, cage: a.cage, slot, x: c.x + slotX(slot), z: c.z + slotZ(slot),
    vx: at.dx * speed, vz: at.dz * speed, vy: 0.5,
    spin: (Math.random() - 0.5) * 5, tilt: 0.7 + Math.random(), hits: 0, t: 0, done: false,
  });
}

// Moves every parcel and says if one is still in the air.
export function stepParcels(parcels: readonly Parcel[], arrivals: readonly Arrival[], speed: number, dt: number, calm: boolean): boolean {
  for (const a of arrivals) drop(a, speed);
  for (const p of parcels) {
    let box = riding.get(p.id);
    const fresh = !box;
    if (!box) { box = make(p); riding.set(p.id, box); }
    const at = posAt(p.leg, p.s);
    box.g.position.set(at.x, BELT_Y + box.h / 2, at.z);
    // The box turns after the belt, a little late.
    const goal = Math.atan2(at.dx, at.dz) + box.yaw;
    box.g.rotation.y += (goal - box.g.rotation.y) * (fresh ? 1 : 1 - Math.exp(-dt * 9));
  }
  let falling = false;
  for (const list of caged) for (const d of list) {
    if (d.done) continue;
    falling = true;
    d.t += dt;
    const g = d.box.g;
    d.vy -= GRAVITY * dt;
    // The throw carries it out, then it finds its place.
    d.vx += ((d.x - g.position.x) * 22 - d.vx * 7) * dt;
    d.vz += ((d.z - g.position.z) * 22 - d.vz * 7) * dt;
    g.position.x += d.vx * dt;
    g.position.z += d.vz * dt;
    g.position.y += d.vy * dt;
    const floor = restY(d);
    if (!d.hits) { g.rotation.x += d.tilt * dt * (calm ? 0.2 : 1) * 2; g.rotation.y += d.spin * dt * (calm ? 0.2 : 1); }
    if (g.position.y <= floor) {
      g.position.y = floor;
      d.vy = !calm && d.vy < -1.2 ? -d.vy * 0.24 : 0;
      d.hits++;
    }
    if (d.hits) {
      const k = 1 - Math.exp(-dt * 14);
      g.rotation.x -= g.rotation.x * k;
      g.rotation.z -= g.rotation.z * k;
    }
    if (d.t > 1.4) { g.position.set(d.x, floor, d.z); g.rotation.x = g.rotation.z = 0; d.done = true; }
  }
  return falling;
}

export function clearParcels() {
  for (const b of riding.values()) scene.remove(b.g);
  riding.clear();
  for (const list of caged) { for (const d of list) scene.remove(d.box.g); list.length = 0; }
}

// A strike knocks a parcel askew.
export function knock(id: number, side: number) {
  const b = riding.get(id);
  if (b) b.yaw += side * 0.35;
}
