// Toy material: standard PBR plus wrap light and a rim light for soft, Pixar-like forms.
import * as THREE from 'three/webgpu';
import { uniform, color, normalView, positionViewDirection, diffuseColor, attribute, positionWorld, vec2, smoothstep, mix, float, texture } from 'three/tsl';
import { uSimTime } from './simtime.ts';
import { organicNoise } from './noisetex.ts';
import { knobs } from './knobs.ts';
import { edgeMask } from './edge.ts';
import type { V3 } from './tsl.ts';

export const toyUniforms = {
  wrap: uniform(0.35),
  rim: uniform(0.25),
  // Light that wraps past the terminator turns warm, like skin and felt.
  tint: uniform(color('#FFD2AE')),
  // Shade: sky and fill light in the shadows, as a tint and a level.
  // Sunlit faces keep their light; only the indirect diffuse changes.
  shade: uniform(color('#ffffff')),
  shadeLift: uniform(1),
};

// Shadow colours for the Light settings, as linear tints.
export const SHADE_TINTS = { neutral: '#FFFFFF', cool: '#B9C8F0', slate: '#AEB8C8', violet: '#C2B4EA', teal: '#A8D8D2', warm: '#F0CDB0' };

type DirectInput = Parameters<THREE.PhysicalLightingModel['direct']>[0];
// The typings call these plain nodes; three always passes vec3 ones.
interface LightData {
  lightDirection: V3;
  lightColor: V3;
  reflectedLight: { directDiffuse: V3; directSpecular: V3; indirectDiffuse: V3 };
}

class SoftLighting extends THREE.PhysicalLightingModel {
  indirectDiffuse(builder: THREE.NodeBuilder) {
    super.indirectDiffuse(builder);
    // The typings leave the context open; the model fills it before this step.
    const { reflectedLight } = builder.context as { reflectedLight: LightData['reflectedLight'] };
    reflectedLight.indirectDiffuse.mulAssign(toyUniforms.shade.mul(toyUniforms.shadeLift));
  }

  direct(params: DirectInput, builder: THREE.NodeBuilder) {
    super.direct(params, builder);
    const { lightDirection, lightColor, reflectedLight } = params as unknown as LightData;
    const { wrap, rim, tint } = toyUniforms;
    const ndl = normalView.dot(lightDirection);
    const extra = ndl.add(wrap).div(wrap.add(1)).clamp().sub(ndl.clamp());
    // The rim shows only when the light sits behind the object.
    const behind = lightDirection.dot(positionViewDirection).negate().clamp();
    const fresnel = normalView.dot(positionViewDirection).oneMinus().clamp().pow(3);
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb.mul(tint).mul(extra).add(fresnel.mul(behind).mul(rim))));
    // Cloud shadows drift over the land and dim direct light only.
    // One texture read per light keeps every material's shader small.
    const n = organicNoise(positionWorld.xz, 700, vec2(uSimTime.mul(0.0024), uSimTime.mul(0.0008))).sub(0.5).mul(2.6);
    const cloud = mix(float(1), float(1).sub(knobs.cloud.mul(0.3)).max(0), smoothstep(0.15, 0.55, n));
    reflectedLight.directDiffuse.mulAssign(cloud);
    reflectedLight.directSpecular.mulAssign(cloud);
  }
}

export class ToyMaterial extends THREE.MeshStandardNodeMaterial {
  constructor(params: THREE.MeshStandardNodeMaterialParameters) {
    super(params);
    // Every toy surface takes part in the edge fade; the shadow pass honours the mask too.
    this.maskNode = edgeMask();
  }

  setupLightingModel() {
    return new SoftLighting();
  }
}

export function toyMaterial({ color: c = '#ffffff', roughness = 0.8, aoAttr = true } = {}) {
  const m = new ToyMaterial({ color: c, roughness, metalness: 0 });
  // Builders bake vertex AO into the aAO attribute.
  if (aoAttr) m.aoNode = attribute('aAO', 'float');
  return m;
}
