// The slices: a sheet grows on the knife, then drops.
// A dropped slice lies in the tray.
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { COUNTER_Y, scene, TRAY } from './scene/world.ts';

// Scene units per metre: the cone stands 1.2 units, about 60 cm.
const G = 9.8 * 2;
// The oldest slices go first past this count.
const MAX = 120;
const unit = new BoxGeometry(1, 1, 1);
const mat = new MeshStandardMaterial({ color: '#c9a08c', roughness: 0.7 });

interface Slice {
  m: Mesh;
  // The angle round the spit and the distance out from it.
  phi: number;
  out: number;
  y: number;
  // Speed down and speed out.
  vy: number;
  vo: number;
  // 0 upright, half pi flat.
  tilt: number;
  // Length and thickness.
  len: number;
  thick: number;
  rest: boolean;
}
const slices: Slice[] = [];
let live: Slice | null = null;

function place(s: Slice) {
  s.m.position.set(s.out * Math.sin(s.phi), s.y, s.out * Math.cos(s.phi));
  s.m.rotation.set(s.tilt, s.phi, 0, 'YXZ');
}

// The sheet on the knife: from the stroke top to the blade.
export function peel(phi: number, top: number, edge: number, out: number, width: number, thick: number) {
  if (!live) {
    const m = new Mesh(unit, mat);
    scene.add(m);
    live = { m, phi, out, y: 0, vy: 0, vo: 0, tilt: 0, len: 0, thick, rest: false };
  }
  live.phi = phi;
  live.out = out + thick / 2;
  live.len = Math.max(0.005, top - edge);
  live.thick = thick;
  live.y = (top + edge) / 2;
  live.m.scale.set(width, live.len, thick);
  place(live);
}

// The knife lets go: the sheet falls out and down.
export function drop() {
  if (!live) return;
  live.vo = 0.35;
  slices.push(live);
  live = null;
  while (slices.length > MAX) scene.remove(slices.shift()!.m);
}

export function stepSlices(dt: number) {
  for (const s of slices) {
    if (s.rest) continue;
    s.vy -= G * dt;
    s.y += s.vy * dt;
    s.out += s.vo * dt;
    s.vo *= Math.exp(-dt * 1.5);
    s.tilt += (Math.PI / 2 - s.tilt) * (1 - Math.exp(-dt * 5));
    // The tray catches what falls over it; the counter takes the rest.
    const x = s.out * Math.sin(s.phi), z = s.out * Math.cos(s.phi);
    const floor = Math.abs(x) < TRAY.x && z > TRAY.z0 && z < TRAY.z1 ? TRAY.y : COUNTER_Y;
    const low = floor + s.len / 2 * Math.abs(Math.cos(s.tilt)) + s.thick / 2 * Math.abs(Math.sin(s.tilt));
    if (s.y < low) {
      s.y = low;
      s.vy = 0;
      s.vo *= 0.5;
      if (s.tilt > Math.PI / 2 - 0.02) { s.tilt = Math.PI / 2; s.y = floor + s.thick / 2; s.rest = true; }
    }
    place(s);
  }
}

export const slicesFalling = () => slices.some(s => !s.rest);

// Reset clears the tray and the knife.
export function sweep() {
  for (const s of slices) scene.remove(s.m);
  slices.length = 0;
  if (live) { scene.remove(live.m); live = null; }
}
