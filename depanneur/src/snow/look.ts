// How the snow looks: feathered cover, Worley clumps, a satin sheen, and the wet ground under it.
import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalNodeMaterial, NodeMaterial, QuadMesh, RenderTarget, RepeatWrapping, type Node, type WebGPURenderer } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { warmDraw } from '../../../shared/warmdraw.js';
import { volAtNode } from '../../../shared/volnoise-tsl.js';
import { WALK } from '../measures.ts';
import { ok } from '../color.ts';

const { Fn, float, length, max, mix, modelWorldMatrix, normalGeometry, normalize, positionGeometry, positionWorld, rotate, screenUV, select, smoothstep, texture, transformNormalToView, uniform, vec2, vec3, vec4 } = TSL;
// The TSL types lag the runtime: nodes pass through as any.
type N = any;

/** The look's values. Each is a uniform, so a change needs no new shader. */
export const LOOK = {
  /** Metres of cover over which thin snow breaks up. */
  feather: uniform(0.03),
  /** Height of the clumps, in metres: snow as it fell, and dumped snow. */
  clump: uniform(0.012),
  rubble: uniform(0.04),
  /** How much crumbled snow lies on bare ground beside a cut, 0 to 1. */
  crumbs: uniform(0.75),
  /** A thin satin coat, 0 to 1, and how rough it is. */
  sheen: uniform(0.5),
  sheenRough: uniform(0.45),
};

// One tile of noise: red and green its slope, blue fine Worley, alpha billows.
const TILE = 256;
async function bakeTile(renderer: WebGPURenderer) {
  const rt = new RenderTarget(TILE, TILE, { type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping });
  rt.texture.anisotropy = 8;
  const vol: N = volAtNode(TSL), m = new NodeMaterial(), e = 1 / TILE;
  m.fragmentNode = Fn(() => {
    const at: N = screenUV, v = (x: number, y: number): N => vol(vec3(at.add(vec2(x, y)), 0.37));
    const c = v(0, 0).toVar();
    return vec4(v(e, 0).g.sub(v(-e, 0).g).div(2 * e), v(0, e).g.sub(v(0, -e).g).div(2 * e), c.g, c.r);
  })() as unknown as Node;
  const was = renderer.getRenderTarget();
  const quad = new QuadMesh(m);
  renderer.setRenderTarget(rt);
  // The shader compiles first, so the page does not stand still in the draw.
  await warmDraw(renderer, () => quad.render(renderer));
  renderer.setRenderTarget(was);
  m.dispose();
  return rt.texture;
}

export interface Cover {
  /** Metres of snow. */
  depth: N;
  /** Metres of snow a hand's width away. */
  around: N;
  /** 1 for dumped snow, 0 for snow as it fell. */
  loose: N;
  /** Rise of the surface along x and z, per metre. */
  slope: N;
  /** Where the noise reads, in metres: the place on the ground without it. */
  at?: N;
  road?: boolean;
}
export type SnowLook = (cover: Cover) => MeshPhysicalNodeMaterial;

/** Snow on a car or on the blade: a shape of its own, not the ground. Both share one shader; loose tells them apart by a uniform, 0 or 1. */
export function pileLook(look: SnowLook, loose: 0 | 1) {
  const how: N = uniform(loose), roll: N = uniform(0), up: N = modelWorldMatrix.mul(vec4(normalGeometry, 0)).xyz.normalize().toVar();
  // Loose snow keeps its noise as the blade goes. The rest reads its place on the ground.
  const at: N = mix(positionWorld.xz, positionGeometry.xz, how).sub(vec2(0, roll));
  return { material: look({ depth: float(1), around: float(1), loose: how, slope: up.xz.div(up.y.max(0.15)).negate(), at }), roll };
}

/** Gives a maker of snow materials. One noise tile serves them all. */
export async function snowLook(renderer: WebGPURenderer): Promise<SnowLook> {
  const tile: N = texture(await bakeTile(renderer));
  const rgb = (L: number, C: number, h: number) => { const c = ok(L, C, h); return vec3(c.r, c.g, c.b); };
  const white = rgb(0.94, 0.008, 250), slush = rgb(0.52, 0.012, 262), tar = rgb(0.22, 0.008, 262), stone = rgb(0.36, 0.008, 75);
  return ({ depth, around, loose, slope, at = positionWorld.xz, road = false }) => {
    // Three sizes on turned axes: the tile does not show.
    const big: N = tile.sample(at.div(1.7)).toVar(), turned: N = rotate(at, float(0.9)), small: N = tile.sample(turned.div(0.53)).toVar(), broad: N = tile.sample(at.div(7.3)).toVar(), grit: N = tile.sample(turned.div(0.16)).b;
    const grain: N = big.b.mul(0.55).add(small.b.mul(0.45)).toVar(), patchy: N = smoothstep(0.2, 0.7, grain);

    // Thin snow breaks into clumps before the ground shows.
    // A steep edge stays tight: there the same depth spans less ground.
    const reach: N = LOOK.feather.div(length(slope).mul(2).add(1)).toVar();
    const sheet: N = smoothstep(0, reach.mul(0.6), depth.sub(patchy.oneMinus().mul(reach)).add(0.001));
    // Crumbs fall on the bare ground beside a cut, thinner further out.
    const dust: N = smoothstep(0.004, 0.14, around).mul(LOOK.crumbs), crumb: N = smoothstep(float(1).sub(dust), float(1.35).sub(dust), grain.mul(0.9).add(broad.b.mul(0.2)));
    const powder: N = max(sheet, crumb).toVar();
    const damp: N = smoothstep(0.001, LOOK.feather, depth);

    const on: N = positionWorld.xz, out: N = select(on.x.greaterThan(0).and(on.y.greaterThan(0)), length(on), max(on.x, on.y));
    const ground: N = mix(stone, tar, smoothstep(WALK + 0.06, WALK + 0.14, out)).mul(broad.a.mul(0.5).add(0.75)).mul(grit.mul(0.9).add(0.5));
    // Creases between clumps hold less light.
    // Firefox's shader check refuses mix() of three plain numbers, and loose can be one.
    const hollow: N = mix(float(1), smoothstep(0.15, 0.75, grain), loose.mul(0.2).add(0.1));

    // Grit stains compressed road snow. New cover buries the stain.
    let cover = powder, melt: N = slush;
    if (road) {
      const roadbed: N = smoothstep(4.45, 5.12, out);
      const gritLine: N = broad.a.mul(.025).add(big.b.mul(.052)).add(grit.mul(.032));
      const stained: N = roadbed.mul(smoothstep(.021, .147, depth.add(gritLine).sub(.088)).oneMinus()).toVar();
      const dirt: N = mix(rgb(.31, .039, 58), rgb(.62, .059, 76), small.b.mul(.48).add(broad.a.mul(.52)));
      melt = mix(slush, dirt.mul(grit.mul(.86).add(.53)), stained);
      cover = powder.mul(stained.mul(.96).oneMinus()).toVar();
    }
    const mat = new MeshPhysicalNodeMaterial({ metalness: 0 });
    mat.colorNode = mix(mix(ground, melt, damp.mul(0.75)), white.mul(hollow), cover) as unknown as Node<'vec3'>;
    // The mirror pass reads metalness as the wet film's weight.
    const pool: N = smoothstep(.32, .78, broad.a.mul(.62).add(big.a.mul(.38)));
    const wet: N = mix(float(.46), float(.13), pool), dry: N = mix(float(.7), float(.95), loose.mul(.6).add(grain.mul(.4)));
    mat.metalnessNode = cover.oneMinus().mul(pool.mul(.48).add(.13)) as unknown as Node;
    mat.roughnessNode = mix(wet, dry, cover) as unknown as Node;
    mat.specularIntensityNode = mix(mix(float(0.08), float(0.4), pool), float(0.6), cover) as unknown as Node;

    // Slope of the noise per tile, over the tile's size in metres.
    const lump: N = mix(LOOK.clump, LOOK.rubble, loose).mul(cover).toVar(), back: N = rotate(small.rg, float(-0.9));
    const rise: N = slope.add(big.rg.mul(lump).div(1.7)).add(back.mul(lump).mul(0.22).div(0.53));
    mat.normalNode = transformNormalToView(normalize(vec3(rise.x.negate(), 1, rise.y.negate()))) as unknown as Node;

    // Light from behind the snow skims off a satin coat, smoother than the clumps.
    const soft: N = slope.add(big.rg.mul(lump).mul(0.35).div(1.7));
    mat.clearcoatNode = LOOK.sheen.mul(cover).mul(mix(float(0.55), float(1), grain)).mul(loose.mul(-0.5).add(1)) as unknown as Node;
    mat.clearcoatRoughnessNode = LOOK.sheenRough as unknown as Node;
    mat.clearcoatNormalNode = transformNormalToView(normalize(vec3(soft.x.negate(), 1, soft.y.negate()))) as unknown as Node;
    return mat;
  };
}
