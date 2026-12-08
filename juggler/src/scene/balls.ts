// The balls: one mesh for each place in the pattern.
import { Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { sim } from '../state.ts';
import { BALL_R, N_MAX } from '../pattern.ts';
import { scene } from './world.ts';

const INK = [0xc8412c, 0xe0b23a, 0x2f8a83, 0xe9dcc0, 0x3b5f9e, 0x7a9a3c];
const geo = new SphereGeometry(BALL_R, 32, 22);
const mats = INK.map(color => new MeshStandardMaterial({ color, roughness: 0.6 }));
const balls = Array.from({ length: N_MAX }, () => {
  const m = new Mesh(geo, mats[0]);
  m.castShadow = m.receiveShadow = true;
  m.visible = false;
  scene.add(m);
  return m;
});

export function syncBalls() {
  balls.forEach((m, i) => {
    const b = sim.balls[i];
    m.visible = !!b;
    if (!b) return;
    m.material = mats[i % mats.length];
    m.position.set(b.x, b.y, b.z);
    // A new ball grows into the hand.
    m.scale.setScalar(Math.min(1, 0.3 + (sim.t - b.born) * 5));
  });
}
