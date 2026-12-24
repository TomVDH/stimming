// The block's materials: one surface a tone, on the relief tiles of shared/surfaces-gl.ts.
// Metal and glass mirror a plain day sky. It dims where little light comes.
import * as THREE from 'three';
import type { MeshStandardMaterial } from 'three';
import { makeSurfacesGL } from '../../../shared/surfaces-gl.js';
import { FLOOR } from '../dims.ts';
import { renderer } from '../setup.ts';

/** The materials' look; the Dev sheet (?dev) edits it. detail 0 is the plain grey tone. */
export const SKIN = { detail: { value: 1 }, relief: { value: 0.8 }, shine: { value: 0.7 } };
const S = makeSurfacesGL(THREE, renderer);

// The sky is pale at the horizon, with a soft sun. The ground is grey.
const SKY = /* glsl */`
varying vec3 vD;
void main() {
  vec3 d = normalize(vD), sun = normalize(vec3(-0.36, 0.47, 0.86));
  vec3 c = mix(vec3(0.95, 0.97, 1.0), vec3(0.36, 0.5, 0.72), pow(max(d.y, 0.0), 0.55));
  c = mix(c, vec3(0.2, 0.19, 0.18), smoothstep(0.03, -0.06, d.y));
  gl_FragColor = vec4(c + vec3(6.0, 5.4, 4.5) * pow(max(dot(d, sun), 0.0), 90.0), 1.0);
}`;
function sky() {
  const room = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 32), m = new THREE.ShaderMaterial({ side: THREE.BackSide, fragmentShader: SKY, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' });
  room.add(new THREE.Mesh(g, m));
  const bake = new THREE.PMREMGenerator(renderer), { texture } = bake.fromScene(room, 0.01);
  bake.dispose();
  g.dispose();
  m.dispose();
  return texture;
}
const env = sky();

const f = (v: number) => v.toFixed(3);
/** GLSL: skin() turns a tone's colour into a surface. Each branch reads a flat value, so the tiles keep their mips. */
const GLSL = (at: (tone: string) => string) => /* glsl */`
${S.glsl}
uniform float uDetail, uRelief, uMirror;
flat varying float vTone;
struct Skin { vec3 color; float rough; float metal; vec3 normal; };
bool tone(float t) { return abs(vTone - t) < 0.5; }
Skin skin(vec3 p, vec3 n, vec3 c) {
  Skin k = Skin(c, 0.92, 0.0, n);
  if (uDetail <= 0.0) return k;
  Surf s;
  bool flatTop = n.y > 0.8;
  if (tone(${at('floor')}) && flatTop) {
    // Big slabs in the station and underground, small pavers on the street.
    bool in2 = p.y > ${f(FLOOR.station - 1)} || p.y < ${f(FLOOR.concourse + 1)};
    s = sfPavers(p, n, c * 1.16, in2 ? 1.2 : 0.8, in2 ? 0.006 : 0.009, uRelief);
    k = Skin(s.color * mix(1.0, s.ao, 0.5), p.y < ${f(FLOOR.concourse + 1)} ? s.rough * 0.7 : s.rough, 0.0, s.normal);
  } else if (tone(${at('road')}) || tone(${at('bed')})) {
    // Asphalt: grit, patches, and a dull polish where the tyres run.
    vec4 grit = 0.5 * (sfTone(p, n, 2.9) + sfTone(p.zyx + 1.3, n.zyx, 4.3)), near = sfTone(p + 2.3, n, 0.9), wide = sfTone(p + 7.7, n, 0.13);
    k.color = c * (0.95 + 0.1 * near.y + 0.12 * (wide.y - 0.5)) * (0.88 + 0.24 * grit.y) * (1.0 - 0.15 * near.w);
    k.rough = clamp(0.93 - 0.14 * wide.y + 0.1 * (grit.y - 0.5), 0.55, 1.0);
    k.normal = normalize(n + sfSlope(p, n, 2.9) * uRelief * 0.7 + sfSlope(p + 2.3, n, 0.9) * uRelief * 0.3);
  } else if (tone(${at('paint')})) {
    // Road paint, worn through to the asphalt in spots.
    vec4 near = sfTone(p, n, 1.7), fine = sfTone(p, n, 6.1);
    float worn = smoothstep(0.62, 0.86, near.y * 0.6 + fine.y * 0.5);
    k.color = mix(c * (0.9 + 0.2 * fine.y), vec3(0.13), worn * 0.7);
    k.rough = mix(0.55, 0.9, worn);
    k.normal = normalize(n + sfSlope(p, n, 6.1) * uRelief * 0.7);
  } else if (tone(${at('steel')}) || tone(${at('sign')})) {
    s = sfMetal(p, n, c, tone(${at('sign')}) ? 0.0 : 0.12);
    k = Skin(mix(c, s.color, 0.5), s.rough + 0.08, 0.35, normalize(mix(n, s.normal, 0.3)));
  } else if (tone(${at('rail')})) {
    // The wheels keep the top bright. The sides rust.
    vec4 near = sfTone(p, n, 2.3);
    s = sfSteel(p, n);
    if (flatTop) k = Skin(s.color, s.rough + 0.08, 1.0, n);
    else k = Skin(mix(vec3(0.1, 0.075, 0.06), vec3(0.16, 0.125, 0.1), near.y), 0.88, 0.1, n);
  } else if (tone(${at('glass')})) {
    k = Skin(c * 0.6, 0.07, 0.0, n);
  } else if (tone(${at('grass')})) {
    vec3 q = vec3(0.8 * p.x + 0.6 * p.z, p.y, 0.8 * p.z - 0.6 * p.x);
    vec4 blade = 0.5 * (sfTone(p, vec3(0.0, 1.0, 0.0), 2.9) + sfTone(q, vec3(0.0, 1.0, 0.0), 1.7)), near = sfTone(p, vec3(0.0, 1.0, 0.0), 0.8), wide = sfTone(p + 4.0, vec3(0.0, 1.0, 0.0), 0.17);
    k.color = c * mix(vec3(0.82, 0.92, 0.72), vec3(1.2, 1.1, 0.95), clamp(near.y * 0.5 + wide.y * 0.6 - 0.05, 0.0, 1.0)) * (0.72 + 0.56 * blade.y);
    k.rough = 0.95;
    k.normal = normalize(n + sfSlope(p, n, 2.9) * uRelief * 1.5);
  } else if (tone(${at('leaf')})) {
    vec4 clump = sfTone(p, n, 1.9), fine = sfTone(p.yzx, n.yzx, 6.7);
    k.color = c * mix(vec3(0.62, 0.75, 0.55), vec3(1.4, 1.25, 0.95), clamp(clump.y * 0.6 + fine.y * 0.6 - 0.1, 0.0, 1.0));
    k.rough = 0.72;
    k.normal = normalize(n + (sfSlope(p, n, 1.9) * 3.0 + sfSlope(p.yzx, n.yzx, 6.7).zxy * 3.0) * uRelief);
  } else if (tone(${at('bark')})) {
    vec4 near = sfTone(p * vec3(3.0, 0.5, 3.0), n, 2.0);
    k.color = c * (0.55 + 0.9 * near.y);
    k.rough = 0.95;
    k.normal = normalize(n + sfSlope(p * vec3(3.0, 0.5, 3.0), n, 2.0) * uRelief * 2.5);
  } else if (tone(${at('soil')})) {
    // Earth in level layers.
    vec4 bed = sfTone(p * vec3(0.16, 1.5, 0.16), n, 0.5), near = 0.5 * (sfTone(p, n, 0.37) + sfTone(p.zyx + 3.1, n.zyx, 0.83));
    k.color = c * mix(vec3(0.7, 0.66, 0.6), vec3(1.35, 1.2, 1.0), bed.y) * (0.75 + 0.5 * near.y);
    k.rough = 1.0;
    k.normal = normalize(n + sfSlope(p, n, 0.37) * uRelief * 1.5);
  } else if (tone(${at('cream')}) || tone(${at('ochre')}) || tone(${at('lilac')})) {
    k.rough = 0.65;
  } else {
    // Cast concrete: the slabs, the walls, the kerbs.
    s = sfConcrete(p, n, c * 1.1, c * 0.68, uRelief * 0.8, tone(${at('pale')}) ? 0.1 : 0.28);
    k = Skin(s.color * mix(1.0, s.ao, 0.5), min(1.0, s.rough + 0.12), 0.0, s.normal);
  }
  return Skin(mix(c, k.color, uDetail), mix(0.92, k.rough, uDetail), k.metal * uDetail, normalize(mix(n, k.normal, uDetail)));
}
`;

/** Gives a material of the block its surfaces. Its shader has vP in metres, and aTone holds each point's tone. */
export function dressSkin(m: MeshStandardMaterial, tones: string[]) {
  const was = m.onBeforeCompile, glsl = GLSL(t => tones.indexOf(t).toFixed(1));
  m.envMap = env;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    Object.assign(s.uniforms, S.u, { uDetail: SKIN.detail, uRelief: SKIN.relief, uMirror: SKIN.shine });
    s.vertexShader = 'attribute float aTone;\nflat varying float vTone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = aTone;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `${glsl}\nvoid main() {`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
Skin own = skin(vP, inverseTransformDirection(normal, viewMatrix), diffuseColor.rgb);
diffuseColor.rgb = own.color;
roughnessFactor = own.rough;
metalnessFactor = own.metal;
normal = normalize((viewMatrix * vec4(own.normal, 0.0)).xyz);`)
      // The probes give the bounced light, so the sky gives only its mirror image.
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
radiance *= uMirror * smoothstep(0.05, 1.1, dot(irradiance, vec3(0.3, 0.6, 0.1)));
iblIrradiance = vec3(0.0);`);
  };
}
