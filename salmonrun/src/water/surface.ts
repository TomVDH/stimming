// Load order: world/ground runs first.
import '../world/ground.ts';
import { BufferAttribute, BufferGeometry, Fog, GLSL3, Mesh, ShaderMaterial, Vector3 } from 'three';
import { modelHooks, onLeave, scene } from '../setup.ts';
import { DX, LENGTH, NX, NY, WIDTH } from '../sim/bed.ts';
import { bedTex, stateTex } from '../sim/solve.ts';
import { gridIndex } from '../world/ground.ts';
import vert from './surface.vert.glsl';
import frag from './surface.frag.glsl';

const MODES: Record<string, number> = { scene: 0, depth: 1, speed: 2, froude: 3 };

// Each vertex carries its cell; the shader reads the state there.
const cells = new Float32Array(NX * NY * 3);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) cells.set([i, j, 0], (j * NX + i) * 3);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(cells, 3));
geo.setIndex(gridIndex());

const fog = scene.fog as Fog;
const mat = new ShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: vert,
  fragmentShader: frag,
  uniforms: {
    uState: { value: stateTex() },
    uBed: { value: bedTex },
    uDx: { value: DX },
    uSize: { value: [LENGTH, WIDTH] },
    uMode: { value: 0 },
    uMesh: { value: 0 },
    uSun: { value: new Vector3(-8, 14, -6).normalize() },
    uFogColor: { value: fog.color },
    uFog: { value: [fog.near, fog.far] },
  },
  transparent: true,
  depthWrite: false,
});
export const water = new Mesh(geo, mat);
// The shader moves every vertex, so the CPU bounds are wrong.
water.frustumCulled = false;
water.renderOrder = 1;
scene.add(water);

export let modelView = 'scene';
modelHooks.view = (v: string) => { modelView = v; mat.uniforms.uMode.value = MODES[v] ?? 0; };
modelHooks.mesh = (on: boolean) => { mat.uniforms.uMesh.value = on ? 1 : 0; };

// The solve swaps nothing, but a reset may rebuild its target.
export function syncWater(): void { mat.uniforms.uState.value = stateTex(); }

onLeave(() => { geo.dispose(); mat.dispose(); });
