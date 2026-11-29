// Load order: world/logs runs first.
import './logs.ts';
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3,
} from 'three';
import { DECOR, onLeave, scene } from '../setup.ts';
import { mulberry } from '../sim/bed.ts';
import { groundAt, wetAt } from './ground.ts';

// A sword fern: a rosette of arching fronds, one metre tall at scale 1.
const FRONDS = 13;
const SEG = 10;

function fernGeometry(): BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let f = 0; f < FRONDS; f++) {
    const yaw = (f / FRONDS) * Math.PI * 2 + Math.sin(f * 7.3) * 0.25;
    // Inner fronds stand up; outer fronds arch out.
    const lean = 0.55 + 0.45 * ((f * 5) % FRONDS) / FRONDS;
    const len = 0.8 + 0.25 * Math.sin(f * 3.1);
    const dx = Math.cos(yaw), dz = Math.sin(yaw);
    const base = pos.length / 3;
    for (let k = 0; k <= SEG; k++) {
      const u = k / SEG;
      const out = len * u * lean;
      const y = len * (0.95 * u - (0.55 + 0.4 * lean) * u * u);
      const w = 0.11 * len * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.12)), 0.6);
      // Three points across: the two edges and the raised midrib.
      for (const v of [-1, 0, 1]) {
        pos.push(dx * out - dz * w * v, y + (v === 0 ? 0.015 : 0), dz * out + dx * w * v);
        uv.push(u, v);
      }
    }
    for (let k = 0; k < SEG; k++) {
      for (let c = 0; c < 2; c++) {
        const a = base + k * 3 + c;
        idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aFern', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Sword-fern green; each plant varies it a little.
const mat = new MeshStandardMaterial({ color: 0x2c5418, roughness: 0.7, metalness: 0, side: DoubleSide, alphaTest: 0.5 });
mat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aFern;\nvarying vec2 vFern;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFern = aFern;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vFern;')
    .replace('#include <color_fragment>', `#include <color_fragment>
// Pinnae: a comb of slanted leaflets on each side of the midrib.
float u = vFern.x, v = abs(vFern.y);
float f = fract(u * 26.0 - v * 0.35);
float leaf = step(abs(f - 0.5), 0.36 * (1.0 - 0.6 * v));
float rib = step(v, 0.07);
diffuseColor.a = max(leaf * step(v, 0.98), rib) * step(u, 0.985);
// Darker at the crown, brighter toward the tips.
diffuseColor.rgb *= 0.55 + 0.75 * u;`);
};

// A fixed seed, so the bank is the same on every load.
const rnd = mulberry(11);
const COUNT = 240;
const ferns = new InstancedMesh(fernGeometry(), mat, COUNT);
const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), up = new Vector3(0, 1, 0);
const tint = new Color();
let n = 0;
for (let t = 0; t < 4000 && n < COUNT; t++) {
  const x = -27 + rnd() * 54, z = -22 + rnd() * 36;
  // Ferns keep out of the water and off the splash line.
  let dry = true;
  for (const [ox, oz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (wetAt(x + ox, z + oz) > 0) dry = false;
  if (!dry) continue;
  // The bank under the camera stays open, so the creek shows.
  if (z > 1 && z < 9 && Math.abs(x) < 9 && rnd() < 0.8) continue;
  p.set(x, groundAt(x, z) - 0.03, z);
  q.setFromAxisAngle(up, rnd() * Math.PI * 2);
  s.setScalar(0.7 + rnd() * 0.6);
  m.compose(p, q, s);
  ferns.setMatrixAt(n, m);
  ferns.setColorAt(n, tint.setRGB(0.9 + rnd() * 0.25, 0.9 + rnd() * 0.2, 0.85 + rnd() * 0.2));
  n++;
}
ferns.count = n;
if (DECOR) scene.add(ferns);

onLeave(() => { ferns.geometry.dispose(); mat.dispose(); ferns.dispose(); });
