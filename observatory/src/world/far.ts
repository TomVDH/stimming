import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial } from 'three';
import { disposeTree, onLeave, scene } from '../setup.ts';
import { EYE_H, RISE, hillHeight, vnoise } from './hill.ts';
import { skyU } from '../sky/haze.ts';

// Elevations every five degrees from 130° through 225°.
// The long snowfield lies east of the pass.
const ranges = [
  { radius: 3700, relief: 1, haze: 0.38, albedo: 0.7, rows: 76,
    heights: [2.4, 3.6, 3.1, 2.2, 3.7, 3.3, 2.8, 5.35, 4.2, 1.7, 2.2, 1.9, 3.1, 3.8, 2.6, 2.9, 4.2, 3.2, 1.9, 2.4] },
  { radius: 2920, relief: 0.68, haze: 0.22, albedo: 0.45, rows: 28,
    heights: [1.4, 0.5, 1.1, 2.2, 1.2, 2.1, 2.5, 1.8, 0.9, 1.4, 2.1, 1.45, 1.1, 1.9, 2.5, 1.5, 0.8, 1.9, 1.3, 0.7] },
  { radius: 2170, relief: 0.4, haze: 0.095, albedo: 0.29, rows: 14,
    heights: [0.2, 1.2, 0.7, -0.4, 0.4, 0.8, 0.3, 0.4, 0.7, 0.1, -0.7, -0.2, 0.5, 0.9, 0.6, 0.1, 0.8, 0.5, 0.1, 0.7] },
];
const rad = Math.PI / 180;
const eye = hillHeight(RISE.x, RISE.z) + EYE_H;
const unit = (x: number) => Math.max(0, Math.min(1, x));

// The reverse angles in the cuts see the other foothills.
function profile(heights: number[], seed: number) {
  const count = 360 / 5;
  const ring = Array.from({ length: count }, (_, i) =>
    heights[i] ?? heights[0] + 1.6 * (vnoise(i / 2, 0, seed) - 0.5));
  const h = (j: number) => ring[(j + count) % count];
  // Cubic interpolation carries the shoulder through each survey point.
  return (bearing: number) => {
    const p = ((bearing + 360 - 130) % 360) / 5, i = Math.floor(p), t = p - i;
    const a = h(i - 1), b = h(i), c = h(i + 1), d = h(i + 2);
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
}

// The three ranges overlap at their feet. Each has its own divide.
function massif(layer: number) {
  const { radius, relief, haze, albedo, rows, heights } = ranges[layer];
  const outer = layer === 0, seed = 71 + layer * 9;
  const elevation = profile(heights, seed);
  const pos: number[] = [], indices: number[] = [], tone: number[] = [];
  const angles: number[] = [];
  // The wide lens and the sweep see the southern sector.
  for (let i = 0; i < 360; i++) {
    const steps = i >= 140 && i < 225 ? [18, 9, 6][layer] : 3;
    for (let j = 0; j < steps; j++) angles.push(i + j / steps);
  }
  const stride = angles.length;
  for (let j = 0; j <= rows; j++) {
    // Put more vertices above the mist.
    const v = j / rows, t = v * (0.48 + 0.52 * v);
    const depth = Math.sin(t * Math.PI);
    for (let i = 0; i < stride; i++) {
      const a = angles[i], angle = a * rad;
      const x = Math.sin(angle), z = -Math.cos(angle);
      // Each spur bends across the slope on the way down.
      const bend = 4 * Math.sin(5 * angle + seed) + 8 * (vnoise(x * 12, z * 12 + t, seed) - 0.5);
      const u = a + t * bend;
      const ux = Math.sin(u * rad), uz = -Math.cos(u * rad);
      const sample = (f: number, offset: number) => vnoise(ux * f, uz * f + t * f * 0.085, seed + offset) - 0.5;
      const shoulder = sample(18, 1) + sample(44, 2) * 0.52;
      // Gullies divide around rock ledges and collect snow below them.
      const ledge = sample(87, 3) + 0.45 * sample(165, 4);
      const channel = ux + 0.009 * ledge + 0.014 * shoulder;
      const cut = (f: number) => 0.25 - Math.abs(vnoise(channel * f, uz * f + t * f * 0.065, seed + 5) - 0.5);
      const ribs = cut(55) + 0.55 * cut(117) + 0.24 * cut(237);
      const chips = sample(370, 6);
      const crest = elevation(u) + relief * (shoulder + 0.25 * ledge + 0.07 * chips);
      const summit = eye + Math.tan(crest * rad) * radius;
      const r = radius * (1 - 0.24 * t);
      const y = summit - (summit + 80) * (0.58 * t + 0.42 * t * t)
        + relief * (depth * (80 * shoulder + 36 * ledge) + (16 + 60 * depth) * ribs);
      pos.push(RISE.x + x * r, y, RISE.z + z * r);
      tone.push(0.35 * shoulder + ribs + 0.32 * ledge + 0.2 * chips);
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
  const rock = new Color(0.046, 0.055, 0.078), snow = new Color(0.19, 0.21, 0.235);
  const c = new Color();
  for (let i = 0; i < tone.length; i++) {
    const y = pos[3 * i + 1], ny = normals.getY(i);
    const height = (y - eye) / radius;
    const drift = unit((height - 0.043 - tone[i] * 0.051) * 65);
    const ice = outer ? drift * unit((ny - 0.65) * 4.5) : 0;
    c.copy(rock).lerp(snow, ice).multiplyScalar((0.68 + 0.32 * unit(ny + 0.4 * tone[i])) * albedo);
    c.toArray(colours, i * 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const mat = new MeshLambertMaterial({ vertexColors: true, fog: false });
  const mesh = new Mesh(geo, mat), warm = new Color();
  mesh.onBeforeRender = () => {
    mat.emissive.copy(skyU.uHor.value).multiplyScalar(haze);
    mat.emissive.add(warm.copy(skyU.uWarm.value).multiplyScalar(0.055 / (1 + layer)));
  };
  return mesh;
}

export const far = new Group();
far.add(massif(0), massif(1), massif(2));
scene.add(far);
onLeave(() => disposeTree(far));
