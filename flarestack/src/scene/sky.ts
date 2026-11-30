// The sky: a dome round the camera with the hour's palette and a cloud deck.
// The sea mirrors the same function, so sky and water always agree.
import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import { SKY } from '../../../shared/sky.js';

const v3 = () => ({ value: new Vector3() });
// uSFlamePos and uSFlameCol: the two flare flames, for their light on the cloud base.
export const skyU = {
  uSSun: v3(), uSZen: v3(), uSMid: v3(), uSBand: v3(), uSAnti: v3(), uSLit: v3(), uSShade: v3(), uSHor: v3(),
  uSStars: { value: 0 }, uSCover: { value: 0.7 }, uST: { value: 0 },
  uSFlamePos: { value: [new Vector3(), new Vector3()] }, uSFlameCol: { value: [new Vector3(), new Vector3()] },
};
// The cloud base stands this high, in metres.
const BASE = 900;
// skyColor(dir, octaves) is the sky along a ray from the camera.
export const SKYFN = /* glsl */`
uniform vec3 uSSun, uSZen, uSMid, uSBand, uSAnti, uSLit, uSShade, uSHor;
uniform float uSStars, uSCover, uST;
uniform vec3 uSFlamePos[2], uSFlameCol[2];
${SKY}
vec3 skyColor(vec3 dir, int octaves) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.0), dir.z));
  vec3 c = skSky(d, uSSun, uSZen, uSMid, uSBand, uSAnti, uSStars * (1.0 - uSCover), uST);
  // An overcast sky loses its colour.
  c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))) * 0.6, uSCover * 0.7);
  vec4 cl = skCloudsN(d, uSSun, uST, uSCover, uSLit, uSShade, octaves);
  // A thick deck is dark underneath.
  cl.rgb *= mix(1.0, 0.5, uSCover);
  // A flame lights the cloud base above it; the light stays in a patch over the flare.
  vec3 P = cameraPosition + d * (${BASE.toFixed(1)} - cameraPosition.y) / max(d.y, 0.03);
  vec3 air = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 q = P - uSFlamePos[i];
    float h = ${BASE.toFixed(1)} - uSFlamePos[i].y;
    float fall = h * h / dot(q, q);
    cl.rgb += uSFlameCol[i] * fall * fall;
    // Wet air round the flame scatters its light: a tight core and a wide halo.
    vec3 to = uSFlamePos[i] - cameraPosition;
    float near = max(dot(d, normalize(to)), 0.0);
    air += uSFlameCol[i] * (pow(near, 400.0) * 1.2 + pow(near, 60.0) * 0.12) * min(1.0, 900.0 / length(to));
  }
  c = mix(c, cl.rgb, cl.a);
  // The sky meets the fog colour at the horizon, so no seam shows.
  return mix(c, uSHor, exp(-d.y * 16.0)) + air * (0.4 + 0.6 * uSCover);
}`;

const VS = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
}`;
const FS = /* glsl */`
precision highp float;
varying vec3 vDir;
${SKYFN}
void main() {
  gl_FragColor = vec4(skyColor(normalize(vDir), 5), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// The dome draws first and writes no depth, so everything else covers it.
export const sky = new Mesh(new SphereGeometry(20000, 48, 24), new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: skyU, side: BackSide, depthTest: false, depthWrite: false,
}));
sky.frustumCulled = false;
sky.renderOrder = -10;
