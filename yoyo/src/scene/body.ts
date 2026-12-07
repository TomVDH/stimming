// The yo-yo: two lacquered halves, an axle and a painted face.
import { CanvasTexture, CircleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, Vector2 } from 'three';
import { scene } from './world.ts';

// The drawn radius; larger than life, so it reads.
export const R = 0.07;
const GAP = 0.016;
const THICK = 0.032;

const lacquer = new MeshPhysicalMaterial({ color: 0xb8261c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 });
const steel = new MeshStandardMaterial({ color: 0xc9c4bc, roughness: 0.3, metalness: 1 });

// The profile of one half, from the string gap outward.
const profile = [[0, 0], [R * 0.86, 0], [R * 0.98, 0.006], [R, 0.014], [R * 0.93, 0.025], [R * 0.76, THICK - 0.001], [R * 0.55, THICK], [0, THICK]]
  .map(([r, h]) => new Vector2(r, h));

function paint(draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.translate(128, 128);
  draw(c);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}
const disc = (c: CanvasRenderingContext2D, r: number, fill: string, x = 0, y = 0) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
// The still face has a stripe and a dot, so the spin shows.
const face = paint(c => {
  disc(c, 128, '#e9dcc0');
  c.fillStyle = '#b8261c';
  c.fillRect(-16, -122, 32, 122);
  disc(c, 22, '#2b2622', 0, 74);
  disc(c, 20, '#c9a25a');
});
// At speed the marks smear into rings.
const smear = paint(c => {
  disc(c, 128, '#e2d0b2');
  disc(c, 96, '#bfa88a');
  disc(c, 62, '#d2a58c');
  disc(c, 20, '#c9a25a');
});

const faceMat = new MeshStandardMaterial({ map: face, roughness: 0.35 });
const smearMat = new MeshStandardMaterial({ map: smear, roughness: 0.35, transparent: true, opacity: 0, depthWrite: false });

// body turns toward the viewer; wheel turns about the axle.
export const body = new Group();
export const wheel = new Group();
// A slight turn shows the string gap.
body.rotation.y = 0.42;
body.add(wheel);
scene.add(body);

for (const side of [1, -1]) {
  const half = new Mesh(new LatheGeometry(profile, 64), lacquer);
  half.rotation.x = side * Math.PI / 2;
  half.position.z = side * GAP / 2;
  wheel.add(half);
}
const z = GAP / 2 + THICK;
for (const [mat, lift] of [[faceMat, 0.0006], [smearMat, 0.0012]] as const) {
  const m = new Mesh(new CircleGeometry(R * 0.55, 48), mat);
  m.position.z = z + lift;
  wheel.add(m);
}
const axle = new Mesh(new CylinderGeometry(0.008, 0.008, GAP + 0.004, 16), steel);
axle.rotation.x = Math.PI / 2;
wheel.add(axle);

// The shown turn rate stays low enough for the eye to follow.
export function turn(spin: number, dt: number) {
  wheel.rotation.z -= Math.min(spin, 34) * dt;
  smearMat.opacity = Math.max(0, Math.min(1, (spin - 40) / 220));
}
