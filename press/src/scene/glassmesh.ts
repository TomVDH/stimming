// The glass tumbler mesh: it stands clear and still, then shatters
// into shards and dust that fall on the bed.
import { BoxGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, Vector2, Vector3 } from 'three';
import { room } from '../env.ts';
import { GLASS } from '../glass.ts';
import { makeBits } from './bits.ts';
import type { Spray } from './bits.ts';
import { scene } from './world.ts';

export const glassGroup = new Group();
glassGroup.visible = false;
scene.add(glassGroup);

const clear = {
  color: 0xf2faf6, roughness: 0.03, metalness: 0, transmission: 1, ior: 1.5,
  attenuationColor: 0xb8dccb, attenuationDistance: 0.9, specularIntensity: 1,
  envMap: room, envMapIntensity: 1.1,
};
const glassMat = new MeshPhysicalMaterial({ ...clear, thickness: 0.06 });

// The profile: a heavy base, a tapered wall, a rounded rim.
function profile() {
  const { r, rb, h, wall, base } = GLASS, ri = r - wall, rbi = rb - wall * 1.3;
  return [
    [0, 0], [rb - 0.02, 0], [rb - 0.004, 0.006], [rb, 0.02], [r, h - 0.008],
    [r - 0.003, h - 0.001], [r - wall / 2, h], [ri + 0.003, h - 0.001], [ri, h - 0.008],
    [rbi, base + 0.03], [rbi - 0.012, base + 0.006], [rbi - 0.04, base], [0, base],
  ].map(([x, y]) => new Vector2(x, y));
}
const tumbler = new Mesh(new LatheGeometry(profile(), 96), glassMat);
tumbler.userData.noShadow = true;
glassGroup.add(tumbler);

// Shards: a broken triangle and a long sliver. Dust: fine white grit.
function plate(pts: number[][]) {
  const s = new Shape(pts.map(([x, y]) => new Vector2(x, y)));
  const g = new ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false });
  g.center();
  return g;
}
const shardMat = new MeshPhysicalMaterial({ ...clear, thickness: 0.01, side: DoubleSide, envMapIntensity: 1.8 });
const tris = makeBits(plate([[0, 0], [0.07, 0.012], [0.024, 0.06]]), shardMat, 110);
const slivers = makeBits(plate([[0, 0], [0.012, -0.004], [0.02, 0.09], [0.006, 0.1]]), shardMat, 50);
const dust = makeBits(new BoxGeometry(0.01, 0.01, 0.004), new MeshStandardMaterial({ color: 0xe6efec, roughness: 0.4, metalness: 0, envMap: room }), 160);
for (const b of [tris, slivers, dust]) {
  b.mesh.castShadow = false;
  b.mesh.userData.noShadow = true;
  glassGroup.add(b.mesh);
}

let shattered = false;
const out = new Vector3();
// A spray from the wall: a random spot, pushed out and up.
function spray(speed: [number, number], size: [number, number], up: number): Spray {
  let a = 0;
  return {
    from: () => {
      a = Math.random() * Math.PI * 2;
      const y = Math.random() * GLASS.h, r = GLASS.rb + (GLASS.r - GLASS.rb) * y / GLASS.h;
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    },
    out: () => out.set(Math.cos(a), up * Math.random(), Math.sin(a)).normalize().clone(),
    speed, size, keep: true,
  };
}
function shatter() {
  shattered = true;
  tumbler.visible = false;
  // Most shards fly; the heavy ones drop near where they stood.
  tris.fling(70, spray([1.5, 5], [0.6, 2], 1));
  tris.fling(35, spray([0.2, 1], [1.2, 2.6], 0.3));
  slivers.fling(45, spray([1, 4.5], [0.6, 1.6], 1));
  dust.fling(150, spray([0.4, 3.5], [0.4, 1.3], 1.4));
}

// Show crush depth d. The glass gives a hair, then shatters.
export function shapeGlass(d: number) {
  if (!shattered && d >= GLASS.at - 0.003) shatter();
  if (!shattered) tumbler.scale.y = (GLASS.h - d) / GLASS.h;
}
// One frame: the shards and dust fly. Returns true while busy.
export function stepGlass(dt: number, face: number) {
  const a = tris.step(dt, face), b = slivers.step(dt, face), c = dust.step(dt, face);
  return a || b || c;
}
// A fresh glass: whole and clear.
export function newGlass() {
  shattered = false;
  tumbler.visible = true;
  tumbler.scale.y = 1;
  tris.clear(); slivers.clear(); dust.clear();
}
