import { CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PointLight, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Material } from 'three';
import { col3, linear, WARM } from '../colour.ts';
import { addGrain } from '../shaders/grain.ts';

/* ---------- the lantern: a small warm light at the foot of the trunk ---------- */
// An old storm lantern: tank, glass globe, wire guard, side tubes, vented cap and bail.
const SEG = 32;
// A lathe turns a list of [radius, height] points round the y axis.
const lathe = (pts: number[][], seg = SEG) => new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), seg);
export function buildLantern(x: number, z: number) {
  const g = new Group();
  // The tank and cap are dark painted tin with a thin clear coat.
  const tin = addGrain(new MeshPhysicalMaterial({ color: col3(linear(0.22, 0.01, 280)), metalness: 0.55, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, envMapIntensity: 0.3 }), 0.1);
  // The guard wire and tubes are bare metal.
  const wire = new MeshPhysicalMaterial({ color: col3(linear(0.55, 0.01, 260)), metalness: 0.9, roughness: 0.35, envMapIntensity: 0.4 });
  // The globe is thin clear glass; play/lantern.ts sets its emissive from the flame.
  const globe = new MeshPhysicalMaterial({ color: col3(linear(0.9, 0.01, 90)), transparent: true, opacity: 0.25, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: DoubleSide, envMapIntensity: 0.8 });
  // The bail grip is warm dark wood.
  const wood = new MeshPhysicalMaterial({ color: col3(linear(0.25, 0.05, 55)), roughness: 0.7, sheen: 0.3, sheenRoughness: 0.6, sheenColor: col3(linear(0.4, 0.05, 55)), envMapIntensity: 0.2 });
  const add = <M extends Material>(geo: BufferGeometry, m: M, px = 0, py = 0, pz = 0) => { const o = new Mesh(geo, m); o.position.set(px, py, pz); g.add(o); return o; };
  // The tank is round-shouldered; the top steps up to a seat for the globe.
  add(lathe([[0, 0], [0.086, 0], [0.095, 0.006], [0.097, 0.02], [0.09, 0.034], [0.076, 0.04], [0.06, 0.042], [0.046, 0.046], [0.04, 0.046]]), tin);
  // The filler cap is a small bump on the tank shoulder.
  add(lathe([[0, 0], [0.013, 0], [0.013, 0.008], [0.009, 0.012], [0, 0.013]], 16), tin, -0.07, 0.038, 0);
  // The wick holder carries the flame.
  add(new CylinderGeometry(0.009, 0.011, 0.02, 16), wire, 0, 0.054, 0);
  // The flame is a teardrop; play/lantern.ts tints its basic material.
  const glass = add(lathe([[0, 0], [0.008, 0.004], [0.012, 0.016], [0.01, 0.03], [0.005, 0.045], [0, 0.056]], 12), new MeshBasicMaterial({ color: 0xffffff }), 0, 0.064, 0);
  glass.renderOrder = 1;
  // The globe bulges at the belly and narrows to the chimney.
  const bulb = add(lathe([[0.04, 0.044], [0.052, 0.054], [0.062, 0.085], [0.062, 0.12], [0.05, 0.16], [0.04, 0.19], [0.038, 0.2]]), globe);
  bulb.renderOrder = 2;
  // The guard is three rings and four wires just outside the glass.
  for (const y of [0.075, 0.125, 0.175]) {
    const r = add(new TorusGeometry(0.069 - (y > 0.15 ? 0.008 : 0), 0.0028, 4, 32), wire, 0, y, 0);
    r.rotation.x = Math.PI / 2;
  }
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * (Math.PI / 2);
    add(new CylinderGeometry(0.0026, 0.0026, 0.16, 5, 1, true), wire, Math.cos(a) * 0.067, 0.122, Math.sin(a) * 0.067);
  }
  // Two side tubes carry air from the tank to the cap.
  for (const s of [-1, 1]) add(new CylinderGeometry(0.0065, 0.0065, 0.16, 12), wire, 0, 0.122, s * 0.078);
  // The cap is a dome with a vented chimney hat.
  add(lathe([[0.046, 0.2], [0.075, 0.204], [0.08, 0.212], [0.07, 0.226], [0.052, 0.238], [0.036, 0.246], [0.034, 0.256], [0.046, 0.26], [0.046, 0.266], [0.02, 0.272], [0, 0.272]]), tin);
  // The bail is a wire arc from cap to cap, with a wooden grip on top.
  const arc: Vector3[] = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; arc.push(new Vector3(-Math.cos(a) * 0.066, 0.222 + Math.sin(a) * 0.09, 0)); }
  add(new TubeGeometry(new CatmullRomCurve3(arc), 32, 0.0035, 6), wire);
  const grip = add(new CylinderGeometry(0.0085, 0.0085, 0.042, 12), wood, 0, 0.312, 0);
  grip.rotation.z = Math.PI / 2;
  g.scale.setScalar(1.35);
  // The light stays in the scene at zero, so shaders never rebuild.
  const light = new PointLight(col3(WARM), 0, 7, 2);
  light.position.y = 0.12;
  g.add(light);
  g.position.set(x, 0, z);
  return { group: g, glass, globe, light };
}
