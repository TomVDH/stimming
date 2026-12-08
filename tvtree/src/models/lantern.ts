import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, TorusGeometry, type BufferGeometry, type Material } from 'three';
import { col3, linear, WARM } from '../colour.ts';

/* ---------- the lantern: a small warm light at the foot of the trunk ---------- */
// A dark tin lantern: base, glass, four posts, a cap and a handle.
export function buildLantern(x: number, z: number) {
  const g = new Group();
  const metal = new MeshStandardMaterial({ color: col3(linear(0.22, 0.01, 280)), metalness: 0.7, roughness: 0.45, envMapIntensity: 0.3 });
  const add = <M extends Material>(geo: BufferGeometry, m: M, y: number) => { const o = new Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  add(new CylinderGeometry(0.085, 0.095, 0.035, 20), metal, 0.0175);
  const glass = add(new CylinderGeometry(0.06, 0.06, 0.16, 20), new MeshBasicMaterial({ color: 0xffffff }), 0.115);
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * (Math.PI / 2), o = add(new BoxGeometry(0.014, 0.18, 0.014), metal, 0.115);
    o.position.x = Math.cos(a) * 0.066;
    o.position.z = Math.sin(a) * 0.066;
  }
  add(new ConeGeometry(0.095, 0.075, 20), metal, 0.232);
  add(new TorusGeometry(0.042, 0.007, 8, 20, Math.PI), metal, 0.27);
  g.scale.setScalar(1.35);
  // The light stays in the scene at zero, so shaders never rebuild.
  const light = new PointLight(col3(WARM), 0, 7, 2);
  light.position.y = 0.12;
  g.add(light);
  g.position.set(x, 0, z);
  return { group: g, glass, light };
}
