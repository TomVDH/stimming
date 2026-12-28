// The lamps. On each pole of the Drive: a swept arm over the road, a bell on a bracket over the pavement, and two banners. Beside the Drive plain poles, and low round lamps in the park.
// The small lights on the trees burn here too, because they go on with the lamps.
import { CatmullRomCurve3, Color, CylinderGeometry, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, MeshBasicMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { makeLamps } from '../../../../shared/diorama/lamps.js';
import type { Spot } from '../../../../shared/diorama/lamps.js';
import type { Tone } from '../../../../shared/diorama/parts.js';
import { faces } from '../../shapes.ts';
import { WIRE } from '../../trolley.ts';
import { ground, TOP } from '../dims.ts';
import { BANNERS, basket, BELLS, BESIDE, CLOTH, LOW, ROAD, TIP } from '../lamps.ts';
import type { Arm } from '../lamps.ts';
import { BALLS, BULBS } from '../lights.ts';
import { CUT, PARTS } from './grey.ts';
import { as } from './wall.ts';
import { scene } from './world.ts';

/** The lamps, all with the warm light of the street. */
export const LAMPS = makeLamps({ scene, parts: PARTS });
const foot = ({ x, z }: { x: number; z: number }) => ground(x, z), put = (g: BufferGeometry, x: number, y: number, z: number, tone: Tone, tint?: Color) => PARTS.add(g.translate(x, y, z), tone, undefined, tint);

type Way = [x: number, y: number, z: number];
/** A round bar along some points, in one piece. The street has hundreds, so it has few faces. */
const wire = (tone: Tone, points: Way[], r: number, pieces = points.length * 2, sides = 6) => PARTS.add(new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), pieces, r, sides), tone);

// ---- The Drive's poles ----
/** An arm that sweeps up and out from its pole. from is where it leaves the pole. */
function sweep(l: Arm, from: number, tone: Tone) {
  const { x, z, high, dx, dz, reach, power } = l, y = foot(l), n = 6, end = reach - 0.28;
  const at = (i: number): Way => { const t = i / n * Math.PI * 0.5, out = end * (1 - Math.cos(t)); return [x + dx * out, y + from + (high + 0.04 - from) * Math.sin(t), z + dz * out]; };
  wire(tone, Array.from({ length: n + 1 }, (_, i) => at(i)), 0.048, 9);
  LAMPS.head(x + dx * reach, y + high, z + dz * reach, dx, dz, tone, power);
}
/** The upper end of a pole, the bands on it, and the sleeve at its foot. The wires' post stands already. */
function trim({ x, z }: Arm, italian: boolean) {
  const y = foot({ x, z }), ring = (r: number, low: number, high: number, tint?: Color) => put(new CylinderGeometry(r, r, high - low, 10, 1, !!tint), x, y + (low + high) / 2, z, tint ? 'cream' : 'black', tint);
  ring(0.11, WIRE.post - 0.1, TIP); ring(0.17, 0.5, 1.15); ring(0.19, 1.15, 1.2);
  for (const v of [CLOTH.low - 0.02, CLOTH.high + 0.02, 7.4]) ring(0.145, v - 0.04, v + 0.04);
  // Three bands of tape: green, white and red.
  if (italian) [0x2f8a4e, 0xd8d5cd, 0xb8282c].forEach((c, i) => ring(0.143, 2.24 - i * 0.075, 2.315 - i * 0.075, as(c)));
}
/** The bell: a scrolled bracket, a stepped hood, and a bowl of glass. bowls() adds the glass. */
const BOWLS: [number, number, number][] = [], SPOTS: Spot[] = [];
function bell(l: Arm) {
  const { x, z, dz, high, reach, power } = l, y = foot(l) + high, u = z + dz * reach;
  wire('black', [[0.8, 0.1], [0.98, 0.28], [1.03, 0.46], [0.95, reach - 0.02], [0.66, reach]].map(([up, out]): Way => [x, y + up, z + dz * out]), 0.03, 8, 5);
  put(new TorusGeometry(0.085, 0.018, 4, 10).rotateY(Math.PI / 2), x, y + 0.86, z + dz * 0.34, 'black');
  put(new LatheGeometry([[0.235, 0.24], [0.235, 0.275], [0.2, 0.29], [0.13, 0.42], [0.13, 0.5], [0.09, 0.52], [0.05, 0.62], [0.05, 0.7], [0, 0.72]].map(([r, up]) => new Vector2(r, up)), 12), x, y, u, 'black');
  BOWLS.push([x, y + 0.24, u]);
  // The light hangs under the bowl, so that the glass throws no shadow.
  SPOTS.push([x, y - 0.02, u, power]);
}

// ---- The banners ----
const VIOLET = as(0x473a98), SNOW = as(0xd4d6de), FLAME = as(0xcf3a2a), CRIMSON = as(0xb9252b), CREAM = as(0xd3cca4), LEAF = as(0x2f8a4e);
/** One banner at a pole. way is 1 or -1, its side of the pole along z. The cloth bulges a little, and each patch follows it.
 * The patterns are our own, in the street's colours: no words and no marks. */
function banner(x: number, z: number, way: 1 | -1, italian: boolean, inner: boolean) {
  const y = foot({ x, z }), { low, high, near, far } = CLOTH, wide = far - near, tall = high - low, blow = 0.09 * Math.sin(x * 1.7 + way), lean = 0.05 * Math.sin(x * 0.9);
  /** A patch in shares of the banner's width and height. lift is its place over the cloth. */
  const patch = (u0: number, u1: number, v0: number, v1: number, tint: Color, lift: number) => {
    const n = Math.max(1, Math.round((v1 - v0) * 6)), quads: number[][][] = [];
    const p = (u: number, v: number, side: number) => [x + blow * Math.sin(Math.PI * v) * (0.4 + 0.6 * u) + lean * u + side * lift, y + low + tall * v + 0.05 * u, z + way * (near + wide * u)];
    for (let i = 0; i < n; i++) {
      const a = v0 + (v1 - v0) * i / n, b = v0 + (v1 - v0) * (i + 1) / n;
      for (const side of [1, -1]) { const q = [p(u0, a, side), p(u1, a, side), p(u1, b, side), p(u0, b, side)]; quads.push(side * way > 0 ? [...q].reverse() : q); }
    }
    PARTS.add(faces(quads), 'cream', undefined, tint);
  };
  const [main, field, mark] = italian ? [CRIMSON, CREAM, LEAF] : [VIOLET, SNOW, FLAME];
  if (inner) {
    // The inner one: the strong colour, with a pale strip that holds short blocks.
    patch(0, 1, 0, 1, main, 0.004); patch(0.34, 0.72, 0, 1, field, 0.009);
    for (const [a, b] of [[0.06, 0.2], [0.25, 0.33], [0.38, 0.56], [0.61, 0.69], [0.74, 0.9]]) patch(0.42, 0.64, a, b, main, 0.014);
  } else {
    // The outer one: a pale field, strong ends with pale notches, and a mark of two bars.
    patch(0, 1, 0, 1, field, 0.004); patch(0, 1, 0, 0.19, main, 0.009); patch(0, 1, 0.85, 1, main, 0.009);
    for (const [a, b] of [[0.12, 0.2], [0.44, 0.52], [0.74, 0.84]]) { patch(a, b, 0.07, 0.19, field, 0.014); patch(a + 0.06, b + 0.06, 0.85, 0.94, field, 0.014); }
    patch(0.14, 0.7, 0.56, 0.67, mark, 0.009); patch(0.14, 0.88, 0.4, 0.52, mark, 0.009);
  }
  for (const v of [low, high]) wire('black', [[x, y + v, z + way * 0.1], [x + lean, y + v + 0.05, z + way * (far + 0.04)]], 0.015, 1, 4);
}
/** A basket of leaves and flowers under the road's banner. */
function flowers(x: number, z: number, way: number) {
  const y = foot({ x, z }) + 3.75, u = z + way * 0.52, HUES = [as(0xb03a52), as(0xc4b63a), as(0xd9d6cc)];
  wire('black', [[x, y + 0.32, z + way * 0.1], [x, y + 0.42, u], [x, y + 0.1, u]], 0.016, 5, 4);
  for (const [a, up, out, r] of [[0, 0, 0, 0.27], [0, -0.22, 0.1, 0.18], [2.1, -0.2, 0.12, 0.17], [4.2, -0.26, 0.1, 0.16]]) put(new IcosahedronGeometry(r, 1), x + Math.cos(a) * out, y + up, u + Math.sin(a) * out, 'leaf');
  for (let k = 0; k < 9; k++) put(new IcosahedronGeometry(0.05, 0), x + 0.23 * Math.cos(k * 2.4), y + 0.12 + 0.05 * Math.sin(k * 3.7), u + 0.23 * Math.sin(k * 2.4), 'cream', HUES[k % 3]);
}

// ---- Beside the Drive ----
/** A pole of its own, r metres thick at its foot. */
function pole(l: Arm, tone: Tone, r: number, high = l.high) {
  const { x, z } = l, y = foot(l);
  LAMPS.tube(tone, [x, y - 0.2, z], [x, y + high, z], r, r * 0.6);
  put(new CylinderGeometry(r * 1.7, r * 1.8, 0.4, 10), x, y + 0.2, z, tone);
}
/** A round flat head on a low post. */
function round(l: Arm) {
  const { x, z, high, power } = l, y = foot(l) + high;
  pole(l, 'black', 0.07);
  put(new CylinderGeometry(0.34, 0.38, 0.07, 20), x, y + 0.035, z, 'black'); put(new CylinderGeometry(0.05, 0.34, 0.06, 20), x, y + 0.1, z, 'black');
  LAMPS.light(x, y - 0.02, z, 0, power);
}

// ---- Glass and bulbs ----
const GLASS = new MeshBasicMaterial(), WARM = new Color(0xffca8c), STRING = new Color(0xffd6a0);
/** The bulbs of one row of trees. They sink with it, as the shared cutaway does with the row itself. */
function bulbs(side: 'front' | 'back') {
  const m = new MeshBasicMaterial(), all = BULBS[side], mesh = new InstancedMesh(new OctahedronGeometry(0.024, 0), m, all.length), at = new Matrix4();
  m.onBeforeCompile = s => {
    s.uniforms.uOpen = CUT.open[side];
    s.vertexShader = 'varying float vUp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvUp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = 'varying float vUp;\nuniform float uOpen;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vUp > mix(${TOP.toFixed(1)}, 0.25, uOpen)) discard;`);
  };
  m.customProgramCacheKey = () => 'drive bulbs';
  all.forEach((p, i) => mesh.setMatrixAt(i, at.makeTranslation(...p)));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return m;
}
let STRINGS: MeshBasicMaterial[] = [];
/** Lights all lamps, the bells and the bulbs: 0 is off. exposure keeps the unlit glass as pale by night as by day. */
export function shine(k: number, exposure: number) {
  LAMPS.shine(k);
  GLASS.color.copy(WARM).multiplyScalar(0.4 / exposure * (1 - k) + 2.6 * k);
  for (const m of STRINGS) m.color.copy(STRING).multiplyScalar(0.55 / exposure * (1 - k) + 5 * k);
}
/** Every place that light comes from: the lamps and the bells.
 * The bulbs on the trees only glow. Each light here makes the page open later. */
export const SOURCE = { ...LAMPS.source, at: () => [...LAMPS.source.at(), ...SPOTS] };

/** Adds the arms, the bells, the banners, the poles beside the Drive and the small lights. scene/signals.ts builds the Drive's own poles and the masts. */
export function lamps() {
  ROAD.forEach((l, i) => { trim(l, BANNERS[i].italian); sweep(l, 8.2, 'black'); });
  for (const l of BELLS) bell(l);
  for (const { x, z, italian } of BANNERS) {
    const road = z > 0 ? -1 : 1;
    banner(x, z, road, italian, false); banner(x, z, -road as 1 | -1, italian, true);
    if (basket(x)) flowers(x, z, road);
  }
  for (const l of BESIDE) {
    // The lanes have old wooden poles.
    const lane = l.high < 8;
    if (l.own) pole(l, lane ? 'bark' : 'steel', lane ? 0.13 : 0.11, l.high - 0.5);
    sweep(l, l.high - 0.9, 'steel');
  }
  for (const l of LOW) round(l);
  LAMPS.build();
  const bowls = new InstancedMesh(new SphereGeometry(0.205, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1.15, 1), GLASS, BOWLS.length), at = new Matrix4();
  BOWLS.forEach((p, i) => bowls.setMatrixAt(i, at.makeTranslation(...p)));
  bowls.frustumCulled = false;
  scene.add(bowls);
  // The balls: a frame of thin white wire, hung in the crown.
  for (const { x, y, z, r, from, tree } of BALLS) PARTS.into(tree.z > 0 ? 'front' : 'back', () => {
    for (let k = 0; k < 3; k++) put(new TorusGeometry(r, 0.008, 3, 14).rotateY(k * Math.PI / 3), x, y, z, 'white');
    put(new TorusGeometry(r, 0.008, 3, 14).rotateX(Math.PI / 2), x, y, z, 'white');
    wire('black', [[x, y + r, z], [x, from, z]], 0.006, 1, 3);
  });
  STRINGS = [bulbs('front'), bulbs('back')];
}
