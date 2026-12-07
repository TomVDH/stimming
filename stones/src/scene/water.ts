// The lake: a flat plane with ripples in its normal.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector4 } from 'three';
import { EDGE_GLSL, SHALLOW } from './shore.ts';
import { SKY_GLSL } from './sky.ts';
import { scene, SUN } from './world.ts';

const MAX = 32;
// A ring grows at GROW and fades over LIFE.
export const RING = { grow: 1.2, life: 4 };
// x, z, start time, strength.
const rings = Array.from({ length: MAX }, () => new Vector4(0, 0, -100, 0));
export const waterU = { uSun: { value: SUN }, uTime: { value: 0 }, uDrift: { value: 0 }, uRings: { value: rings } };
let next = 0, lastStart = -100;

export function addRing(x: number, z: number, time: number, strength: number) {
  rings[next].set(x, z, time, strength);
  next = (next + 1) % MAX;
  lastStart = time;
}
export function clearRings() {
  for (const r of rings) r.set(0, 0, -100, 0);
  lastStart = -100;
}
export const ringsAlive = (time: number) => time - lastStart < RING.life;

const geo = new PlaneGeometry(1000, 1000);
geo.rotateX(-Math.PI / 2);
const lake = new Mesh(geo, new ShaderMaterial({
  uniforms: waterU,
  // The shallows let the gravel show through.
  transparent: true,
  vertexShader: `varying vec3 vWorld;
    void main() {
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    }`,
  fragmentShader: `varying vec3 vWorld;
    uniform float uTime, uDrift;
    uniform vec4 uRings[${MAX}];
    ${SKY_GLSL}
    ${EDGE_GLSL}
    // Slope of a slow, low swell.
    vec2 swell(vec2 p) {
      vec2 g = vec2(0.0);
      vec2 d = vec2(0.31, 0.95);
      float k = 2.1, a = 0.0045;
      for (int i = 0; i < 5; i++) {
        g += d * a * k * cos(dot(p, d) * k + uDrift * sqrt(9.8 * k) * 0.35 + float(i) * 2.4);
        d = mat2(0.36, 0.93, -0.93, 0.36) * d;
        k *= 1.73;
        a *= 0.5;
      }
      return g;
    }
    void main() {
      vec2 p = vWorld.xz;
      float far = length(vWorld - cameraPosition);
      // Distant ripples blur out, so they do not shimmer.
      vec2 g = swell(p) / (1.0 + far * 0.06);
      for (int i = 0; i < ${MAX}; i++) {
        float age = uTime - uRings[i].z;
        if (age < 0.0 || age > ${RING.life.toFixed(1)}) continue;
        vec2 q = p - uRings[i].xy;
        float r = length(q);
        float x = r - ${RING.grow.toFixed(1)} * age - 0.04;
        if (abs(x) > 0.6) continue;
        float fade = 1.0 - age / ${RING.life.toFixed(1)};
        float wave = exp(-x * x * 22.0) * cos(x * 26.0);
        g += q / max(r, 0.02) * wave * fade * fade * uRings[i].w * 0.22 / (1.0 + r * 0.35);
      }
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 view = normalize(vWorld - cameraPosition);
      vec3 r = reflect(view, n);
      r.y = abs(r.y);
      float fresnel = 0.02 + 0.98 * pow(1.0 - clamp(dot(-view, n), 0.0, 1.0), 5.0);
      vec3 deep = vec3(0.012, 0.022, 0.032);
      float shine = clamp(fresnel * 1.7 + 0.12, 0.0, 1.0);
      float deepness = smoothstep(0.0, ${SHALLOW.toFixed(2)}, shoreEdge(p.x) - p.y);
      // Inland of the edge there is no water at all.
      float wetline = smoothstep(-0.012, 0.02, shoreEdge(p.x) - p.y);
      gl_FragColor = vec4(mix(deep, sky(r), shine), mix(min(1.0, shine + 0.12), 1.0, deepness) * wetline);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
// The lake draws before the aim dots and the droplets.
lake.renderOrder = -1;
scene.add(lake);
