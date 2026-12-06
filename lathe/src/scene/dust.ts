// Dust motes in the shop air. They show only where the lamp cone lights them.
// The piece throws a shadow through the dust below it.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3,
} from 'three';
import { reduced } from '../../../shared/stim.js';
import { renderer } from '../setup.ts';
import { LAMP, spot } from './lamp.ts';
import { camera, LEN, R0, scene } from './world.ts';

const COUNT = 1200;
// The air box round the lamp cone, in scene units.
const LO = new Vector3(-1.7, -0.6, -0.5), SIZE = new Vector3(3.2, 2.0, 1.6);

const pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT * 4);
for (let i = 0; i < COUNT; i++) {
  pos.set([Math.random(), Math.random(), Math.random()], i * 3);
  seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
}
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(pos, 3));
geo.setAttribute('aSeed', new BufferAttribute(seed, 4));

export const DUST = { amount: 1, size: 0.02 };

const axis = spot.target.position.clone().sub(spot.position).normalize();
const u = {
  uTime: { value: 0 },
  uLo: { value: LO }, uSize: { value: SIZE },
  uLamp: { value: spot.position.clone() }, uAxis: { value: axis },
  uCos: { value: new Vector3() },
  uColor: { value: new Color(LAMP.color) },
  uAmount: { value: DUST.amount }, uMote: { value: DUST.size },
  uScale: { value: 1 },
  uPiece: { value: new Vector3(LEN / 2, R0, 0) },
};

const mat = new ShaderMaterial({
  uniforms: u,
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec4 aSeed;
    uniform float uTime, uAmount, uMote, uScale;
    uniform vec3 uLo, uSize, uLamp, uAxis, uCos, uPiece;
    varying float vGlow;
    void main() {
      // Each mote drifts on its own slow path and wraps inside the box.
      vec3 v = (aSeed.xyz - 0.5) * vec3(0.05, 0.03, 0.04) + vec3(0.0, -0.004, 0.0);
      float t = uTime;
      vec3 wob = 0.03 * vec3(sin(t * 0.31 + aSeed.w * 40.0), sin(t * 0.23 + aSeed.x * 50.0), sin(t * 0.27 + aSeed.y * 30.0));
      vec3 p = uLo + mod(position * uSize + v * t + wob, uSize);
      vec3 toP = p - uLamp;
      float d = length(toP);
      // The lamp cone: full inside, a soft fall at the edge.
      float cone = smoothstep(uCos.x, uCos.y, dot(toP / d, uAxis));
      float fall = 1.0 / (1.0 + d * d * 0.6);
      // The piece blocks the light: test the lamp ray against the blank.
      vec2 a = uLamp.yz, b = p.yz, ab = b - a;
      float k = clamp(-dot(a, ab) / dot(ab, ab), 0.0, 1.0);
      float xk = mix(uLamp.x, p.x, k);
      float lit = (length(a + ab * k) < uPiece.y && abs(xk) < uPiece.x) ? 0.0 : 1.0;
      // Motes tumble, so their glint comes and goes.
      float glint = 0.55 + 0.45 * sin(t * (0.6 + aSeed.w * 1.4) + aSeed.z * 60.0);
      // Dust glows brighter toward the light.
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vec3 eye = normalize((viewMatrix * vec4(uLamp, 1.0)).xyz - mv.xyz);
      float fwd = 0.5 + 0.8 * pow(max(0.0, dot(eye, normalize(-mv.xyz))), 3.0);
      vGlow = 4.0 * cone * fall * lit * glint * fwd * uAmount * (0.4 + 0.6 * aSeed.y);
      gl_Position = projectionMatrix * mv;
      float px = uMote * (0.6 + 0.8 * aSeed.x) * uScale / -mv.z;
      // A mote under 1.5 px fades, so it does not shimmer.
      vGlow *= clamp(px / 1.5, 0.0, 1.0);
      gl_PointSize = clamp(px, 1.5, 16.0);
      if (vGlow < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor;
    varying float vGlow;
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      float a = smoothstep(1.0, 0.0, r);
      gl_FragColor = vec4(uColor * vGlow * a, 1.0);
    }`,
});

const dust = new Points(geo, mat);
dust.frustumCulled = false;
dust.userData.noShadow = true;
scene.add(dust);

// Reduced motion keeps the drift slow.
export function driftDust(dt: number) {
  u.uTime.value += dt * (reduced() ? 0.3 : 1);
}
// The lamp, the Dev rows and the lens feed the shader before each draw.
export function syncDust() {
  u.uCos.value.set(Math.cos(spot.angle), Math.cos(spot.angle * (1 - spot.penumbra)), 0);
  u.uAmount.value = DUST.amount * spot.intensity / 18;
  u.uMote.value = DUST.size;
  u.uScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
}
