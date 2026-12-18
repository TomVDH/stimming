// The jet's look: a bright fan sheet from the nozzle that tears into drops at the wall.
// Spray and mist come from the shared splash: ricochet drops off the wall, mist that sinks and drifts.
import { Mesh, BufferGeometry, BufferAttribute, ShaderMaterial, DoubleSide, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Vector3, Color } from 'three';
import { createSplash } from '../../../shared/splash.js';

/**
 * The sheet's quad: nozzle left, wall left, wall right, nozzle right.
 * The nozzle edge is 2 cm wide; the wall edge spans the footprint, 1 cm off the wall.
 * @returns {number[]}
 */
export function fanCorners(nozzle, hit, angle, half) {
  const c = Math.cos(angle), s = Math.sin(angle), n = 0.01, z = 0.01;
  return [
    nozzle[0] - c * n, nozzle[1] - s * n, nozzle[2],
    hit[0] - c * half, hit[1] - s * half, z,
    hit[0] + c * half, hit[1] + s * half, z,
    nozzle[0] + c * n, nozzle[1] + s * n, nozzle[2]
  ];
}

const SHEET_VS = /* glsl */`varying vec2 vUv; varying vec3 vW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// x runs across the fan, y from the nozzle (0) to the wall (1).
const SHEET_FS = /* glsl */`varying vec2 vUv; varying vec3 vW;
uniform float uTime, uOn;
uniform vec3 uSun, uSunCol, uSky;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y);
}
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5) * 0.0796; }
void main() {
  float a = vUv.y, x = vUv.x;
  // Streaks run out from the nozzle at the jet's speed.
  float st = 0.6 * n2(vec2(x * 46.0, a * 5.0 - uTime * 28.0)) + 0.4 * n2(vec2(x * 110.0, a * 11.0 - uTime * 40.0));
  // The sheet thins as it fans out, and its edges fray.
  float edge = smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x);
  float body = mix(0.85, 0.35, a) * (0.55 + 0.6 * st) * mix(1.0, edge, smoothstep(0.1, 0.6, a));
  // Over the last third the sheet tears into drops.
  float tear = smoothstep(0.55, 0.95, a);
  vec2 cell = vec2(x * 60.0, a * 26.0 - uTime * 30.0);
  float drop = smoothstep(0.62, 0.8, n2(cell) * 0.7 + n2(cell * 2.3) * 0.3);
  float alpha = mix(body, drop * 0.9, tear) * uOn * smoothstep(0.0, 0.04, a);
  vec3 rd = normalize(vW - cameraPosition);
  vec3 col = uSky * (0.9 + 0.4 * st) + uSunCol * hg(dot(rd, uSun), 0.7) * 6.0;
  gl_FragColor = vec4(col, alpha * 0.55);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

const rnd = (a, b) => a + Math.random() * (b - a);

/**
 * @param {import('three').Scene} scene
 * @param {{ sunDir: Vector3, sunCol: Color, sky: Color, fog: Color, fogL: number, touch?: boolean }} o
 */
export function createJet(scene, { sunDir, sunCol, sky, fog, fogL, touch = false }) {
  const pos = new BufferAttribute(new Float32Array(12), 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const U = { uTime: { value: 0 }, uOn: { value: 0 }, uSun: { value: sunDir }, uSunCol: { value: sunCol }, uSky: { value: sky } };
  const sheet = new Mesh(geo, new ShaderMaterial({
    uniforms: U, vertexShader: SHEET_VS, fragmentShader: SHEET_FS, side: DoubleSide,
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor
  }));
  sheet.frustumCulled = false;
  sheet.visible = false;
  sheet.renderOrder = 6;
  scene.add(sheet);

  const k = touch ? 0.5 : 1;
  const splash = createSplash({ plumes: Math.round(1200 * k), drops: Math.round(16384 * k) });
  Object.assign(splash.U.uSun, { value: sunDir });
  splash.U.uSunCol.value.copy(sunCol);
  splash.U.uSky.value.copy(sky);
  splash.U.uFog.value.copy(fog);
  splash.U.uFogL.value = fogL;
  // A light breeze along the wall.
  splash.U.uWind.value.set(0.5, 0.1, 0.25);
  scene.add(splash.group);

  // Fractional particles carry over to the next frame.
  const carry = { mist: 0, bounce: 0, fray: 0 };
  const count = (key, rate, dt) => { carry[key] += rate * k * dt; const n = Math.floor(carry[key]); carry[key] -= n; return n; };

  return {
    /**
     * @param {number} dt
     * @param {number} t seconds; the splash flies on its own clock
     * @param {{ nozzle: number[], hit: number[], angle: number, half: number } | null} shot
     */
    update(dt, t, shot) {
      U.uTime.value = t;
      splash.U.uTime.value = t;
      sheet.visible = !!shot;
      U.uOn.value = shot ? 1 : 0;
      if (shot) {
        pos.array.set(fanCorners(shot.nozzle, shot.hit, shot.angle, shot.half));
        pos.needsUpdate = true;
        const c = Math.cos(shot.angle), s = Math.sin(shot.angle), [hx, hy] = shot.hit;
        // Mist: soft plumes that sink slowly and drift on the breeze.
        for (let i = count('mist', 35, dt); i > 0; i--) {
          const u = rnd(-1, 1) * shot.half;
          splash.plume(hx + c * u, hy + s * u, rnd(0.05, 0.2), t, rnd(-0.6, 0.6), rnd(0.2, 0.8), rnd(0.4, 1.2),
            rnd(1.6, 2.8), rnd(0.35, 0.9), rnd(0.08, 0.16), rnd(0, 6.283), 2.6);
        }
        // Ricochet: drops thrown back off the wall.
        for (let i = count('bounce', 900, dt); i > 0; i--) {
          const u = rnd(-1, 1) * shot.half;
          splash.drop(hx + c * u, hy + s * u, 0.02, t, rnd(-1.5, 1.5), rnd(-0.5, 1.5), rnd(1.5, 4),
            rnd(0.5, 1.1), rnd(0.004, 0.009), 0.7, 0.15);
        }
        // The fan's edges fray: drops flung out along the fan.
        for (let i = count('fray', 220, dt); i > 0; i--) {
          const e = Math.random() < 0.5 ? -1 : 1, sp = rnd(2, 4);
          splash.drop(hx + c * e * shot.half, hy + s * e * shot.half, 0.04, t, c * e * sp, s * e * sp + rnd(0, 0.6), rnd(0.5, 1.5),
            rnd(0.3, 0.7), rnd(0.003, 0.007), 0.6, 0.2);
        }
      }
      splash.flush();
    },
    /** @param {number} h drawing-buffer height in pixels */
    resize(w, h) { splash.U.uRes.value.set(w, h); },
    clear() { splash.clear(); }
  };
}
