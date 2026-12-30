// The curved stair, the shop front, the street objects and the cars from Blender, under shared/bakedlight-tsl.ts.
// bake/stair/ makes the four packs and stairwall.webp. Each light group keeps the toy's own level.
import * as GPU from 'three/webgpu';
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicNodeMaterial, type Node, type Texture } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { BAKEDLIGHT_FX } from '../../../shared/bakedlight-fx.js';
import { loadBaked as loadPack, loadSheet, makeBakedLight, type BakedLight, type BakedPack } from '../../../shared/bakedlight-tsl.js';
import { fxRows, fxValues } from '../../../shared/fxrows.js';
import { CASTS, LEVEL, SODIUM, TUBE, TUBES, rgb } from '../light.ts';
import { CUT, LAMPS } from '../measures.ts';
import { ok } from '../color.ts';
import { roofSites, type Site } from '../snow/crystals.ts';
import { BRICK } from './brick.ts';
import { M } from './kit.ts';
import { HINGE } from './shop.ts';

type N = any;
const { attribute, cameraPosition, cross, dFdx, dFdy, dot, float, length, max, min, mix, mx_noise_float, normalWorldGeometry, normalize, positionWorld, reflect, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

/** One surface of the shop: its colour, its roughness, and how worn, metallic or snowy it is, 0 to 1. */
interface Kind { rgb: number[]; rough: number; wear: number; metal: number; snow: number }
export interface Baked { stair: BakedPack; shop: BakedPack; street: BakedPack; cars: BakedPack; map: Texture }
/** The light box's and the neon's share, 0 to 1, and the hemisphere's intensity. */
export const GLOW = { sign: uniform(1), neon: uniform(1), sky: uniform(.85) };

/** Gives each vertex its surface: aMore for the stair, aMore and aTint for the shop. */
function dress({ geometry, head, surface }: BakedPack) {
  const kinds = head.kinds as Kind[] | undefined, n = head.verts, more = new Uint8Array(n * 4), tint = kinds && new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (kinds && tint) {
      const { rgb: c, rough, wear, metal, snow } = kinds[surface[i]];
      // The square root keeps dark paint in eight bits.
      tint.set([...c.map(v => Math.sqrt(v) * 255), rough * 255], i * 4);
      more.set([snow * 255, wear * 255, metal * 255], i * 4);
    } else if (surface[i]) more[i * 4 + surface[i] - 1] = 255; // Wood, tin or snow. Iron is 0.
  }
  geometry.setAttribute('aMore', new BufferAttribute(more, 4, true));
  if (tint) geometry.setAttribute('aTint', new BufferAttribute(tint, 4, true));
}

/** A phone can lose one download: this tries it once more. */
const twice = <T>(load: () => Promise<T>) => load().catch(load);
export async function loadBaked(): Promise<Baked> {
  const [stair, shop, street, cars, map] = await Promise.all([...['stair', 'shop', 'street', 'cars'].map(id => twice(() => loadPack(GPU, `./${id}.bin.gz`))), twice(() => loadSheet(GPU, './stairwall.webp'))] as [Promise<BakedPack>, Promise<BakedPack>, Promise<BakedPack>, Promise<BakedPack>, Promise<Texture>]);
  dress(stair);
  dress(shop);
  dress(street);
  dress(cars);
  return { stair, shop, street, cars, map };
}

/** The crystals on the snow of the Blender cars. */
export function carSites({ cars }: Baked): Site[] {
  const { geometry, head, surface } = cars, kinds = head.kinds as Kind[], at = geometry.getAttribute('position').array, index = geometry.index!.array;
  const sites: Site[] = [], xyz: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    if (kinds[surface[index[i]]].snow < .5) continue;
    for (let k = 0; k < 3; k++) xyz.push(...at.subarray(index[i + k] * 3, index[i + k] * 3 + 3));
  }
  roofSites(sites, xyz, true);
  return sites;
}

/** The light's groups: the near lamp, the shop's glass, its light box, its neon, and the sky. */
const GROUPS = {
  street: { from: [LAMPS[0].x, LAMPS[0].y, LAMPS[0].z] }, tubes: { from: [-4.25, 1.9, .5] }, sign: { from: [-4.25, 3.1, .5] }, neon: { from: [-3.26, 2.32, .4] },
  sky: { sky: true },
} as const;
const BOX = ok(.95, .04, 90), NEON = ok(.65, .24, 27), ABOVE = ok(.64, .03, 30), BELOW = ok(.58, .03, 265);
/** Shared Baked light, with this toy's values. */
export const LIGHT: BakedLight = makeBakedLight({ THREE: GPU, TSL }, { groups: GROUPS });
const VALUES: Record<string, number> = fxValues(BAKEDLIGHT_FX, 'depanneur');
LIGHT.set(VALUES);
/** The module's group in the Dev sheet. */
export const bakedRows = (wake: () => void) => fxRows(BAKEDLIGHT_FX, VALUES, () => { LIGHT.set(VALUES); wake(); });
/** Hands the toy's levels to the baked light. */
export function tellBaked() {
  const shop = LEVEL.shop.value;
  LIGHT.level('street', { colour: SODIUM, k: LEVEL.street.value });
  LIGHT.level('tubes', { colour: TUBE, k: shop * TUBES.value });
  LIGHT.level('sign', { colour: BOX, k: shop * GLOW.sign.value });
  LIGHT.level('neon', { colour: NEON, k: shop * GLOW.neon.value });
  LIGHT.level('sky', { colour: ABOVE, ground: BELOW, k: GLOW.sky.value / Math.PI });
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

/** The glass and the light boxes on both streets, as a ray r from here meets them. A rougher skin blurs their edges. */
function windows(r: N, rough: N): N {
  const p: N = positionWorld;
  const wall = (out: N, way: N, along: N, run: N) => {
    const t = out.max(0).div(max(way.negate(), .02)), hit = along.add(run.mul(t)), high = p.y.add(r.y.mul(t)), blur = rough.mul(.55).mul(t).add(.03).toVar();
    const span = (v: N, a: number, b: number) => smoothstep(float(a).sub(blur), float(a).add(blur), v).mul(smoothstep(float(b).sub(blur), float(b).add(blur), v).oneMinus());
    const glass = rgb(TUBE, 1.15).mul(TUBES).mul(span(high, .7, 2.75)), box = rgb(ok(.95, .04, 90), 1.9).mul(GLOW.sign).mul(span(high, 2.82, 3.36));
    return glass.add(box).mul(span(hit, -6.3, -2.2)).mul(step(.02, way.negate()));
  };
  return wall(p.z, r.z, p.x, r.x).add(wall(p.x, r.x, p.z, r.z)).mul(LEVEL.shop);
}

/** gain is this surface's part of Bounce share: the bake holds most of the bounce. */
const finish = (albedo: N, color: N, webgpu: boolean, gain = 1) => {
  const m = new MeshBasicNodeMaterial();
  m.colorNode = color as Node<'vec3'>;
  if (webgpu) (m as unknown as { mrtNode: unknown }).mrtNode = LIGHT.bounce(albedo, gain);
  return m;
};

/** The surface's normal, bent by the slope of a height in metres. */
function bend(v: N): { n: N; base: N } {
  const dx = dFdx(positionWorld), dy = dFdy(positionWorld), base = normalize(normalWorldGeometry).toVar();
  const r1 = cross(dy, base), r2 = cross(base, dx), det = dot(dx, r1);
  return { base, n: normalize(det.abs().mul(base).sub(det.sign().mul(dFdx(v).mul(r1).add(dFdy(v).mul(r2))))).toVar() };
}

function stairMaterial(pack: BakedPack, webgpu: boolean) {
  const b: N = attribute('aMore', 'vec4'), p: N = positionWorld;
  const wood = b.x, tin = b.y, snow = b.z, up: N = normalWorldGeometry.y;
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
  const light = LIGHT.light({ shares: LIGHT.shares(pack), normal: n, base, up });
  const gloss = shine(n, mix(mix(float(.36), .42, tin), .75, wood).add(rust.mul(.25))).mul(dust.oneMinus()).mul(snow.oneMinus()).mul(wood.mul(.7).oneMinus());
  // Light runs on inside snow and fills its own shade.
  const deep = mix(float(1), 1.85, snow);
  return finish(albedo, albedo.mul(light).mul(deep).add(gloss), webgpu);
}

/** front: the shop's own walls. Its light reaches them from in front, a little from below. salt: a film of road salt, 0 to 1. */
function paintMaterial(pack: BakedPack, webgpu: boolean, front: boolean, salt = 0) {
  const g = LIGHT.shares(pack), b: N = attribute('aMore', 'vec4'), t: N = attribute('aTint', 'vec4'), p: N = positionWorld;
  const snow = b.x, wear = b.y, metal = b.z, solid = snow.oneMinus(), up: N = normalWorldGeometry.y;
  const patch = mx_noise_float(p.mul(9)).toVar(), fine = mx_noise_float(p.mul(46)).toVar();
  // Boots, salt and shovels wear the paint most near the walk.
  const low = smoothstep(.2, 1, p.y.add(patch.mul(.12))).oneMinus().toVar();
  const chip = smoothstep(.4, .52, patch.mul(.7).add(fine.mul(.55)).add(low.mul(.07))).mul(wear);
  const run = mx_noise_float(p.mul(vec3(23, 1.3, 23))).mul(.5).add(.5);
  let skin = mix(t.rgb.mul(t.rgb), vec3(.105, .088, .068), chip).mul(mix(float(1), run.mul(.45).add(.68), wear));
  skin = mix(skin, vec3(.36, .35, .33), low.mul(smoothstep(-.2, 1.1, fine.mul(.22).add(run))).mul(min(wear, 1).mul(.4).add(uniform(salt * .55))));
  // Fine snow stays on whatever faces up.
  const dust = smoothstep(.6, .97, up.add(fine.mul(.14)).add(patch.mul(.2))).mul(.55).mul(solid).mul(front ? 1 : smoothstep(0, .08, wear)).toVar();
  const albedo = mix(skin, rgb(M.snow.color as never), max(snow, dust)).toVar();
  // Old paint is thick: its brush marks bend the light. Snow has grain.
  const lumps = fine.mul(.00035).add(patch.mul(.0009)).sub(chip.mul(.0007)).mul(wear);
  const { n, base } = bend(lumps.add(mx_noise_float(p.mul(85)).mul(.0016).mul(snow)));
  const out = normalize(base.add(vec3(0, -.3, 0)));
  const deep = mix(float(1), 1.45, snow);
  const light = LIGHT.light({ shares: g, normal: n, base, up, toward: front ? { tubes: out, sign: out, neon: out } : {} }).mul(deep);
  // A gloss shows the lit snow below it, the lamps and the dull sky.
  const eye = normalize(cameraPosition.sub(p)).toVar(), r = reflect(eye.negate(), n).toVar(), rough = t.w.add(chip.mul(.3)).min(1).toVar();
  // The shop lights the snow close to its own fronts only.
  const away = length(max(p.xz, 0).add(max(p.xz.negate().sub(6.3), 0))), near = front ? float(1) : float(1).div(away.mul(away).mul(.16).add(1));
  const walk = rgb(TUBE, .5).mul(TUBES).add(rgb(ok(.95, .04, 90), .26).mul(GLOW.sign)).mul(LEVEL.shop).mul(near).add(rgb(SODIUM, .07).mul(LEVEL.street));
  const seen = walk.mul(smoothstep(-.75, .06, r.y).oneMinus()).div(p.y.max(0).mul(.35).add(1)).add(rgb(ok(.3, .03, 30), .5).mul(LEVEL.sky).mul(smoothstep(-.1, .5, r.y)));
  // Out in the street a gloss shows the shop's two lit fronts too.
  const panes = front ? vec3(0) : windows(r, rough);
  const f0 = mix(vec3(.04), t.rgb.mul(t.rgb).mul(3.4), metal), fresnel = f0.add(f0.oneMinus().mul(edge(n, eye)).mul(rough.oneMinus()));
  const gloss = seen.mul(g.sky.clamp(.15, 1)).add(panes).mul(rough.mul(.55).oneMinus()).add(LAMPS.filter((_, i) => !front || i % 2 === 0).map(l => glint(n, eye, rough, l)).reduce((a, b) => a.add(b)));
  return finish(albedo, albedo.mul(light).mul(metal.mul(.55).mul(dust.oneMinus()).oneMinus()).add(gloss.mul(fresnel).mul(solid).mul(dust.oneMinus())), webgpu);
}

function wallMaterial(map: Texture, pack: BakedPack, webgpu: boolean) {
  const g = LIGHT.sheet(map, pack.head, vec2(positionWorld.x.add(9.5).div(9.5), positionWorld.y.div(7.2)));
  const { map: clay, normalMap: bumps, aoMap: pores, color } = BRICK.shop;
  // The wall faces +z, so its tangent frame is the world's.
  const n = bumps ? normalize(texture(bumps, uv()).xyz.mul(2).sub(1)).toVar() : vec3(0, 0, 1);
  const albedo = (clay ? texture(clay, uv()).rgb : vec3(1)).mul(rgb(color)).toVar(), open = pores ? texture(pores, uv()).r : float(1);
  const light = LIGHT.light({ shares: g, normal: n, base: vec3(0, 0, 1), up: n.y, relief: { sky: open }, steep: true });
  // The side wall round the corner has no baked bounce: this keeps the two in step.
  return finish(albedo, albedo.mul(light).mul(.68), webgpu, 5 / 3);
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

/** Takes the door out of the shop front, as a geometry of its own. */
function leafOf(front: BufferGeometry): BufferGeometry {
  const p = front.getAttribute('position'), index = front.index!, mine: number[] = [], rest: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    let lo = 9, out = -9, on = true;
    for (let k = i; k < i + 3; k++) {
      const v = index.getX(k), a = p.getX(v) + CUT / 2, b = p.getZ(v) + CUT / 2, x = (a - b) * Math.SQRT1_2, y = p.getY(v), z = (a + b) * Math.SQRT1_2;
      on &&= Math.abs(x) < .5015 && y > .323 && y < 2.547 && z > -.05 && z < .14;
      lo = Math.min(lo, y); out = Math.max(out, z);
    }
    // The moulding of the header hangs in front of the door's top edge.
    (on && !(lo > 2.53 && out > .0405) ? mine : rest).push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  }
  const leaf = new BufferGeometry();
  for (const [name, a] of Object.entries(front.attributes)) leaf.setAttribute(name, a);
  leaf.setIndex(mine);
  front.setIndex(rest);
  return leaf;
}

/** A pack as two meshes. key names the range of its last part. */
function split(pack: BakedPack, key: string, webgpu: boolean, salt = 0): [Mesh, Mesh] {
  const [from, count] = pack.head[key] as [number, number], paint = paintMaterial(pack, webgpu, false, salt), last = new BufferGeometry();
  last.setIndex(pack.geometry.index);
  for (const [name, a] of Object.entries(pack.geometry.attributes)) last.setAttribute(name, a);
  last.setDrawRange(from, count);
  pack.geometry.setDrawRange(0, from);
  return [new Mesh(pack.geometry, paint), new Mesh(last, paint)];
}

export interface Front { /** The door, on its hinge. */ door: Group; set(blender: boolean): void; /** Hands the levels on again. */ tell(): void; readonly blender: boolean; meshes: Mesh[] }
/** Puts the Blender parts in the street. set(false) shows the old parts, which today holds. */
export function bakedFront(street: Group, today: Group[], shop: Group, { stair, shop: front, street: kerb, cars, map }: Baked, webgpu: boolean): Front {
  const steps = new Mesh(stair.geometry, stairMaterial(stair, webgpu)), paint = paintMaterial(front, webgpu, true), shopfront = new Mesh(front.geometry, paint);
  const door = new Group(), leaf = new Mesh(leafOf(front.geometry), paint);
  door.position.set((HINGE - CUT * Math.SQRT1_2) * Math.SQRT1_2, 0, (-HINGE - CUT * Math.SQRT1_2) * Math.SQRT1_2);
  leaf.position.copy(door.position).negate();
  door.add(leaf);
  // Two packs end with what stands in the shop's beams: the bin bags, and the near car.
  const [things, bags] = split(kerb, 'bags', webgpu), [row, car] = split(cars, 'near', webgpu, .5);
  const set3d = [steps, shopfront, leaf, things, bags, row, car];
  for (const m of set3d) m.castShadow = true;
  // The shop's beams throw these shadows on the walk.
  for (const m of [steps, bags, car]) m.layers.enable(CASTS);
  const walls = street.children.find((o): o is Mesh => o instanceof Mesh && o.material === BRICK.shop);
  if (!walls) throw new Error('The brick front is missing.');
  const live = frontOf(walls), baked = new Mesh(live.geometry, wallMaterial(map, stair, webgpu));
  street.add(steps, things, bags, row, car, live, baked);
  shop.add(shopfront, door);
  let blender = true;
  const set = (on: boolean) => {
    blender = on;
    for (const m of [...set3d, baked]) m.visible = on;
    for (const o of [...today, live]) o.visible = !on;
  };
  set(true);
  tellBaked();
  return { door, set, tell: tellBaked, meshes: [...set3d, baked], get blender() { return blender; } };
}
