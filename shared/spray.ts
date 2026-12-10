// Spray: white clouds and drops where water strikes steel.
// A port of Ship launch's spray.js; that file stays as it is.
// Its kinds follow Ponlai's Spray.ts (github.com/HuberyLL/ponlai, MIT).
// Drops draw as streaks; dense spray is a soft cloud that tears as it ages.
// A free module: it takes every input as an argument.
import { Color, CustomBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2, Vector3 } from 'three';

const G = 9.81;

export interface Spray {
  max: number; n: number; seed: number;
  p: Float32Array; v: Float32Array; age: Float32Array; life: Float32Array; size: Float32Array; kind: Uint8Array;
}

/** The particle store: flat arrays, reused slots. */
export function makeSpray(max: number): Spray {
  return {
    max, n: 0, seed: 7,
    p: new Float32Array(max * 3), v: new Float32Array(max * 3),
    age: new Float32Array(max), life: new Float32Array(max), size: new Float32Array(max), kind: new Uint8Array(max),
  };
}
const rnd = (S: Spray) => ((S.seed = (S.seed * 16807) % 2147483647) / 2147483647);

// Throws k particles from a point; metres and m/s.
// Kind 0 is a drop; kind 1 is dense spray.
export function emit(S: Spray, k: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, spread: number, kind: 0 | 1, size: number) {
  for (let i = 0; i < k; i++) {
    if (S.n >= S.max) return;
    const j = S.n++, j3 = j * 3;
    const r = () => (rnd(S) - 0.5) * 2;
    S.p[j3] = x + r() * 0.6; S.p[j3 + 1] = y; S.p[j3 + 2] = z + r() * 0.6;
    const sp = 0.65 + 0.7 * rnd(S);
    S.v[j3] = vx * sp + r() * spread; S.v[j3 + 1] = vy * sp + r() * spread * 0.6; S.v[j3 + 2] = vz * sp + r() * spread;
    S.age[j] = 0;
    S.kind[j] = kind;
    S.size[j] = size * (0.6 + 0.8 * rnd(S));
    S.life[j] = kind ? 1.6 + 1.4 * rnd(S) : 2.5 + 1.5 * rnd(S);
  }
}

// Moves every particle; wx and wz are the wind in m/s.
// boxes holds solid slabs, six numbers each: x0, x1, z0, z1, y0, y1.
// Spray stops under a slab and runs across its top.
export function stepSpray(S: Spray, dt: number, wx: number, wz: number, boxes?: Float32Array) {
  let w = 0;
  for (let i = 0; i < S.n; i++) {
    const i3 = i * 3, k = S.kind[i];
    // A drop keeps its speed; the air stops a spray cloud.
    // A cloud flies as a mass of water at first, then breaks up.
    const f = Math.exp(-(k ? 0.4 + 1.2 * Math.min(1, S.age[i] / 0.8) : 0.12) * dt);
    S.v[i3] = S.v[i3] * f + (1 - f) * wx;
    S.v[i3 + 1] = S.v[i3 + 1] * f - G * dt * (k ? 0.55 : 1);
    S.v[i3 + 2] = S.v[i3 + 2] * f + (1 - f) * wz;
    const y0 = S.p[i3 + 1];
    S.p[i3] += S.v[i3] * dt; S.p[i3 + 1] += S.v[i3 + 1] * dt; S.p[i3 + 2] += S.v[i3 + 2] * dt;
    if (boxes) for (let b = 0; b < boxes.length; b += 6) {
      const x = S.p[i3], y = S.p[i3 + 1], z = S.p[i3 + 2];
      if (x < boxes[b] || x > boxes[b + 1] || z < boxes[b + 2] || z > boxes[b + 3]) continue;
      // From below: the water splashes back off the underside.
      if (y0 <= boxes[b + 4] && y > boxes[b + 4]) { S.p[i3 + 1] = boxes[b + 4]; S.v[i3 + 1] *= -0.15; }
      // From above: the water lands and runs on.
      else if (y0 >= boxes[b + 5] && y < boxes[b + 5]) { S.p[i3 + 1] = boxes[b + 5]; S.v[i3 + 1] = 0; }
    }
    S.age[i] += dt;
    // Spray swells as it slows and spreads.
    if (k) S.size[i] *= 1 + dt * 0.25;
    if (S.age[i] <= S.life[i] && S.p[i3 + 1] > -2) {
      if (w !== i) {
        const w3 = w * 3;
        S.p[w3] = S.p[i3]; S.p[w3 + 1] = S.p[i3 + 1]; S.p[w3 + 2] = S.p[i3 + 2];
        S.v[w3] = S.v[i3]; S.v[w3 + 1] = S.v[i3 + 1]; S.v[w3 + 2] = S.v[i3 + 2];
        S.age[w] = S.age[i]; S.life[w] = S.life[i]; S.size[w] = S.size[i]; S.kind[w] = S.kind[i];
      }
      w++;
    }
  }
  S.n = w;
}

const VS = /* glsl */`
attribute vec3 aP, aV;
attribute vec4 aK;
uniform vec2 uRes;
uniform float uShutter;
varying vec2 vQ;
varying vec4 vK;
varying vec3 vW;
void main() {
  // aK holds size in metres, life fraction, kind and seed.
  vK = aK;
  vec4 c0 = projectionMatrix * viewMatrix * vec4(aP, 1.0);
  vec2 q = position.xy;
  vQ = q;
  vec3 wp = aP;
  if (aK.z < 0.5) {
    // A drop is a streak along its motion during the shutter.
    vec4 c1 = projectionMatrix * viewMatrix * vec4(aP - aV * uShutter, 1.0);
    vec2 s0 = c0.xy / c0.w * uRes * 0.5, s1 = c1.xy / c1.w * uRes * 0.5;
    vec2 d = s0 - s1;
    float len = length(d);
    vec2 dir = len > 0.01 ? d / len : vec2(0.0, 1.0);
    vec2 nrm = vec2(-dir.y, dir.x);
    float wpx = max(1.2, aK.x * uRes.y / c0.w);
    vec2 s = mix(s1, s0, q.y * 0.5 + 0.5) + nrm * q.x * wpx * 0.5 + dir * q.y * wpx * 0.5;
    gl_Position = vec4(s / (uRes * 0.5) * c0.w, c0.z, c0.w);
  } else {
    // Dense spray is a round cloud that faces the eye.
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    wp = aP + (right * q.x + up * q.y) * aK.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
  vW = wp;
}`;
const FS = /* glsl */`
uniform vec3 uSun, uSunCol, uSky, uFog, uLampPos, uLampCol;
uniform float uFogL, uAlpha;
varying vec2 vQ;
varying vec4 vK;
varying vec3 vW;
float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5) * 0.0796; }
float sh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(sh(i), sh(i + vec2(1.0, 0.0)), u.x), mix(sh(i + vec2(0.0, 1.0)), sh(i + vec2(1.0)), u.x), u.y);
}
void main() {
  vec3 rd = normalize(vW - cameraPosition);
  float fade = smoothstep(1.0, 0.7, vK.y) * smoothstep(0.0, 0.04, vK.y);
  float cs = dot(rd, uSun);
  // A lamp close by lights the spray round it.
  vec3 lq = vW - uLampPos;
  vec3 lamp = uLampCol * 900.0 / (dot(lq, lq) + 900.0);
  float a;
  vec3 col;
  if (vK.z < 0.5) {
    // A drop shows the sky and glints with the light behind it.
    a = smoothstep(1.0, 0.3, abs(vQ.x)) * 0.45 * fade;
    col = mix(uSky, uFog, 0.5) * 0.8 + uSunCol * 0.25 * hg(cs, 0.75) * 12.566 + lamp * 0.6;
  } else {
    // Dense spray tears into strands as it ages.
    float r = length(vQ);
    vec2 tq = vQ * 1.4 + vK.w * vec2(37.0, 53.0);
    float P = 0.5 * vn(tq) + 0.3 * vn(tq * 2.7 + 7.0) + 0.2 * vn(tq * 6.1 - 3.0);
    float body = smoothstep(1.0, 0.0, r);
    float tear = smoothstep(0.45 + 0.3 * vK.y, 0.7 + 0.25 * vK.y, P + 0.25 * body);
    a = body * tear * fade * mix(0.4, 0.1, vK.y);
    // The thick core is white water in its own shade.
    // Thin spray takes the colour of the air round it.
    float ph = mix(hg(cs, 0.6), hg(cs, -0.2), 0.3) * 12.566;
    float thin = 1.0 - body * (0.55 + 0.45 * P);
    vec3 white = mix(uSky, vec3(dot(uSky, vec3(0.2126, 0.7152, 0.0722))), 0.5);
    col = mix(white * 0.78, mix(white, uFog, 0.65) * 0.9, thin) + uSunCol * 0.3 * ph * thin + lamp * (0.5 + 0.5 * thin);
  }
  // The haze matches the sea's.
  col = mix(col, uFog, 1.0 - exp(-length(vW - cameraPosition) / uFogL));
  gl_FragColor = vec4(col, a * uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Premultiply after the tone map, so thin spray does not glow.
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

// One instanced quad per particle; upload() copies the store in.
export function sprayMesh(max: number) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aV = new InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const aK = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
  for (const a of [aP, aV, aK]) a.setUsage(35048);
  g.setAttribute('aP', aP); g.setAttribute('aV', aV); g.setAttribute('aK', aK);
  g.instanceCount = 0;
  // uSun and uSunCol are the key light; uSky is lit white water.
  // uFogL is the haze length in metres; uLamp* is one lamp close by.
  // uAlpha scales the whole spray's opacity.
  const U = {
    uRes: { value: new Vector2(1, 1) }, uShutter: { value: 0.04 },
    uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color(1, 1, 1) }, uSky: { value: new Color(0.5, 0.55, 0.62) },
    uFog: { value: new Color() }, uFogL: { value: 9000 }, uAlpha: { value: 1 },
    uLampPos: { value: new Vector3() }, uLampCol: { value: new Color(0, 0, 0) },
  };
  // Premultiplied alpha: spray whitens what is behind it.
  const mat = new ShaderMaterial({
    uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  });
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  function upload(S: Spray) {
    const P = aP.array as Float32Array, V = aV.array as Float32Array, K = aK.array as Float32Array;
    for (let i = 0; i < S.n; i++) {
      const i3 = i * 3, i4 = i * 4;
      P[i3] = S.p[i3]; P[i3 + 1] = S.p[i3 + 1]; P[i3 + 2] = S.p[i3 + 2];
      V[i3] = S.v[i3]; V[i3 + 1] = S.v[i3 + 1]; V[i3 + 2] = S.v[i3 + 2];
      K[i4] = S.size[i]; K[i4 + 1] = S.age[i] / S.life[i]; K[i4 + 2] = S.kind[i]; K[i4 + 3] = (S.life[i] * 7.31) % 1;
    }
    g.instanceCount = S.n;
    mesh.visible = S.n > 0;
    if (S.n) {
      aP.needsUpdate = aV.needsUpdate = aK.needsUpdate = true;
      aP.clearUpdateRanges(); aV.clearUpdateRanges(); aK.clearUpdateRanges();
      aP.addUpdateRange(0, S.n * 3); aV.addUpdateRange(0, S.n * 3); aK.addUpdateRange(0, S.n * 4);
    }
  }
  return { mesh, U, upload };
}
