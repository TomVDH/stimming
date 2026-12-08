// The aim cue: faint dots on the water along the heading.
import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { REST } from './hand.ts';
import { scene } from './world.ts';

export const AIM = { strength: 0.5 };
const DOTS = 9;
// The first dot sits past the water's edge.
const FIRST = 1.5;

const geo = new CircleGeometry(0.028, 16);
geo.rotateX(-Math.PI / 2);
const line = new Group();
line.position.set(REST.x, 0.006, REST.z);
const dots = Array.from({ length: DOTS }, (_, i) => {
  const dot = new Mesh(geo, new MeshBasicMaterial({ color: 0xffe6cc, transparent: true, depthWrite: false }));
  // The gaps grow, so far dots do not merge.
  dot.position.z = -(FIRST + i * 0.55 + i * i * 0.05);
  line.add(dot);
  return dot;
});
line.visible = false;
scene.add(line);

// heading in radians, right of forward; null hides the line.
export function showAim(heading: number | null) {
  line.visible = heading !== null;
  if (heading === null) return;
  line.rotation.y = -heading;
  // Each dot is fainter than the one before.
  dots.forEach((d, i) => { d.material.opacity = AIM.strength * (1 - i / DOTS); });
}
