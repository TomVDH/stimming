// The lab's terrace in local metres. The bay lies along -Z.
import {
  Color, CurvePath, CylinderGeometry, Group, InstancedMesh, LineCurve3, Matrix4, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, PointLight, QuadraticBezierCurve3,
  Quaternion, SphereGeometry, TubeGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { NOISE_HASH, NOISE_VALUE } from '../../shared/noise.js';
import { U } from './setup.ts';
import { deck as clouds } from './sky.ts';
import { DECK_Y, QUAY_LOOK } from './view.ts';

const PIPE = { x: 2.72, z: -5.25, r: 0.115 };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

const FRONT = -7.5, LEFT = -6.2, BLOCK = { x: 4.95, z: -5.5, w: 3.4, d: 2.6 };
const f = (x: number) => x.toFixed(4);

// vT is the terrace's own metres; vTN is the part's own normal.
const VS_HEAD = /* glsl */`
varying vec3 vT, vTW;
varying float vTUp;
`;
const VS_BODY = /* glsl */`
#include <begin_vertex>
vec4 tW = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  tW = instanceMatrix * tW;
#endif
tW = modelMatrix * tW;
vTW = tW.xyz + vec3(0.0, ${f(DECK_Y)}, 0.0);
vT = vec3(${f(Math.cos(QUAY_LOOK))} * tW.x + ${f(Math.sin(QUAY_LOOK))} * tW.z, tW.y, ${f(-Math.sin(QUAY_LOOK))} * tW.x + ${f(Math.cos(QUAY_LOOK))} * tW.z);
vTUp = abs(normal.y);
`;
const FS_HEAD = /* glsl */`
varying vec3 vT, vTW;
varying float vTUp;
uniform vec3 uKeyD;
uniform float uLampK;
${SHADE_GLSL}
${NOISE_HASH}
${NOISE_VALUE}
float tNear(float d, float reach) { return exp(-max(d, 0.0) / reach); }
float tRect(vec2 c, vec2 size) { return length(max(abs(vT.xz - c) - size * 0.5, 0.0)); }
`;
// Contact shade: the fill light fades where a wall meets the deck.
const FOOT = /* glsl */`
  (1.0 - 0.42 * tNear(vT.z - ${f(FRONT + 0.17)}, 0.3)) * (1.0 - 0.42 * tNear(vT.x - ${f(LEFT + 0.17)}, 0.3))
  * (1.0 - 0.45 * tNear(tRect(vec2(-5.05, ${f(FRONT + 0.1)}), vec2(2.5, 0.5)), 0.4))
  * (1.0 - 0.5 * tNear(tRect(vec2(${f(BLOCK.x)}, ${f(BLOCK.z)}), vec2(${f(BLOCK.w)}, ${f(BLOCK.d)})), 0.5))
  * (1.0 - 0.5 * tNear(length(vT.xz - vec2(${f(PIPE.x)}, ${f(PIPE.z)})) - ${f(PIPE.r)}, 0.12))`;
// Painted concrete: a faint cloud of dirt, and rain streaks under each edge.
const PAINT = /* glsl */`
  float dirt = nsFbm3(vT * 0.9), streak = nsValue3(vec3(vT.x * 9.0, vT.y * 0.7, vT.z * 9.0));
  diffuseColor.rgb *= 0.93 + dirt * 0.08 - streak * (1.0 - smoothstep(0.3, 0.7, vTUp)) * 0.07;`;
// Pavers 1.2 m square; each one has its own tone.
// A joint thinner than a pixel dims instead of breaking up.
const PAVERS = /* glsl */`
  vec2 cell = vT.xz / 1.2, jf = abs(fract(cell) - 0.5), jw = fwidth(cell);
  vec2 jl = smoothstep(0.4955 - jw, 0.4955 + jw, jf) * clamp(0.02 / jw, 0.0, 1.0);
  float dirt = nsFbm3(vT * 0.9);
  diffuseColor.rgb *= (0.9 + 0.1 * nsHash12(floor(cell) + 400.0)) * (0.9 + dirt * 0.12) * mix(1.0, 0.35, max(jl.x, jl.y));`;

// Adds the surface, its contact shade and the cloud's shadow to a standard material.
function dress<T extends MeshStandardMaterial>(m: T, surface = '', ao = '1.0') {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uKeyD: U.uKeyD, uLampK: U.uLampK }, clouds.shadeU);
    s.vertexShader = VS_HEAD + s.vertexShader.replace('#include <begin_vertex>', VS_BODY);
    s.fragmentShader = FS_HEAD + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n{${surface}\n}`)
      // The cloud's shadow takes the sun; at night the lamp is the direct light.
      .replace('#include <lights_fragment_maps>', `float tCloud = mix(cdShade(vTW, uKeyD), 1.0, uLampK);
reflectedLight.directDiffuse *= tCloud;
reflectedLight.directSpecular *= tCloud;
#include <lights_fragment_maps>`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
float tAo = ${ao};
reflectedLight.indirectDiffuse *= tAo;
reflectedLight.indirectSpecular *= tAo;`);
  };
  m.customProgramCacheKey = () => surface + ao;
  return m;
}

export function makeTerrace() {
  const group = new Group();
  const kept: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(o: T) => { kept.push(o); return o; };
  const paint = keep(dress(new MeshStandardMaterial({ color: new Color(0.8, 0.79, 0.77), roughness: 0.8 }), PAINT, '1.0 - 0.4 * tNear(vT.y, 0.3)'));
  const deck = keep(dress(new MeshStandardMaterial({ color: new Color(0.7, 0.69, 0.67), roughness: 0.75 }), PAVERS, FOOT));
  const steel = keep(dress(new MeshStandardMaterial({ color: new Color(0.62, 0.62, 0.61), metalness: 1, roughness: 0.3 })));
  const red = keep(dress(new MeshPhysicalMaterial({
    color: new Color(0.56, 0.018, 0.012), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.22,
  })));
  const opal = keep(dress(new MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.25, emissive: new Color(1, 0.72, 0.42) })));

  const add = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => {
    const o = new Mesh(keep(g), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const box = (m: Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.012) => add(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y + h / 2, z);
  const tube = (m: Material, pts: Vector3[], r: number, seg = 2, round = 16) => {
    const path = new CurvePath<Vector3>();
    for (let i = 1; i < pts.length; i++) path.add(new LineCurve3(pts[i - 1], pts[i]));
    return add(new TubeGeometry(path, seg * (pts.length - 1), r, round, false), m);
  };

  // The deck and its low parapet; the coping stands 4 cm proud.
  box(deck, 1.4, -0.4, -1, 15.6, 0.4, 14);
  box(paint, 1.4, -1.6, FRONT, 15.6, 2.02, 0.34);
  box(paint, 1.4, 0.42, FRONT, 15.68, 0.07, 0.42);
  box(paint, LEFT, -1.6, -1, 0.34, 2.02, 13.2);
  box(paint, LEFT, 0.42, -1, 0.42, 0.07, 13.4);
  // The left corner stands higher: one clean edge against the bay.
  box(paint, -5.05, 0, FRONT + 0.1, 2.5, 1.32, 0.5, 0.016);
  box(paint, -5.05, 1.32, FRONT + 0.1, 2.58, 0.06, 0.58, 0.016);
  // The plain block on the right, with its own coping.
  box(paint, BLOCK.x, 0, BLOCK.z, BLOCK.w, 2.62, BLOCK.d, 0.016);
  box(paint, BLOCK.x, 2.62, BLOCK.z, BLOCK.w + 0.1, 0.07, BLOCK.d + 0.1, 0.016);

  // The plates sit on the parapet.
  const z0 = FRONT + 0.02, x0 = -3.6, x1 = 4.55, top = 1.08;
  tube(steel, [V(x0, top, z0), V(x1, top, z0)], 0.026);
  for (const y of [0.68, 0.88]) tube(steel, [V(x0, y, z0), V(x1, y, z0)], 0.009, 2, 10);
  const posts = 7;
  const many = (g: BufferGeometry, m: Material, at: (Matrix4 | [number, number, number])[]) => {
    const o = new InstancedMesh(keep(g), m, at.length);
    at.forEach((q, i) => o.setMatrixAt(i, q instanceof Matrix4 ? q : new Matrix4().makeTranslation(...q)));
    o.castShadow = o.receiveShadow = true;
    group.add(o);
    keep(o);
    return o;
  };
  const xs = Array.from({ length: posts }, (_, i) => x0 + 0.08 + (x1 - x0 - 0.16) * i / (posts - 1));
  many(new CylinderGeometry(0.021, 0.021, top - 0.49, 16), steel, xs.map(x => [x, (top + 0.49) / 2, z0]));
  many(new CylinderGeometry(0.06, 0.06, 0.012, 28), steel, xs.map(x => [x, 0.496, z0]));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const screws = xs.flatMap(x => corners.map(([a, b]) => new Matrix4().makeTranslation(x + a * 0.03, 0.507, z0 + b * 0.03)));
  many(new CylinderGeometry(0.008, 0.008, 0.01, 6), steel, screws);

  // The lamp: a plate, a slim post, a collar and an opal globe.
  const LAMP = V(-2.55, 2.42, -6.55);
  add(new CylinderGeometry(0.11, 0.11, 0.016, 36), steel, LAMP.x, 0.008, LAMP.z);
  add(new CylinderGeometry(0.03, 0.036, 2.2, 20), steel, LAMP.x, 1.11, LAMP.z);
  add(new CylinderGeometry(0.06, 0.045, 0.07, 28), steel, LAMP.x, 2.235, LAMP.z);
  add(new SphereGeometry(0.17, 48, 32), opal, LAMP.x, LAMP.y, LAMP.z);

  // The red pipe leaves the deck, climbs and turns over the block.
  const { x: px, z: pz, r } = PIPE, bend = 0.34, py = 2.2;
  const path = new CurvePath<Vector3>();
  path.add(new LineCurve3(V(px, 0, pz), V(px, py - bend, pz)));
  path.add(new QuadraticBezierCurve3(V(px, py - bend, pz), V(px, py, pz), V(px + bend, py, pz)));
  path.add(new LineCurve3(V(px + bend, py, pz), V(px + 1.2, py, pz)));
  add(new TubeGeometry(path, 64, r, 40, false), red);
  const PX = new Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), one = V(1, 1, 1), still = new Quaternion();
  // Flanges in pairs, a gasket's gap between them, with eight bolts each.
  const ring = new CylinderGeometry(r * 1.62, r * 1.62, 0.028, 48), disc: Matrix4[] = [], bolts: Matrix4[] = [];
  const flange = (c: Vector3, flat: boolean) => {
    for (const s of [-1, 1]) disc.push(new Matrix4().compose(flat ? V(c.x + s * 0.018, c.y, c.z) : V(c.x, c.y + s * 0.018, c.z), flat ? PX : still, one));
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, u = Math.cos(a) * r * 1.36, v = Math.sin(a) * r * 1.36;
      bolts.push(new Matrix4().compose(flat ? V(c.x, c.y + u, c.z + v) : V(c.x + u, c.y, c.z + v), flat ? PX : still, one));
    }
  };
  flange(V(px, 0.62, pz), false);
  flange(V(px, py - bend - 0.1, pz), false);
  flange(V(px + bend + 0.1, py, pz), true);
  many(ring, red, disc);
  many(new CylinderGeometry(0.013, 0.013, 0.1, 6), steel, bolts);
  add(new CylinderGeometry(r * 1.75, r * 1.75, 0.02, 48), red, px, 0.01, pz);

  const lamp = new PointLight(new Color(1, 0.62, 0.3), 0);
  lamp.position.copy(LAMP);
  group.add(lamp);
  return {
    group,
    setLamp(level: number) {
      lamp.intensity = 9 * level;
      opal.emissiveIntensity = 7 * level;
    },
    dispose() { kept.splice(0).forEach(o => o.dispose()); },
  };
}
