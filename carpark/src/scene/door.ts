// The exit door: a steel roller shutter on the outside of the left wall.
import { type BufferGeometry, Color, CylinderGeometry, MeshStandardMaterial, Plane, Vector3 } from 'three';
import { BAY, rowZ, STREET, X0 } from './dims.ts';
import { box, dress, painted, weld } from './steel.ts';

// The wall's outer face, the curtain's line, and the height of the drum's shaft.
const WALL = X0 - 0.3, LINE = WALL - 0.07, DRUM = BAY.H + 0.21, Z = rowZ(0);
/** The top of the drum box. */
export const DRUM_TOP = DRUM + 0.21;
// The curtain is this wide, and rises this far.
const WIDE = 2.52, RISE = 2.14;

const zinc = dress(new MeshStandardMaterial({ color: new Color(0xa3a9ab), metalness: 0.5 }), 'sfTint(sfSteel(vT, normalize(vN)), diffuse)', false);
// The raised part of the curtain is inside the drum box, so a plane cuts it there.
zinc.clippingPlanes = [new Plane(new Vector3(0, -1, 0), DRUM)];
zinc.clipShadows = true;
const edge = dress(new MeshStandardMaterial({ color: new Color(0x8f6c1e) }), 'sfMetal(vT, normalize(vN), diffuse, uChips)', true);

const slats: BufferGeometry[] = [], SLAT = 0.105, FOOT = 0.11;
const top = DRUM + 0.02, y0 = STREET + FOOT;
box(slats, 0.012, top - y0, WIDE, LINE, (top + y0) / 2, Z);
for (let y = y0 + SLAT / 2; y < top; y += SLAT) {
  // Each slat bows out to the street.
  slats.push(new CylinderGeometry(0.06, 0.06, WIDE, 6, 1, true, Math.PI * 1.16, Math.PI * 0.68).rotateX(Math.PI / 2).scale(0.55, 0.8, 1).translate(LINE, y, Z));
}
const curtain = weld(slats, zinc);
const foot: BufferGeometry[] = [];
box(foot, 0.05, FOOT, WIDE, LINE, STREET + FOOT / 2, Z);
const bar = weld(foot, edge);

// The guides, the drum box and its end plates.
const fixed: BufferGeometry[] = [];
for (const s of [-1, 1]) {
  box(fixed, 0.13, BAY.H - STREET, 0.11, WALL - 0.065, (BAY.H + STREET) / 2, Z + s * 1.29);
  box(fixed, 0.46, 0.46, 0.03, WALL - 0.23, DRUM, Z + s * 1.36);
}
box(fixed, 0.42, 0.42, 2.7, WALL - 0.21, DRUM, Z);
weld(fixed, painted);

/** Sets how far the door is open, 0 to 1. */
export function setDoor(u: number) {
  curtain.position.y = bar.position.y = RISE * u;
}
