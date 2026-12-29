// A ship's own materials: real paint, alloy, deck, rubber and glass, on the relief tiles of surfaces-gl.ts.
// kit.ts gives each part its colour, its lamps and its moves. This file adds the surface.
// WebGL2, three.js 0.170 to 0.187: GLSL that patches a built-in physical material.
import type { MeshPhysicalMaterial, WebGLProgramParametersWithUniforms } from 'three';
import type { SurfacesGL } from '../surfaces-gl.js';
import type { Finish } from './kit.js';

/** The surfaces that a part can ask for. 0 keeps the part's plain finish. */
export const SURFACE = { hull: 1, house: 2, keel: 3, alloy: 4, deck: 5, rubber: 6 } as const;
/** Gives a finish a surface. */
export const made = (surface: keyof typeof SURFACE, f: Finish): Finish => ({ ...f, skin: SURFACE[surface] });

type Shader = Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>;
// The ship turns with its copy, so its own axes go to the fragment.
const VERTEX = `vOwnP = position;
vOwnN = normal;
mat3 ownWay = mat3(modelMatrix) * mat3(instanceMatrix);
vOwnX = ownWay[0];
vOwnZ = ownWay[2];
#include <begin_vertex>`;
const HEAD = 'varying vec3 vOwnP, vOwnN;\nflat varying vec3 vOwnX, vOwnZ;\n';
/** GLSL: a direction from the ship's frame to the view's. */
const TO_VIEW = 'vec3 ownView(vec3 n) { return normalize((viewMatrix * vec4(vOwnX * n.x + vec3(0.0, n.y, 0.0) + vOwnZ * n.z, 0.0)).xyz); }\n';
const s = SURFACE;
const PAINT = /* glsl */`#include <normal_fragment_maps>
float ownCoat = 0.0;
vec3 ownGloss = normal;
if (vSkin > 0.5) {
  vec3 q = vOwnP, m = normalize(vOwnN);
  Surf o;
  if (vSkin < ${s.hull}.5) { o = sfHull(q, m, diffuseColor.rgb, vec2(5.2, 1.3), 0.75, 1.0); sfTide(o, q, m, 0.26); }
  else if (vSkin < ${s.house}.5) o = sfHull(q, m, diffuseColor.rgb, vec2(2.6, 1.6), 0.4, 0.8);
  else if (vSkin < ${s.keel}.5) { o = sfHull(q, m, diffuseColor.rgb, vec2(5.2, 1.3), 1.0, 1.0); o.coat = 0.0; o.rough = 0.8; sfTide(o, q, m, 0.3); }
  else if (vSkin < ${s.alloy}.5) o = sfAlloy(q, m, 1.0);
  else if (vSkin < ${s.deck}.5) o = sfGrip(q, m, diffuseColor.rgb, 1.0);
  else o = sfRubber(q, m, diffuseColor.rgb, 1.0);
  if (uDamp > 0.0) sfDamp(o, q, m, uDamp);
  diffuseColor.rgb = o.color * mix(1.0, o.ao, 0.7);
  roughnessFactor = o.rough;
  metalnessFactor = vSkin > ${s.alloy - 1}.5 && vSkin < ${s.alloy}.5 ? 1.0 : 0.0;
  ownCoat = o.coat;
  normal = ownView(o.normal);
  ownGloss = normal;
}`;
// Toughened glass is never quite flat, so the mirror image bends from pane to pane.
const GLASS = /* glsl */`#include <normal_fragment_maps>
{
  vec3 m = normalize(vOwnN);
  normal = ownView(normalize(m + sfSlope(vOwnP, m, 0.45) * 0.02));
}`;
// The knob's default stands for a true mirror here: the sky keeps its own light.
const MIRROR = `#include <lights_fragment_maps>
radiance *= uMirror * 2.2;
iblIrradiance *= uMirror * 0.6;
#ifdef USE_CLEARCOAT
clearcoatRadiance *= uMirror * 2.2;
#endif`;

/** The patch of a ship's paint or glass, after the kit's own. damp is how wet the rain makes it, 0 to 1. */
export function marine({ glsl, marine, u }: Pick<SurfacesGL, 'glsl' | 'marine' | 'u'>, damp: { value: number }) {
  /** Adds the surface to a shader that kit.ts has patched. */
  const patch = (p: Shader, glass: boolean) => {
    Object.assign(p.uniforms, u, { uDamp: damp });
    p.vertexShader = `${glass ? '' : 'attribute float aSkin;\nflat varying float vSkin;\n'}${HEAD}` + p.vertexShader.replace('#include <begin_vertex>', `${glass ? '' : 'vSkin = aSkin;\n'}${VERTEX}`);
    p.fragmentShader = `${glass ? '' : 'flat varying float vSkin;\n'}uniform float uDamp;\n${HEAD}` + p.fragmentShader
      .replace('void main() {', `${glsl}\n${marine}\n${TO_VIEW}void main() {`)
      .replace('#include <normal_fragment_maps>', glass ? GLASS : PAINT);
    if (glass) p.fragmentShader = p.fragmentShader
      // Both faces of a pane mirror, and a bright mirror image hides what lies behind it.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= 1.8;')
      .replace('#include <opaque_fragment>', 'float ownShine = clamp(dot(totalSpecular, vec3(0.4)), 0.0, 1.0);\ndiffuseColor.a += (1.0 - diffuseColor.a) * ownShine;\n#include <opaque_fragment>');
    else p.fragmentShader = p.fragmentShader
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = ownGloss;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= ownCoat;');
  };
  return { patch, mirror: MIRROR };
}
export type Marine = ReturnType<typeof marine>;
/** What a ship's paint starts from. */
export const COAT: ConstructorParameters<typeof MeshPhysicalMaterial>[0] = { clearcoat: 1, clearcoatRoughness: 0.07 };
