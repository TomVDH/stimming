import { LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector4, WebGLRenderTarget } from 'three';
import { GROUPS, groupOf } from '../lib.ts';
import { QUAD_VS, TC, TH, TW, atlasFS } from '../shaders/atlas.ts';
import { sets } from '../world/sets.ts';
import { renderer } from './render.ts';

/* ---------- the channel atlas: one tile per set ---------- */
const v4 = () => Array.from({ length: 16 }, () => new Vector4());
// The group shaders share one set of uniforms.
export const atlasU = { uTime: { value: 0 }, uA: { value: v4() }, uB: { value: v4() }, uC: { value: v4() }, uD: { value: v4() }, uBig: { value: new Vector4() } };
export let atlasRT: WebGLRenderTarget, atlasMats: ShaderMaterial[], atlasCam: OrthographicCamera;
let atlasScene: Scene, atlasQuad: Mesh;
export function initAtlas() {
  atlasRT = new WebGLRenderTarget(TW * TC, TH * TC, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false });
  atlasMats = GROUPS.map(code => new ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: atlasFS(code), depthTest: false, depthWrite: false, uniforms: atlasU }));
  atlasScene = new Scene();
  atlasQuad = new Mesh(new PlaneGeometry(2, 2), atlasMats[0]);
  atlasQuad.frustumCulled = false;
  atlasScene.add(atlasQuad);
  atlasCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
// Each set's tile draws with the shader of its channel's group.
export function drawAtlas() {
  atlasRT.scissorTest = true;
  sets.forEach((s, i) => {
    atlasRT.scissor.set((i % TC) * TW, Math.floor(i / TC) * TH, TW, TH);
    atlasQuad.material = atlasMats[groupOf(s.ch)];
    renderer.setRenderTarget(atlasRT);
    renderer.render(atlasScene, atlasCam);
  });
  atlasRT.scissorTest = false;
  renderer.setRenderTarget(null);
}
