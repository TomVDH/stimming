// Load order: water/surface runs first.
import '../water/surface.ts';
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh,
  MeshStandardMaterial,
} from 'three';
import { onLeave, scene } from '../setup.ts';

// A salmon one unit long: x runs tail to snout, y up, z to its left.
// t is the place along the body: 0 at the tail tip, 1 at the snout.
const SECTIONS = 30;
const RING = 12;
// The body starts here; the tail fin fills the part behind it.
const T0 = 0.1;

// hump: the spawning male pink's hump height, in body lengths.
function outline(t: number, hump: number): { top: number; bot: number; half: number } {
  const s = (t - T0) / (1 - T0);
  const h = 0.11 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.75) + 0.028 * (1 - s);
  const top = h + hump * Math.exp(-(((t - 0.6) / 0.13) ** 2));
  return { top, bot: h * 0.92, half: h * 0.52 };
}

function buildBody(hump: number): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= SECTIONS; k++) {
    const t = T0 + ((1 - T0) * k) / SECTIONS;
    const o = outline(t, hump);
    for (let r = 0; r < RING; r++) {
      const a = (r / RING) * Math.PI * 2;
      const sy = Math.sin(a);
      pos.push(t - 0.5, sy * (sy > 0 ? o.top : o.bot), Math.cos(a) * o.half);
    }
  }
  for (let k = 0; k < SECTIONS; k++) {
    for (let r = 0; r < RING; r++) {
      const a = k * RING + r, b = k * RING + ((r + 1) % RING);
      idx.push(a, b, a + RING, b, b + RING, a + RING);
    }
  }
  // Fins are flat; each is one or more triangles in the body's mid plane.
  const fin = (pts: [number, number][], tris: number[]): void => {
    const base = pos.length / 3;
    for (const [t, y] of pts) pos.push(t - 0.5, y, 0);
    for (const i of tris) idx.push(base + i);
  };
  const root = outline(T0, hump);
  // The forked tail.
  fin([[T0, root.top], [-0.03, 0.14], [0.02, 0], [-0.03, -0.14], [T0, -root.bot]], [0, 1, 2, 0, 2, 4, 4, 2, 3]);
  const at = (t: number) => outline(t, hump);
  // The dorsal fin, the adipose fin and the anal fin.
  fin([[0.5, at(0.5).top], [0.53, at(0.53).top + 0.075], [0.62, at(0.62).top * 0.98]], [0, 1, 2]);
  fin([[0.2, at(0.2).top * 0.95], [0.21, at(0.21).top + 0.03], [0.25, at(0.25).top * 0.95]], [0, 1, 2]);
  fin([[0.26, -at(0.26).bot * 0.95], [0.27, -at(0.27).bot - 0.05], [0.34, -at(0.34).bot * 0.95]], [0, 1, 2]);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Spawning colours, in linear light, by kind.
// KIND 0 is chum: olive with maroon and green bars.
// KIND 1 is pink: a dark spotted back, a rosy flank, a pale belly.
const PATTERN = /* glsl */`
float fhash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fhash(i), fhash(i + vec2(1.0, 0.0)), f.x), mix(fhash(i + vec2(0.0, 1.0)), fhash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 salmon(vec3 L, float tint) {
  float t = L.x + 0.5, y = L.y;
  float back = smoothstep(0.0, 0.06, y);
  float under = smoothstep(-0.01, -0.08, y);
  vec3 c;
#if KIND == 0
  vec3 dark = vec3(0.05, 0.055, 0.022), green = vec3(0.14, 0.15, 0.05), bar = vec3(0.34, 0.05, 0.09);
  float wob = fnoise(vec2(t * 6.0, y * 18.0)) * 1.5;
  float bars = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin((t * 9.0 + wob) * 6.2832));
  bars *= smoothstep(0.12, 0.22, t) * smoothstep(0.86, 0.72, t);
  c = mix(green, bar, bars * (0.55 + 0.45 * tint));
  c = mix(c, dark, back);
  c = mix(c, vec3(0.13, 0.12, 0.1) * (0.55 + 0.45 * fnoise(vec2(t * 18.0, y * 30.0))), under);
  c = mix(c, dark * 0.8, smoothstep(0.82, 0.9, t));
#else
  vec3 dark = vec3(0.035, 0.04, 0.032), flank = vec3(0.34, 0.18, 0.15), pale = vec3(0.5, 0.48, 0.45);
  c = mix(flank, dark, back);
  c = mix(c, pale, under);
  float spots = step(0.8, fnoise(vec2(t * 42.0, y * 42.0))) * max(back, smoothstep(0.25, 0.1, t));
  c = mix(c, vec3(0.008), spots * 0.85);
#endif
  // The tail is darker than the body.
  c *= mix(0.55, 1.0, smoothstep(0.02, 0.14, t));
  return c * mix(0.8, 1.15, tint);
}
`;

function material(kind: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: DoubleSide });
  m.defines = { KIND: kind };
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPhase;\nattribute float aAmp;\nattribute float aTint;\nvarying vec3 vLocal;\nvarying float vTint;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLocal = position;
vTint = aTint;
// The body wave grows toward the tail.
float tb = position.x + 0.5;
float env = 0.1 + 0.9 * pow(1.0 - clamp(tb, 0.0, 1.0), 2.0);
transformed.z += aAmp * env * sin(6.2832 * 0.9 * (1.0 - tb) - aPhase);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLocal;\nvarying float vTint;\n${PATTERN}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = salmon(vLocal, vTint);');
  };
  return m;
}

export interface Shoal {
  mesh: InstancedMesh;
  phase: InstancedBufferAttribute;
  amp: InstancedBufferAttribute;
  tint: InstancedBufferAttribute;
}

// kind 0 chum, 1 pink; n fish.
function shoal(kind: number, n: number): Shoal {
  const geo = buildBody(kind === 1 ? 0.05 : 0);
  const phase = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage);
  const amp = new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage);
  const tint = new InstancedBufferAttribute(new Float32Array(n), 1);
  for (let i = 0; i < n; i++) tint.setX(i, Math.random());
  geo.setAttribute('aPhase', phase);
  geo.setAttribute('aAmp', amp);
  geo.setAttribute('aTint', tint);
  const mesh = new InstancedMesh(geo, material(kind), n);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  // Fish move each frame; the school is always on screen somewhere.
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, phase, amp, tint };
}

export const CHUM = 120;
export const PINK = 100;
export const shoals = [shoal(0, CHUM), shoal(1, PINK)];

onLeave(() => { for (const s of shoals) { s.mesh.geometry.dispose(); (s.mesh.material as MeshStandardMaterial).dispose(); s.mesh.dispose(); } });
