// Load order: water/foam runs first.
import '../water/foam.ts';
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh,
  MeshStandardMaterial,
} from 'three';
import { onLeave, scene } from '../setup.ts';

// A salmon one unit long: x runs tail to snout, y up, z to its left.
// t is the place along the body: 0 at the tail tip, 1 at the snout.
const SECTIONS = 34;
const RING = 14;
// The body starts here; the tail fin fills the part behind it.
const T0 = 0.1;

interface Build { hump: number; kype: number }

// The body's top, bottom and half width at t.
function outline(t: number, b: Build): { top: number; bot: number; half: number } {
  const s = (t - T0) / (1 - T0);
  const h = 0.11 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.75) + 0.028 * (1 - s);
  const top = h + b.hump * Math.exp(-(((t - 0.6) / 0.13) ** 2));
  return { top, bot: h * 0.92, half: h * 0.52 };
}

function buildBody(b: Build): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  // 1 on fin points, 0 on the body.
  const finFlag: number[] = [];
  for (let k = 0; k <= SECTIONS; k++) {
    const t = T0 + ((1 - T0) * k) / SECTIONS;
    const o = outline(t, b);
    // The kype: a spawning male's snout grows long and hooks.
    const u = Math.max(0, (t - 0.86) / 0.14);
    for (let r = 0; r < RING; r++) {
      const a = (r / RING) * Math.PI * 2;
      const sy = Math.sin(a);
      let x = t - 0.5, y = sy * (sy > 0 ? o.top : o.bot);
      if (b.kype > 0) {
        x += b.kype * 0.05 * u * u;
        // The upper jaw curves down; the lower jaw hooks up at the tip.
        y += sy > 0 ? -b.kype * 0.03 * u * u : b.kype * 0.035 * u * u * u;
      }
      pos.push(x, y, Math.cos(a) * o.half);
      finFlag.push(0);
    }
  }
  for (let k = 0; k < SECTIONS; k++) {
    for (let r = 0; r < RING; r++) {
      const a = k * RING + r, c = k * RING + ((r + 1) % RING);
      idx.push(a, c, a + RING, c, c + RING, a + RING);
    }
  }
  // A fin is a few flat triangles; points are [t, y, z].
  const fin = (pts: [number, number, number][], tris: number[]): void => {
    const base = pos.length / 3;
    for (const [t, y, z] of pts) { pos.push(t - 0.5, y, z); finFlag.push(1); }
    for (const i of tris) idx.push(base + i);
  };
  const at = (t: number) => outline(t, b);
  const root = at(T0);
  // A deep forked tail.
  fin([[T0, root.top, 0], [-0.05, 0.16, 0], [0.03, 0, 0], [-0.05, -0.16, 0], [T0, -root.bot, 0]], [0, 1, 2, 0, 2, 4, 4, 2, 3]);
  // Dorsal, adipose and anal fins in the mid plane.
  fin([[0.5, at(0.5).top, 0], [0.53, at(0.53).top + 0.08, 0], [0.63, at(0.63).top * 0.98, 0]], [0, 1, 2]);
  fin([[0.2, at(0.2).top * 0.95, 0], [0.21, at(0.21).top + 0.03, 0], [0.25, at(0.25).top * 0.95, 0]], [0, 1, 2]);
  fin([[0.26, -at(0.26).bot * 0.95, 0], [0.27, -at(0.27).bot - 0.055, 0], [0.35, -at(0.35).bot * 0.95, 0]], [0, 1, 2]);
  // Pectoral and pelvic fins, a pair each, angled down and out.
  for (const side of [1, -1]) {
    const p = at(0.8), q = at(0.47);
    fin([[0.82, -p.bot * 0.55, side * p.half * 0.9], [0.7, -p.bot * 0.9, side * (p.half + 0.06)], [0.76, -p.bot * 0.7, side * p.half * 0.8]], [0, 1, 2]);
    fin([[0.5, -q.bot * 0.85, side * q.half * 0.6], [0.4, -q.bot - 0.03, side * (q.half * 0.6 + 0.035)], [0.44, -q.bot * 0.9, side * q.half * 0.5]], [0, 1, 2]);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aFin', new BufferAttribute(new Float32Array(finFlag), 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Spawning colours, in linear light.
// KIND 0 chum male: olive with bold maroon and green calico bars, a dark head.
// KIND 1 chum female: duller olive, a dark band along the side, faint bars.
// KIND 2 pink male: a dark spotted back over the hump, a rosy flank, a pale belly.
// KIND 3 pink female: silver-olive, spots on the back and tail, a pale belly.
// aSpent fades a fish to grey, spots it with white fungus and frays its tail.
const PATTERN = /* glsl */`
float fhash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fhash(i), fhash(i + vec2(1.0, 0.0)), f.x), mix(fhash(i + vec2(0.0, 1.0)), fhash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 salmon(vec3 L, float tint, float spent, float fin) {
  float t = L.x + 0.5, y = L.y;
  float back = smoothstep(0.0, 0.06, y);
  float under = smoothstep(-0.01, -0.08, y);
  float head = smoothstep(0.8, 0.88, t);
  vec3 c;
#if KIND == 0
  vec3 dark = vec3(0.04, 0.045, 0.018), green = vec3(0.13, 0.14, 0.045), bar = vec3(0.36, 0.05, 0.1);
  float wob = fnoise(vec2(t * 6.0, y * 18.0)) * 1.6;
  float bars = smoothstep(0.35, 0.6, 0.5 + 0.5 * sin((t * 9.0 + wob) * 6.2832)) * smoothstep(0.14, 0.24, t) * smoothstep(0.84, 0.72, t);
  c = mix(green, bar, bars * (0.7 + 0.3 * tint));
  c = mix(c, dark, back);
  c = mix(c, vec3(0.16, 0.15, 0.12) * (0.55 + 0.45 * fnoise(vec2(t * 18.0, y * 30.0))), under);
  c = mix(c, dark * 0.8, head);
  // The pale hooked jaw.
  c = mix(c, vec3(0.32, 0.3, 0.26), smoothstep(0.95, 0.99, t) * under);
#elif KIND == 1
  vec3 dark = vec3(0.04, 0.045, 0.03), olive = vec3(0.1, 0.105, 0.06), bar = vec3(0.17, 0.07, 0.07);
  float bars = smoothstep(0.45, 0.7, 0.5 + 0.5 * sin((t * 9.0 + fnoise(vec2(t * 6.0, y * 18.0))) * 6.2832)) * smoothstep(0.2, 0.3, t) * smoothstep(0.8, 0.7, t);
  c = mix(olive, bar, bars * 0.45);
  // The dark band along the lateral line.
  c = mix(c, vec3(0.018, 0.018, 0.014), smoothstep(0.03, 0.0, abs(y - 0.005)) * smoothstep(0.15, 0.3, t) * 0.85);
  c = mix(c, dark, back);
  c = mix(c, vec3(0.2, 0.2, 0.17), under);
  c = mix(c, dark, head * 0.7);
#elif KIND == 2
  vec3 dark = vec3(0.03, 0.035, 0.028), flank = vec3(0.34, 0.15, 0.13), pale = vec3(0.48, 0.46, 0.42);
  c = mix(flank, dark, back);
  c = mix(c, pale, under);
  float spots = step(0.79, fnoise(vec2(t * 40.0, y * 40.0))) * max(back, smoothstep(0.25, 0.1, t));
  c = mix(c, vec3(0.006), spots * 0.9);
  c = mix(c, dark, head * 0.6);
#else
  vec3 dark = vec3(0.05, 0.06, 0.05), flank = vec3(0.24, 0.24, 0.22), pale = vec3(0.52, 0.52, 0.5);
  c = mix(flank, dark, back);
  c = mix(c, pale, under);
  float spots = step(0.8, fnoise(vec2(t * 40.0, y * 40.0))) * max(back, smoothstep(0.25, 0.1, t));
  c = mix(c, vec3(0.01), spots * 0.8);
#endif
  // Fins: dark, with faint rays; a chum's lower fins carry white tips.
  if (fin > 0.5) {
    c = vec3(0.025, 0.027, 0.02) * (0.8 + 0.4 * step(0.5, fract(atan(y, t - 0.3) * 30.0)));
#if KIND < 2
    c = mix(c, vec3(0.42, 0.42, 0.38), smoothstep(-0.11, -0.14, y) * (1.0 - spent));
#endif
  }
  // The tail is darker than the body.
  c *= mix(0.55, 1.0, smoothstep(0.02, 0.14, t));
  c *= mix(0.85, 1.12, tint);
  // Spent: faded, grey, white fungus patches.
  c = mix(c, vec3(0.17, 0.16, 0.14), spent * 0.7);
  c = mix(c, vec3(0.5, 0.5, 0.46), spent * smoothstep(0.6, 0.7, fnoise(vec2(t * 14.0, y * 22.0 + 3.0))));
  return c;
}
`;

function material(kind: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: DoubleSide });
  m.defines = { KIND: kind };
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPhase;\nattribute float aAmp;\nattribute float aTint;\nattribute float aSpent;\nattribute float aFin;\nvarying vec3 vLocal;\nvarying float vTint;\nvarying float vSpent;\nvarying float vFin;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLocal = position;
vTint = aTint;
vSpent = aSpent;
vFin = aFin;
// The body wave grows toward the tail.
float tb = position.x + 0.5;
float env = 0.1 + 0.9 * pow(1.0 - clamp(tb, 0.0, 1.0), 2.0);
transformed.z += aAmp * env * sin(6.2832 * 0.9 * (1.0 - tb) - aPhase);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLocal;\nvarying float vTint;\nvarying float vSpent;\nvarying float vFin;\n${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
// A spent fish's tail frays away.
if (vSpent > 0.0 && vLocal.x + 0.5 < 0.12 && fnoise(vLocal.xy * 60.0) < vSpent * 0.75) discard;
diffuseColor.rgb = salmon(vLocal, vTint, vSpent, vFin);`);
  };
  return m;
}

export interface Shoal {
  mesh: InstancedMesh;
  phase: InstancedBufferAttribute;
  amp: InstancedBufferAttribute;
  tint: InstancedBufferAttribute;
  spent: InstancedBufferAttribute;
}

export type ShoalId = 'chumM' | 'chumF' | 'pinkM' | 'pinkF';
export const SHOAL_IDS: readonly ShoalId[] = ['chumM', 'chumF', 'pinkM', 'pinkF'];

function shoal(kind: number, n: number, b: Build): Shoal {
  const geo = buildBody(b);
  const dyn = (): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage);
  const phase = dyn(), amp = dyn(), spent = dyn();
  const tint = new InstancedBufferAttribute(new Float32Array(n), 1);
  for (let i = 0; i < n; i++) tint.setX(i, Math.random());
  geo.setAttribute('aPhase', phase);
  geo.setAttribute('aAmp', amp);
  geo.setAttribute('aTint', tint);
  geo.setAttribute('aSpent', spent);
  const mesh = new InstancedMesh(geo, material(kind), n);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  // Fish move each frame; the school is always on screen somewhere.
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, phase, amp, tint, spent };
}

// Room in each shoal; the run uses part of it.
export const PER_SHOAL = 60;
export const shoals: Record<ShoalId, Shoal> = {
  chumM: shoal(0, PER_SHOAL, { hump: 0, kype: 1 }),
  chumF: shoal(1, PER_SHOAL, { hump: 0, kype: 0 }),
  pinkM: shoal(2, PER_SHOAL, { hump: 0.07, kype: 0.8 }),
  pinkF: shoal(3, PER_SHOAL, { hump: 0, kype: 0 }),
};

onLeave(() => {
  for (const s of Object.values(shoals)) { s.mesh.geometry.dispose(); (s.mesh.material as MeshStandardMaterial).dispose(); s.mesh.dispose(); }
});
