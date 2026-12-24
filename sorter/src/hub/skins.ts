// Puts the shared surfaces on every material of the hub, after the scene is built.
// shared/surfaces-gl.ts has the surfaces; this file only picks one for each material.
import * as THREE from 'three';
import { makeSurfacesGL } from '../../../shared/surfaces-gl.js';
import { mats } from '../hall/surfaces.ts';
import { renderer } from '../setup.ts';

/** The surfaces' look; the Dev sheet (?dev) edits it. */
export const SKIN = { chips: 0.08, wear: 0.15, stain: 0.45, relief: 0.6, card: 0.8, reach: 90 };
const uniforms = {
  sfRelief: { value: null as THREE.Texture | null }, sfShape: { value: null as THREE.Texture | null },
  sfChips: { value: SKIN.chips }, sfWear: { value: SKIN.wear }, sfStain: { value: SKIN.stain }, sfDeep: { value: SKIN.relief }, sfCard: { value: SKIN.card }, sfReach: { value: SKIN.reach },
};
// A lost context empties the tiles, so a restore bakes them again.
export function bakeSkins() {
  const made = makeSurfacesGL(THREE, renderer);
  uniforms.sfRelief.value = made.u.sfRelief.value;
  uniforms.sfShape.value = made.u.sfShape.value;
  return made.glsl;
}
export function setSkin(k: keyof typeof SKIN, v: number) {
  SKIN[k] = v;
  uniforms[({ chips: 'sfChips', wear: 'sfWear', stain: 'sfStain', relief: 'sfDeep', card: 'sfCard', reach: 'sfReach' } as const)[k]].value = v;
}

// P and N are the point and its normal in metres; C is the material's own colour.
const SURFACE = {
  slab: 'sfPavers(P, N, C, 8.0, 0.006, sfDeep)',
  cast: 'sfConcrete(P, N, C, C * 0.55, sfDeep, sfWear)',
  paint: 'sfGloss(sfMetal(P, N, C, sfChips), 0.4)',
  bare: 'sfTint(sfSteel(P.yxz, N.yxz), C, N)',
  rubber: 'sfGloss(sfMetal(P, N, C, 0.0), 0.42)',
  sheet: 'sfGloss(sfMetal(P, N, C, sfChips * 0.6), 0.4)',
};
type Kind = keyof typeof SURFACE | 'card';

const light = (m: THREE.MeshStandardMaterial) => 0.3 * m.color.r + 0.6 * m.color.g + 0.1 * m.color.b;
function kindOf(m: THREE.MeshStandardMaterial): Kind {
  // A material can name its own surface.
  if (m.userData.skin) return m.userData.skin;
  if (m.customProgramCacheKey().includes('-box-')) return 'card';
  if (m === mats.floor) return 'slab';
  if (m === mats.concrete) return 'cast';
  if (m.normalMap) return 'sheet';
  if (m.metalness >= 0.4 && light(m) > 0.35) return 'bare';
  if (m.metalness >= 0.8 || (m.vertexColors && m.metalness >= 0.6)) return 'bare';
  if (m.roughness >= 0.8) return light(m) < 0.06 ? 'rubber' : 'cast';
  return 'paint';
}

const HELPERS = /* glsl */`
uniform float sfChips, sfWear, sfStain, sfDeep, sfCard, sfReach;
varying vec3 vSfP, vSfN;
Surf sf;
float sfNear;
// Scales a surface's gloss to the material's own roughness.
Surf sfGloss(Surf s, float usual) { s.rough = clamp(s.rough * roughness / usual, 0.12, 1.0); return s; }
// Bare steel in the material's own tone; faint marks stop the sun from breaking up on it.
Surf sfTint(Surf s, vec3 c, vec3 n) { s.color *= c * 1.65; s.rough = clamp(roughness * mix(1.0, s.rough / 0.32, 0.3), 0.12, 1.0); s.normal = n; return s; }
// Bends a normal by a height in metres.
vec3 sfBump(vec3 n, float h) {
  vec3 x = dFdx(-vViewPosition), y = dFdy(-vViewPosition), a = cross(y, n), b = cross(n, x);
  float det = dot(x, a);
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b));
}
`;
// Card board: fibre tone, soft round edges, and a slight bulge.
const CARD_COLOR = /* glsl */`
vec3 cardP = vIn + vTag.w * vec3(3.1, 5.3, 7.7), cardN = normalize(vUp);
float cardTone = 0.5, cardRim = 0.0;
if (sfNear > 0.0) {
  cardTone = sfTone(cardP, cardN, 3.4).y;
  // The distance to the nearest edge of the face, in metres.
  vec3 room = vHalf - abs(vIn) + step(0.5, abs(cardN)) * 9.0;
  cardRim = 1.0 - smoothstep(0.0, 0.012, min(room.x, min(room.y, room.z)));
  diffuseColor.rgb *= mix(1.0, (0.86 + 0.28 * cardTone) * (1.0 + 0.16 * cardRim), sfNear * sfCard);
}`;
const CARD_BUMP = /* glsl */`
if (sfNear > 0.0) {
  // A giant box keeps the slopes of a small one.
  float grow = length(dFdx(vViewPosition)) / max(length(dFdx(vIn)), 1e-6);
  vec3 q = vIn / max(vHalf, 0.01);
  float bulge = 0.006 * (1.0 - min(1.0, dot(q * q * (1.0 - step(0.5, abs(cardN))), vec3(0.6))));
  vec3 room = vHalf - abs(vIn) + step(0.5, abs(cardN)) * 9.0;
  float rim = max(0.0, 0.012 - min(room.x, min(room.y, room.z)));
  float h = bulge - rim * rim * 34.0 + sfTone(cardP, cardN, 3.4).x * 0.0006;
  normal = normalize(mix(normal, sfBump(normal, h * grow), 0.85 * sfNear * sfCard));
}`;

function dress(m: THREE.MeshStandardMaterial, kind: Kind, still: boolean, glsl: string) {
  const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), base = m.onBeforeCompile, key = own ? m.customProgramCacheKey() : '';
  // A normal map keeps its own relief; a moving part has no fixed frame.
  const bend = still && kind !== 'sheet' && kind !== 'bare';
  // pack.ts reorders these copies, so each copy keeps a number of its own.
  const id = m.userData.own ? 'aOwn' : 'float(gl_InstanceID)';
  m.onBeforeCompile = (shader, r) => {
    base.call(m, shader, r);
    Object.assign(shader.uniforms, uniforms);
    const place = still
      ? 'vec4 sfAt = vec4(position, 1.0); vec3 sfDir = normal;\n#ifdef USE_INSTANCING\nsfAt = instanceMatrix * sfAt; sfDir /= vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); sfDir = mat3(instanceMatrix) * sfDir;\n#endif\nvSfP = (modelMatrix * sfAt).xyz; vSfN = mat3(modelMatrix) * sfDir;'
      : `vSfP = position; vSfN = normal;\n#ifdef USE_INSTANCING\nvSfP.xz += ${id} * vec2(0.618, 0.367);\n#endif`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${m.userData.own ? 'attribute float aOwn;\n' : ''}varying vec3 vSfP, vSfN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${place}`);
    const color = kind === 'card' ? CARD_COLOR : `
sf = Surf(diffuseColor.rgb, roughness, vSfN, 1.0, 0.0);
if (sfNear > 0.0) {
  vec3 P = vSfP, N = normalize(vSfN), C = diffuseColor.rgb;
  #ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) N = -N;
  #endif
  sf = ${SURFACE[kind]};
  diffuseColor.rgb = mix(C, sf.color * mix(1.0, sf.ao, min(1.0, sfDeep)), sfNear * ${kind === 'slab' ? 'min(1.0, 2.0 * sfStain)' : 'sfStain'});
}`;
    const rough = kind === 'card' ? 'roughnessFactor = clamp(roughnessFactor + (cardTone - 0.5) * 0.3 * sfNear * sfCard, 0.15, 1.0);' : 'roughnessFactor = mix(roughnessFactor, sf.rough, sfNear);';
    const normal = kind === 'card' ? CARD_BUMP : bend ? 'if (sfNear > 0.0) normal = normalize(mix(normal, (viewMatrix * vec4(sf.normal, 0.0)).xyz, sfNear * min(1.0, sfDeep)));' : '';
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${glsl}\n${HELPERS}`)
      // Past the reach a surface is its plain colour, which saves the texture reads.
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\nsfNear = 1.0 - smoothstep(0.5 * sfReach, sfReach, length(vViewPosition));\n${color}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${rough}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`);
  };
  m.customProgramCacheKey = () => `${key}-skin-${kind}-${still}${m.userData.own ? '-own' : ''}`;
}

export function dressHub(scene: THREE.Scene) {
  const glsl = bakeSkins(), done = new Set<THREE.Material>();
  // The shared slab brings its own joints and relief.
  Object.assign(mats.floor, { map: null, normalMap: null, roughnessMap: null, metalness: 0 });
  mats.floor.color.setHex(0x4e5054);
  // The shared concrete has its own grain.
  mats.concrete.normalMap = null;
  scene.traverse(o => {
    const mesh = o as THREE.Mesh, m = mesh.material as THREE.MeshStandardMaterial;
    if (!mesh.isMesh || !m?.isMeshStandardMaterial || done.has(m) || m.userData.skin === 'own') return;
    done.add(m);
    const kind = kindOf(m), moves = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && !m.customProgramCacheKey().includes('-board-');
    const live = (mesh as THREE.InstancedMesh).instanceMatrix?.usage === THREE.DynamicDrawUsage;
    // Paint covers the metal, so it reflects like paint.
    // A darker colour keeps the light that the metal took away.
    if (kind === 'paint') { m.color.multiplyScalar(1 - 0.7 * m.metalness); m.metalness = 0; }
    if (kind === 'bare') m.metalness = Math.max(m.metalness, 0.85);
    dress(m, kind, !moves && !live, glsl);
  });
}
