// Baked light on WebGPURenderer, in TSL: a still part carries the light that Blender worked out for it.
// Each lamp group keeps its own share, so its level and colour change live. tools/bakedlight/ makes the packs.
// It draws on WebGPU and on the WebGL2 backend. The toy passes three.js in; this file imports none.
//
// Use:
//   const pack = await loadBaked(THREE, './shop.bin.gz');
//   const baked = makeBakedLight({ THREE, TSL }, { groups: { street: { from: [-11.6, 7, 5.5] }, sky: { sky: true } } });
//   baked.set(fxValues(BAKEDLIGHT_FX, toy));
//   material.colorNode = albedo.mul(baked.light({ shares: baked.shares(pack), normal }));  // MeshBasicNodeMaterial
//   material.mrtNode = baked.bounce(albedo);        // only with Screen-space GI
//   baked.level('street', { colour, k: 0.8 });      // on a change
// A baked surface shows no live shadow. It can still throw one: mesh.castShadow = true.
import type * as GPU from 'three/webgpu';
import type { BufferGeometry, Texture } from 'three/webgpu';
import { BAKEDLIGHT_FX, readPack, type BakedLightValues, type PackHead } from './bakedlight-fx.js';
import type { Signals } from './signals.js';

type N = any;
type Three = Pick<typeof GPU, 'BufferAttribute' | 'BufferGeometry' | 'ClampToEdgeWrapping' | 'LinearFilter' | 'NoColorSpace' | 'TextureLoader' | 'Vector3'>;
type Point = readonly [x: number, y: number, z: number];
/** A linear colour. A three.js Color fits. */
export type Rgb = { readonly r: number; readonly g: number; readonly b: number } | readonly number[];

export interface BakedPack {
  /** position, normal, aLight and, past four groups, aLight2. */
  geometry: BufferGeometry;
  head: PackHead;
  /** Each vertex's surface number. */
  surface: Uint8Array;
}
/** One lamp group. */
export interface BakedGroup {
  /** The middle of its lamps, in metres. Bumps lean to it. A group with none leans up. */
  from?: Point;
  /** The light of the whole sky: colour from above, ground from below. */
  sky?: boolean;
}
export interface Lit {
  /** Each group's share: shares() or sheet(). */
  shares: Record<string, N>;
  /** The surface's normal with its bumps, in the world. */
  normal?: N;
  /** The normal with no bumps. */
  base?: N;
  /** How far up the surface faces, -1 to 1: it mixes the sky's two colours. */
  up?: N;
  /** The way to a group's light, where from is not good enough. */
  toward?: Record<string, N>;
  /** A group's own relief, in place of the module's. */
  relief?: Record<string, N>;
  /** True takes the full slope to each lamp: for brick and other flat walls with a normal map. */
  steep?: boolean;
}
export interface BakedLight {
  set(values: Partial<BakedLightValues>): void;
  /** colour is linear. k is the group's level. ground is the sky's light from below: absent, a new colour sets it too. */
  level(group: string, to: { colour?: Rgb; ground?: Rgb; k?: number }): void;
  /** Reads lamps, one level for all the lamp groups, and ambient, the sky's colour. */
  take(now: Signals): void;
  /** The shares on the vertices of a pack. */
  shares(pack: BakedPack): Record<string, N>;
  /** The shares in an image. at runs 0 to 1 over the wall. */
  sheet(map: Texture, head: PackHead, at: N): Record<string, N>;
  /** The light on the surface, linear. Multiply it by the surface's colour. */
  light(lit: Lit): N;
  /** The output that Screen-space GI reads. gain scales Bounce share for one surface. */
  bounce(albedo: N, gain?: number): N;
  /** Frees the packs and the images that it read. */
  dispose(): void;
}

/** Loads a pack that tools/bakedlight wrote. */
export async function loadBaked(THREE: Three, url: string): Promise<BakedPack> {
  const got = await fetch(url);
  if (!got.ok || !got.body) throw new Error(`Baked light: ${url} did not load.`);
  const { head, index, position, normal, light, surface } = readPack(await new Response(got.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const geometry = new THREE.BufferGeometry(), n = head.verts, k = head.groups.length;
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  for (let part = 0; part * 4 < k; part++) {
    // WebGPU has no attribute of three bytes: each one holds four.
    const four = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4 && part * 4 + j < k; j++) four[i * 4 + j] = light[i * k + part * 4 + j];
    geometry.setAttribute(part ? 'aLight2' : 'aLight', new THREE.BufferAttribute(four, 4, true));
  }
  return { geometry, head, surface };
}

/** Loads the image with a wall's light. */
export async function loadSheet(THREE: Three, url: string): Promise<Texture> {
  const map = await new THREE.TextureLoader().loadAsync(url);
  map.colorSpace = THREE.NoColorSpace;
  // The tiles touch: a small mip level would mix two groups.
  map.generateMipmaps = false;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  return map;
}

const triple = (c: Rgb): Point => ('r' in c ? [c.r, c.g, c.b] : [c[0], c[1], c[2]]);
// How far a bump turns the light at Relief 1. It matches a normal map under live lamps by eye.
const LEAN = 1.6;

export function makeBakedLight({ THREE, TSL }: { THREE: Three; TSL: unknown }, { groups }: { groups: Readonly<Record<string, BakedGroup>> }): BakedLight {
  const { attribute, clamp, dot, float, max, mix, mrt, normalWorldGeometry, normalize, positionWorld, texture, uniform, vec2, vec3, vec4 } = TSL as Record<string, N>;
  const K = Object.fromEntries(Object.entries(BAKEDLIGHT_FX.defaults).map(([k, v]) => [k, uniform(v)])) as Record<keyof BakedLightValues, N>;
  const lamps = uniform(1), white = () => uniform(new THREE.Vector3(1, 1, 1));
  const G = Object.entries(groups).map(([name, g]) => ({ name, ...g, colour: white(), ground: white(), k: uniform(1) }));
  const one = (name: string) => {
    const g = G.find(x => x.name === name);
    if (!g) throw new Error(`Baked light: no group ${name}.`);
    return g;
  };
  /** The eight bits hold a square root, so dark places keep their steps. */
  const open = (v: N, peak: number | N): N => v.mul(v).mul(peak);
  const held = new Set<{ dispose(): void }>();
  return {
    set(values) { for (const k of Object.keys(K) as (keyof BakedLightValues)[]) if (values[k] !== undefined) K[k].value = values[k]; },
    level(name, { colour, ground, k }) {
      const g = one(name);
      if (colour) g.colour.value.set(...triple(colour));
      if (ground ?? colour) g.ground.value.set(...triple((ground ?? colour) as Rgb));
      if (k !== undefined) g.k.value = k;
    },
    take(now) {
      if (now.lamps !== undefined) lamps.value = now.lamps;
      if (now.ambient) for (const g of G) if (g.sky) { g.colour.value.set(...triple(now.ambient)); g.ground.value.set(...triple(now.ambient)); }
    },
    shares({ head, geometry }) {
      held.add(geometry);
      const a = [attribute('aLight', 'vec4'), ...(head.groups.length > 4 ? [attribute('aLight2', 'vec4')] : [])];
      // K: the peaks are uniforms, so all packs share one shader.
      return Object.fromEntries(head.groups.map((name, i) => [name, open(a[i >> 2]['xyzw'[i & 3]], uniform(head.peak[i]))]));
    },
    sheet(map, { groups: names, sheet }, at) {
      if (!sheet) throw new Error('Baked light: the pack names no sheet.');
      held.add(map);
      const st = clamp(at, .002, .998).toVar();
      return Object.fromEntries(names.map((name, i) => {
        const [x, y, w, h] = sheet.tiles[i];
        return [name, open(texture(map, st.mul(vec2(w, h)).add(vec2(x, y))).r, sheet.peak[i])];
      }));
    },
    light({ shares, normal, base = normalize(normalWorldGeometry), up = base.y, toward = {}, relief = {}, steep = false }) {
      const n = normal ?? base;
      /** How much more, or less, a bump gets than the plain surface: 1 is the same. */
      const lean = (l: N): N => (steep
        ? clamp(dot(n, l).div(max(dot(base, l), .16)), 0, 2.2).sub(1).mul(K.relief.mul(.75)).add(1).max(0)
        : clamp(float(1).add(dot(n.sub(base), l).mul(K.relief.mul(LEAN))), .5, 1.6));
      let sum: N = vec3(0);
      for (const g of G) {
        const share = shares[g.name];
        if (!share) continue;
        const bump = relief[g.name] ?? (normal ? lean(toward[g.name] ?? (g.from ? normalize(vec3(...g.from).sub(positionWorld)).toVar() : vec3(0, 1, 0))) : float(1));
        const colour = g.sky ? mix(g.ground, g.colour, up.mul(.5).add(.5)) : g.colour.mul(lamps);
        sum = sum.add(colour.mul(g.k).mul(share).mul(bump));
      }
      return sum.mul(K.gain);
    },
    bounce: (albedo, gain = 1) => mrt({ diffuseColor: vec4(albedo.mul(K.bounce.mul(gain)), 1) }),
    dispose() { for (const x of held) x.dispose(); held.clear(); },
  };
}
