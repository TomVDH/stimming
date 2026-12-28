// The curved stair from Blender, and the brick front behind it, with their light baked in.
// bake/stair/ makes stair.bin.gz and stairwall.webp. Each light group keeps the toy's own level.
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Group, LinearFilter, Mesh, MeshBasicNodeMaterial, NoColorSpace, TextureLoader, Vector3, type Node, type Texture } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CASTS, LEVEL, SODIUM, TUBE, TUBES, rgb } from '../light.ts';
import { LAMPS } from '../measures.ts';
import { ok } from '../color.ts';
import { BRICK } from './brick.ts';
import { M } from './kit.ts';

type N = any;
const { attribute, cameraPosition, clamp, cross, dFdx, dFdy, dot, exp, float, max, min, mix, mrt, mx_noise_float, normalWorldGeometry, normalize, positionWorld, reflect, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

interface Head { verts: number; index: number; lo: number[]; hi: number[]; peak: number[] }
export interface Baked { geometry: BufferGeometry; map: Texture; peak: number[] }
/** The signs' share, 0 or 1, and the hemisphere's intensity. main.ts sets both. */
export const GLOW = { sign: uniform(1), sky: uniform(.85) };

export async function loadStair(): Promise<Baked> {
  const [pack, map] = await Promise.all([fetch('./stair.bin.gz'), new TextureLoader().loadAsync('./stairwall.webp')]);
  if (!pack.ok || !pack.body) throw new Error('The stair did not load.');
  const raw = await new Response(pack.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(raw).getUint32(0, true), head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size)));
  const { verts: n, index, lo, hi, peak } = head;
  let at = 4 + size;
  const order = new Uint32Array(raw, at, index); at += index * 4;
  const place = new Uint16Array(raw, at, n * 3); at += n * 6;
  const way = new Int8Array(raw, at, n * 3); at += n * 3;
  const rest = new Uint8Array(raw, at, n * 6);
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), light = new Uint8Array(n * 4), more = new Uint8Array(n * 4);
  for (let i = 0; i < n * 3; i++) {
    position[i] = lo[i % 3] + place[i] / 65535 * (hi[i % 3] - lo[i % 3]);
    normal[i] = way[i] / 127;
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) light[i * 4 + k] = rest[i * 6 + k];
    more[i * 4] = rest[i * 6 + 4];
    // One byte a kind: iron, wood, tin, snow.
    more[i * 4 + 1 + Math.min(2, rest[i * 6 + 5] - 1)] = rest[i * 6 + 5] ? 255 : 0;
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(order, 1));
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('aLight', new BufferAttribute(light, 4, true));
  geometry.setAttribute('aMore', new BufferAttribute(more, 4, true));
  map.colorSpace = NoColorSpace;
  map.generateMipmaps = false;
  map.minFilter = map.magFilter = LinearFilter;
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  return { geometry, map, peak };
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

/** What a dark gloss shows: the street lamp, the shop's glass and its light box. */
function shine(n: N, rough: N): N {
  const eye = normalize(cameraPosition.sub(positionWorld)).toVar(), r = reflect(eye.negate(), n).toVar();
  const fresnel = float(.05).add(float(.95).mul(float(1).sub(max(dot(n, eye), 0)).pow(5))).toVar();
  const to = vec3(LAMP.x, LAMP.y, LAMP.z).sub(positionWorld).toVar(), d2 = dot(to, to), l = normalize(to).toVar(), h = normalize(l.add(eye));
  const a2 = rough.pow(4).toVar(), nh = max(dot(n, h), 0), q = nh.mul(nh).mul(a2.sub(1)).add(1);
  // The bowl throws a little light past its cone.
  const cone = smoothstep(Math.cos(1.05), Math.cos(.315), l.y).add(.07);
  const lamp = rgb(SODIUM, LAMPS[0].k).mul(LEVEL.street).mul(a2.div(q.mul(q).mul(Math.PI))).mul(max(dot(n, l), 0)).mul(cone).div(d2.mul(4));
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
  const dx = dFdx(p), dy = dFdy(p), base = normalize(normalWorldGeometry).toVar();
  const r1 = cross(dy, base), r2 = cross(base, dx), det = dot(dx, r1);
  const n = normalize(det.abs().mul(base).sub(det.sign().mul(dFdx(v).mul(r1).add(dFdy(v).mul(r2))))).toVar();
  const toLamp = normalize(vec3(LAMP.x, LAMP.y, LAMP.z).sub(p));
  const near = (l: N) => clamp(float(1).add(dot(n.sub(base), l).mul(1.6)), .5, 1.6);
  const way = (k: keyof typeof FROM) => near(normalize(vec3(...FROM[k]).sub(p)));
  const light = lit(g, up, [near(toLamp), way('tubes'), way('sign'), way('neon'), near(vec3(0, 1, 0))]);
  const gloss = shine(n, mix(mix(float(.36), .42, tin), .75, wood).add(rust.mul(.25))).mul(dust.oneMinus()).mul(snow.oneMinus()).mul(wood.mul(.7).oneMinus());
  // Light runs on inside snow and fills its own shade.
  const deep = mix(float(1), 1.85, snow);
  return finish(albedo, albedo.mul(light).mul(deep).add(gloss), .3, webgpu);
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
  return finish(albedo, albedo.mul(light), .7, webgpu);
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

export interface Trial { set(blender: boolean): void; readonly blender: boolean; mesh: Mesh }
/** Puts the Blender stair beside today's. set() shows one of them. */
export function bakedStair(street: Group, today: Group, { geometry, map, peak }: Baked, webgpu: boolean): Trial {
  const mesh = new Mesh(geometry, stairMaterial(peak, webgpu));
  // The shop's beams throw its shadow on the walk.
  mesh.castShadow = true;
  mesh.layers.enable(CASTS);
  const walls = street.children.find((o): o is Mesh => o instanceof Mesh && o.material === BRICK.shop);
  if (!walls) throw new Error('The brick front is missing.');
  const live = frontOf(walls), baked = new Mesh(live.geometry, wallMaterial(map, peak, webgpu));
  street.add(mesh, live, baked);
  let blender = true;
  const set = (on: boolean) => {
    blender = on;
    mesh.visible = baked.visible = on;
    today.visible = live.visible = !on;
  };
  set(true);
  return { set, mesh, get blender() { return blender; } };
}
