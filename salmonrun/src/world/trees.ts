// Load order: world/ferns runs first.
import './ferns.ts';
import { Color, CylinderGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { DECOR, onLeave, scene } from '../setup.ts';
import { mulberry } from '../sim/bed.ts';
import { groundAt, wetAt } from './ground.ts';
import { detailed } from './detail.ts';

// A big conifer trunk: radius 1, 40 m tall, a flared and fluted base.
const H = 40;
const geo = new CylinderGeometry(1, 1, H, 32, 60, true);
geo.translate(0, H / 2, 0);
{
  const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
    const a = Math.atan2(z, x);
    // The trunk tapers upward and flares into buttresses at the ground.
    const flare = 1 + 0.9 * Math.exp(-y / 1.1);
    const flute = 1 + 0.08 * Math.sin(a * 7) * Math.exp(-y / 3) + 0.025 * Math.sin(a * 13 + y * 0.2);
    const taper = 1 - 0.45 * (y / H);
    p.setXYZ(k, x * flare * flute * taper, y, z * flare * flute * taper);
  }
  geo.computeVertexNormals();
}

// Stringy cedar bark in long vertical strips; moss climbs the base.
const BARK = `
float ang = atan(P.z, P.x);
float strip = dNoise(vec2(ang * 14.0, P.y * 0.35)) * 0.65 + dNoise(vec2(ang * 45.0, P.y * 1.2)) * 0.35;
diffuseColor.rgb *= mix(0.55, 1.15, strip);
float moss = smoothstep(1.3, 0.1, P.y + (dFbm(vec2(ang * 3.0, P.y)) - 0.5) * 1.2);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.11, 0.03), moss * 0.7);`;
const BARK_H = '0.02 * dNoise(vec2(atan(P.z, P.x) * 14.0, P.y * 0.35))';
const mat = new MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
detailed(mat, 'local', BARK, BARK_H);

// A fixed seed, so the bank is the same on every load.
const rnd = mulberry(23);
// Trunks stand back from the water and out of the camera's way.
const SPOTS: [number, number, number][] = [];
for (let t = 0; t < 3000 && SPOTS.length < 34; t++) {
  const x = -34 + rnd() * 68, z = -40 + rnd() * 54;
  if (z > -6 && z < 14 && Math.abs(x) < 15) continue;
  let clear = true;
  for (let a = 0; a < 8; a++) if (wetAt(x + Math.cos(a) * 3, z + Math.sin(a) * 3) > 0) clear = false;
  for (const [sx, sz] of SPOTS) if (Math.hypot(sx - x, sz - z) < 4.5) clear = false;
  if (clear) SPOTS.push([x, z, 0.6 + rnd() * 0.9]);
}

const trunks = new InstancedMesh(geo, mat, SPOTS.length);
const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), up = new Vector3(0, 1, 0);
// Red cedar and grey hemlock.
const cedar = new Color(0.22, 0.1, 0.06), hemlock = new Color(0.1, 0.085, 0.072), c = new Color();
SPOTS.forEach(([x, z, r], k) => {
  p.set(x, groundAt(x, z) - 0.4, z);
  q.setFromAxisAngle(up, rnd() * 6.28);
  s.set(r, 1, r);
  m.compose(p, q, s);
  trunks.setMatrixAt(k, m);
  trunks.setColorAt(k, c.copy(rnd() < 0.6 ? cedar : hemlock).multiplyScalar(0.85 + rnd() * 0.3));
});
if (DECOR) scene.add(trunks);

onLeave(() => { geo.dispose(); mat.dispose(); trunks.dispose(); });
