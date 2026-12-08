// The dusk sky, the sun and the far tree line, as one function of direction.
// The water reflects the same function, so the shore mirrors itself.
import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { scene, SUN } from './world.ts';

export const SKY_GLSL = /* glsl */`
uniform vec3 uSun;
float skyHash(float n) { return fract(sin(n * 91.7) * 43758.5453); }
// One row of pointed firs; the result is the height of its top.
float firs(float az, float density, float seed) {
  float u = az * density, i = floor(u);
  float top = 0.0;
  for (float k = -1.0; k <= 1.0; k++) {
    float c = i + k;
    float centre = c + 0.2 + 0.6 * skyHash(c + seed);
    float tall = 0.35 + 0.65 * skyHash(c * 1.7 + seed);
    top = max(top, tall * max(0.0, 1.0 - abs(u - centre) / 0.95));
  }
  return top;
}
vec3 sky(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 col = mix(vec3(0.95, 0.42, 0.18), vec3(0.42, 0.2, 0.26), smoothstep(0.0, 0.13, h));
  col = mix(col, vec3(0.055, 0.08, 0.17), smoothstep(0.08, 0.5, h));
  float s = max(dot(normalize(d), uSun), 0.0);
  col += vec3(1.0, 0.5, 0.18) * (pow(s, 40.0) * 0.55 + pow(s, 400.0) * 1.2);
  col += vec3(8.0, 5.0, 2.4) * smoothstep(0.99986, 0.99993, s);
  float level = length(d.xz);
  float az = atan(d.x, -d.z), el = d.y / max(level, 1e-4);
  // Hills behind, then two rows of trees.
  float hills = 0.028 + 0.012 * sin(az * 3.1 + 1.3) + 0.007 * sin(az * 7.7);
  col = mix(col, vec3(0.17, 0.085, 0.11), smoothstep(0.0012, -0.0012, el - hills));
  float back = 0.014 + 0.006 * sin(az * 5.3) + 0.016 * firs(az, 90.0, 3.0);
  col = mix(col, vec3(0.06, 0.038, 0.05), smoothstep(0.001, -0.001, el - back));
  float front = 0.007 + 0.004 * sin(az * 9.1 + 2.0) + 0.018 * firs(az, 55.0, 11.0) * smoothstep(-0.2, 0.5, abs(az + 0.1));
  col = mix(col, vec3(0.018, 0.016, 0.02), smoothstep(0.001, -0.001, el - front));
  return col;
}
`;

const dome = new Mesh(new SphereGeometry(500, 32, 16), new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: { uSun: { value: SUN } },
  vertexShader: `varying vec3 vDir;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vDir = w.xyz - cameraPosition;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `varying vec3 vDir;
    ${SKY_GLSL}
    void main() {
      gl_FragColor = vec4(sky(normalize(vDir)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
dome.renderOrder = -1;
scene.add(dome);
