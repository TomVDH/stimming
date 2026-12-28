// The curved stair and the shop front from Blender, and the brick behind them, with their light baked in.
// bake/stair/ makes stair.bin.gz, shop.bin.gz and stairwall.webp. Each light group keeps the toy's own level.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Group, LinearFilter, Mesh, MeshBasicNodeMaterial, NoColorSpace, TextureLoader, Vector3, type Node, type Texture } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CASTS, LEVEL, SODIUM, TUBE, TUBES, rgb } from '../light.ts';
import { LAMPS } from '../measures.ts';
import { ok } from '../color.ts';
import { BRICK } from './brick.ts';
import { M } from './kit.ts';

type N = any;
const { attribute, cameraPosition, clamp, cross, dFdx, dFdy, dot, exp, float, max, min, mix, mrt, mx_noise_float, normalWorldGeometry, normalize, positionWorld, reflect, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

/** One surface of the shop: its colour, its roughness, and how worn, metallic or snowy it is, 0 to 1. */
interface Kind { rgb: number[]; rough: number; wear: number; metal: number; snow: number }
interface Head { verts: number; index: number; lo: number[]; hi: number[]; peak: number[]; wall?: number[]; kinds?: Kind[] }
export interface Model { geometry: BufferGeometry; peak: number[]; wall?: number[] }
export interface Baked { stair: Model; shop: Model; map: Texture }
/** The signs' share, 0 or 1, and the hemisphere's intensity. main.ts sets both. */
export const GLOW = { sign: uniform(1), sky: uniform(.85) };

async function loadModel(name: string): Promise<Model> {
  const pack = await fetch(`./${name}.bin.gz`);
  if (!pack.ok || !pack.body) throw new Error(`${name} did not load.`);
  const raw = await new Response(pack.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(raw).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  const { verts: n, index, lo, hi, peak, wall, kinds } = head;
  let at = 4 + size;
  const order = new Uint32Array(raw, at, index); at += index * 4;
  const place = new Uint16Array(raw, at, n * 3); at += n * 6;
  const way = new Int8Array(raw, at, n * 3); at += n * 3;
  const rest = new Uint8Array(raw, at, n * 6);
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), light = new Uint8Array(n * 4), more = new Uint8Array(n * 4);
  const tint = kinds && new Uint8Array(n * 4);
  for (let i = 0; i < n * 3; i++) {
    position[i] = lo[i % 3] + place[i] / 65535 * (hi[i % 3] - lo[i % 3]);
    normal[i] = way[i] / 127;
  }
  for (let i = 0; i < n; i++) {
    const kind = rest[i * 6 + 5];
    for (let k = 0; k < 4; k++) light[i * 4 + k] = rest[i * 6 + k];
    more[i * 4] = rest[i * 6 + 4];
    if (kinds && tint) {
      const { rgb: c, rough, wear, metal, snow } = kinds[kind];
      // The square root keeps dark paint in eight bits.
      tint.set([...c.map(v => Math.sqrt(v) * 255), rough * 255], i * 4);
      more.set([snow * 255, wear * 255, metal * 255], i * 4 + 1);
    } else if (kind) more[i * 4 + kind] = 255; // Wood, tin or snow. Iron is 0.
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(order, 1));
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('aLight', new BufferAttribute(light, 4, true));
  geometry.setAttribute('aMore', new BufferAttribute(more, 4, true));
  if (tint) geometry.setAttribute('aTint', new BufferAttribute(tint, 4, true));
  return { geometry, peak, wall };
}

export async function loadBaked(): Promise<Baked> {
  const [stair, shop, map] = await Promise.all([loadModel('stair'), loadModel('shop'), new TextureLoader().loadAsync('./stairwall.webp')]);
  map.colorSpace = NoColorSpace;
  map.generateMipmaps = false;
  map.minFilter = map.magFilter = LinearFilter;
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  return { stair, shop, map };
}

const LAMP = new Vector3(LAMPS[0].x, LAMPS[0].y, LAMPS[0].z);
/** The middles of the shop's glass, its light box and its neon. */
const FROM = { tubes: [-4.25, 1.9, .5], sign: [-4.25, 3.1, .5], neon: [-3.26, 2.32, .4] } as const;

/** The five groups at their present level. g holds the baked shares, relief one factor for each. */
function lit(g: N[], up: N, relief: N[]) {
  const shop: N = LEVEL.shop, on = shop.mul(GLOW.sign);
  const hemi = mix(rgb(ok(.58, .03, 265)), rgb(ok(.64, .03, 30)), up.mul(.5).add(.5)).mul(GLOW.sky).div(Math.PI);
  return rgb(SODIUM).mul(LEVEL.street).mul(g[0]).mul(relief[0])
    .add(rgb(TUBE).mul(shop).mul(TUBES).mul(g[1]).mul(relief[1]))
    .add(rgb(ok(.95, .04, 90)).mul(on).mul(g[2]).mul(relief[2]))
    .add(rgb(ok(.65, .24, 27)).mul(on).mul(g[3]).mul(relief[3]))
    .add(hemi.mul(g[4]).mul(relief[4]));
}

/** A lamp's own spot on a glossy skin. eye points to the camera. */
function glint(n: N, eye: N, rough: N, { x, y, z, k }: { x: number; y: number; z: number; k: number }): N {
  const to = vec3(x, y, z).sub(positionWorld).toVar(), l = normalize(to).toVar(), h = normalize(l.add(eye));
  const a2 = rough.pow(4).toVar(), nh = max(dot(n, h), 0), q = nh.mul(nh).mul(a2.sub(1)).add(1);
  // The bowl throws a little light past its cone.
  const cone = smoothstep(Math.cos(1.05), Math.cos(.315), l.y).add(.07);
  return rgb(SODIUM, k).mul(LEVEL.street).mul(a2.div(q.mul(q).mul(Math.PI))).mul(max(dot(n, l), 0)).mul(cone).div(dot(to, to).mul(4));
}
/** Schlick's rise towards a low angle. */
const edge = (n: N, eye: N): N => float(1).sub(max(dot(n, eye), 0)).pow(5);

/** What a dark gloss shows: the street lamp, the shop's glass and its light box. */
function shine(n: N, rough: N): N {
  const eye = normalize(cameraPosition.sub(positionWorld)).toVar(), r = reflect(eye.negate(), n).toVar();
  const fresnel = float(.05).add(edge(n, eye).mul(.95)).toVar(), lamp = glint(n, eye, rough, LAMPS[0]);
  // The ray meets the shop's front here. A rougher skin blurs the edges.
  const t = positionWorld.z.div(max(r.z.negate(), .02)), hit = positionWorld.add(r.mul(t)).toVar(), blur = rough.mul(.55).mul(t).add(.03).toVar();
  const span = (v: N, a: number, b: number) => smoothstep(float(a).sub(blur), float(a).add(blur), v).mul(smoothstep(float(b).sub(blur), float(b).add(blur), v).oneMinus());
  const wide = span(hit.x, -6.3, -2.2).mul(step(.02, r.z.negate())).toVar();
  const glass = rgb(TUBE, 1.15).mul(LEVEL.shop).mul(TUBES).mul(span(hit.y, .7, 2.75));
  const box = rgb(ok(.95, .04, 90), 1.9).mul(LEVEL.shop).mul(GLOW.sign).mul(span(hit.y, 2.82, 3.36));
  return lamp.add(glass.add(box).mul(wide)).mul(fresnel);
}

const finish = (albedo: N, color: N, bounce: number, webgpu: boolean) => {
  const m = new MeshBasicNodeMaterial();
  m.colorNode = color as Node<'vec3'>;
  // The bake holds most of the bounce: the screen's bounce light adds a little.
  if (webgpu) (m as unknown as { mrtNode: unknown }).mrtNode = mrt({ diffuseColor: vec4(albedo.mul(bounce), 1) });
  return m;
};

/** The surface's normal, bent by the slope of a height in metres. */
function bend(v: N): { n: N; base: N } {
  const dx = dFdx(positionWorld), dy = dFdy(positionWorld), base = normalize(normalWorldGeometry).toVar();
  const r1 = cross(dy, base), r2 = cross(base, dx), det = dot(dx, r1);
  return { base, n: normalize(det.abs().mul(base).sub(det.sign().mul(dFdx(v).mul(r1).add(dFdy(v).mul(r2))))).toVar() };
}

function stairMaterial(peak: number[], webgpu: boolean) {
  const a: N = attribute('aLight', 'vec4'), b: N = attribute('aMore', 'vec4'), p: N = positionWorld;
  const g = [a.x, a.y, a.z, a.w, b.x].map((v, k) => v.mul(v).mul(peak[k]));
  const wood = b.y, tin = b.z, snow = b.w, up: N = normalWorldGeometry.y;
  const patch = mx_noise_float(p.mul(vec3(9, 9, 9))).toVar(), fine = mx_noise_float(p.mul(46)).toVar();
  // Old black paint: grey where it is worn, and rust in the damp places.
  const rust = smoothstep(.2, .9, mx_noise_float(p.mul(3.1)).add(fine.mul(.25)));
  const iron = mix(vec3(.036, .037, .041), vec3(.062, .034, .02), rust.mul(.6));
  const plank = mix(vec3(.105, .086, .068), vec3(.185, .16, .132), mx_noise_float(p.mul(vec3(14, 60, 14))).mul(.5).add(.5));
  const hard = mix(mix(iron, plank, wood), vec3(.023, .069, .046), tin);
  // Fine snow stays on whatever faces up.
  const dust = smoothstep(.45, .95, up.add(fine.mul(.14)).add(patch.mul(.18))).mul(.6).mul(snow.oneMinus()).toVar();
  const white = rgb(M.snow.color as never);
  const albedo = mix(mix(hard, white, dust), white, snow).toVar();
  // Grain on the snow, from the slope of a fine noise.
  const v = mx_noise_float(p.mul(85)).mul(.0016).mul(snow.add(dust.mul(.5)));
  const { n, base } = bend(v);
  const toLamp = normalize(vec3(LAMP.x, LAMP.y, LAMP.z).sub(p));
  const near = (l: N) => clamp(float(1).add(dot(n.sub(base), l).mul(1.6)), .5, 1.6);
  const way = (k: keyof typeof FROM) => near(normalize(vec3(...FROM[k]).sub(p)));
  const light = lit(g, up, [near(toLamp), way('tubes'), way('sign'), way('neon'), near(vec3(0, 1, 0))]);
  const gloss = shine(n, mix(mix(float(.36), .42, tin), .75, wood).add(rust.mul(.25))).mul(dust.oneMinus()).mul(snow.oneMinus()).mul(wood.mul(.7).oneMinus());
  // Light runs on inside snow and fills its own shade.
  const deep = mix(float(1), 1.85, snow);
  return finish(albedo, albedo.mul(light).mul(deep).add(gloss), .3, webgpu);
}

function shopMaterial(peak: number[], webgpu: boolean) {
  const a: N = attribute('aLight', 'vec4'), b: N = attribute('aMore', 'vec4'), t: N = attribute('aTint', 'vec4'), p: N = positionWorld;
  const g = [a.x, a.y, a.z, a.w, b.x].map((v, k) => v.mul(v).mul(peak[k]));
  const snow = b.y, wear = b.z, metal = b.w, solid = snow.oneMinus(), up: N = normalWorldGeometry.y;
  const patch = mx_noise_float(p.mul(9)).toVar(), fine = mx_noise_float(p.mul(46)).toVar();
  // Boots, salt and shovels wear the paint most near the walk.
  const low = smoothstep(.2, 1, p.y.add(patch.mul(.12))).oneMinus().toVar();
  const chip = smoothstep(.4, .52, patch.mul(.7).add(fine.mul(.55)).add(low.mul(.07))).mul(wear);
  const run = mx_noise_float(p.mul(vec3(23, 1.3, 23))).mul(.5).add(.5);
  let skin = mix(t.rgb.mul(t.rgb), vec3(.105, .088, .068), chip).mul(mix(float(1), run.mul(.45).add(.68), wear));
  skin = mix(skin, vec3(.36, .35, .33), low.mul(smoothstep(-.2, 1.1, fine.mul(.22).add(run))).mul(min(wear, 1)).mul(.4));
  // Fine snow stays on whatever faces up.
  const dust = smoothstep(.6, .97, up.add(fine.mul(.14)).add(patch.mul(.2))).mul(.55).mul(solid).toVar();
  const albedo = mix(skin, rgb(M.snow.color as never), max(snow, dust)).toVar();
  // Old paint is thick: its brush marks bend the light. Snow has grain.
  const lumps = fine.mul(.00035).add(patch.mul(.0009)).sub(chip.mul(.0007)).mul(wear);
  const { n, base } = bend(lumps.add(mx_noise_float(p.mul(85)).mul(.0016).mul(snow)));
  const near = (l: N) => clamp(float(1).add(dot(n.sub(base), l).mul(1.6)), .5, 1.6);
  const lamp = near(normalize(vec3(LAMP.x, LAMP.y, LAMP.z).sub(p))), out = near(normalize(base.add(vec3(0, -.3, 0))));
  const deep = mix(float(1), 1.45, snow);
  const light = lit(g, up, [lamp, out, out, out, near(vec3(0, 1, 0))]).mul(deep);
  // A gloss shows the lit snow below it, the lamps and the dull sky.
  const eye = normalize(cameraPosition.sub(p)).toVar(), r = reflect(eye.negate(), n).toVar(), rough = t.w.add(chip.mul(.3)).min(1).toVar();
  const walk = rgb(TUBE, .5).mul(TUBES).add(rgb(ok(.95, .04, 90), .26).mul(GLOW.sign)).mul(LEVEL.shop).add(rgb(SODIUM, .07).mul(LEVEL.street));
  const seen = walk.mul(smoothstep(-.75, .06, r.y).oneMinus()).div(p.y.max(0).mul(.35).add(1)).add(rgb(ok(.3, .03, 30), .5).mul(LEVEL.sky).mul(smoothstep(-.1, .5, r.y)));
  const f0 = mix(vec3(.04), t.rgb.mul(t.rgb).mul(3.4), metal), fresnel = f0.add(f0.oneMinus().mul(edge(n, eye)).mul(rough.oneMinus()));
  const gloss = seen.mul(g[4].clamp(.15, 1)).mul(rough.mul(.55).oneMinus()).add(glint(n, eye, rough, LAMPS[0])).add(glint(n, eye, rough, LAMPS[2]));
  return finish(albedo, albedo.mul(light).mul(metal.mul(.55).mul(dust.oneMinus()).oneMinus()).add(gloss.mul(fresnel).mul(solid).mul(dust.oneMinus())), .3, webgpu);
}

function wallMaterial(map: Texture, peak: number[], webgpu: boolean) {
  const st = vec2(positionWorld.x.add(9.5).div(9.5), positionWorld.y.div(7.2)).clamp(.002, .998).toVar();
  const tile = (x: number, y: number, w: number, h: number, k: number) => { const v = texture(map, st.mul(vec2(w, h)).add(vec2(x, y))).r; return v.mul(v).mul(peak[k]); };
  const g = [tile(0, .5, 1, .5, 0), tile(0, .25, .5, .25, 1), tile(.5, .25, .5, .25, 2), tile(0, 0, .5, .25, 3), tile(.5, 0, .5, .25, 4)];
  const { map: clay, normalMap: bumps, aoMap: pores, color } = BRICK.shop;
  // The wall faces +z, so its tangent frame is the world's.
  const n = bumps ? normalize(texture(bumps, uv()).xyz.mul(2).sub(1)).toVar() : vec3(0, 0, 1);
  const albedo = (clay ? texture(clay, uv()).rgb : vec3(1)).mul(rgb(color)).toVar(), open = pores ? texture(pores, uv()).r : float(1);
  const near = (at: N) => { const l = normalize(at.sub(positionWorld)).toVar(); return clamp(dot(n, l).div(max(l.z, .16)), 0, 2.2).mul(.75).add(.25); };
  const way = (k: keyof typeof FROM) => near(vec3(...FROM[k]));
  const light = lit(g, n.y, [near(vec3(LAMP.x, LAMP.y, LAMP.z)), way('tubes'), way('sign'), way('neon'), open]);
  // The side wall round the corner has no baked bounce: this keeps the two in step.
  return finish(albedo, albedo.mul(light).mul(.68), .5, webgpu);
}

/** Takes the brick that faces the front street out of the merged walls, as a mesh of its own. */
function frontOf(walls: Mesh): Mesh {
  const from = walls.geometry, p = from.attributes.position, n = from.attributes.normal, mine: number[] = [], rest: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    let front = true;
    for (let k = i; k < i + 3; k++) front &&= n.getZ(k) > .99 && Math.abs(p.getZ(k)) < .003 && p.getX(k) > -9.51 && p.getX(k) < .01;
    (front ? mine : rest).push(i, i + 1, i + 2);
  }
  const cut = (list: number[]) => {
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(from.attributes)) {
      const w = a.itemSize, to = new Float32Array(list.length * w);
      list.forEach((v, i) => { for (let k = 0; k < w; k++) to[i * w + k] = a.array[v * w + k]; });
      g.setAttribute(name, new BufferAttribute(to, w));
    }
    return g;
  };
  const front = walls.clone();
  front.geometry = cut(mine);
  walls.geometry = cut(rest);
  from.dispose();
  return front;
}

export interface Trial { set(blender: boolean): void; readonly blender: boolean; meshes: Mesh[] }
/** Puts the Blender stair and shop front beside today's. set() shows one pair. */
export function bakedFront(street: Group, today: Group, shop: Group, shell: Group, { stair, shop: front, map }: Baked, webgpu: boolean): Trial {
  const steps = new Mesh(stair.geometry, stairMaterial(stair.peak, webgpu)), shopfront = new Mesh(front.geometry, shopMaterial(front.peak, webgpu));
  steps.castShadow = shopfront.castShadow = true;
  // The shop's beams throw the stair's shadow on the walk.
  steps.layers.enable(CASTS);
  const walls = street.children.find((o): o is Mesh => o instanceof Mesh && o.material === BRICK.shop);
  if (!walls) throw new Error('The brick front is missing.');
  const live = frontOf(walls), baked = new Mesh(live.geometry, wallMaterial(map, stair.wall ?? stair.peak, webgpu));
  street.add(steps, live, baked);
  shop.add(shopfront);
  let blender = true;
  const set = (on: boolean) => {
    blender = on;
    steps.visible = baked.visible = shopfront.visible = on;
    today.visible = live.visible = shell.visible = !on;
  };
  set(true);
  return { set, meshes: [steps, shopfront, baked], get blender() { return blender; } };
}
