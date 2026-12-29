// The box that gets legs, its boots and soft shadows, and the boxes that walked before it.
// walk.ts has the timing and the pose; this file draws them.
import {
  BufferAttribute, Color, CylinderGeometry, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SphereGeometry, Vector3, type BufferGeometry, type Scene,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mats } from '../hall/surfaces.ts';
import { paint } from '../scene/tex.ts';
import { showStock } from './cages.ts';
import { smooth } from './fall.ts';
import { LOOP } from './flow.ts';
import { KINDS, routeOf } from './goods.ts';
import { boxSkin, boxTag, cartonShape } from './labels.ts';
import { showParcel } from './parcels.ts';
import { ANKLE, GOALS, ROOM, resetWalk, seekWalk, stepWalk, walk, type Hands, type Kept, type Stance } from './walk.ts';

const hands: Hands = { parcel: showParcel, stock: showStock };
const RED = 0x9c2a1e, SOLE = 0x9a8f78;
const ink = new Color();
function tinted(g: BufferGeometry, hex: number) {
  const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  ink.setHex(hex);
  for (let i = 0; i < n; i++) ink.toArray(a, i * 3);
  return g.setAttribute('color', new BufferAttribute(a, 3));
}

// --- The boxes: the walker is copy zero ---
const boxGeo = cartonShape(), COUNT = 1 + ROOM * GOALS.length;
const boxTags = new InstancedBufferAttribute(new Float32Array(COUNT * 2), 2);
const boxes = new InstancedMesh(boxGeo, boxSkin(new MeshStandardMaterial({ map: mats.card.map }), false), COUNT);

// --- The legs: one soft tube each, bent at the knee, with the shaft of a boot ---
// Along the tube, y runs from zero at the hip to one at the ankle; the shaft has y from two to three.
const LEG = { thick: 0.052, shaft: 0.42 };
const LEG_GLSL = /* glsl */`
attribute vec3 aHip, aKnee, aAnkle, aSide;
attribute float aSize;
vec3 legAt, legOut;
void legPath() {
  float u = position.y, thick = length(position.xz);
  vec3 a = mix(aKnee, aHip, 0.34), b = mix(aKnee, aAnkle, 0.34), way;
  if (u > 1.5) { way = aKnee - aAnkle; legAt = aAnkle + normalize(way + 1e-6) * (u - 2.0) * ${LEG.shaft.toFixed(2)} * aSize; }
  else if (u < 0.35) { way = a - aHip; legAt = mix(aHip, a, u / 0.35); }
  else if (u > 0.65) { way = aAnkle - b; legAt = mix(b, aAnkle, (u - 0.65) / 0.35); }
  else {
    float k = (u - 0.35) / 0.3;
    way = mix(aKnee - a, b - aKnee, k);
    legAt = mix(mix(a, aKnee, k), mix(aKnee, b, k), k);
  }
  way = normalize(way + 1e-6);
  vec3 one = normalize(aSide - way * dot(aSide, way) + 1e-6), two = cross(one, way);
  legAt += (one * position.x + two * position.z) * aSize;
  legOut = one * normal.x + two * normal.z + way * normal.y;
}
`;
function legShape(): BufferGeometry {
  const tube = new CylinderGeometry(LEG.thick, LEG.thick, 1, 12, 40, true).translate(0, 0.5, 0);
  // A wide shaft, a folded rim, and the dark inside of the boot.
  const rings: [number, number][] = [[2, 0.088], [2.35, 0.086], [2.9, 0.104], [2.9, 0.112], [2.985, 0.113], [3, 0.106], [2.97, 0.06]];
  const shaft = new CylinderGeometry(1, 1, 1, 16, rings.length - 1, true), at = shaft.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [y, r] = rings[rings.length - 1 - Math.floor(i / 17)];
    at.setXYZ(i, at.getX(i) * r, y, at.getZ(i) * r);
  }
  return mergeGeometries([tinted(tube, 0xb98a58), tinted(shaft, RED)]);
}
const legGeo = legShape(), three = () => new InstancedBufferAttribute(new Float32Array(6), 3);
const joints = { aHip: three(), aKnee: three(), aAnkle: three(), aSide: three() }, sizes = new InstancedBufferAttribute(new Float32Array(2), 1);
const skin = () => {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  m.userData.skin = 'rubber';
  return m;
};
const legSkin = skin();
legSkin.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${LEG_GLSL}`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nlegPath();\nobjectNormal = legOut;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = legAt;');
};
legSkin.customProgramCacheKey = () => 'hub-legs';
const legs = new InstancedMesh(legGeo, legSkin, 2);

// --- The boots: a round toe at minus x, a flat sole, the ankle at zero ---
function bootShape(): BufferGeometry {
  const upper = new SphereGeometry(1, 28, 20), at = upper.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), heel = smooth((x + 0.35) / 0.9);
    // The upper is high at the heel, low and wide at the toe.
    at.setXYZ(i, -0.12 + 0.29 * x, -0.1 + (y > 0 ? y * (0.1 + 0.1 * heel) : Math.max(-0.075, 0.2 * y)), z * (0.128 - 0.022 * heel));
  }
  upper.computeVertexNormals();
  const sole = new CylinderGeometry(1, 0.97, 0.034, 28).scale(0.292, 1, 0.128).translate(-0.12, 0.017 - ANKLE, 0);
  return mergeGeometries([tinted(upper, RED), tinted(sole, SOLE)]);
}
const boots = new InstancedMesh(bootShape(), skin(), 2);
boots.material.roughness = 0.34;

// --- The soft shadows: two feet, then the box ---
const blot = paint(64, 64, g => {
  g.clearRect(0, 0, 64, 64);
  g.filter = 'blur(7px)'; g.fillStyle = '#000'; g.beginPath(); g.ellipse(32, 32, 17, 17, 0, 0, 7); g.fill();
});
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const blots = [0, 1, 2].map(() => new Mesh(flat, new MeshBasicMaterial({ map: blot, color: 0x000000, transparent: true, depthWrite: false })));

export function buildWalk(scene: Scene) {
  boxGeo.setAttribute('aBox', boxTags.setUsage(DynamicDrawUsage));
  for (const [name, a] of Object.entries(joints)) legGeo.setAttribute(name, a.setUsage(DynamicDrawUsage));
  legGeo.setAttribute('aSize', sizes.setUsage(DynamicDrawUsage));
  for (const m of [boxes, legs, boots]) {
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false; m.receiveShadow = true;
    scene.add(m);
  }
  for (let i = 0; i < 2; i++) legs.setMatrixAt(i, new Matrix4());
  scene.add(...blots);
  showKept();
  hide();
}

const m = new Matrix4(), q = new Quaternion(), e = new Euler(), at = new Vector3(), scale = new Vector3();
function setBox(i: number, k: Pick<Kept, 'box' | 'tag'> | null) {
  if (!k) { boxes.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
  const b: Stance = k.box;
  // The turn is about y, then x, then z.
  q.setFromEuler(e.set(b.lean, b.yaw, b.tilt, 'ZXY'));
  at.set(0, KINDS[k.tag.kind].h / 2, 0).applyQuaternion(q);
  boxes.setMatrixAt(i, m.compose(at.set(at.x + b.x, at.y + b.y, at.z + b.z), q, scale.set(1, 1, 1)));
  const [code, more] = boxTag(routeOf(k.tag.p), k.tag.kind, k.tag.seed);
  boxTags.setXY(i, code, more);
}
let kept = -1;
function showKept() {
  if (kept === walk.kept.length && walk.kept.length) return;
  kept = walk.kept.length;
  for (let i = 1; i < COUNT; i++) setBox(i, walk.kept[i - 1] ?? null);
  boxes.instanceMatrix.needsUpdate = boxTags.needsUpdate = true;
}
function hide() {
  setBox(0, null);
  boxes.instanceMatrix.needsUpdate = true;
  legs.visible = boots.visible = false;
  for (const b of blots) b.visible = false;
}
const lay = (i: number, x: number, y: number, z: number, long: number, wide: number, yaw: number, dark: number) => {
  const b = blots[i];
  b.visible = dark > 0.01;
  b.position.set(x, y + 0.02, z); b.scale.set(long, 1, wide); b.rotation.y = yaw;
  (b.material as MeshBasicMaterial).opacity = dark;
};
function pose() {
  const { box, legs: two } = walk.body, c = Math.cos(box.yaw), s = Math.sin(box.yaw), p = walk.plan!;
  setBox(0, { box, tag: walk.rider! });
  boxes.instanceMatrix.needsUpdate = boxTags.needsUpdate = true;
  legs.visible = boots.visible = two[0].size > 0;
  two.forEach((l, i) => {
    joints.aHip.setXYZ(i, ...l.hip); joints.aKnee.setXYZ(i, ...l.knee); joints.aAnkle.setXYZ(i, ...l.ankle);
    joints.aSide.setXYZ(i, -s, 0, -c);
    sizes.setX(i, l.size);
    q.setFromEuler(e.set(0, l.yaw, l.toe, 'YXZ'));
    boots.setMatrixAt(i, m.compose(at.set(...l.ankle), q, scale.setScalar(Math.max(1e-4, l.size))));
    // Only the floor, or a carrier under a standing foot, takes a shadow.
    const up = Math.max(0, l.ankle[1] - l.ground - ANKLE * l.size), near = Math.max(1 - l.ground / 0.3, 1 - (LOOP.y - l.ground) / 0.3 - up / 0.1), wide = 1 + 1.4 * up;
    lay(i, l.ankle[0] - 0.12 * Math.cos(l.yaw), l.ground, l.ankle[2] + 0.12 * Math.sin(l.yaw), 1.05 * wide, 0.56 * wide, l.yaw, 0.85 * smooth(near) * (1 - smooth(up / 0.8)) * l.size);
  });
  for (const a of [...Object.values(joints), sizes, boots.instanceMatrix]) a.needsUpdate = true;
  lay(2, box.x, 0, box.z, 2.6, 2.6, 0, 0.34 * smooth((walk.t - 1) / 1.4) * (1 - smooth((walk.t - p.go - 1) / 1.5)));
}
/** Moves the box with legs on by dt seconds. */
export function runWalk(dt: number, belt: number, speed: number) {
  const before = walk.phase;
  stepWalk(dt, belt, speed, hands);
  if (kept !== walk.kept.length) showKept();
  if (walk.phase === 'off') pose(); else if (before === 'off') hide();
}
/** Shows one second of the walk. */
export function seekLegs(t: number, belt: number, speed: number) {
  seekWalk(t, belt, speed, hands);
  runWalk(0, belt, speed);
}
export function clearWalk() {
  resetWalk(hands);
  showKept();
  hide();
}
