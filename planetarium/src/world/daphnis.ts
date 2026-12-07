// Daphnis: the moonlet in the Keeler gap, and where it stands on the ring.
// Its size and orbit: Porco and others (2007); Weiss and others (2009).
import { IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3, type Group } from 'three/webgpu';
import { frameOf, spotAt } from '../view/cuts.ts';
import { R_KM } from './bands.ts';

// Its orbit's radius, in km.
export const DAPHNIS_KM = 136505;
// Its place round Saturn: degrees from the Sun's side, toward dusk.
export const DAPHNIS_AZ = -60;
// Its half axes, in km: 8.6 x 8.2 x 6.4 km across.
const HALF: [number, number, number] = [4.3, 4.1, 3.2];

// A lumpy body: an icosahedron pushed in and out.
function body() {
  const g = new IcosahedronGeometry(1, 3), p = g.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = 1 + 0.08 * Math.sin(v.x * 5.1 + 1.3) * Math.cos(v.y * 4.3) + 0.05 * Math.sin(v.z * 9.7 + v.x * 3.1);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

// saturn: Saturn's group; ring: the ring mesh in it; lon: the ring's uniform for Daphnis's angle.
// sun: the Sun's direction in the scene.
export function makeDaphnis(saturn: Group, ring: Mesh, lon: { value: number }, sun: Vector3) {
  const material = new MeshStandardMaterial({ color: 0x9a948c, roughness: 1, metalness: 0 });
  const mesh = new Mesh(body(), material);
  // The long axis, z, points at Saturn; km to world radii.
  mesh.scale.set(HALF[1] / R_KM, HALF[2] / R_KM, HALF[0] / R_KM);
  saturn.add(mesh);
  // The place in Saturn's own frame: its axis is y there.
  const s = sun.clone().normalize().applyQuaternion(saturn.quaternion.clone().invert());
  const at = new Vector3(...spotAt(frameOf([0, 1, 0], [s.x, s.y, s.z]), [DAPHNIS_AZ, 0, DAPHNIS_KM / R_KM]));
  mesh.position.copy(at);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), at.clone().normalize());
  // The ring's own angle for that place.
  ring.updateMatrix();
  const q = at.clone().applyMatrix4(ring.matrix.clone().invert());
  lon.value = Math.atan2(q.y, q.x);
  return { mesh, dispose() { mesh.geometry.dispose(); material.dispose(); } };
}
