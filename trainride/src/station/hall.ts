// Load order: trains/sides runs first.
import '../trains/sides.ts';
import * as THREE from 'three';
import { NL, out, sstep } from '../world/base.ts';
import { OUTU } from '../world/land.ts';
import { HAZE, PBRL } from '../sky/haze.ts';
import { TRAIN } from '../line/train.ts';
import { platform, ramps, solid } from './platform.ts';
import { TSIDE } from '../trains/sides.ts';

/* Zurich HB's track field: five tracks under the hall and out to the throat, then merging into the line. */
// The deck sits at rail level; its far edge drops to the ground as an embankment.
// The five tracks join the line one by one, the outermost first; YZ holds their places under the hall.
const YZ = [-13.4, -26, -40, -54, -68];
const yardZ = (k: number, d: number) => YZ[k] + (-5.6 - YZ[k]) * sstep(1500 - 150 * k, 2050 - 150 * k, d);
const yardEdge = (d: number) => Math.min(...YZ.map((_, k) => yardZ(k, d))) - 8;
export const yard = (() => {
  const P: number[] = [], N: number[] = [], seg = 160, a = -260, b = 2100;
  const quad = (p: number[], q: number[], r: number[], s: number[], n: number[]) => { P.push(...p, ...q, ...r, ...p, ...r, ...s); for (let k = 0; k < 6; k++) N.push(...n); };
  for (let k = 0; k < seg; k++) {
    const d0 = a + (b - a) * k / seg, d1 = a + (b - a) * (k + 1) / seg, e0 = yardEdge(d0), e1 = yardEdge(d1);
    // The deck starts just past the line's second track, a hair above the bed, so a joining track runs right up to it.
    quad([d0, -2.49, -7.0], [d1, -2.49, -7.0], [d1, -2.49, e1], [d0, -2.49, e0], [0, 1, 0]);
    // The far bank: down 6 m over 9 m.
    quad([d0, -2.5, e0], [d1, -2.5, e1], [d1, -8.5, e1 - 9], [d0, -8.5, e0 - 9], [0, 0.83, -0.55]);
  }
  // The end behind the buffers: a bank down toward the city.
  quad([a, -2.49, -7.0], [a, -2.49, -76], [a - 9, -8.5, -85], [a - 9, -8.5, -7.0], [-0.55, 0.83, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const m = new THREE.Mesh(g, solid(/* glsl */`
  float d = vP.x - uYard;
  // Ballast, a little mottled; the banks are darker and grassier.
  alb = vec3(0.17, 0.16, 0.145) * (0.88 + 0.24 * vnoise(vP.xz * vec2(0.6, 1.4)));
  if (N.y > 0.95) {
    float fs = 1.0 - smoothstep(0.25, 0.7, fwidth(d / 0.6));
    for (int k = 0; k < 5; k++) {
      float z0 = k == 0 ? -13.4 : k == 1 ? -26.0 : k == 2 ? -40.0 : k == 3 ? -54.0 : -68.0;
      // Each track swings over to the line on its own stretch, the outermost first.
      float m = smoothstep(1500.0 - float(k) * 150.0, 2050.0 - float(k) * 150.0, d);
      float dz = vP.z - mix(z0, -5.6, m);
      if (abs(dz) > 1.4) continue;
      // Concrete sleepers every 0.6 m, faded before they shimmer.
      float sl = step(fract(d / 0.6), 0.42) * step(abs(dz), 1.3);
      alb = mix(alb, vec3(0.27, 0.26, 0.245), sl * mix(0.3, 0.7, fs));
      // Two rails: a dark web with a bright head, each with a thin shadow beside it.
      float fr = fwidth(dz) + 0.004, ad = abs(abs(dz) - 0.7175);
      alb *= 1.0 - 0.35 * (1.0 - smoothstep(0.04, 0.09 + fr, ad));
      float rl = 1.0 - smoothstep(0.03, 0.03 + fr, ad);
      alb = mix(alb, vec3(0.55, 0.54, 0.52), rl);
    }
  } else alb = mix(alb, vec3(0.08, 0.13, 0.05), 0.6);
  // The hall roof keeps the sun off its part of the field.
  shade = smoothstep(200.0, 228.0, abs(d));
`));
  m.frustumCulled = false;
  out.add(m);
  // Trains stand in the yard beyond the hall, dark and empty; one unit shunts slowly on the near track.
  // Each is [track, metres from the hall's middle, length, saloon light, shunts].
  for (const [k, x0, len, lit, moves] of [[1, 300, 200, 0, 0], [1, 590, 150, 0, 0], [2, 380, 300, 0.12, 0], [3, 270, 100, 0, 0], [3, 480, 250, 0, 0], [4, 330, 400, 0, 0], [0, 430, 75, 0.7, 1]]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(len, 6.2).translate(x0 + len / 2, 0.6, YZ[k] + 1.45), new THREE.ShaderMaterial({
      uniforms: OUTU,
      vertexShader: /* glsl */`
      uniform float uTime;
      varying vec3 vW;
      varying float vU;
      void main() {
        vU = uv.x * ${len}.0;
        vec3 p = position;
        // The shunter creeps out and back along 420 m.
        p.x += ${moves ? '210.0 * (1.0 - cos(uTime * 0.014))' : '0.0'};
        vec4 w = modelMatrix * vec4(p, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
      fragmentShader: /* glsl */`
      uniform vec4 uLP[${NL}];
      varying vec3 vW;
      varying float vU;
      ${TRAIN}
      ${HAZE}
      ${PBRL}
      ${TSIDE}
      void main() {
        vec4 r = trainSide(vW, vU, ${len}.0, 0.0, ${lit.toFixed(2)}, 1.0);
        if (r.a < 0.5) discard;
        gl_FragColor = vec4(r.rgb, 1.0);
      }`,
    }));
    t.frustumCulled = false;
    m.add(t);
  }
  return m;
})();
// Zurich HB: one long hall roof with a field of lamps, more platforms, and a train waiting alongside.
export const hall = new THREE.Group();
platform.add(hall);
hall.add(new THREE.Mesh(new THREE.BoxGeometry(420, 0.4, 70).translate(0, 7.6, -36), solid(/* glsl */`
  vec2 g = vec2(x / 8.0, vP.z / 7.0);
  vec2 f = (fract(g) - 0.5) * vec2(8.0, 7.0);
  // A lamp in each bay; the truss lines blur with the smear.
  float lamp = exp(-dot(f, f) / 0.05);
  float tr = 1.0 - smoothstep(0.04, 0.08 + uSmear, abs(fract(x / 16.0) - 0.5) * 16.0);
  alb = vec3(0.07, 0.072, 0.075) * (1.0 + 0.8 * tr);
  // Glazed bands let the day in along the roof.
  float sky = step(0.5, fract(vP.z / 14.0)) * 0.5;
  glow = HALLC * lamp * 4.0 * (1.0 - uDay) + skyA(1.0) * sky * 0.6 * uDay;
  shade = 0.0;
`)));
{
  const hp = solid(/* glsl */`
  alb = vec3(0.3, 0.29, 0.27) * (0.92 + 0.16 * vnoise(vec2(x * 0.5, vP.z)));
  // White safety lines along both edges.
  alb = mix(alb, vec3(0.8), smoothstep(0.08, 0.05, abs(abs(fract((vP.z + 3.0) / 14.0) * 14.0 - 4.0) - 3.4)) * step(0.5, N.y));
  shade = 0.4;
`);
  hp.side = THREE.DoubleSide;
  for (const z of [-19, -33, -47, -61]) {
    hall.add(new THREE.Mesh(new THREE.BoxGeometry(380, 0.6, 8).translate(0, -2.2, z), hp));
    ramps(hall, 190, z + 4, z - 4, hp);
  }
}
// A train standing at a platform: the shared side, lit saloons, no sun.
// x0 is its tail in group space, zt its track's middle line.
// uniforms may replace the world's own, for a fixed light.
export function standing(x0: number, len: number, zt: number, uniforms: Record<string, THREE.IUniform> = OUTU) {
  return new THREE.Mesh(new THREE.PlaneGeometry(len, 6.2).translate(x0 + len / 2, 0.6, zt + 1.45), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
    varying vec3 vW;
    varying float vU;
    void main() {
      vU = uv.x * ${len}.0;
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
    fragmentShader: /* glsl */`
    uniform vec4 uLP[${NL}];
    varying vec3 vW;
    varying float vU;
    ${TRAIN}
    ${HAZE}
    ${PBRL}
    ${TSIDE}
    void main() {
      vec4 r = trainSide(vW, vU, ${len}.0, 0.0, 0.7, 0.0);
      if (r.a < 0.5) discard;
      gl_FragColor = vec4(r.rgb, 1.0);
    }`,
  }));
}
// Trains stand at two hall platforms, under the roof.
for (const [x0, len, zt] of [[-170, 260, -26], [-120, 150, -40]]) hall.add(standing(x0, len, zt));
hall.children.forEach(m => { m.frustumCulled = false; });
