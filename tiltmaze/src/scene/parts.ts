// Shared materials and the rounded wooden block.
import { Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { room } from '../env.ts';
import { layGrain, WALNUT, woodTexture } from './wood.ts';

const varnish = { clearcoat: 0.55, clearcoatRoughness: 0.28, envMap: room, envMapIntensity: 0.55 };
export const walnut = new MeshPhysicalMaterial({ map: woodTexture(WALNUT, 7), roughness: 0.5, ...varnish });
export const brass = new MeshStandardMaterial({ color: 0xd2a24e, metalness: 1, roughness: 0.3, envMap: room });
export const dark = new MeshStandardMaterial({ color: 0x2a170b, roughness: 0.85 });

let seed = 100;
// A block with eased edges; the grain runs along its longer side.
export function block(w: number, h: number, d: number, x: number, y: number, z: number, mat: Material = walnut, edge = 0.012): Mesh {
  const along = d > w;
  const geo = new RoundedBoxGeometry(along ? d : w, h, along ? w : d, 2, edge);
  layGrain(geo, seed++);
  const m = new Mesh(geo, mat);
  if (along) m.rotation.y = Math.PI / 2;
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
