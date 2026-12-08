// The yo-yo: two lacquered halves, an axle and a painted face.
import { CircleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { paint } from './paint.ts';
import { scene } from './world.ts';

// The drawn radius; larger than life, so it reads.
export const R = 0.07;
const GAP = 0.016;
const THICK = 0.032;

const lacquer = new MeshPhysicalMaterial({ color: 0x9e130d, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 });
const brass = new MeshStandardMaterial({ color: 0xd2a756, roughness: 0.22, metalness: 1 });
const steel = new MeshStandardMaterial({ color: 0xc9c4bc, roughness: 0.3, metalness: 1 });

// The profile of one half, from the string gap outward.
const profile = [[0, 0], [R * 0.86, 0], [R * 0.98, 0.006], [R, 0.014], [R * 0.93, 0.025], [R * 0.76, THICK - 0.001], [R * 0.55, THICK], [0, THICK]]
  .map(([r, h]) => new Vector2(r, h));

const disc = (c: CanvasRenderingContext2D, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
};
const ring = (c: CanvasRenderingContext2D, r: number, width: number, stroke: string) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.stroke();
};
// Enamel with three swirls, so the spin shows.
function enamel(c: CanvasRenderingContext2D) {
  c.translate(128, 128);
  disc(c, 128, '#eadcbb');
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate(i * Math.PI * 2 / 3);
    c.fillStyle = i ? '#a3190f' : '#1f4a52';
    c.beginPath();
    c.moveTo(0, -18);
    c.bezierCurveTo(44, -40, 78, -78, 40, -108);
    c.bezierCurveTo(112, -90, 100, -8, 20, 4);
    c.fill();
    c.restore();
  }
  ring(c, 116, 5, '#b8903e');
  ring(c, 124, 2, '#5a2a16');
}
const face = paint(256, 256, enamel);
// At speed the marks smear into rings: the mean of many turns.
const smear = paint(256, 256, c => {
  c.translate(128, 128);
  const still = face.image as HTMLCanvasElement;
  for (let i = 0; i < 90; i++) {
    c.save();
    c.rotate(i * Math.PI / 45);
    c.globalAlpha = 1 / (i + 1);
    c.drawImage(still, -128, -128);
    c.restore();
  }
});

const gloss = { roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 };
const faceMat = new MeshPhysicalMaterial({ map: face, ...gloss });
const smearMat = new MeshPhysicalMaterial({ map: smear, ...gloss, transparent: true, opacity: 0, depthWrite: false });

// body turns toward the viewer; wheel turns about the axle.
export const body = new Group();
export const wheel = new Group();
// A slight turn shows the string gap.
body.rotation.y = 0.42;
body.add(wheel);
scene.add(body);

function part(geo: BufferGeometry, mat: Material) {
  const m = new Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  wheel.add(m);
  return m;
}
const z = GAP / 2 + THICK;
for (const side of [1, -1]) {
  const half = part(new LatheGeometry(profile, 96), lacquer);
  half.rotation.x = side * Math.PI / 2;
  half.position.z = side * GAP / 2;
  // A brass pinstripe and a domed rivet on each face.
  part(new TorusGeometry(R * 0.68, 0.0011, 8, 96), brass).position.z = side * (z - 0.0016);
  const rivet = part(new SphereGeometry(0.01, 24, 16), brass);
  rivet.position.z = side * z;
  rivet.scale.z = 0.5;
}
for (const [mat, lift] of [[faceMat, 0.0006], [smearMat, 0.0012]] as const) {
  part(new CircleGeometry(R * 0.55, 64), mat).position.z = z + lift;
}
smearMat.polygonOffset = true;
smearMat.polygonOffsetFactor = -1;
part(new CylinderGeometry(0.008, 0.008, GAP + 0.004, 16), steel).rotation.x = Math.PI / 2;

// The shown turn rate stays low enough for the eye to follow.
export function turn(spin: number, dt: number) {
  wheel.rotation.z -= Math.min(spin, 34) * dt;
  smearMat.opacity = Math.max(0, Math.min(1, (spin - 40) / 220));
}
