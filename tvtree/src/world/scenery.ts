import { BufferGeometry, DoubleSide, Mesh, ShaderMaterial, type Texture, Vector2, Vector3, Vector4 } from 'three';
import { PAL, V, linear } from '../colour.ts';
import { QUAD_VS } from '../shaders/atlas.ts';
import { BG_FS } from '../shaders/backdrop.ts';
import { TREE_FS, TREE_VS } from '../shaders/tree.ts';
import { GROUND_FS, GROUND_VS } from '../shaders/ground.ts';
import { SHRUB_FS, SHRUB_VS } from '../shaders/shrub.ts';
import { buildBackdrop } from '../models/backdrop.ts';
import { buildGround } from '../models/ground.ts';
import { buildShrubs } from '../models/shrubs.ts';

/* ---------- the scenery: backdrop, tree, ground and shrubs ---------- */
const v3 = () => new Vector3();
// Screens, the key, the sky and the lantern light the tree, the ground and the shrubs.
// The three materials share these uniform objects.
export const LU = {
  uKey: { value: V(PAL.key).multiplyScalar(0.55) }, uKeyDir: { value: new Vector3(-2.5, 4, 5).normalize() },
  uSky: { value: V(PAL.sky).multiplyScalar(0.4) }, uGround: { value: V(PAL.ground).multiplyScalar(0.4) },
  uTvP: { value: Array.from({ length: 16 }, () => new Vector3(0, -50, 0)) }, uTvC: { value: Array.from({ length: 16 }, v3) },
  uLanP: { value: new Vector3(0, -50, 0) }, uLanC: { value: v3() },
};
export const treeU = {
  uSway: { value: new Vector2() }, uWob: { value: Array.from({ length: 8 }, v3) },
  uBark: { value: V(PAL.bark) }, uTip: { value: V(PAL.barkTip) }, uRim: { value: V(PAL.barkRim) }, ...LU,
};
export const bgU = {
  uTop: { value: V(PAL.bgTop) }, uMid: { value: V(PAL.bgMid) }, uLow: { value: V(PAL.bgLow) },
  uBase: { value: new Vector2(0.5, 0.05) }, uAspect: { value: 16 / 9 },
  uGhost: { value: 0 }, uBig: { value: new Vector4() }, uView: { value: new Vector4(0, 0, 0.36, 16 / 9) },
  // The atlas and the tile of the party's programme; z is 1 in a programme party.
  tAtlas: { value: null as Texture | null }, uProg: { value: new Vector4() },
  // Ambient channel light, and up to four spots where sets agree.
  uAmb: { value: new Vector3() },
  uSpot: { value: Array.from({ length: 4 }, () => new Vector4()) }, uSpotC: { value: Array.from({ length: 4 }, v3) },
};
export let bgMat: ShaderMaterial, treeMat: ShaderMaterial, treeMesh: Mesh;
// The scenery in draw order: backdrop, tree, ground, shrubs.
export function buildScenery() {
  bgMat = new ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: BG_FS, depthTest: false, depthWrite: false, uniforms: bgU });
  const bg = buildBackdrop(bgMat);
  treeMat = new ShaderMaterial({ vertexShader: TREE_VS, fragmentShader: TREE_FS, side: DoubleSide, uniforms: treeU });
  treeMesh = new Mesh(new BufferGeometry(), treeMat);
  treeMesh.frustumCulled = false;
  const groundMat = new ShaderMaterial({
    vertexShader: GROUND_VS, fragmentShader: GROUND_FS, transparent: true, depthWrite: false,
    uniforms: { uSoil: { value: V(linear(0.17, 0.025, 300)) }, uMoon: { value: V(PAL.rim) }, uLanP: LU.uLanP, uLanC: LU.uLanC, uTvP: LU.uTvP, uTvC: LU.uTvC },
  });
  const ground = buildGround(groundMat);
  const shrubMat = new ShaderMaterial({
    vertexShader: SHRUB_VS, fragmentShader: SHRUB_FS,
    uniforms: {
      uLeaf: { value: V(PAL.leaf).multiplyScalar(0.35) }, uLeafLit: { value: V(PAL.leafLit).multiplyScalar(0.3) }, uRim: { value: V(PAL.rim) },
      uKey: LU.uKey, uKeyDir: LU.uKeyDir, uSky: LU.uSky, uGround: LU.uGround, uLanP: LU.uLanP, uLanC: LU.uLanC, uTvP: LU.uTvP, uTvC: LU.uTvC,
    },
  });
  return [bg, treeMesh, ground, buildShrubs(shrubMat)];
}
