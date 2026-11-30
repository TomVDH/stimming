// Tarp wrap: a tarp on a huge facade, with no cloth sim.
// The sheet's shape is a formula in the fragment shader:
// a belly in each scaffold bay, pushed and pulled by the same wind.
// A flat quad carries it, so one wrapped tower costs two triangles a face.
// Far away the fine parts fade to their mean, so it does not shimmer.
import { Group, Mesh, PlaneGeometry, BoxGeometry, ShaderMaterial, MeshBasicMaterial, Vector2, Vector4, Color } from 'three';

const BAY = 2.4, LIFT = 2, GUSTS = 4;
const f = x => (Number.isInteger(x) ? x.toFixed(1) : String(x));

const VS = /* glsl */`
uniform vec2 uSize;
varying vec2 vL;
varying vec3 vP;
void main() {
  // vL: metres on the face, from its bottom centre.
  vL = vec2((uv.x - 0.5) * uSize.x, uv.y * uSize.y);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = /* glsl */`
uniform vec2 uSize;
uniform vec3 uSky, uFogC, uCam;
uniform vec4 uGust[${GUSTS}];
uniform vec2 uGustT[${GUSTS}];
uniform float uT, uWind, uLamps, uFog, uCloud, uSeed;
varying vec2 vL;
varying vec3 vP;
float h1(float n) { return fract(sin(n * 91.345 + uSeed) * 47453.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), q = fract(p);
  q = q * q * (3.0 - 2.0 * q);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), q.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), q.x), q.y);
}
// The wind at the wall: push above zero, suction below.
// The waves are long, and they cross the face at about 8 m/s.
float wind(vec2 p) {
  float t = uT, s = 0.35;
  float swell = 0.72 + 0.28 * sin(t * 0.41 + 0.6) * sin(t * 0.17 + 2.1) + 0.12 * sin(t * 0.9 + p.x * 0.05 * s);
  float a = sin(p.x * 0.42 * s - t * 1.15 + p.y * 0.11 * s);
  float b = sin(p.x * 0.95 * s - t * 2.3 - p.y * 0.37 * s + 1.7);
  float c = sin(p.x * 0.21 * s - t * 0.52 + p.y * 0.6 * s + 4.0);
  float w = swell * (0.16 + 0.3 * c + 0.22 * a + 0.1 * b) * uWind;
  for (int i = 0; i < ${GUSTS}; i++) {
    // A gust front: pressure at its head, suction behind it.
    float age = uGustT[i].x, pw = uGustT[i].y;
    if (pw <= 0.0) continue;
    vec2 r = p - uGust[i].xy, d = uGust[i].zw;
    float along = dot(r, d) - age * 9.0, side = dot(r, vec2(-d.y, d.x));
    float k = pw * min(1.0, age * 2.0) * exp(-side * side / 900.0);
    w += 1.25 * k * (exp(-along * along / 40.0) - 0.55 * exp(-(along + 11.0) * (along + 11.0) / 70.0));
  }
  return w;
}
// The sheet's height off the tube plane, in metres.
float sheet(vec2 p) {
  vec2 q = fract(vec2(p.x / ${f(BAY)} + 0.5, p.y / ${f(LIFT)}));
  // Ties hold it at the tubes; it bellies between them.
  float belly = pow(sin(q.x * 3.14159) * sin(q.y * 3.14159), 0.75);
  // No two bays hang alike: each sheet has its own slack.
  belly *= 0.35 + 0.65 * h2(floor(vec2(p.x / ${f(BAY)} + 0.5, p.y / ${f(LIFT)})) + 9.0);
  float w = wind(p);
  return belly * (clamp(w * 1.5, -0.42, 1.0) * 0.42 + 0.02 * sin(p.x * 2.7 + uT * 6.0 + p.y));
}
// A tube between the lamp and the sheet casts a soft bar.
float tubes(vec3 P, vec3 L) {
  float t = clamp(-L.z / max(P.z - L.z, 0.05), 0.0, 1.3);
  vec2 q = L.xy + (P.xy - L.xy) * t;
  float w = 0.012 + abs(P.z) * 0.5, deep = 0.048 / (0.048 + w);
  float dx = abs(mod(q.x + ${f(BAY / 2)} + ${f(BAY / 2)}, ${f(BAY)}) - ${f(BAY / 2)});
  float dy = abs(mod(q.y + ${f(LIFT / 2)}, ${f(LIFT)}) - ${f(LIFT / 2)});
  return mix(1.0, smoothstep(0.024, 0.024 + w, dx) * smoothstep(0.024, 0.024 + w, dy), deep);
}
void main() {
  vec2 p = vL;
  float dist = length(uCam - vP);
  // How many pixels one bay covers; under about four, fine parts go to a mean.
  float px = fwidth(p.x) / ${f(BAY)};
  float fine = clamp(1.4 - px * 4.0, 0.0, 1.0);
  float e = 0.12, h = sheet(p);
  vec3 N = normalize(vec3((h - sheet(p + vec2(e, 0.0))) / e, (h - sheet(p + vec2(0.0, e))) / e, 1.0));
  // Far off, only the long waves tilt the sheet.
  N = normalize(mix(vec3(N.xy * 0.35, 1.0), N, fine));
  vec3 P = vec3(p, h);
  float lift = floor(p.y / ${f(LIFT)}), bay = floor(p.x / ${f(BAY)} + 0.5);
  // A lamp stands in some three-bay stretches of each lift.
  vec3 through = vec3(0.0);
  float core = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -2; i <= 2; i++) {
    float cell = floor(p.x / ${f(BAY * 3)}) + float(i), lf = lift + float(j);
    vec2 id = vec2(cell, lf);
    // Work goes on in patches: lamps cluster there, and are rare elsewhere.
    float busy = 0.012 + 0.5 * smoothstep(0.55, 0.8, vnoise(vec2(cell * 0.21, lf * 0.075) + 4.0));
    if (h2(id) > busy) continue;
    vec3 L = vec3((cell + 0.2 + 0.6 * h2(id + 3.1)) * ${f(BAY * 3)}, (lf + 0.62 + 0.1 * h2(id + 7.3)) * ${f(LIFT)}, -0.7);
    vec3 C = (h2(id + 11.7) > 0.8 ? vec3(0.62, 0.8, 1.0) : vec3(1.0, 0.63, 0.31)) * (1.6 + 1.6 * h2(id + 5.5));
    vec3 d = L - P;
    float d2 = dot(d, d), nl = abs(dot(N, d * inversesqrt(d2)));
    float glow = (1.0 / (d2 + 1.3)) * mix(0.3, 1.0, pow(nl, 0.7));
    // The decks hold back some of a lamp's light from the next lift.
    float band = j == 0 ? 1.0 : 0.32;
    through += C * band * (glow * mix(1.0, tubes(P, L), 0.55 * fine) + 0.006 / (1.0 + d2 * 0.03));
    core += band / (d2 + 0.3);
  }
  // White poly sheet: grime runs down it; lapped seams are thicker.
  float grime = vnoise(vec2(p.x * 1.4, p.y * 0.12)) * 0.6 + vnoise(p * vec2(0.22, 0.17)) * 0.4;
  float seam = smoothstep(0.1, 0.0, abs(fract(p.x / ${f(BAY * 5)} + 0.25) - 0.5) * ${f(BAY * 5)} - 0.05) * fine;
  through *= (1.0 - 0.3 * seam - 0.22 * grime) * vec3(1.0, 0.97, 0.9) * uLamps;
  // The lit cloud and the city light the outside; each fold catches it.
  vec3 V = normalize(uCam - vP);
  vec3 up = normalize(vec3(-0.35, 0.5, 0.8));
  // The folds are shallow; the shading leans on them so they read from far.
  float rake = max(dot(normalize(vec3(N.xy * 1.3, N.z)), up), 0.0);
  vec3 outside = uSky * (1.1 + 0.9 * N.y + 5.0 * rake * rake) * (0.78 - 0.2 * grime);
  // Each ledger draws a thin dark line where the sheet laps over it.
  outside *= 1.0 - 0.1 * fine * smoothstep(0.1, 0.0, abs(fract(p.y / ${f(LIFT)} + 0.5) - 0.5) * ${f(LIFT)});
  vec3 c = through + outside;
  // Some bays have lost their sheet: the dark scaffold shows, and a bare lamp.
  float torn = step(h2(vec2(bay, lift) + 0.5), 0.05 * smoothstep(0.6, 0.85, vnoise(vec2(bay, lift) * 0.09 + 20.0))) * fine;
  c = mix(c, uSky * 0.12 + vec3(1.0, 0.7, 0.4) * core * 0.5 * uLamps, torn);
  // The tubes print through as faint lines where the sheet is sucked on.
  float fog = 0.93 * (1.0 - exp(-uFog * dist));
  c = mix(c, uFogC, fog * 0.92);
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(c, a);
}`;

/**
 * A tower wrapped in tarp on two faces.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms (uSky, uFogC, uCam).
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {{ wide?: number, deep?: number, tall?: number }} [o] The tower's size, in metres.
 */
export function makeFacade(U, keep, { wide: W = 92, deep: D = 44, tall: H = 236 } = {}) {
  const group = new Group();
  // One set of wind and gust values serves both faces.
  const shared = {
    uSky: U.uSky, uFogC: U.uFogC, uCam: U.uCam,
    uGust: { value: Array.from({ length: GUSTS }, () => new Vector4()) },
    uGustT: { value: Array.from({ length: GUSTS }, () => new Vector2()) },
    uT: { value: 0 }, uWind: { value: 1 }, uLamps: { value: 1 }, uFog: { value: 0.0011 }, uCloud: { value: 1300 },
  };
  const face = (w, seed) => {
    const m = new Mesh(keep(new PlaneGeometry(w, H)), keep(new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true,
      uniforms: { ...shared, uSize: { value: new Vector2(w, H) }, uSeed: { value: seed } },
    })));
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  face(W, 1.7).position.set(0, H / 2, D / 2 + 1.3);
  const side = face(D, 5.1);
  side.rotation.y = Math.PI / 2;
  side.position.set(W / 2 + 1.3, H / 2, 0);
  // The block inside the wrap, and red lamps on its roof corners.
  const dark = keep(new MeshBasicMaterial({ color: 0x030303 }));
  const body = new Mesh(keep(new BoxGeometry(W, H + 6, D)), dark);
  body.position.y = (H + 6) / 2;
  group.add(body);
  const red = keep(new MeshBasicMaterial({ color: new Color(1, 0.07, 0.03).multiplyScalar(6) }));
  const lampGeo = keep(new BoxGeometry(1.6, 1.6, 1.6));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new Mesh(lampGeo, red); l.position.set(sx * W / 2, H + 8, sz * D / 2); group.add(l); }

  const live = [];
  /** A front on the main face: start in metres from its bottom centre, a direction, a power. */
  function gust(x, y, dx, dy, power, now) {
    const d = Math.hypot(dx, dy) || 1;
    if (live.length >= GUSTS) live.shift();
    live.push({ x, y, dx: dx / d, dy: dy / d, power, t0: now });
  }
  function update(now, wind) {
    shared.uT.value = now;
    shared.uWind.value = wind;
    // A front lives until it has crossed the face and died away.
    const life = (W + H) / 9 * 0.7 + 6;
    while (live.length && now - live[0].t0 > life) live.shift();
    for (let i = 0; i < GUSTS; i++) {
      const g = live[i];
      if (g) { shared.uGust.value[i].set(g.x, g.y, g.dx, g.dy); shared.uGustT.value[i].set(now - g.t0, g.power * Math.max(0, 1 - (now - g.t0) / life)); }
      else shared.uGustT.value[i].set(0, 0);
    }
  }
  return { group, u: shared, gust, update, wide: W, tall: H, get busy() { return live.length > 0; } };
}
