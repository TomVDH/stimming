// Splash: GPU spray of white plumes and fine drops, for crests and for water that strikes steel.
// After Storm Passage's spray (github.com/heldeneye/storm-passage, MIT): src/atmosphere/spray.ts and spindrift shaders.
// The CPU writes one record per particle at birth; the GPU flies it: drag, wind, gravity, growth and fade.
// Its plume mask is Storm Passage's spray.jpg; procedural noise stands in until it loads.
// A free module: the host emits, then calls flush() and sets uTime to its own clock each frame.
//
//   const s = createSplash({ plumes: 2304, drops: 32768 });
//   scene.add(s.group);
//   s.plume(x, y, z, t, vx, vy, vz, life, size, alpha, angle, windage);
//   s.drop(x, y, z, t, vx, vy, vz, life, size, alpha, windage);
//   s.flush(); s.U.uTime.value = t;
import { sprayMask } from './spraymask.js';
import { Color, CustomBlending, DynamicDrawUsage, BufferGeometry, Group, InterleavedBuffer, InterleavedBufferAttribute, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Vector2, Vector3 } from 'three';

const VS = /* glsl */`
attribute float birth;
attribute vec4 flight;
attribute vec4 look;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uWind, uSun, uSunCol, uSky, uFog;
uniform float uFogL, uAlpha;
varying vec4 vColor;
varying vec3 vRot;
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5) * 0.0796; }
void main() {
  // flight: speed xyz, life w. look: size, alpha, angle, windage.
  float age = uTime - birth, progress = age / flight.w;
  if (age < 0.0 || progress >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  float windage = look.w;
  // The air brakes the throw; the wind takes over what the throw loses.
  float drag = 1.32 * windage + 0.16;
  float flown = (1.0 - exp(-age * drag)) / drag;
  vec3 p = position + flown * flight.xyz + (age - flown) * uWind;
  // A light plume floats; a heavy drop falls.
  p.y -= (4.905 - windage * 1.68) * age * age;
  vec4 cam = viewMatrix * vec4(p, 1.0);
  float dist = -cam.z;
  float pixels = uRes.y * projectionMatrix[1][1] * 0.5 / max(0.75, dist);
  float alpha = look.y * (1.0 - smoothstep(0.29, 1.0, progress));
  float size = look.x;
#ifdef PLUME
  // A plume swells as it spreads, and thins as it swells.
  size *= 0.46 + 1.06 * sqrt(progress);
  alpha *= smoothstep(0.0, 0.074, progress) * (1.0 - 0.62 * progress);
#else
  // A drop smaller than a pixel fades instead of shrinking.
  alpha *= min(1.0, size * pixels);
#endif
  // Storm Passage's fades: in from 1.25 m, out by 145 m, five times further for a big plume.
  float extent = look.x > 12.0 ? 5.0 : 1.0;
  alpha *= smoothstep(1.25, 3.4, dist) * (1.0 - smoothstep(88.0, 145.0, dist / extent));
  float seed = fract(sin(look.z * 165.31) * 17.234);
  // White water in its own shade, brighter as it rises, with forward scatter of the key light.
  vec3 rd = normalize(p - cameraPosition);
  float bright = (0.62 + 0.25 * smoothstep(0.3, 5.0, p.y) + 0.2 * windage) * (0.7 + 0.6 * seed);
  vec3 col = uSky * bright + uSunCol * hg(dot(rd, uSun), 0.6) * 4.0 * (0.4 + 0.6 * windage);
#ifndef PLUME
  col *= 1.25;
#endif
  col = mix(col, uFog, 1.0 - exp(-dist / uFogL));
  vColor = vec4(col, alpha * uAlpha);
  // The plume's mask leans with its motion on screen.
  vec3 proj = mat3(viewMatrix) * vec3(flight.x, 0.0, flight.z);
  float a = look.z + sign(proj.x) * 0.24 - 0.32 * progress;
  vRot = vec3(cos(a), sin(a), proj.x < 0.0 ? -1.0 : 1.0);
  gl_Position = projectionMatrix * cam;
  gl_PointSize = clamp(size * pixels, 1.2, 512.0);
}`;

const FS = /* glsl */`
varying vec4 vColor;
varying vec3 vRot;
uniform sampler2D uSpray;
uniform float uSprayOn;
float sh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(sh(i), sh(i + vec2(1.0, 0.0)), u.x), mix(sh(i + vec2(0.0, 1.0)), sh(i + vec2(1.0)), u.x), u.y);
}
void main() {
  vec2 p = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) - 0.5;
#ifdef PLUME
  // Torn spray: warped noise in the plume's own frame, thick at the core and ragged at the rim.
  vec2 q = mat2(vRot.x, vRot.y, -vRot.y, vRot.x) * vec2(p.x * (vRot.z < 0.0 ? -1.0 : 1.0), p.y);
  // Streaks: the noise runs long across the plume and short up it.
  vec2 s = q * vec2(3.2, 7.5) + vRot.xy * 9.0;
  vec2 w = vec2(vn(s + 3.1), vn(s - 5.7)) - 0.5;
  float n = 0.55 * vn(s + w * 2.2) + 0.3 * vn(s * 2.3 + w * 3.0 + 7.0) + 0.15 * vn(s * 5.1 - 2.0);
  float r = length(q + w * 0.12);
  float mask = smoothstep(0.5, 0.12, r) * smoothstep(0.3, 0.75, n + 0.35 * smoothstep(0.35, 0.0, r));
  mask *= 0.29 + 2.4 * mask;
  float a = min(0.88, vColor.a * mask * 0.39);
  if (uSprayOn > 0.5) {
    // Storm Passage's plume: its spray mask, turned and mirrored with the plume's motion.
    vec2 uv = mat2(vRot.x, vRot.y, -vRot.y, vRot.x) * vec2(p.x * vRot.z, p.y) + 0.5;
    float m = texture2D(uSpray, uv, -0.65).r;
    m *= 0.29 + 4.21 * m;
    a = min(0.88, vColor.a * m * 0.39 * (1.0 - smoothstep(0.39, 0.5, length(p))));
  }
#else
  float a = vColor.a * (1.0 - smoothstep(0.04, 0.245, dot(p, p)));
#endif
  gl_FragColor = vec4(vColor.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Premultiply after the tone map, so thin spray does not glow.
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

/** One layer of particles: a ring of records that only uploads what is new. */
function layer(U: Record<string, { value: unknown }>, capacity: number, plume: boolean) {
  const data = new Float32Array(capacity * 12);
  const stream = new InterleavedBuffer(data, 12).setUsage(DynamicDrawUsage);
  const g = new BufferGeometry();
  g.setAttribute('position', new InterleavedBufferAttribute(stream, 3, 0));
  g.setAttribute('birth', new InterleavedBufferAttribute(stream, 1, 3));
  g.setAttribute('flight', new InterleavedBufferAttribute(stream, 4, 4));
  g.setAttribute('look', new InterleavedBufferAttribute(stream, 4, 8));
  g.setDrawRange(0, 0);
  const mat = new ShaderMaterial({
    defines: plume ? { PLUME: 1 } : {}, uniforms: U, vertexShader: VS, fragmentShader: FS,
    transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = plume ? 7 : 8;
  let cursor = 0, uploaded = 0, count = 0;
  return {
    points,
    emit(x: number, y: number, z: number, t: number, vx: number, vy: number, vz: number, life: number, size: number, alpha: number, angle: number, windage: number) {
      const i = cursor * 12;
      data[i] = x; data[i + 1] = y; data[i + 2] = z; data[i + 3] = t;
      data[i + 4] = vx; data[i + 5] = vy; data[i + 6] = vz; data[i + 7] = life;
      data[i + 8] = size; data[i + 9] = alpha; data[i + 10] = angle; data[i + 11] = windage;
      cursor = (cursor + 1) % capacity;
      count = Math.min(capacity, count + 1);
    },
    flush() {
      if (cursor === uploaded) return;
      // A wrap uploads the tail and then the head.
      if (cursor < uploaded) { stream.addUpdateRange(uploaded * 12, (capacity - uploaded) * 12); uploaded = 0; }
      stream.addUpdateRange(uploaded * 12, (cursor - uploaded) * 12);
      stream.needsUpdate = true;
      g.setDrawRange(0, count);
      uploaded = cursor;
    },
    clear() { cursor = uploaded = count = 0; stream.clearUpdateRanges(); g.setDrawRange(0, 0); },
    dispose() { g.dispose(); mat.dispose(); },
  };
}

/** Builds the splash: a plume layer and a drop layer that share one set of uniforms. */
export function createSplash({ plumes = 2304, drops = 32768 } = {}) {
  // uWind is the air's speed in m/s; uSun and uSunCol the key light; uSky lit white water; uFog and uFogL the haze.
  const U = {
    uTime: { value: 0 }, uRes: { value: new Vector2(1, 1) }, uWind: { value: new Vector3(6, -0.4, 2) },
    uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color(1, 1, 1) }, uSky: { value: new Color(0.6, 0.65, 0.7) },
    uFog: { value: new Color(0.6, 0.65, 0.7) }, uFogL: { value: 9000 }, uAlpha: { value: 1 },
    uSpray: { value: sprayMask().spray.tex }, uSprayOn: sprayMask().spray.on,
  };
  const P = layer(U, plumes, true), D = layer(U, drops, false);
  const group = new Group();
  group.add(P.points, D.points);
  return {
    group, U,
    /** A plume: position, birth time, throw in m/s, life in s, size in m, alpha, mask angle, windage 0 (heavy) to 1 (light). */
    plume: P.emit,
    /** A drop: as a plume, without the mask angle. */
    drop(x: number, y: number, z: number, t: number, vx: number, vy: number, vz: number, life: number, size: number, alpha: number, windage: number) {
      D.emit(x, y, z, t, vx, vy, vz, life, size, alpha, 0, windage);
    },
    /** Uploads this frame's new records. */
    flush() { P.flush(); D.flush(); },
    /** Drops every particle, as after a jump in time. */
    clear() { P.clear(); D.clear(); },
    dispose() { P.dispose(); D.dispose(); },
  };
}
