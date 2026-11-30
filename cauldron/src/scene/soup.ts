// The soup at rest: a still surface of fresh broth, wet and a little glossy.
import { CircleGeometry, Mesh, MeshStandardNodeMaterial } from 'three/webgpu';
import { soupR } from './stage.ts';
import { ok } from '../color.ts';

export function createSoup(): Mesh {
  // Today's BROTH: oklch(0.56 0.1 78).
  const soup = new Mesh(new CircleGeometry(soupR(0), 128), new MeshStandardNodeMaterial({ color: ok(0.56, 0.1, 78), roughness: 0.35 }));
  soup.rotation.x = -Math.PI / 2;
  return soup;
}
