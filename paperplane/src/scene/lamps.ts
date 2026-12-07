// Practical lamps: brass pendants down the atrium and sconces on the piers.
import {
  AdditiveBlending, CircleGeometry, Color, DoubleSide, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PointLight, Sprite, SpriteMaterial, Vector2,
} from 'three';
import { brass, iron } from './materials.ts';
import { BACK, PIERS } from './offices.ts';
import { box } from './parts.ts';
import { glow } from './textures.ts';
import { scene } from './world.ts';

const WARM = 0xffc58a;
const bulb = new MeshBasicMaterial({ color: new Color(0xffdcac).multiplyScalar(2.2), side: DoubleSide });
const halo = (size: number, opacity: number) => {
  const s = new Sprite(new SpriteMaterial({ map: haze, color: WARM, opacity, blending: AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  scene.add(s);
  return s;
};
const haze = glow();

// The shade: a shallow brass dome, open below.
const dome = new LatheGeometry([[0.06, 0.34], [0.12, 0.31], [0.3, 0.2], [0.46, 0.02], [0.48, 0]].map(([r, y]) => new Vector2(r, y)), 32);
const outside = new MeshStandardMaterial({ color: brass.color, roughness: 0.28, metalness: 0.9, side: DoubleSide, emissive: 0x3a1e08 });
const disc = new CircleGeometry(0.34, 24).rotateX(Math.PI / 2);
const HIGH = 7.6, IN = -3.4;

for (let i = 0; i < 6; i++) {
  const x = 3 + i * 7.5;
  const shell = new Mesh(dome, outside);
  shell.position.set(x, HIGH, IN);
  const face = new Mesh(disc, bulb);
  face.position.set(x, HIGH + 0.04, IN);
  // The floor shows the lamp as a bright spot.
  const under = new Mesh(disc, bulb);
  under.position.set(x, -HIGH, IN);
  under.scale.setScalar(0.8);
  scene.add(shell, face, under);
  box(0.025, 12, 0.025, iron, x, HIGH + 6.3, IN);
  halo(2.6, 0.5).position.set(x, HIGH - 0.05, IN + 0.1);
  halo(1.8, 0.16).position.set(x, -HIGH, IN);
  const light = new PointLight(WARM, 17, 15, 1.7);
  light.position.set(x, HIGH - 0.3, IN);
  scene.add(light);
}

// A small sconce on each pier throws a warm patch up and down.
for (const x of PIERS) {
  box(0.18, 0.42, 0.12, brass, x, 2.9, BACK + 1.88);
  box(0.12, 0.04, 0.1, bulb, x, 3.13, BACK + 1.9);
  box(0.12, 0.04, 0.1, bulb, x, 2.67, BACK + 1.9);
  halo(1.1, 0.55).position.set(x, 3.3, BACK + 2);
  halo(1.1, 0.45).position.set(x, 2.5, BACK + 2);
}
