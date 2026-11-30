// Film grain: a full-screen sheet that multiplies the finished frame.
// It draws last. The grade's own hash gives fine grain with no banding.
import { CustomBlending, Mesh, PlaneGeometry, ShaderMaterial, SrcColorFactor, ZeroFactor } from 'three';
import { GRADE } from '../../../shared/grade.js';

export const grainU = { uGrain: { value: 0.04 }, uSeed: { value: 0 } };
export const grain = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
  uniforms: grainU,
  vertexShader: /* glsl */`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */`
precision highp float;
uniform float uGrain, uSeed;
${GRADE}
void main() {
  float n = gdHash(gl_FragCoord.xy + uSeed * vec2(37.0, 17.0));
  gl_FragColor = vec4(vec3(1.0 + (n - 0.5) * 2.0 * uGrain), 1.0);
}`,
  blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor,
  depthTest: false, depthWrite: false, transparent: true,
}));
grain.frustumCulled = false;
grain.renderOrder = 1000;
// A new seed each drawn frame moves the grain.
grain.onBeforeRender = () => { grainU.uSeed.value = (grainU.uSeed.value + 1) % 1024; };
