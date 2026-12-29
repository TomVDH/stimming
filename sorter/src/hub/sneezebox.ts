// The box that sneezes: its breath, its lid, the packing foam, and soft shadows under the row.
// sneeze.ts has the timing and the pose; this file draws them.
import {
  BufferAttribute, CapsuleGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, Vector2, Vector3, type BufferGeometry, type Scene,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mats } from '../hall/surfaces.ts';
import { paint } from '../scene/tex.ts';
import { INDUCT, LOOP, LOOPS, hash, life, loopAt, spot } from './flow.ts';
import { KINDS, routeOf, skew } from './goods.ts';
import { boxSkin, boxTag } from './labels.ts';
import { clock, showParcel } from './parcels.ts';
import { BITS, HOP, bitAt, hopAt, resetSneeze, seekSneeze, sizeAt, sneeze, stepSneeze, type Bit, type V } from './sneeze.ts';

// --- The box: six faces, and the top is two flaps ---
const face = (w: number, h: number, nx: number, ny: number, lid = 0) => {
  const g = new PlaneGeometry(w, h, nx, ny), a = new Float32Array(g.getAttribute('position').count).fill(lid);
  return g.setAttribute('aLid', new BufferAttribute(a, 1));
};
const walls = (at: number, turn: number) => [0, 1, 2, 3].map(i => face(2 * at, 1, 10, 8).rotateY(turn).translate(0, 0, at).rotateY(i * Math.PI / 2));
const flaps = (y: number, up: number) => [1, -1].map(s => {
  const g = face(1, 0.5, 10, 6, s).rotateX(-up * Math.PI / 2).translate(0, y, s * 0.25), at = g.getAttribute('position'), uv = g.getAttribute('uv');
  // The two flaps share the card grain of one lid.
  for (let i = 0; i < at.count; i++) uv.setXY(i, 0.5 + at.getX(i), 0.5 - at.getZ(i));
  return g;
});
const outside = mergeGeometries([...walls(0.5, 0), face(1, 1, 1, 1).rotateX(Math.PI / 2).translate(0, -0.5, 0), ...flaps(0.5, 1)]);
// The inside faces are plain card, a few millimetres in.
const inside = mergeGeometries([...walls(0.485, Math.PI), face(1, 1, 1, 1).rotateX(-Math.PI / 2).translate(0, 0.16, 0), ...flaps(0.49, -1)]);

const uniforms = {
  uHalfBox: { value: new Vector3(0.2, 0.2, 0.2) },
  // The bulge in metres, and the angle of the flaps.
  uPuff: { value: new Vector2() },
};
const SHAPE_GLSL = /* glsl */`
attribute float aLid;
uniform vec3 uHalfBox;
uniform vec2 uPuff;
// A flap turns up about its long edge.
vec2 flapTurn(vec2 zy) {
  float c = cos(uPuff.y), s = aLid * sin(uPuff.y);
  return vec2(zy.x * c + zy.y * s, zy.y * c - zy.x * s);
}
// Each face bellies out in its middle, like a cheek.
vec3 puffAt(vec3 p) {
  vec3 u = p / uHalfBox, w = max(vec3(0.0), 1.0 - u * u);
  p += uPuff.x * u * u * u * vec3(w.y * w.z, w.x * w.z, w.x * w.y);
  if (aLid != 0.0) {
    vec3 hinge = vec3(0.0, uHalfBox.y, aLid * uHalfBox.z);
    p -= hinge; p.zy = flapTurn(p.zy); p += hinge;
  }
  return p;
}
vec3 puffNormal(vec3 n, vec3 p) {
  vec3 u = p / uHalfBox, w = max(vec3(0.0), 1.0 - u * u), g = 2.0 * uPuff.x * u / uHalfBox, a = abs(n);
  float way = dot(n, p) < 0.0 ? -1.0 : 1.0;
  n += way * (a.x * vec3(0.0, g.y * w.z, g.z * w.y) + a.y * vec3(g.x * w.z, 0.0, g.z * w.x) + a.z * vec3(g.x * w.y, g.y * w.x, 0.0));
  n = normalize(n);
  if (aLid != 0.0) n.zy = flapTurn(n.zy);
  return n;
}
`;
function puffs(mat: MeshStandardMaterial, key: string, scale: string) {
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SHAPE_GLSL}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = puffNormal(objectNormal, 2.0 * position * uHalfBox);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${scale}transformed = puffAt(transformed);`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
const shell = new Mesh(outside, boxSkin(puffs(new MeshStandardMaterial({ map: mats.card.map }), 'hub-sneeze', ''), false));
const lining = new Mesh(inside, puffs(new MeshStandardMaterial({ color: 0x8f6a42, roughness: 0.92 }), 'hub-sneeze-in', 'transformed *= 2.0 * uHalfBox;\n'));
lining.material.userData.skin = 'own';

// --- The packing foam: short bent sticks ---
function foamShape(): BufferGeometry {
  const g = new CapsuleGeometry(0.0125, 0.032, 4, 10), at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + 14 * at.getY(i) ** 2 - 0.004);
  g.computeVertexNormals();
  return g;
}
const COUNT = BITS.fly + BITS.lie;
const foam = new InstancedMesh(foamShape(), new MeshStandardMaterial({ roughness: 0.78 }), COUNT);
foam.material.userData.skin = 'own';
const TINTS = [0xf1efe6, 0xf1efe6, 0xf1efe6, 0xcfe6d0, 0xf0ccd2];

// --- The soft shadows: the sneezer, then its row ---
const blot = paint(64, 64, g => {
  g.clearRect(0, 0, 64, 64);
  g.filter = 'blur(6px)'; g.fillStyle = '#000'; g.fillRect(16, 16, 32, 32);
});
const MATES = 1 + 2 * Math.ceil(HOP.reach);
const blots = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: blot, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false }), MATES);

export function buildSneeze(scene: Scene) {
  outside.setAttribute('aBox', new BufferAttribute(new Float32Array(outside.getAttribute('position').count * 2), 2));
  for (const m of [shell, lining]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = true; }
  for (const m of [foam, blots]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; }
  foam.receiveShadow = true;
  const c = new Color();
  for (let i = 0; i < COUNT; i++) foam.setColorAt(i, c.setHex(TINTS[Math.floor(hash(i, 9, 3) * TINTS.length)]));
  scene.add(shell, lining, foam, blots);
  hide();
}
const hide = () => { shell.visible = lining.visible = foam.visible = blots.visible = false; clock.uHop.value.z = -1; };

const here = spot(), size: V = [1, 1, 1], bit: Bit = { at: [0, 0, 0], spin: 0, go: 0, long: 1 }, hop = { y: 0, tip: 0 };
const base = new Matrix4(), m = new Matrix4(), q = new Quaternion(), lean = new Quaternion(), at = new Vector3(), from = new Vector3(), one = new Vector3(), axis = new Vector3(), UP = new Vector3(0, 1, 0), ACROSS = new Vector3(1, 0, 0);
let dressed: object | null = null;
function dress() {
  const s = sneeze.box!, tag = boxTag(routeOf(s.p), s.kind, s.seed), a = outside.getAttribute('aBox') as BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, tag[0], tag[1]);
  a.needsUpdate = true;
  uniforms.uHalfBox.value.set(...sneeze.half);
  dressed = s;
}
function drawBox() {
  const { box, body: b, half, home } = sneeze, turn = skew(box!.seed);
  sizeAt(b.swell, size);
  // It leans on one edge, so no part goes into the belt.
  at.set(here.x, here.y + b.lift + half[2] * size[2] * Math.abs(Math.sin(b.lean)), here.z + b.back);
  q.setFromAxisAngle(UP, here.yaw + turn).multiply(lean.setFromAxisAngle(ACROSS, -b.lean));
  base.compose(at, q, one.set(...size));
  shell.visible = !home;
  lining.visible = !home && b.lid > 0;
  shell.matrix.copy(base).multiply(m.makeTranslation(0, half[1], 0));
  lining.matrix.copy(shell.matrix);
  uniforms.uPuff.value.set((b.swell > 0 ? 0.05 : 0.02) * b.swell * Math.max(0, 1 - b.lid), b.lid);
}
function drawFoam() {
  foam.visible = sneeze.t > 0;
  if (!foam.visible) return;
  for (let i = 0; i < COUNT; i++) {
    bitAt(i, sneeze.t, sneeze.half, bit);
    at.set(...bit.at);
    // A bit in the box goes with it; a bit in the air goes its own way.
    const free = Math.min(1, bit.go * 6);
    from.copy(at).applyMatrix4(base);
    at.set(at.x + here.x, at.y + here.y, at.z + here.z).lerp(from, 1 - free);
    axis.set(hash(i, 21, 3) - 0.5, hash(i, 22, 3) - 0.5, hash(i, 23, 3) - 0.5).normalize();
    // The bits that stay in go away when the lid is shut.
    const shown = i < BITS.fly || !sneeze.home;
    foam.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(axis, 6 * hash(i, 24, 3) + bit.spin), one.setScalar(shown ? 0.85 + 0.4 * hash(i, 25, 3) : 0)));
  }
  foam.instanceMatrix.needsUpdate = true;
}
function lay(i: number, x: number, z: number, yaw: number, kind: number, y: number) {
  const k = KINDS[kind], wide = y > 0 ? 1 + 1.1 * y : 0;
  blots.setMatrixAt(i, m.compose(at.set(x, LOOP.y + 0.02, z), q.setFromAxisAngle(UP, yaw), one.set(k.w * wide, 1, k.d * wide)));
}
function drawShadows(belt: number) {
  const { t, box, row, body: b, d, speed } = sneeze;
  blots.visible = t > 0 && t < 4;
  if (!blots.visible) return;
  lay(0, here.x, here.z + b.back, here.yaw + skew(box!.seed), box!.kind, b.lift);
  for (let i = 1; i < MATES; i++) {
    const o = row[i - 1];
    if (!o) { lay(i, 0, 0, 0, 0, 0); continue; }
    const since = life(o.p, belt);
    hopAt(o.k, t, speed, since, o.p.ride - since, hop);
    loopAt(o.p.l, INDUCT.d[o.p.line] + since, spotted);
    lay(i, spotted.x, spotted.z, spotted.yaw + skew(o.seed), o.kind, hop.y);
  }
  blots.instanceMatrix.needsUpdate = true;
}
const spotted = spot();
/** Moves the sneeze on by dt seconds. */
export function runSneeze(dt: number, belt: number, speed: number) {
  stepSneeze(dt, belt, speed, showParcel);
  if (sneeze.phase !== 'off') { if (dressed) { hide(); dressed = null; } return; }
  if (dressed !== sneeze.box) dress();
  const l = sneeze.box!.p.l;
  loopAt(l, sneeze.d, here);
  clock.uHop.value.set(LOOPS[l], sneeze.d, sneeze.t, sneeze.speed);
  clock.uHopLook.value.set(HOP.high, HOP.wave);
  drawBox();
  drawFoam();
  drawShadows(belt);
}
/** Shows one second of the sneeze. */
export function seekAchoo(t: number, belt: number, speed: number) {
  seekSneeze(t, belt, speed, showParcel);
  runSneeze(0, belt, speed);
}
export function clearSneeze() {
  resetSneeze(showParcel);
  hide();
  dressed = null;
}
