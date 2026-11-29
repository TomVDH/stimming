// Load order: world/trees runs first.
import '../world/trees.ts';
import {
  BufferAttribute, BufferGeometry, Color, DepthTexture, DoubleSide, Fog, GLSL3, HalfFloatType, Mesh, ShaderMaterial,
  UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import { WATER } from '../../../shared/water.js';
import { camera, modelHooks, onLeave, renderer, scene } from '../setup.ts';
import { DX, LENGTH, NX, NY, WIDTH } from '../sim/bed.ts';
import { bed, bedTex, field, sample, stateTex } from '../sim/solve.ts';
import { dyeTex } from '../sim/fine.ts';
import { HEMI, SUN, gridIndex } from '../world/ground.ts';
import vert from './surface.vert.glsl';
import frag from './surface.frag.glsl';

const MODES: Record<string, number> = { scene: 0, depth: 1, speed: 2, froude: 3 };

// Each vertex carries its cell; the shader reads the state there.
const cells = new Float32Array(NX * NY * 3);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) cells.set([i, j, 0], (j * NX + i) * 3);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(cells, 3));
geo.setIndex(gridIndex());

// The scene without water: the water reads the bed's colour and depth from it.
export const under = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: true });
under.depthTexture = new DepthTexture(1, 1, UnsignedIntType);

const fog = scene.fog as Fog;
// Under the surface: brown tannin water closes in within three metres.
const UNDER_FOG = new Fog(0x1c1208, 0.1, 2.8);
export const res = new Vector2(1, 1);
// The simulated time, shared with the mist.
export const timeU = { value: 0 };
const mat = new ShaderMaterial({
  glslVersion: GLSL3,
  vertexShader: vert,
  fragmentShader: frag.replace('#include <packing>', `#include <packing>\n${WATER}`),
  uniforms: {
    uState: { value: stateTex() },
    uBed: { value: bedTex },
    uDx: { value: DX },
    uSize: { value: [LENGTH, WIDTH] },
    uMode: { value: 0 },
    uMesh: { value: 0 },
    uTime: timeU,
    uSun: { value: new Vector3().copy(SUN.position).normalize() },
    uSunColor: { value: new Color().copy(SUN.color).multiplyScalar(SUN.intensity) },
    uFogColor: { value: fog.color },
    uFog: { value: [fog.near, fog.far] },
    uScene: { value: under.texture },
    uSceneDepth: { value: under.depthTexture },
    uRes: { value: res },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFocal: { value: 1 },
    uDye: { value: dyeTex() },
    uGrid: { value: [NX, NY] },
    uUnder: { value: 0 },
  },
  transparent: true,
  depthWrite: false,
  // From under the water the camera sees the mesh's back faces.
  side: DoubleSide,
});
export const water = new Mesh(geo, mat);
// The shader moves every vertex, so the CPU bounds are wrong.
water.frustumCulled = false;
water.renderOrder = 1;
scene.add(water);

modelHooks.view = (v: string) => { mat.uniforms.uMode.value = MODES[v] ?? 0; };
modelHooks.mesh = (on: boolean) => { mat.uniforms.uMesh.value = on ? 1 : 0; };

// The drawing buffer size in pixels; main.ts calls it on resize.
export function resizeWater(): void {
  renderer.getDrawingBufferSize(res);
  under.setSize(res.x, res.y);
  mat.uniforms.uFocal.value = res.y / 2 / Math.tan((camera.fov * Math.PI) / 360);
}

// The water surface at a world point: bed plus depth, from the last readback.
export function surfaceAt(x: number, z: number): number {
  const ci = (z + WIDTH / 2) / DX, cj = (x + LENGTH / 2) / DX;
  return sample(bed.z, ci, cj) + sample(field.at >= 0 ? field.h : bed.h0, ci, cj);
}

// Above or under the water: fog, clear colour and what shows change with it.
// Objects with userData.above (mist, foam flecks) hide under the water.
let wasUnder = false;
const clearAbove = new Color(0x1b2420);
function setUnder(on: boolean): void {
  if (on === wasUnder) return;
  wasUnder = on;
  scene.fog = on ? UNDER_FOG : fog;
  renderer.setClearColor(on ? UNDER_FOG.color : clearAbove, 1);
  mat.uniforms.uFogColor.value = on ? UNDER_FOG.color : fog.color;
  mat.uniforms.uFog.value = on ? [UNDER_FOG.near, UNDER_FOG.far] : [fog.near, fog.far];
  mat.uniforms.uUnder.value = on ? 1 : 0;
  scene.traverse(o => { if (o.userData.above) o.visible = !on; });
}

// Draws the frame: the bed alone into the target, then the whole scene.
// time: simulated seconds, so the ripples stop when the flow stops.
export function drawScene(time: number): void {
  timeU.value = time;
  // The sun moves with the season.
  mat.uniforms.uSun.value.copy(SUN.position).normalize();
  mat.uniforms.uSunColor.value.copy(SUN.color).multiplyScalar(SUN.intensity);
  // The dye swaps targets each move; read the newest.
  mat.uniforms.uDye.value = dyeTex();
  mat.uniforms.uFocal.value = res.y / 2 / Math.tan((camera.fov * Math.PI) / 360);
  setUnder(camera.position.y < surfaceAt(camera.position.x, camera.position.z) - 0.01);
  // Under tannin water the light from above arrives dim and amber.
  const sunI = SUN.intensity, hemiI = HEMI.intensity;
  const sunC = SUN.color.clone(), hemiC = HEMI.color.clone();
  if (wasUnder) {
    SUN.intensity *= 0.3; SUN.color.multiply(AMBER);
    HEMI.intensity *= 0.35; HEMI.color.multiply(AMBER);
  }
  const shown = scene.children.filter(o => o.visible && o.renderOrder > 0);
  for (const o of shown) o.visible = false;
  renderer.setRenderTarget(under);
  renderer.render(scene, camera);
  for (const o of shown) o.visible = true;
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  SUN.intensity = sunI; HEMI.intensity = hemiI;
  SUN.color.copy(sunC); HEMI.color.copy(hemiC);
}
// The tint tannin water gives the light that reaches the bed.
const AMBER = new Color(1, 0.62, 0.3);

onLeave(() => { geo.dispose(); mat.dispose(); under.depthTexture?.dispose(); under.dispose(); });
