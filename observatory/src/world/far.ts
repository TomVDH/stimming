import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial } from 'three';
import { disposeTree, onLeave, scene } from '../setup.ts';
import { EYE_H, RISE, hillHeight, vnoise } from './hill.ts';
import { skyU } from '../sky/haze.ts';

// Bearings and elevations from the rise. The pass frames both roofs.
const skyline = [
  [112, 3], [127, 6], [138, 3], [145, 6.7], [151, 4], [155, 5.2],
  [158, 4.5], [161.7, 6.7], [162.4, 6.1], [164.75, 7.7], [165.5, 5.7],
  [166.2, 6.1], [169.4, 3.9], [171, 4.25], [175, 2.5], [179, 1.55],
  [183, 2.3], [186, 3.9], [188.3, 3.45], [191.8, 6.6], [193, 5.45],
  [194.7, 6.2], [197, 4.6], [200, 3.7], [204, 5.9], [214, 3], [244, 4],
];
const rad = Math.PI / 180;
const eye = hillHeight(RISE.x, RISE.z) + EYE_H;
const unit = (x: number) => Math.max(0, Math.min(1, x));

function profile(a: number): number {
  if (a < 112 || a > 244) return 3.5 + 0.5 * Math.cos((a - 244) * Math.PI / 228);
  const i = skyline.findIndex(p => p[0] >= a);
  if (i < 1) return skyline[0][1];
  const [x, y] = skyline[i - 1], [u, v] = skyline[i];
  return y + (v - y) * (a - x) / (u - x);
}

// The three ranges overlap at their feet. Each has its own divide.
function massif(layer: number) {
  const outer = layer === 0, radius = [3700, 2920, 2170][layer];
  const rows = [74, 32, 18][layer], seed = 71 + layer;
  const pos: number[] = [], indices: number[] = [], tone: number[] = [];
  const angles: number[] = [];
  // The wide lens and the sweep see the southern sector.
  for (let i = 0; i < 360; i++) {
    const steps = i >= 150 && i < 211 ? [23, 12, 8][layer] : 3;
    for (let j = 0; j < steps; j++) angles.push(i + j / steps);
  }
  const stride = angles.length;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i < stride; i++) {
      const a = angles[i], angle = a * rad;
      const x = Math.sin(angle), z = -Math.cos(angle);
      // Gullies branch as they descend from each saddle.
      const warp = vnoise(x * 32, z * 32 + t * 3, seed);
      const u = a + (warp - 0.5) * (0.8 + 4 * t) + t * (3.2 * Math.sin(a * 0.46) - 0.84);
      const crest = outer ? profile((u + 360) % 360) :
        (0.65 + 3.3 * vnoise(x * 12, z * 12, seed)) * (layer === 1 ? 1 : 0.55)
          - 1.35 * Math.exp(-(((a - 179) / 7) ** 2));
      let rib = 0, weight = 1;
      for (let s = 0; s < (outer ? 6 : 4); s++) {
        const f = 2 ** s;
        const n = 1 - Math.abs(2 * vnoise(u * f / 2.8, t * f * 3, seed + s) - 1);
        rib += (n * n - 0.32) * weight;
        weight *= 0.54;
      }
      const face = rib * (outer ? 0.86 : 0.48);
      const summit = eye + Math.tan((crest + face) * rad) * radius;
      const r = radius - t * (radius * 0.24 + 125 * face);
      const y = summit * (1 - t) - 80 * t + 58 * face * Math.sin(t * Math.PI)
        + 14 * (vnoise(u * 8, t * 86, seed) - 0.5);
      pos.push(RISE.x + x * r, y, RISE.z + z * r);
      tone.push(rib);
      if (j) {
        const b = j * stride + i, c = j * stride + (i + 1) % stride;
        indices.push(b - stride, b, c - stride, c - stride, b, c);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normals = geo.getAttribute('normal'), colours = new Float32Array(tone.length * 3);
  const rock = new Color(0.044, 0.05, 0.065), snow = new Color(0.21, 0.235, 0.255);
  const c = new Color();
  for (let i = 0; i < tone.length; i++) {
    const y = pos[3 * i + 1], ny = normals.getY(i);
    const height = (y - eye) / radius;
    const drift = unit((height - 0.033 - tone[i] * 0.028) * 26);
    const ice = outer ? drift * unit((ny - 0.46) * 6.8) : 0;
    const ledge = unit(ny + 0.35 * tone[i]);
    c.copy(rock).lerp(snow, ice).multiplyScalar((0.55 + 0.45 * ledge) * [0.84, 0.58, 0.33][layer]);
    c.toArray(colours, i * 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const mat = new MeshLambertMaterial({ vertexColors: true, fog: false });
  const mesh = new Mesh(geo, mat), warm = new Color();
  mesh.onBeforeRender = () => {
    mat.emissive.copy(skyU.uHor.value).multiplyScalar([0.32, 0.16, 0.065][layer]);
    mat.emissive.add(warm.copy(skyU.uWarm.value).multiplyScalar(0.055 / (1 + layer)));
  };
  return mesh;
}

export const far = new Group();
far.add(massif(0), massif(1), massif(2));
scene.add(far);
onLeave(() => disposeTree(far));
