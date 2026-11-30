// Load order: station/signs runs first.
import '../station/signs.ts';
import * as THREE from 'three';
import { NL, out, range, rnd } from './base.ts';
import { OUTU } from './land.ts';
import { TRAIN } from '../line/train.ts';
import { STNL } from '../station/platform.ts';

/* Rain in the air: streaks along the wind the train makes, lit by lamps and panes. */
{
  const n = 3600, a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([range(-60, 60), range(-14, 10), range(-30, -2.0), rnd()], i * 4);
  const g = new THREE.InstancedBufferGeometry();
  // One quad per drop: x runs head to tail, y runs across.
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('aDrop', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: OUTU,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
    attribute vec4 aDrop;
    uniform float uScale, uTime, uPour, uSpeed, uDay;
    uniform vec2 uView;
    uniform vec4 uLP[${NL}];
    varying vec3 vC;
    varying vec2 vQ;
    ${TRAIN}
    ${STNL}
    void main() {
      vec3 p = aDrop.xyz;
      float fall = 8.0 + 3.0 * aDrop.w;
      p.y = mod(p.y - uTime * fall + 14.0, 24.0) - 14.0;
      p.x = uCamX + mod(p.x - uCamX + 60.0, 120.0) - 60.0;
      // Seen from the train, the rain moves back and down.
      // The tail is where the drop was one shutter ago.
      // Each drop takes its own share of the wind, and gusts sway it.
      float wk = 0.88 + 0.24 * fract(aDrop.w * 7.31) + 0.06 * sin(uTime * 1.7 + aDrop.x * 0.3);
      vec3 q = p - vec3(-uSpeed * wk, -fall, (fract(aDrop.w * 3.7) - 0.5) * uSpeed * 0.06) * 0.022;
      vec4 ca = projectionMatrix * viewMatrix * vec4(p, 1.0);
      vec4 cb = projectionMatrix * viewMatrix * vec4(q, 1.0);
      vQ = position.xy;
      if (ca.w < 0.4 || cb.w < 0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); return; }
      vec2 h = uView * 0.5;
      vec2 pa = ca.xy / ca.w * h, pb = cb.xy / cb.w * h;
      vec2 dir = pb - pa;
      float len = length(dir);
      dir = len > 0.001 ? dir / len : vec2(0.0, 1.0);
      // A drop is about 2 mm wide; it never draws thinner than a pixel.
      float wpx = clamp(0.002 * uScale * 400.0 / ca.w, 1.0, 5.0);
      vec2 s = mix(pa, pb, position.x) + dir * (position.x * 2.0 - 1.0) * wpx + vec2(-dir.y, dir.x) * position.y * wpx;
      gl_Position = vec4(s / h, mix(ca.z / ca.w, cb.z / cb.w, position.x), 1.0);
      vec3 c = vec3(0.012, 0.014, 0.019) + vec3(1.0, 0.66, 0.36) * trainLight(p) * 1.6;
      for (int i = 0; i < ${NL}; i++) { vec3 L = uLP[i].xyz - p; c += LAMPC * uLP[i].w * 6.0 / (dot(L, L) + 2.0); }
      // No rain falls under the hall roof.
      if (uHall > 0.5 && abs(p.x - uStn.x) < 200.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); return; }
      // Station lights catch the rain at a platform.
      c += stnLight(p, vec3(0.0, 1.0, 0.0)) * 0.3;
      // By day the drops only catch the grey sky.
      c = mix(c, vec3(0.045, 0.05, 0.056), uDay);
      // One drop's light spreads over its streak, so long streaks dim.
      vC = c * uPour * wpx / (wpx + len * 0.35);
      // Streaks right by the eye would smear into bands, so they fade out.
      vC *= smoothstep(0.8, 2.2, ca.w);
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vC;
    varying vec2 vQ;
    void main() {
      float a = exp(-vQ.y * vQ.y * 3.0) * smoothstep(0.0, 0.15, vQ.x) * smoothstep(1.0, 0.6, vQ.x);
      gl_FragColor = vec4(vC * a, 1.0);
    }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 5;
  out.add(m);
}
