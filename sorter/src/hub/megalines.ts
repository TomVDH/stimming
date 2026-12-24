// Giant belts and the giant boxes that ride them.
// The path repeats lineAt() in mega.ts; change both together.
import { BufferAttribute, Color, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, Mesh, MeshStandardMaterial, type BufferGeometry, type Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX, copies, type Copy } from '../hall/parts.ts';
import { ribbon } from '../hall/structure.ts';
import { mats } from '../hall/surfaces.ts';
import { skyMats } from '../hall/roof.ts';
import { KINDS, giantRoute } from './goods.ts';
import { cream, rubber } from './induct.ts';
import { boxSkin, boxTag, cartonShape } from './labels.ts';
import { ALL, CORE, DRAW, GROUPS, MEGA, giants, isDraw, kindOf, LAMPS, lengthOf, lineAt, type Line } from './mega.ts';
import { spot } from './flow.ts';
import { Pack, onPack } from './pack.ts';
import { onPath } from './parcels.ts';
import { AHEAD, SLACK, type View } from './view.ts';

const GIANT_GLSL = /* glsl */`
// The start of the belt and its length.
attribute vec4 aFrom;
// A run: its direction. A coil: its radius, its rise and its whole angle.
attribute vec4 aWay;
// The place on the belt, the size and the start angle.
attribute vec3 aRide;
void parcelPath() {
  float t = mod(uRun + aRide.x, aFrom.w), yaw;
  boxSize *= aRide.y;
  if (aWay.w < 0.5) {
    pAt = aFrom.xyz + aWay.xyz * t;
    yaw = abs(aWay.x) > 0.5 ? 1.5707963 : 0.0;
  } else {
    yaw = aRide.z + t / aFrom.w * aWay.z;
    pAt = aFrom.xyz + vec3(aWay.x * cos(yaw), aWay.y * t / aFrom.w, -aWay.x * sin(yaw));
  }
  pAt.y += 0.5 * boxSize.y;
  pTurn = turnBy(yaw + vTag.w * 0.3 - 0.15);
}
`;
let pack: Pack;
// Takes one box off its belt, or puts it back. i counts through giants().
export function showGiant(i: number, on: boolean) {
  pack.set('aRide', i, 1, on ? ALL[riders[i].line].scale : 0);
}
const riders = giants();
// Each giant box's half diagonal and half height, in metres.
const sizes = riders.map(g => {
  const { w, h, d } = KINDS[kindOf(g)], { scale } = ALL[g.line];
  return { half: Math.hypot(w, h, d) / 2 * scale, up: h / 2 * scale };
});
const here = spot();
function packGiants(view: View, run: number) {
  pack.clear();
  riders.forEach((g, i) => {
    const n = ALL[g.line], { half, up } = sizes[i], long = lengthOf(n), t = (((run + g.at) % long) + long) % long;
    const seen = (at: number) => { lineAt(n, at, here); return view.sees(here.x, here.y + up, here.z, half + SLACK); };
    // A box at the end of its belt starts again soon.
    if (seen(t) || (t + AHEAD > long && seen(0))) pack.add(i);
  });
  pack.send();
}

function buildBoxes(scene: Scene) {
  const from: number[] = [], way: number[] = [], rides: number[] = [], tag: number[] = [];
  for (const g of riders) {
    const n = ALL[g.line];
    if (n.run) { from.push(...n.run.at, lengthOf(n)); way.push(...n.run.dir, 0); rides.push(g.at, n.scale, 0); }
    else {
      const c = n.coil!;
      from.push(c.x, c.y0, c.z, lengthOf(n)); way.push(c.r, c.y1 - c.y0, c.turns * 2 * Math.PI, 1); rides.push(g.at, n.scale, c.start);
    }
    tag.push(...boxTag(giantRoute(g.zone, g.line), kindOf(g), g.seed));
  }
  const geo = cartonShape(), add = (name: string, list: number[], size: number) => geo.setAttribute(name, new InstancedBufferAttribute(new Float32Array(list), size));
  add('aFrom', from, 4); add('aWay', way, 4); add('aRide', rides, 3); add('aBox', tag, 2);
  const mesh = new InstancedMesh(geo, boxSkin(onPath(new MeshStandardMaterial({ map: mats.card.map }), GIANT_GLSL, 'hub-giant'), false), tag.length / 2);
  mesh.frustumCulled = false;
  scene.add(mesh);
  pack = new Pack(mesh);
  onPack(packGiants);
}

// A housing at the end of a belt: a painted hood with a dark mouth that faces minus z.
function hoodShape(): BufferGeometry {
  const c = new Color();
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number) => {
    const g = BOX.clone().scale(w, h, d).translate(x, y, z), a = new Float32Array(g.getAttribute('position').count * 3);
    c.setHex(hex);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    return g.setAttribute('color', new BufferAttribute(a, 3));
  };
  return mergeGeometries([
    part(0.82, 0.82, 0.5, 0, 0, 0.2, 0x0b0c0e),
    part(1, 0.1, 1, 0, 0.45, 0, 0xd8d2c0), part(1, 0.12, 1, 0, -0.44, 0, 0x3a4048),
    part(0.1, 0.8, 1, -0.45, 0, 0, 0xd8d2c0), part(0.1, 0.8, 1, 0.45, 0, 0, 0xd8d2c0),
    part(1.06, 0.07, 0.07, 0, 0.4, -0.5, 0xe0a81c), part(1.06, 0.07, 0.07, 0, -0.4, -0.5, 0xe0a81c),
    part(0.07, 0.8, 0.07, -0.49, 0, -0.5, 0xe0a81c), part(0.07, 0.8, 0.07, 0.49, 0, -0.5, 0xe0a81c),
    part(0.5, 0.16, 0.5, 0, 0.56, 0.15, 0x7b828c),
  ]);
}
const hood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
const bed = new MeshStandardMaterial({ color: 0x33363c, roughness: 0.75, metalness: 0.1, side: DoubleSide });
const skirt = new MeshStandardMaterial({ color: 0xd9a420, roughness: 0.45, metalness: 0.2, side: DoubleSide });
// The bed of a coil, or the painted skirt under its outer edge.
function wound(n: Line, under: boolean) {
  const c = n.coil!, half = n.scale * 0.34, sign = Math.sign(c.turns), steps = Math.round(Math.abs(c.turns) * (c.r > 20 ? 72 : 30));
  return ribbon(steps, t => {
    const a = c.start + t * c.turns * 2 * Math.PI, x = Math.cos(a) * sign, z = -Math.sin(a) * sign, r = (c.r + (under ? half : 0)) * sign;
    return { x: r * x, y: (c.y1 - c.y0) * t - (under ? n.scale * 0.13 : 0.02), z: r * z, nx: x * sign, nz: z * sign };
  }, under ? 0.05 : half, n.scale * (under ? 0.2 : 0.05));
}

// The pieces of a straight belt: each has its middle and length.
function pieces(n: Line): [number, number][] {
  const long = lengthOf(n), part = long / 2 - DRAW.half;
  return isDraw(n) ? [-1, 1].map(e => [e * (DRAW.half + part / 2), part]) : [[0, long]];
}

export function buildMegaLines(scene: Scene) {
  buildBoxes(scene);
  const both = { cast: true };
  const beds: Copy[] = [], bodies: Copy[] = [], guards: Copy[] = [], portals: Copy[] = [], poles: Copy[] = [];
  for (const n of ALL) {
    const wide = n.scale * 0.68, deep = n.scale * 0.1;
    if (n.coil) {
      const c = n.coil;
      for (const under of [false, true]) {
        const m = new Mesh(wound(n, under), under ? skirt : bed);
        m.position.set(c.x, c.y0, c.z);
        scene.add(m);
      }
      if (c.r < 20) poles.push({ x: c.x, y: (c.y0 + c.y1) / 2, z: c.z, sx: 1.4, sy: Math.abs(c.y1 - c.y0) + 5, sz: 1.4 });
      // A box enters and leaves a coil inside a housing.
      const end = c.start + c.turns * 2 * Math.PI;
      for (const [a, y] of [[c.start, c.y0], [end, c.y1]]) {
        portals.push({ x: c.x + c.r * Math.cos(a), y: y + n.scale / 6, z: c.z - c.r * Math.sin(a), sx: n.scale, sy: n.scale * 0.93, sz: n.scale, ry: a + (a === c.start ? Math.PI : 0) });
      }
      continue;
    }
    const { at, dir } = n.run!, long = lengthOf(n), across = Math.abs(dir[0]) > 0.5;
    const x = at[0] + dir[0] * long / 2, z = at[2] + dir[2] * long / 2, y = at[1];
    for (const [mid, part] of pieces(n)) {
      const size = (w: number, sy: number) => across ? { sx: part, sy, sz: w } : { sx: w, sy, sz: part };
      beds.push({ x: x + mid, y: y - 0.05, z, ...size(wide, 0.08) });
      bodies.push({ x: x + mid, y: y - 0.1 - deep / 2, z, ...size(wide * 1.12, deep) });
      for (const e of [-1, 1]) {
        const off = e * wide * 0.56;
        guards.push({ x: x + mid + (across ? 0 : off), y: y + n.scale * 0.02, z: z + (across ? off : 0), ...size(n.scale * 0.02, n.scale * 0.07) });
      }
    }
    for (const e of [-1, 1]) portals.push({ x: x + (across ? e * long / 2 : 0), y: y + n.scale * 0.2, z: z + (across ? 0 : e * long / 2), sx: n.scale * 0.95, sy: n.scale * 0.75, sz: n.scale * 0.95, ry: across ? e * Math.PI / 2 : e > 0 ? 0 : Math.PI });
  }
  copies(scene, BOX, rubber, beds);
  copies(scene, BOX, cream, bodies);
  copies(scene, BOX, mats.steel, guards);
  copies(scene, hoodShape(), hood, portals);
  copies(scene, BOX, mats.frame, poles, both);
  buildBridges(scene);
  buildCores(scene);
}

// A truss carries the two belts of each bridge.
function buildBridges(scene: Scene) {
  const chords: Copy[] = [], webs: Copy[] = [], rails: Copy[] = [];
  for (let i = 0; i < GROUPS.bridges.length; i += 2) {
    const n = GROUPS.bridges[i], long = lengthOf(n), y = n.run!.at[1] - 1.1, z = n.run!.at[2] + 2.8;
    const open = isDraw(n);
    for (const e of [-6, 6]) {
      for (const [mid, part] of pieces(n)) {
        for (const h of [0, -5]) chords.push({ x: mid, y: y + h, z: z + e, sx: part, sy: 0.7, sz: 0.5 });
        rails.push({ x: mid, y: y + 2.1, z: z + e, sx: part, sy: 0.12, sz: 0.12 });
        if (open) chords.push({ x: Math.sign(mid) * DRAW.half, y: y - 2.5, z: z + e, sx: 0.7, sy: 5.7, sz: 0.5 });
      }
      for (let x = -long / 2 + 4; x < long / 2; x += 8) {
        if (open && Math.abs(x) < DRAW.half + 2) continue;
        webs.push({ x, y: y - 2.5, z: z + e, sx: 0.3, sy: 6.4, sz: 0.3, rz: (Math.round(x / 8) % 2 ? 1 : -1) * 0.67 });
        if (e > 0) chords.push({ x, y: y - 0.2, z, sx: 0.4, sy: 0.5, sz: 12 });
      }
    }
  }
  copies(scene, BOX, mats.frame, chords);
  copies(scene, BOX, mats.frame, webs);
  copies(scene, BOX, mats.paintLine, rails);
}

// Each core: a shaft, an arm under each belt at every twelfth of a turn, and a ring of pylons.
function buildCores(scene: Scene) {
  const shafts: Copy[] = [], rings: Copy[] = [], arms: Copy[] = [], pylons: Copy[] = [], lamps: Copy[] = [];
  for (const n of GROUPS.cores) {
    const c = n.coil!, sweep = c.turns * 2 * Math.PI;
    for (let a = 0; a < sweep; a += Math.PI / 6) {
      const at = c.start + a, y = c.y0 + (c.y1 - c.y0) * a / sweep - 1.6, mid = (15 + c.r + 5) / 2;
      arms.push({ x: c.x + mid * Math.cos(at), y, z: c.z - mid * Math.sin(at), sx: c.r + 5 - 15, sy: 1.6, sz: 1.1, ry: at });
      lamps.push({ x: c.x + c.r * Math.cos(at), y: y + 1.6 - LAMPS.core.down, z: c.z - c.r * Math.sin(at), sx: LAMPS.core.long, sy: 0.24, sz: 0.5, ry: at });
    }
  }
  for (const z of CORE.z) {
    shafts.push({ x: CORE.x, y: MEGA.roof / 2, z, sx: 15, sy: MEGA.roof, sz: 15 });
    for (let y = 10; y < MEGA.roof; y += 14) rings.push({ x: CORE.x, y, z, sx: 16.4, sy: 2.4, sz: 16.4 });
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * Math.PI / 4;
      pylons.push({ x: CORE.x + 70 * Math.cos(a), y: MEGA.roof / 2, z: z - 70 * Math.sin(a), sx: 3, sy: MEGA.roof, sz: 3, ry: a });
    }
  }
  const drum = new CylinderGeometry(1, 1, 1, 40, 1, true);
  copies(scene, drum, mats.concrete, shafts);
  copies(scene, drum, mats.orange, rings);
  copies(scene, BOX, mats.frame, arms);
  copies(scene, BOX, mats.column, pylons);
  copies(scene, BOX, skyMats.lamp, lamps, { receive: false });
}
