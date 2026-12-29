// The giant box that falls off its bridge, the soft shadow under it and its dust.
// fall.ts has the timing; this file draws it.
import { BufferAttribute, Euler, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Scene } from 'three';
import { mats } from '../hall/surfaces.ts';
import { paint } from '../scene/tex.ts';
import { buildDust, dust, dustAt } from './dust.ts';
import { FALL, HIT, fall, resetFall, seekFall, smooth, stepFall } from './fall.ts';
import { giantRoute } from './goods.ts';
import { boxSkin, boxTag, cartonShape } from './labels.ts';
import { ALL, kindOf } from './mega.ts';
import { showGiant } from './megalines.ts';

const blot = paint(128, 128, g => {
  g.clearRect(0, 0, 128, 128);
  g.filter = 'blur(13px)'; g.fillStyle = '#000'; g.fillRect(34, 34, 60, 60);
});
const shape = cartonShape(), box = new Mesh(shape, boxSkin(new MeshStandardMaterial({ map: mats.card.map }), false));
const shadow = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: blot, color: 0x000000, transparent: true, depthWrite: false }));
let cloud: Mesh;

export function buildFall(scene: Scene) {
  const n = shape.getAttribute('position').count;
  shape.setAttribute('aBox', new BufferAttribute(new Float32Array(n * 2), 2));
  // The turn is about x, then z, then y.
  box.rotation.copy(new Euler(0, 0, 0, 'XZY'));
  box.visible = shadow.visible = false;
  box.receiveShadow = true;
  shadow.position.y = 0.02;
  scene.add(box, shadow);
  cloud = buildDust(scene);
}

// The box takes the look of the one that left the belt.
function dressBox() {
  const g = fall.rider!, tag = boxTag(giantRoute(g.zone, g.line), kindOf(g), g.seed), a = shape.getAttribute('aBox') as BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, tag[0], tag[1]);
  a.needsUpdate = true;
  box.scale.setScalar(ALL[g.line].scale);
}
/** Moves the box, its shadow and its dust on by dt seconds. */
export function runFall(dt: number, belt: number, speed: number) {
  const before = fall.phase;
  stepFall(dt, belt, speed, showGiant);
  if (fall.phase === 'off') {
    if (before !== 'off') dressBox();
    const { pose: p, box: b, t } = fall;
    box.visible = shadow.visible = true;
    box.position.set(p.x, p.y, p.z);
    box.rotation.set(-p.pitch, p.yaw, p.roll, 'XZY');
    // The shadow gathers in the last 30 m.
    const near = 1 - Math.min(1, Math.max(0, p.y - b!.half[1]) / 30), size = 2 * b!.half[0] * (2.1 + 4 * (1 - near));
    shadow.visible = near > 0;
    shadow.position.x = p.x; shadow.position.z = p.z;
    shadow.rotation.y = p.yaw;
    shadow.scale.set(size, 1, size);
    (shadow.material as MeshBasicMaterial).opacity = 0.8 * smooth(near);
    cloud.visible = dustAt(t - HIT - 0.75 * FALL.flop);
    if (cloud.visible) {
      cloud.position.set(p.x, 0, p.z);
      dust.uDustAt.value.copy(cloud.position);
      dust.uDustBox.value.set(...b!.half, p.yaw);
    }
  } else cloud.visible = false;
}
/** Shows one second of the fall. */
export function seek(t: number, belt: number, speed: number) {
  seekFall(t, belt, speed, showGiant);
  dressBox();
  runFall(0, belt, speed);
}
export function clearFall() {
  resetFall(showGiant);
  box.visible = shadow.visible = cloud.visible = false;
}
