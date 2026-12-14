// Load order: loop runs first. This module builds nothing until start() runs.
import './loop.ts';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputShader } from 'three/addons/shaders/OutputShader.js';
import { onReducedChange, pixelRatio, reduced } from '../../shared/stim.js';
import { canvas, markReady, qs, renderer, stage } from './setup.ts';
import { ROUTE } from './route/load.ts';
import { TILE, out } from './world/base.ts';
import { OUTU } from './world/land.ts';
import { MOTORWAY, ROADS } from './world/roads.ts';
import { sky } from './sky/haze.ts';
import { bakeTiles } from './world/bake.ts';
import { PW, placer, placers } from './props/kit.ts';
import type { Placer, PropDraw } from './props/kit.ts';
import { bed } from './line/bed.ts';
import { TUNS, mounds, portals, tube } from './line/tunnels.ts';
import { LINE, bridges, overs } from './line/bridges.ts';
import { lampK, lampX } from './line/train.ts';
import { benches, clocks, fence, haltParts, house, openParts, platform } from './station/platform.ts';
import { hall, yard } from './station/hall.ts';
import { shed } from './station/shed.ts';
import { under } from './station/under.ts';
import { people } from './station/people.ts';
import { signs } from './station/signs.ts';
import { oppMesh } from './trains/sides.ts';
import { STN } from './cabin/pid.ts';
import { S } from './ride/ride.ts';

/* ---------- the sheet (?sheet) ---------- */
// A model bench for the ride's recurring objects, after City lab: its rows, floor and note.
// Each object is the ride's own mesh and shader, drawn alone at its place on the line.
// The ride never runs here: the sheet holds the train at a point and draws with its own camera.

// Where the camera looks: the centre, the radius to frame, and the ground height for the pad.
interface View { c: THREE.Vector3; r: number; g?: number }
interface Variant {
  label: string;
  // The route metre to stand at; a placed prop searches on from it.
  x: number;
  // The objects to draw; null draws the whole scene.
  objs: () => (THREE.Object3D | null | undefined)[];
  // A fixed object: its view, read after the train stands at x.
  view?: () => View;
  // A placed prop: true for an instance of this variant, by its packed size.
  pick?: (w: number) => boolean;
  // A placed prop: neighbours within this many metres draw too.
  near?: number;
  // A placed prop: the radius to frame, and the centre's height over the base.
  r?: number;
  up?: number;
  // A placed prop: metres between search stops.
  step?: number;
  // Uniforms to set after the ride places the scene.
  after?: () => void;
}
interface Kind {
  id: string;
  label: string;
  variants: Variant[];
  // A flat part made for the window: the turntable swings, and never shows the back.
  flat?: boolean;
  // The first camera angle, in radians round the object.
  yaw?: number;
  // True when the object cannot stand alone: the whole scene draws.
  whole?: boolean;
}
// One prepared variant: where the train stands, the view, and the instances to draw.
interface Shot {
  x: number;
  view: View;
  // Each placed mesh with its instance ids, drawn alone and in place.
  sets: { d: PropDraw; m: Meta; alone: number[] }[];
  // How many instances the search found here.
  found: number;
  ok: boolean;
}
// A placer with the meshes it feeds; the sheet fills them itself.
interface Meta { p: Placer; meshes: PropDraw[]; buf: Float32Array }

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wrap = (x: number) => ((x % TILE) + TILE) % TILE;
const named = (tag: string) => out.children.filter(o => o.name === tag || o.name.startsWith(tag + ':'));

export function startSheet() {
  /* ---------- the ride's parts ---------- */
  // The sheet takes each placer's meshes, so the ride's readback never fills them.
  const metas: Meta[] = placers.filter((p): p is Placer => 'meshes' in p)
    .map(p => ({ p, meshes: p.meshes.splice(0), buf: new Float32Array(PW * p.rt.height * 4) }));
  const metaOf = (o: THREE.Object3D) => metas.find(m => m.meshes.some(d => d.geo === (o as THREE.Mesh).geometry));
  // The ground probe: the land's height every 2 m out from the line, at the eye's x.
  const PROBE = 512, probeBuf = new Float32Array(PW * (PROBE / PW) * 4);
  const probe = placer(Float32Array.from({ length: PROBE * 4 }, (_, i) => (i % 4 === 1 ? -(i >> 2) * 2 : 0)), /* glsl */`
  vec4 place(vec4 a) { vec2 xz = vec2(uCamX, a.y); return vec4(xz.x, land(xz), xz.y, 1.0); }`);
  // No frustum culls a prop here: a zero matrix keeps every instance.
  const noCull = () => OUTU.uCullVP.value.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  // Stands the train at x, as at a stop, with every uniform settled.
  function hold(x: number, v?: Variant) {
    S.hold(x);
    S.update(0, 0);
    v?.after?.();
    noCull();
  }
  const read = (m: { p: Placer; buf: Float32Array }) => {
    m.p.run(renderer);
    renderer.readRenderTargetPixels(m.p.rt, 0, 0, PW, m.p.rt.height, m.buf);
    return m.buf;
  };
  // The land's height at a point; the train moves there for the reading.
  function groundY(x: number, z: number) {
    hold(x);
    const b = read({ p: probe, buf: probeBuf });
    return b[Math.min(PROBE - 1, Math.max(0, Math.round(-z / 2))) * 4 + 1];
  }

  /* ---------- the kinds ---------- */
  const R = ROUTE.ride, SHEDS = R.sheds ?? [], UNDER = R.underground ?? [];
  // A station of one sort: its route metre, or null when the line has none.
  const stn = (sort: 'town' | 'village' | 'halt' | 'end' | 'shed' | 'under') => {
    const s = STN.find(([n]) => {
      const k = S.stationKind(n), sh = SHEDS.includes(n), ug = UNDER.includes(n);
      if (sort === 'shed') return sh;
      if (sort === 'under') return ug;
      if (sort === 'end') return n === R.terminus;
      if (sh || ug || n === R.terminus) return false;
      return sort === 'town' ? k === 1 : sort === 'halt' ? k === 2 : k === 0;
    });
    return s ? s[1] : null;
  };
  const TOWN = stn('town'), VILLAGE = stn('village'), HALT = stn('halt'), END = stn('end'), SHED = stn('shed'), UG = stn('under');
  // A point in platform space, as a world point.
  const P = (x: number, y: number, z: number) => V3(platform.position.x + x, y, platform.position.z + z);
  // Open line: no station, tunnel, bridge or road deck near.
  const clear = (x: number) => S.stationNear(wrap(x))[1] > 900
    && TUNS.every(([a, b]) => x < a - 400 || x > b + 400)
    && LINE.rail.every(([a, b]) => x < a - 150 || x > b + 150)
    && LINE.over.every(([c]) => Math.abs(c - x) > 250);
  let OPEN = R.start + 600;
  for (let i = 0; i < 400 && !clear(OPEN); i++) OPEN += 200;
  // Mast places are 50 m apart; an even one carries a lamp.
  OPEN = Math.round(OPEN / 100) * 100;
  const kinds: Kind[] = [];
  const add = (k: Kind) => { k.variants = k.variants.filter(v => Number.isFinite(v.x)); if (k.variants.length) kinds.push(k); };
  // A variant at a station of one sort.
  const at = (label: string, x: number | null, objs: Variant['objs'], view: () => View): Variant => ({ label, x: x as number, objs, view });

  // The station.
  add({ id: 'bench', label: 'Benches', variants: [
    at('Bench', TOWN ?? VILLAGE, () => [benches], () => ({ c: P(-9, -1.35, -7.5), r: 1.5 })),
    at('Bin', TOWN ?? VILLAGE, () => [benches], () => ({ c: P(-21, -1.55, -5.4), r: 0.8 })),
  ] });
  add({ id: 'station', label: 'Station house', variants: [at('Town', TOWN, () => [house], () => ({ c: P(0, 2.6, -15.6), r: 20 }))] });
  add({ id: 'platform', label: 'Platform', variants: [
    at('Town', TOWN, () => [platform], () => ({ c: P(0, 0.5, -8), r: 48 })),
    at('Village', VILLAGE, () => [platform], () => ({ c: P(0, 0.5, -8), r: 48 })),
    at('Halt', HALT, () => [platform], () => ({ c: P(0, 0, -6), r: 30 })),
  ] });
  add({ id: 'canopy', label: 'Canopy, masts', flat: true, variants: [
    at('Canopy end', TOWN ?? VILLAGE, () => openParts, () => ({ c: P(72, 0, -6.2), r: 16 })),
    at('Mast', TOWN ?? VILLAGE, () => openParts, () => ({ c: P(108, 0.4, -6), r: 4 })),
    at('Halt masts', HALT, () => haltParts, () => ({ c: P(14, 0.2, -5.8), r: 9 })),
  ] });
  add({ id: 'hut', label: 'Halt shelter', variants: [at('Shelter', HALT, () => haltParts.filter(o => (o as THREE.Group).isGroup), () => ({ c: P(14, -0.6, -5.6), r: 4.2 }))] });
  add({ id: 'sign', label: 'Name signs', flat: true, variants: [
    at('Hung', TOWN ?? VILLAGE, () => [signs], () => ({ c: P(0, 0.4, -6.1), r: 2.2 })),
    at('On posts', TOWN ?? VILLAGE, () => [signs], () => ({ c: P(90, -0.4, -6.1), r: 2.4 })),
  ] });
  add({ id: 'clock', label: 'Clock', variants: [
    at('Hung', TOWN ?? VILLAGE, () => clocks, () => ({ c: P(-9, 0.85, -2.3), r: 1 })),
    at('On a post', HALT, () => clocks, () => ({ c: P(-9, -0.3, -5.9), r: 2 })),
  ] });
  add({ id: 'people', label: 'People', flat: true, variants: [
    at('Town', TOWN, () => [people, platform.children[0]], () => ({ c: P(0, -1, -6), r: 7 })),
    at('Village', VILLAGE, () => [people, platform.children[0]], () => ({ c: P(0, -1, -6), r: 7 })),
    at('Halt', HALT, () => [people, platform.children[0]], () => ({ c: P(0, -1, -4.5), r: 7 })),
  ] });
  add({ id: 'pfence', label: 'Platform fence', flat: true, variants: [at('Village', VILLAGE ?? HALT, () => [fence], () => ({ c: V3(platform.position.x, -1.3, platform.position.z + fence.position.z - 10.9), r: 4 }))] });
  add({ id: 'hall', label: 'Terminus', flat: true, yaw: 0.35, variants: [
    at('Hall', END, () => [platform, yard], () => ({ c: P(0, 1, -30), r: 110 })),
    at('Standing train', END, () => hall.children.slice(-2), () => ({ c: P(76, 0.4, -24.5), r: 13 })),
    at('Yard', END, () => [yard], () => ({ c: V3(yard.position.x + 520, 0.5, -34), r: 130 })),
    at('Yard train', END, () => yard.children, () => ({ c: V3(yard.position.x + 312, 0.4, -24.5), r: 13 })),
  ] });
  add({ id: 'shed', label: 'Train shed', yaw: 1.2, variants: [at('Shed', SHED, () => [shed, platform], () => ({ c: P(0, 16, -4), r: 100 }))] });
  add({ id: 'under', label: 'Underground hall', flat: true, variants: [at('Hall', UG, () => [under, platform], () => ({ c: P(0, 0, -18), r: 40 }))] });

  // The line.
  add({ id: 'bed', label: 'Track bed', flat: true, variants: [at('Two tracks', OPEN, () => [bed], () => ({ c: V3(S.camX, -2.6, -6), r: 8 }))] });
  add({ id: 'mast', label: 'Line masts', flat: true, variants: [at('Mast and lamp', OPEN, () => [...named('mast'), bed], () => {
    const i = [4, 3, 5, 2, 6].find(k => lampK[k] >= 1) ?? 4;
    return { c: V3(lampX[i], 0.9, -2.8), r: 5 };
  })] });
  {
    const names = ['Over a road', 'Over water', 'Over a dip'], vs: Variant[] = [];
    for (const k of [0, 1, 2]) {
      const sp = LINE.rail.filter(q => q[2] === k).sort((p, q) => Math.abs(p[1] - p[0] - 70) - Math.abs(q[1] - q[0] - 70))[0];
      if (sp) vs.push(at(names[k], (sp[0] + sp[1]) / 2, () => [...bridges.flatMap(B => [B.g, B.piers]), bed], () => ({ c: V3((sp[0] + sp[1]) / 2, -6, -12), r: Math.max(20, (sp[1] - sp[0]) * 0.55) })));
    }
    add({ id: 'bridge', label: 'Rail bridge', flat: true, variants: vs });
  }
  {
    const O = LINE.over, vs: Variant[] = [];
    const one = (label: string, o?: number[]) => { if (o && !vs.some(v => v.x === o[0])) vs.push(at(label, o[0], () => [...overs, bed], () => ({ c: V3(o[0], 0.5, -3), r: 16 + o[1] * 0.6 }))); };
    one('Narrow', [...O].sort((a, b) => a[1] - b[1])[0]);
    one('Wide', [...O].sort((a, b) => b[1] - a[1])[0]);
    one('Skew', [...O].sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]))[0]);
    add({ id: 'over', label: 'Road bridge', yaw: 0.9, flat: true, variants: vs });
  }
  if (TUNS.length) {
    const [a, b] = TUNS[0];
    add({ id: 'tunnel', label: 'Tunnel', yaw: -1.0, flat: true, variants: [
      at('Mouth', a - 30, () => [...portals, ...mounds, tube, bed], () => ({ c: V3(a, 1.5, -6), r: 26 })),
      at('Far mouth', b + 30, () => [...portals, ...mounds, tube, bed], () => ({ c: V3(b, 1.5, -6), r: 26 })),
    ] });
  }
  if (oppMesh) {
    const train = (label: string, x: number, len: number, r: number): Variant => ({
      label, x, objs: () => [oppMesh, bed],
      after: () => OUTU.uOpp.value.set(x - 12, len, 1, 0),
      view: () => ({ c: V3(r > 20 ? x - 12 + len / 2 : x, 0.4, -4.95), r }),
    });
    const vs = [train('Nose', OPEN, 210, 11), train('150 m', OPEN, 150, 82), train('210 m', OPEN, 210, 112)];
    // Each livery of the line shows its own nose.
    for (const [from, name] of R.liveries ?? []) { let x = from + 800; for (let i = 0; i < 200 && !clear(x); i++) x += 200; vs.push(train(name.toUpperCase(), x, 210, 11)); }
    add({ id: 'opp', label: 'Oncoming train', flat: true, variants: vs });
  }

  // The props a placement pass stands along the line.
  const placed = (id: string, label: string, r: number, up: number, vs: [string, string, ((w: number) => boolean)?][], more: Partial<Variant> = {}, kind: Partial<Kind> = {}) => {
    const variants = vs.filter(([, tag]) => named(tag).length).map(([l, tag, pick]): Variant => ({ label: l, x: OPEN, objs: () => named(tag), pick, r, up, ...more }));
    if (variants.length) kinds.push({ id, label, variants, ...kind });
  };
  const hk = (k: number) => (w: number) => Math.floor(w / 10) === k;
  placed('tree', 'Trees', 9, 4.5, [['Broadleaf', 'tree:leafy'], ['Spruce', 'tree:spruce']]);
  placed('shrub', 'Shrubs', 2.4, 0.9, [['Shrub', 'shrub']]);
  placed('house', 'Houses', 13, 4, [['House', 'house', hk(0)], ['Barn', 'house', hk(1)]], { step: 1500 });
  placed('block', 'City blocks', 24, 9, [['Block', 'house', hk(2)]], { step: 1500 });
  placed('church', 'Churches', 24, 12, [['Church', 'house', hk(3)]], { step: 3000, near: 1 });
  placed('fence', 'Field fences', 5, 0.6, [['Fence', 'fence']], { near: 10 });
  placed('roadside', 'Roadside', 3, 0.6, [['Marker post', 'roadside', w => w < 20], ['Crash barrier', 'roadside', w => w >= 20]], { near: 7, step: 1000 });
  placed('bale', 'Bales', 6, 0.6, [['Bales', 'bale']], { near: 14 });
  placed('pole', 'Power poles', 9, 4, [['Pole and wires', 'pole']], { near: 1 });
  {
    const lk = (k: number) => (w: number) => Math.floor((w - 1) / 8) === k;
    placed('lamp', 'Street lamps', 6, 4, [['Warm', 'lamp', lk(0)], ['Sodium', 'lamp', lk(1)], ['Cool', 'lamp', lk(2)], ['Motorway', 'lamp', lk(3)]], { step: 2500 });
  }
  {
    const gk = (k: number) => (w: number) => Math.floor((w + 10) / 2000) === k;
    placed('gantry', 'Sign gantries', 16, 4, [['Lattice', 'gantry', gk(0)], ['Matrix signs', 'gantry', gk(1)], ['Blue signs', 'gantry', gk(2)]], { step: 2500 });
  }
  placed('wall', 'Noise walls', 7, 1.5, [['Wall', 'wall']], { near: 12, step: 2000 });
  placed('trench', 'Trench walls', 9, 0, [['Wall', 'trench']], { near: 14, step: 2000 }, { flat: true });
  placed('boat', 'Boats', 22, 4, [['Steamer', 'boat', w => w < 10], ['Sail', 'boat', w => w >= 10 && w < 20], ['Ferry', 'boat', w => w >= 20]], { near: 1, step: 2500 });
  // Cars ride the mapped roads by the clock, so no one car stands alone.
  {
    const run = MOTORWAY[0] ?? ROADS.find(q => q.pts.length > 12), cars = named('car');
    if (run) {
      const [rx, rz] = run.pts[run.pts.length >> 1];
      let ry: number | null = null;
      const view = (r: number) => () => { ry ??= groundY(rx, rz); hold(rx); return { c: V3(rx, ry + 1, rz), r }; };
      if (cars.length) kinds.push({ id: 'car', label: 'Cars', variants: [{ label: 'Road slice', x: rx, objs: () => cars, view: view(26) }] });
      kinds.push({ id: 'road', label: 'Road', whole: true, variants: [{ label: 'Road slice', x: rx, objs: () => [], view: view(40) }] });
    }
  }

  /* ---------- a shot: one variant, made ready ---------- */
  const shots = new Map<string, Shot>();
  // inst counts on through the instances found; place counts the stops along the line.
  function shoot(k: Kind, vi: number, inst: number, place: number): Shot {
    const key = `${k.id}:${vi}:${inst}:${place}`, got = shots.get(key);
    if (got) return got;
    const v = k.variants[vi];
    let shot: Shot;
    if (v.view) {
      hold(v.x, v);
      shot = { x: v.x, view: v.view(), sets: [], found: 1, ok: true };
    } else shot = search(v, inst, place);
    shots.set(key, shot);
    return shot;
  }
  // Finds an instance of a placed prop: it walks the line until the pass stands one.
  function search(v: Variant, inst: number, place: number): Shot {
    const objs = v.objs() as THREE.Mesh[], meta = metaOf(objs[0])!, draws = meta.meshes.filter(d => objs.some(o => o.geometry === d.geo));
    const step = v.step ?? 400, reach = step * 0.6, n = meta.p.n;
    const fits = (w: number) => w > 0 && draws.some(d => d.keep(w)) && (!v.pick || v.pick(w));
    let x = v.x, hits = 0, cands: number[][] = [];
    for (let t = 0; t < Math.ceil(TILE / step) + 1; t++, x += step) {
      hold(x, v);
      const b = read(meta);
      cands = [];
      for (let i = 0; i < n; i++) if (fits(b[i * 4 + 3]) && Math.abs(b[i * 4] - x) < reach) cands.push([Math.hypot(b[i * 4] - x, b[i * 4 + 2] + 45), i, b[i * 4], b[i * 4 + 1], b[i * 4 + 2]]);
      if (cands.length && hits++ >= place) break;
    }
    if (!cands.length) return { x: v.x, view: { c: V3(v.x, 0, -20), r: 10 }, sets: [], found: 0, ok: false };
    cands.sort((p, q) => p[0] - q[0]);
    const [, id, bx, by, bz] = cands[inst % cands.length];
    // The train moves to the instance, so the scene lies round it as on a ride.
    let b = read((hold(bx, v), meta));
    if (!(b[id * 4 + 3] > 0)) { b = read((hold(x, v), meta)); } else x = bx;
    const y = by !== 0 ? by : groundY(bx, bz), near = v.near ?? 0;
    const sets = draws.map(d => {
      const alone: number[] = [];
      for (let i = 0; i < n; i++) if (b[i * 4 + 3] > 0 && d.keep(b[i * 4 + 3]) && (i === id || Math.hypot(b[i * 4] - bx, b[i * 4 + 2] - bz) <= near)) alone.push(i);
      return { d, m: meta, alone };
    });
    return { x, view: { c: V3(bx, y + (v.up ?? 0), bz), r: v.r ?? 8, g: y }, sets, found: cands.length, ok: true };
  }
  const fill = (d: PropDraw, ids: number[]) => { d.ids.set(ids); d.attr.needsUpdate = true; d.geo.instanceCount = ids.length; };
  // Fills every placed mesh with all its instances, as the ride draws them.
  function fillAll() {
    for (const m of metas) {
      const b = read(m), all: number[][] = m.meshes.map(() => []);
      for (let i = 0; i < m.p.n; i++) { const w = b[i * 4 + 3]; if (w > 0) m.meshes.forEach((d, k) => { if (d.keep(w)) all[k].push(i); }); }
      m.meshes.forEach((d, k) => fill(d, all[k]));
    }
  }

  /* ---------- the stage ---------- */
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40000);
  // The object draws in linear light with 4 samples; the output pass adds the ride's tone curve.
  const cellRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const atlas = new THREE.WebGLRenderTarget(1, 1);
  const tone = new FullScreenQuad(new THREE.RawShaderMaterial({
    uniforms: { tDiffuse: { value: cellRT.texture }, toneMappingExposure: { value: 1 } },
    vertexShader: OutputShader.vertexShader, fragmentShader: OutputShader.fragmentShader,
    defines: { ACES_FILMIC_TONE_MAPPING: '', SRGB_TRANSFER: '' },
  }));
  const copy = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: atlas.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv); }',
  }));
  // City lab's floor disc, and its post the height of a person, for scale.
  const padM = new THREE.MeshBasicMaterial(), postM = new THREE.MeshBasicMaterial();
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), padM);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 0.3).translate(0, 0.9, 0), postM);
  pad.visible = post.visible = false;
  out.add(pad, post);
  // City lab's backdrops: its studio grey and its night, set before the tone curve.
  const BACK = new THREE.Color(), GREY = new THREE.Color(0.42, 0.435, 0.465), NIGHT = new THREE.Color(0.045, 0.028, 0.018);
  // Studio is the grey; the ride's hours run from near it down to the night.
  const back = () => (ui.light === 'studio' ? BACK.copy(GREY) : BACK.copy(NIGHT).lerp(GREY, 0.7 * OUTU.uDay.value));
  // The pad and the post dim with the hour, as the model does.
  const lit = () => 0.1 + 0.9 * OUTU.uDay.value;

  const still = () => reduced();
  const LIGHTS: [string, string][] = [['afternoon', 'Day'], ['evening', 'Dusk'], ['night', 'Night'], ['studio', 'Studio']];
  const ui: Record<string, string> = {
    kind: (kinds.find(k => k.id === qs.get('sheet')) ?? kinds[0]).id, variant: '0',
    light: LIGHTS.some(l => l[0] === qs.get('light')) ? qs.get('light')! : 'afternoon',
    turn: still() ? 'off' : 'on', swing: still() ? 'off' : 'on',
  };
  // The instance among those found here, and the stop along the line.
  const step = { inst: 0, place: 0 };
  const kindNow = () => kinds.find(k => k.id === ui.kind)!;
  // The camera: an angle round the model, a tilt, a zoom. spin and sway are the table's own.
  const orbit = { yaw: 0, pitch: 0.3, zoom: 1 };
  let spin = 0, sway = 0, size = { w: 1, h: 1, dpr: 1 };
  const resetOrbit = () => { orbit.yaw = kindNow().yaw ?? 0.53; orbit.pitch = 0.3; orbit.zoom = 1; spin = sway = 0; };
  // A flat part swings 50 degrees each way; a solid one goes right round.
  const angle = (k: Kind) => orbit.yaw + (k.flat ? Math.sin(sway) * 0.87 : spin);

  // Draws one shot to the whole canvas; it returns the draw calls and the triangles.
  function drawModel(k: Kind, v: Variant, shot: Shot, w: number, h: number) {
    const whole = !!k.whole, yaw = angle(k), pitch = orbit.pitch;
    hold(shot.x, v);
    // The whole scene reads every placer back once; a turn then draws from the same ids.
    const key = `${shot.x}:${ui.light}`;
    if (whole) { bakeTiles(renderer, S.camX); if (key !== filled) { fillAll(); filled = key; } }
    else { filled = ''; for (const { d, m, alone } of shot.sets) { m.p.run(renderer); fill(d, alone); } }
    const { c, r } = shot.view, dist = r * 1.18 / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2) * Math.min(1, w / h)) / orbit.zoom;
    cam.aspect = w / h;
    cam.near = Math.max(0.05, dist * 0.02);
    cam.far = whole ? 40000 : dist * 40 + 2000;
    cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(c);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    OUTU.uView.value.set(w, h);
    OUTU.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / 400;
    sky.position.copy(cam.position);
    // A placed prop knows its ground; a fixed part takes a floor under its frame.
    const g = shot.view.g ?? c.y - r * 0.5;
    pad.visible = !whole;
    // The post would hide a model smaller than a person.
    post.visible = !whole && r >= 3.5;
    pad.position.set(c.x, g + 0.02, c.z);
    pad.scale.setScalar(r * 1.25);
    // City lab's key lights its pad; this pad is unlit, so the colour holds that light.
    padM.color.setHex(0x2a2826).multiplyScalar(2.2 * lit());
    postM.color.setHex(0xd8d2c4).multiplyScalar(lit());
    post.position.set(c.x + Math.sin(yaw + 1.2) * r * 0.95, g, c.z + Math.cos(yaw + 1.2) * r * 0.95);
    post.rotation.y = yaw;
    // Every object but the model, and what holds it, hides for this draw.
    const saved: [THREE.Object3D, boolean][] = [];
    if (!whole) {
      const keep = new Set<THREE.Object3D>([pad, post]);
      for (const o of v.objs()) { if (!o) continue; o.traverse(q => { keep.add(q); }); for (let q = o.parent; q; q = q.parent) keep.add(q); }
      out.traverse(o => { saved.push([o, o.visible]); if (!keep.has(o)) o.visible = false; });
    }
    cellRT.setSize(w, h);
    renderer.setRenderTarget(cellRT);
    renderer.setClearColor(back(), 1);
    renderer.clear();
    renderer.render(out, cam);
    // The counts are this draw's own: the pad and the post are two of the calls.
    const stats = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    for (const [o, vis] of saved) o.visible = vis;
    pad.visible = post.visible = false;
    renderer.setRenderTarget(atlas);
    tone.render(renderer);
    renderer.setRenderTarget(null);
    copy.render(renderer);
    return stats;
  }
  let filled = '';

  /* ---------- the bench: City lab's rows, top left, and its note ---------- */
  const css = document.createElement('style');
  css.textContent = `
  html, body { background: oklch(0.14 0.02 50); }
  .sg-ui, .stage--trainride .tr-line { display: none !important; }
  .stage--trainride { position: fixed; inset: 0; z-index: 40; width: auto; height: auto; max-width: none; max-height: none; margin: 0; border-radius: 0; cursor: grab; }
  .stage--trainride canvas { touch-action: none; }
  .tr-bench, .tr-bench-note { z-index: 60; color: oklch(0.85 0.01 80); font: 12px/1.3 ui-monospace, Menlo, monospace; }
  .tr-bench { position: fixed; left: 12px; top: 12px; display: grid; gap: 6px; }
  .tr-bench .row[hidden] { display: none; }
  .tr-bench .row { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; max-width: min(640px, 92vw); }
  .tr-bench button:disabled { opacity: 0.4; cursor: default; }
  .tr-bench .row span { width: 56px; opacity: 0.6; text-transform: uppercase; letter-spacing: 0.06em; }
  .tr-bench button { font: inherit; color: inherit; background: oklch(0.2 0.01 60 / 0.8); border: 1px solid oklch(0.4 0.01 60); border-radius: 4px; padding: 4px 8px; cursor: pointer; }
  .tr-bench button[aria-pressed="true"] { background: oklch(0.85 0.01 80); color: oklch(0.15 0.01 60); }
  .tr-bench-note { position: fixed; left: 12px; bottom: 12px; opacity: 0.6; }`;
  document.head.append(css);
  // A workbench stays out of search results, as City lab does.
  document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));
  const bar = document.createElement('div');
  bar.className = 'tr-bench';
  const note = document.createElement('div');
  note.className = 'tr-bench-note';
  const chip = (v: string, label: string, on = false) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.dataset.v = v;
    b.setAttribute('aria-pressed', String(on));
    return b;
  };
  const rowOf = (set: string, label: string, chips: HTMLElement[]) => {
    const r = document.createElement('div');
    r.className = 'row';
    r.dataset.set = set;
    r.append(Object.assign(document.createElement('span'), { textContent: label }), ...chips);
    bar.append(r);
    return r;
  };
  // A kind's chip counts its variants.
  rowOf('kind', 'Kind', kinds.map(k => chip(k.id, `${k.label} ${k.variants.length}`, k.id === ui.kind)));
  const variantRow = rowOf('variant', 'Variant', []);
  // A placed prop stands many times along the line; these step through them.
  const instRow = rowOf('inst', 'Instance', [chip('next', 'Next'), chip('place', 'Next place'), chip('first', 'First')]);
  rowOf('light', 'Light', LIGHTS.map(([id, l]) => chip(id, l, id === ui.light)));
  for (const [set, label] of [['turn', 'Turn'], ['swing', 'Swing']]) rowOf(set, label, [chip('on', 'On', ui[set] === 'on'), chip('off', 'Off', ui[set] === 'off')]);
  document.body.append(bar, note);
  // The Variant row lists the current kind's variants.
  function variants() {
    const k = kindNow();
    variantRow.querySelectorAll('button').forEach(b => b.remove());
    ui.variant = '0';
    step.inst = step.place = 0;
    k.variants.forEach((v, i) => variantRow.append(chip(String(i), v.label, i === 0)));
    resetOrbit();
  }
  // Studio is the ride's noon: high, white light.
  const setLight = () => { S.setTime(ui.light === 'studio' ? 'noon' : ui.light, true); };
  for (const row of bar.querySelectorAll<HTMLElement>('.row')) row.addEventListener('click', e => {
    const b = (e.target as Element).closest('button');
    if (!b || b.disabled) return;
    const set = row.dataset.set!, v = b.dataset.v!;
    if (set === 'inst') {
      if (v === 'next') step.inst++;
      if (v === 'place') { step.place++; step.inst = 0; }
      if (v === 'first') step.inst = step.place = 0;
    } else {
      // Reduced motion keeps Turn and Swing off.
      if ((set === 'turn' || set === 'swing') && v === 'on' && still()) return;
      ui[set] = v;
      for (const o of row.querySelectorAll('button')) o.setAttribute('aria-pressed', String(o === b));
    }
    if (set === 'kind') variants();
    if (set === 'variant') step.inst = step.place = 0;
    if (set === 'light') setLight();
    poke();
  });

  /* ---------- the loop: a frame on input and while the table moves ---------- */
  let raf = 0, last = 0, held = false;
  // A solid model turns; a flat part swings.
  const moving = () => !still() && !held && (kindNow().flat ? ui.swing === 'on' : ui.turn === 'on');
  function render(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    // City lab's turn rate.
    if (moving()) { spin += dt * 0.12; sway += dt * 0.5; }
    const k = kindNow(), v = k.variants[+ui.variant], shot = shoot(k, +ui.variant, step.inst, step.place);
    instRow.hidden = !!v.view;
    const s = drawModel(k, v, shot, Math.round(size.w * size.dpr), Math.round(size.h * size.dpr));
    const facts = [`${s.calls} draw calls`, `${s.tris.toLocaleString('en')} triangles`, `framed ${Math.round(shot.view.r * 2)} m across`, `${(wrap(shot.x) / 1000).toFixed(1)} km on the line`];
    if (!v.view) facts.push(`${step.inst % Math.max(1, shot.found) + 1} of ${shot.found} here`);
    if (k.flat) facts.push('a flat part, made for the window');
    note.textContent = shot.ok ? facts.join(' · ') : `${k.label}: none on this line`;
    if (moving() && !document.hidden) raf = requestAnimationFrame(render);
    else last = 0;
  }
  function poke() { if (!raf && !document.hidden) raf = requestAnimationFrame(render); }
  function resize() {
    const r = stage.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
    const dpr = pixelRatio(w, h, { maxDpr: 2, budget: 2.6e6 });
    size = { w, h, dpr };
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    atlas.setSize(Math.round(w * dpr), Math.round(h * dpr));
    poke();
  }

  /* ---------- input: drag to turn, wheel to zoom ---------- */
  // The stage's own handlers lean the head; the sheet takes the events first.
  let drag: { id: number; x: number; y: number } | null = null;
  const stop = (e: Event) => { e.stopImmediatePropagation(); };
  stage.addEventListener('pointerdown', e => {
    if (e.target !== canvas) return;
    stop(e);
    if (e.button > 0) return;
    try { stage.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    held = true;
    stage.classList.add('dragging');
  }, true);
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    stop(e);
    orbit.yaw -= (e.clientX - drag.x) * 0.008;
    orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + (e.clientY - drag.y) * 0.006, -0.15, 1.45);
    drag.x = e.clientX; drag.y = e.clientY;
    poke();
  }, true);
  const end = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; stop(e); drag = null; held = false; stage.classList.remove('dragging'); poke(); };
  stage.addEventListener('pointerup', end, true);
  stage.addEventListener('pointercancel', end, true);
  stage.addEventListener('wheel', e => {
    if (e.target !== canvas) return;
    stop(e);
    e.preventDefault();
    orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * Math.exp(-e.deltaY * 0.0012), 0.25, 12);
    poke();
  }, { capture: true, passive: false });
  // The ride's keys change the weather and the hour; the bench has none.
  addEventListener('keydown', e => { if (!(e.target as Element).closest?.('button, input')) stop(e); }, true);

  /* ---------- start ---------- */
  S.setMode('clear', true);
  S.setExpress(true);
  setLight();
  variants();
  // Reduced motion sets Turn and Swing to Off.
  const calm = () => {
    if (!still()) return;
    for (const set of ['turn', 'swing']) { ui[set] = 'off'; for (const o of bar.querySelectorAll<HTMLElement>(`[data-set="${set}"] button`)) o.setAttribute('aria-pressed', String(o.dataset.v === 'off')); }
  };
  onReducedChange(() => { calm(); poke(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else poke(); });
  new ResizeObserver(resize).observe(stage);
  resize();
  canvas.classList.add('on');
  markReady();
}
