// The trees: leaf cards on tapered trunks, near oaks and a far wood.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, InstancedMesh,
  MeshDepthMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, RGBADepthPacking, SRGBColorSpace, Vector3,
} from 'three';
import { scene } from './world.ts';
import { foliage } from './foliage.ts';
import { rnd } from './rand.ts';

// A spray of small leaves on a clear card.
function leafTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 52;
    const l = 62 + rnd() * 38;
    g.fillStyle = `hsl(70 22% ${l}%)`;
    g.beginPath();
    g.ellipse(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 10, 5, rnd() * 3.14, 0, Math.PI * 2);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// A crown of unit radius, built from lumps of leaf cards.
function crownGeometry(cards: number): BufferGeometry {
  const card = new PlaneGeometry(0.36, 0.36).toNonIndexed();
  const base = card.getAttribute('position'), baseUv = card.getAttribute('uv');
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [];
  const lumps = Array.from({ length: 7 }, () => new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1));
  const at = new Vector3(), n = new Vector3(), p = new Vector3(), turn = new Object3D();
  for (let i = 0; i < cards; i++) {
    at.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.3 + rnd() * 0.22).add(lumps[i % lumps.length]);
    turn.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    turn.updateMatrix();
    n.copy(at).normalize();
    n.y += 0.25;
    n.normalize();
    // The heart and the underside of a crown are dark.
    const shade = Math.min(1, 0.25 + at.length() * 0.65 + Math.max(0, at.y) * 0.35);
    for (let v = 0; v < base.count; v++) {
      p.fromBufferAttribute(base, v).applyMatrix4(turn.matrix).add(at);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(baseUv.getX(v), baseUv.getY(v));
      col.push(shade, shade, shade);
    }
  }
  card.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return g;
}

const leaf = leafTexture();
const leafMaterial = foliage(new MeshStandardMaterial({ map: leaf, alphaTest: 0.5, side: DoubleSide, vertexColors: true, roughness: 1 }), 0.55);
// The shadow pass cuts the same leaf holes.
const leafDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: leaf, alphaTest: 0.5 });
const bark = new MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });

interface Tree { x: number; z: number; h: number; w: number }
const trees: Tree[] = [];
const place = (a: number, r: number, h: number, w: number) => trees.push({ x: Math.sin(a) * r, z: -Math.cos(a) * r, h, w });
// The wood: uneven in depth and height, with gaps.
for (let i = 0; i < 190; i++) {
  const a = (i / 190) * Math.PI * 2 + rnd() * 0.06;
  if (Math.sin(a * 5 + 1) > 0.86) continue;
  place(a, 52 + rnd() * 36, 6 + rnd() * 6, 2 + rnd() * 1.8);
}
// Lone oaks stand nearer, outside the loop; their shadows cross the grass.
for (const [a, r, h, w] of [[-1.35, 40, 10, 4.2], [-0.82, 46, 11, 4.6], [0.55, 39, 9, 3.8], [1.9, 42, 10.5, 4.4], [-2.45, 38, 8.5, 3.6], [2.85, 47, 11, 4.8]]) {
  place(a, r, h, w);
}

const dummy = new Object3D();
const tint = new Color();
// Three crown shapes break the repeat.
export const crowns = [crownGeometry(300), crownGeometry(300), crownGeometry(300)];
for (let k = 0; k < crowns.length; k++) {
  const mine = trees.filter((_, i) => i % crowns.length === k);
  const mesh = new InstancedMesh(crowns[k], leafMaterial, mine.length);
  mine.forEach((t, i) => {
    dummy.position.set(t.x, t.h * 0.66, t.z);
    dummy.rotation.set(0, rnd() * 6, 0);
    dummy.scale.set(t.w, t.h * 0.34, t.w);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    // A few crowns turn early toward autumn.
    mesh.setColorAt(i, rnd() < 0.12 ? tint.setHSL(0.09 + rnd() * 0.04, 0.55, 0.3) : tint.setHSL(0.21 + rnd() * 0.07, 0.42, 0.2 + rnd() * 0.1));
  });
  mesh.customDepthMaterial = leafDepth;
  scene.add(mesh);
}

const trunk = new CylinderGeometry(0.55, 1, 1, 8);
trunk.translate(0, 0.5, 0);
const trunks = new InstancedMesh(trunk, bark, trees.length);
trees.forEach((t, i) => {
  dummy.position.set(t.x, 0, t.z);
  dummy.rotation.set(0, rnd() * 6, 0);
  dummy.scale.set(t.w * 0.12, t.h * 0.58, t.w * 0.12);
  dummy.updateMatrix();
  trunks.setMatrixAt(i, dummy.matrix);
});
scene.add(trunks);
