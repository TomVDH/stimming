// Draws the house-size box, its lift, its pit and the bridge that opens.
// house.ts has the timing; this file draws it.
import { BufferAttribute, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, type BufferGeometry, type Material, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX } from '../hall/parts.ts';
import { mats } from '../hall/surfaces.ts';
import { paint } from '../scene/tex.ts';
import { smooth } from './fall.ts';
import { giantRoute } from './goods.ts';
import { CABLE, DECK_Y, HEAD, HOUSE, PIT, boxAt, climbAt, FREE, GO, house, leafAt, resetHouse, seekHouse, stepHouse } from './house.ts';
import { cream, rubber } from './induct.ts';
import { boxSkin, boxTag, cartonShape } from './labels.ts';
import { DRAW } from './mega.ts';

type Part = [number, number, number, number, number, number];
// One shape from many boxes: each has its size, then its middle.
const solid = (parts: Part[], more: BufferGeometry[] = []) => mergeGeometries([
  ...parts.map(([w, h, d, x, y, z]) => BOX.clone().scale(w, h, d).translate(x, y, z)), ...more.map(g => { g.deleteAttribute('uv1'); return g; }),
]);
// The light dies in the pit and in the housing.
function deepen<M extends MeshStandardMaterial>(mat: M): M {
  const own = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile'), base = mat.onBeforeCompile, key = own ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (shader, r) => {
    base.call(mat, shader, r);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vDeep;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDeep = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDeep;')
      .replace('#include <opaque_fragment>', `float deep = smoothstep(-34.0, 1.0, vDeep);\noutgoingLight *= deep * deep * (1.0 - 0.94 * smoothstep(${HEAD.low.toFixed(1)}, ${(HEAD.low + 13).toFixed(1)}, vDeep));\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `${key}-deep`;
  return mat;
}
const like = (m: MeshStandardMaterial) => deepen(m.clone() as MeshStandardMaterial);
const steel = like(mats.steel), frame = like(mats.frame), yellow = like(mats.paintLine), hazard = like(mats.hazard);
const hide = deepen(new MeshStandardMaterial({ color: 0x5f6368, roughness: 0.92 }));
const black = new MeshBasicMaterial({ color: 0x020203 });
const beacon = new MeshBasicMaterial({ color: 0xffa31a });

// The shade of the box on the floor round the pit.
const SHADE = 58;
const blot = paint(128, 128, g => {
  g.clearRect(0, 0, 128, 128);
  g.filter = 'blur(13px)';
  g.fillStyle = '#000'; g.fillRect(38, 35, 52, 58);
});
const shade = new MeshBasicMaterial({ map: blot, color: 0x000000, transparent: true, depthWrite: false });

const shape = cartonShape(), box = new Mesh(shape, deepen(boxSkin(new MeshStandardMaterial({ map: mats.card.map }), false)));
const climbers = new Group(), leaves = [new Group(), new Group()];

export function buildHouse(scene: Scene) {
  shape.setAttribute('aBox', new BufferAttribute(new Float32Array(shape.getAttribute('position').count * 2), 2));
  box.scale.setScalar(HOUSE.scale);
  // The end with the label faces the hall.
  box.rotation.y = -Math.PI / 2;
  box.visible = false;
  scene.add(box, climbers);
  buildLift(scene);
  buildPit(scene);
  buildLeaves(scene);
  pose(0);
}
const put = (into: Scene | Group, geo: BufferGeometry, mat: Material) => { const m = new Mesh(geo, mat); into.add(m); return m; };

// Four cables hang in the pit; a climber holds each corner.
function buildLift(scene: Scene) {
  const { x, z } = HOUSE, corners = [-1, 1].flatMap(a => [-1, 1].map(b => [a, b]));
  const long = HEAD.high + PIT.deep;
  put(scene, solid([], corners.map(([a, b]) => new CylinderGeometry(0.13, 0.13, long, 8, 12).translate(x + a * CABLE.x, HEAD.high - long / 2, z + b * CABLE.z))), steel);
  const bodies: Part[] = [], ledges: Part[] = [], wheels: BufferGeometry[] = [], lamps: Part[] = [];
  for (const [a, b] of corners) {
    const cx = a * CABLE.x, cz = b * CABLE.z;
    // The ledge reaches under the corner of the box.
    bodies.push([1.3, 3.6, 0.5, cx + a * 0.1, 1.5, cz + b * 0.55], [0.5, 3.6, 1.3, cx + a * 0.55, 1.5, cz + b * 0.1]);
    ledges.push([3.2, 0.45, 3.2, cx - a * 0.9, -0.24, cz - b * 0.9], [3.2, 0.9, 0.3, cx - a * 0.9, 0.2, cz + b * 0.35], [0.3, 0.9, 3.2, cx + a * 0.35, 0.2, cz - b * 0.9]);
    for (const y of [0.6, 2.4]) wheels.push(new CylinderGeometry(0.42, 0.42, 0.5, 16).rotateX(Math.PI / 2).translate(cx + a * 0.55, y, cz + b * 0.35));
    lamps.push([0.42, 0.42, 0.42, cx + a * 0.5, 3.52, cz + b * 0.5]);
  }
  climbers.position.set(x, 0, z);
  put(climbers, solid(bodies), yellow);
  put(climbers, solid(ledges, wheels), frame);
  put(climbers, solid(lamps), beacon);
  // The housing under the roof: a painted hood with a dark mouth.
  const { low, high } = HEAD, y = (low + high) / 2, tall = high - low, wall = 0.4;
  const ring = (h: number, at: number, out: number): Part[] => [-1, 1].flatMap((e): Part[] => [
    [2 * (HEAD.x + out), h, wall, x, at, z + e * (HEAD.z + out - wall / 2)], [wall, h, 2 * (HEAD.z + out), x + e * (HEAD.x + out - wall / 2), at, z],
  ]);
  put(scene, solid(ring(tall, y, 0)), cream);
  put(scene, solid(ring(0.9, low + 0.4, 0.12)), mats.paintLine);
  put(scene, solid([[2 * HEAD.x - wall, 0.2, 2 * HEAD.z - wall, x, high - 0.2, z]]), black);
}

// The pit in the floor, with a striped kerb and a rail.
function buildPit(scene: Scene) {
  const { x, z } = HOUSE, { x: hx, z: hz, deep } = PIT, y = -deep / 2;
  put(scene, solid([-1, 1].flatMap((e): Part[] => [[2 * hx + 1, deep, 0.5, x, y - 0.02, z + e * (hz + 0.25)], [0.5, deep, 2 * hz + 1, x + e * (hx + 0.25), y - 0.02, z]])), hide);
  put(scene, solid([[2 * hx, 0.2, 2 * hz, x, -deep, z]]), black);
  // The shade has a hole, so it never lies over the pit.
  const plan = new Shape(), hole = new Path(), s = SHADE / 2;
  plan.moveTo(-s, -s); plan.lineTo(s, -s); plan.lineTo(s, s); plan.lineTo(-s, s);
  hole.moveTo(-hx, -hz); hole.lineTo(-hx, hz); hole.lineTo(hx, hz); hole.lineTo(hx, -hz);
  plan.holes.push(hole);
  const flat = new ShapeGeometry(plan), uv = flat.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / SHADE + 0.5, uv.getY(i) / SHADE + 0.5);
  put(scene, flat.rotateX(-Math.PI / 2).translate(x, 0.02, z), shade);
  const kerb: Part[] = [], rails: Part[] = [];
  const side = (long: number, at: (u: number) => [number, number], turned: boolean) => {
    const count = Math.round(long / 1.6), step = long / count;
    for (let i = 0; i < count; i++) { const [a, b] = at((i + 0.5) * step - long / 2); kerb.push([turned ? 0.7 : step, 0.3, turned ? step : 0.7, a, 0.15, b]); }
    for (let i = 0; i <= count; i += 2) { const [a, b] = at(i * step - long / 2); rails.push([0.1, 1.3, 0.1, a, 0.7, b]); }
    for (const h of [0.8, 1.35]) rails.push([turned ? 0.09 : long, 0.09, turned ? long : 0.09, at(0)[0], h, at(0)[1]]);
  };
  for (const e of [-1, 1]) {
    side(2 * hx + 1.4, u => [x + u, z + e * (hz + 0.35)], false);
    side(2 * hz + 1.4, u => [x + e * (hx + 0.35), z + u], true);
  }
  put(scene, solid(kerb), hazard);
  put(scene, solid(rails), yellow);
}

// The two leaves of the bridge turn up about their hinges.
function buildLeaves(scene: Scene) {
  const long = DRAW.half - 0.06, mid = -long / 2;
  const beds: Part[] = [], bodies: Part[] = [], guards: Part[] = [], beams: Part[] = [], rails: Part[] = [];
  for (const e of [-2.8, 2.8]) {
    beds.push([long, 0.08, 5.44, mid, -0.05, e]);
    bodies.push([long, 0.7, 6, mid, -0.45, e]);
    for (const o of [-3.05, 3.05]) guards.push([long - 0.6, 0.56, 0.16, mid - 0.3, 0.16, e + o]);
  }
  for (let x = -0.4; x > -long; x -= 2.5) beams.push([0.35, 0.6, 12.2, x, -0.85, 0]);
  // Each girder is deep at the hinge and thin at the tip.
  const plate = new Shape();
  plate.moveTo(0, 0); plate.lineTo(-long, 0); plate.lineTo(-long, -0.8); plate.lineTo(0, -1.5);
  const girders = [-1, 1].map(e => new ExtrudeGeometry(plate, { depth: 0.35, bevelEnabled: false }).translate(0, -0.02, e * 6 - 0.175).toNonIndexed());
  for (const e of [-6, 6]) {
    for (const h of [0.5, 1]) rails.push([long - 1.6, 0.1, 0.1, mid - 0.8, h, e]);
    for (let x = -1.7; x > -long; x -= 2.25) rails.push([0.1, 1, 0.1, x, 0.5, e]);
  }
  const tip: Part[] = [];
  for (let i = 0; i < 8; i++) tip.push([0.1, 0.8, 12.35 / 8, -long + 0.04, -0.42, (i - 3.5) * 12.35 / 8]);
  const lamps: Part[] = [[0.4, 0.4, 0.4, -long + 0.4, 1.3, 6], [0.4, 0.4, 0.4, -long + 0.4, 1.3, -6]];
  const flat = mergeGeometries([solid(beams).toNonIndexed(), ...girders]);
  leaves.forEach((leaf, i) => {
    const side = i ? 1 : -1;
    leaf.position.set(side * DRAW.half, DECK_Y, DRAW.z);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = i ? 0 : Math.PI;
    put(leaf, solid(beds), rubberLeaf); put(leaf, solid(bodies), creamLeaf); put(leaf, solid(guards), steel);
    put(leaf, flat, frame); put(leaf, solid(rails), yellow); put(leaf, solid(tip), hazard); put(leaf, solid(lamps), beacon);
    scene.add(leaf);
    // The hinge: a drum between two bearings on the fixed span.
    const x = side * DRAW.half;
    put(scene, new CylinderGeometry(0.55, 0.55, 12.6, 20).rotateX(Math.PI / 2).translate(x + side * 0.5, DECK_Y - 1.4, DRAW.z), steel);
    put(scene, solid([-1, 1].map((e): Part => [1.8, 2.2, 0.6, x + side * 0.7, DECK_Y - 1.3, DRAW.z + e * 6.35])), yellow);
  });
}
const rubberLeaf = like(rubber), creamLeaf = like(cream);

// Each trip has its own zone and print.
const LOOKS: [number, number][] = [[1, 0.31], [5, 0.95], [3, 0.72], [6, 0.12], [0, 0.93], [7, 0.84]];
let dressed = -1;
function dress() {
  if (dressed === house.trip) return;
  dressed = house.trip;
  const [zone, seed] = LOOKS[house.trip % LOOKS.length], tag = boxTag(giantRoute(zone, 800 + 11 * (house.trip % 9) + 1), HOUSE.kind, seed), a = shape.getAttribute('aBox') as BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, tag[0], tag[1]);
  a.needsUpdate = true;
}
function pose(clock: number) {
  const { t, phase } = house, on = phase === 'on';
  box.visible = on && t < FREE;
  box.position.set(HOUSE.x, boxAt(t) + HOUSE.half[1], HOUSE.z);
  // The shade grows as the box comes near the floor.
  const y = boxAt(t);
  shade.opacity = on ? 0.62 * smooth((46 - y) / 40) * smooth((y + 2 * HOUSE.half[1]) / 12) : 0;
  climbers.position.y = on ? climbAt(t) : boxAt(-Infinity);
  const angle = on ? leafAt(t) : 0;
  leaves[0].rotation.z = leaves[1].rotation.z = -angle;
  // The amber lamps swell slowly while the belts wait for the box.
  const lit = on && t < GO ? 0.75 + 0.55 * Math.sin(clock * 4.4) : 0.22;
  beacon.color.setHex(0xffa31a).multiplyScalar(lit);
}
/** Moves on by dt seconds, and gives the metres that the belts move. */
export function runHouse(dt: number, belt: number, speed: number, free: boolean, cut: boolean, clock: number): number {
  const way = stepHouse(dt, belt, speed, free, cut);
  if (house.phase === 'on') dress();
  pose(clock);
  return way;
}
/** Shows one second, and gives the belt metres that fit it. */
export function seekHome(t: number, belt: number, speed: number): number {
  const at = seekHouse(t, belt, speed);
  dress();
  pose(0);
  return at;
}
export function clearHouse() { resetHouse(); pose(0); }
