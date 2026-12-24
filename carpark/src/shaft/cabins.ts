// The cabins on the street: a steel frame with glass sides over each lift, and its drive on the roof.
import { type BufferGeometry, Color, CylinderGeometry, DoubleSide } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { bare, box, coat, dress, painted, weld } from '../scene/steel.ts';
import { CUT, MID, STREET, WALL } from './dims.ts';

const HALF = 1.5, ROOF = 2.74, BACK = WALL - 0.3, FRONT = CUT - 0.05, HIGH = ROOF - STREET;
const paint: BufferGeometry[] = [], panes: BufferGeometry[] = [], drive: BufferGeometry[] = [], wheels: BufferGeometry[] = [];
for (const m of MID) {
  for (const s of [-1, 1]) {
    const x = m + s * HALF;
    for (const z of [FRONT - 0.05, 0, BACK + 0.12]) box(paint, 0.1, HIGH, 0.1, x, STREET + HIGH / 2, z);
    // A low rail keeps the glass off the ground.
    box(paint, 0.08, 0.16, FRONT - BACK, x, STREET + 0.08, (FRONT + BACK) / 2);
    box(panes, 0.02, HIGH - 0.16, FRONT - BACK - 0.1, x, STREET + 0.16 + (HIGH - 0.16) / 2, (FRONT + BACK) / 2);
  }
  // The roof has a thin edge and a flat top.
  box(paint, 2 * HALF + 0.5, 0.16, FRONT - BACK + 0.2, m, ROOF + 0.08, (FRONT + BACK) / 2 - 0.05);
  box(drive, 1.5, 0.5, 1.1, m, ROOF + 0.41, 1.3);
  box(drive, 0.5, 0.36, 0.9, m, ROOF + 0.34, 0.1);
  for (const x of [-0.95, 0.95]) wheels.push(new CylinderGeometry(0.3, 0.3, 0.09, 28).rotateZ(Math.PI / 2).translate(m + x, ROOF + 0.46, 1.3));
}
weld(paint, painted);
weld(drive, dress(new MeshStandardNodeMaterial({ color: new Color(0x39424a) }), coat));
weld(wheels, bare);
const glass = new MeshStandardNodeMaterial({ color: 0x9fb4b4, roughness: 0.08, transparent: true, opacity: 0.13, side: DoubleSide, depthWrite: false });
shines(glass, 0.6);
clear.push(weld(panes, glass));
