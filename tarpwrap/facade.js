// Tarp wrap: a tarp on a huge facade, with no cloth sim.
// The sheet's shape is a formula in the fragment shader:
// a belly in each scaffold bay, pushed and pulled by the same wind.
// A flat quad carries it, so one wrapped tower costs two triangles a face.
// Far away the fine parts fade to their mean, so it does not shimmer.
import { pruneGLSL } from '../shared/glsl-prune.js';
import { Group, Mesh, PlaneGeometry, BoxGeometry, ShaderMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector2, Vector3, Vector4, Color } from 'three';

const BAY = 2.4, LIFT = 2, GUSTS = 4;
const f = x => (Number.isInteger(x) ? x.toFixed(1) : String(x));

// The wind and the banner's billow: one copy for the vertex and the fragment shader.
const SWAY = /* glsl */`
uniform vec4 uGust[${GUSTS}];
uniform vec2 uGustT[${GUSTS}];
uniform float uT, uWind, uBanner;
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
// The whole banner breathes: a great heavy sheet, tied at the roof and the sides.
// Its waves are 100 m long and take most of twenty seconds to pass.
float billow(vec2 p) {
  if (uBanner < 0.5) return 0.0;
  float t = uT;
  float w1 = sin(p.x * 0.052 - t * 0.33 + p.y * 0.012);
  float w2 = sin(p.x * 0.021 + p.y * 0.031 - t * 0.19 + 1.3);
  float w3 = sin(p.y * 0.045 - t * 0.27 + p.x * 0.01 + 4.0);
  // It cannot move at its ties; its foot hangs freer and swings further.
  float tied = smoothstep(0.0, 9.0, uSize.x * 0.5 - abs(p.x)) * smoothstep(0.0, 14.0, uSize.y - p.y);
  float foot = 1.0 + 0.9 * smoothstep(uSize.y * 0.3, 0.0, p.y);
  // Behind it stands the scaffold: it can press in only a metre.
  return clamp((0.9 * w1 + 0.7 * w2 + 0.6 * w3 + 1.6 * wind(p)) * 0.85 * uWind * tied * foot, -1.0, 4.5);
}`;

const VS = /* glsl */`
uniform vec2 uSize;
varying vec2 vL;
varying vec3 vP;
${SWAY}
void main() {
  // vL: metres on the face, from its bottom centre.
  vL = vec2((uv.x - 0.5) * uSize.x, uv.y * uSize.y);
  // The banner's great waves move the sheet itself, not only its shading.
  vec4 w = modelMatrix * vec4(position + vec3(0.0, 0.0, billow(vL)), 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FS = /* glsl */`
uniform vec2 uSize;
uniform vec3 uSky, uFogC, uCam, uKeyD, uKeyC;
uniform float uLamps, uFog, uCloud, uSeed, uBack, uFlood;
uniform vec2 uPanel;
uniform vec3 uFaceX, uFaceN;
uniform sampler2D tLogo;
varying vec2 vL;
varying vec3 vP;
float h1(float n) { return fract(sin(n * 91.345 + uSeed) * 47453.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), q = fract(p);
  q = q * q * (3.0 - 2.0 * q);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), q.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), q.x), q.y);
}
${SWAY}
// The sheet's height off the tube plane, in metres.
float sheet(vec2 p) {
  // A banner hangs in a few great panels; a site tarp, in one sheet a bay.
  vec2 cs = mix(vec2(${f(BAY)}, ${f(LIFT)}), uPanel, uBanner);
  vec2 g = vec2(p.x / cs.x + 0.5 * (1.0 - uBanner), p.y / cs.y), q = fract(g);
  // Ties hold it at its edges; it bellies between them.
  float belly = pow(sin(q.x * 3.14159) * sin(q.y * 3.14159), mix(0.75, 0.5, uBanner));
  // No two sheets hang alike: each has its own slack.
  belly *= 0.35 + 0.65 * h2(floor(g) + 9.0);
  float w = wind(p);
  return billow(p) + belly * (clamp(w * 1.5, -0.42, 1.0) * mix(0.42, 1.7, uBanner) + mix(0.02, 0.08, uBanner) * sin(p.x * mix(2.7, 0.5, uBanner) + uT * mix(6.0, 2.2, uBanner) + p.y * 0.3));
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
  float e = mix(0.12, 0.6, uBanner), h = sheet(p);
  vec3 N = normalize(vec3((h - sheet(p + vec2(e, 0.0))) / e, (h - sheet(p + vec2(0.0, e))) / e, 1.0));
  // Far off, only the long waves tilt the sheet.
  N = normalize(mix(vec3(N.xy * 0.35, 1.0), N, fine));
  vec3 P = vec3(p, h);
  float lift = floor(p.y / ${f(LIFT)}), bay = floor(p.x / ${f(BAY)} + 0.5);
  // A lamp stands in some three-bay stretches of each lift.
  vec3 through = vec3(0.0);
  float core = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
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
  // The sun or the moon lights the face it can see.
  // uFaceN turns the key light into the face's own frame.
  vec3 keyL = vec3(dot(uKeyD, uFaceX), uKeyD.y, dot(uKeyD, uFaceN));
  vec3 outside = (uSky * (0.55 + 0.45 * N.y + 1.6 * rake * rake) + uKeyC * max(dot(N, keyL), 0.0)) * (0.78 - 0.2 * grime);
  // Each ledger draws a thin dark line where the sheet laps over it.
  outside *= 1.0 - 0.1 * fine * smoothstep(0.1, 0.0, abs(fract(p.y / ${f(LIFT)} + 0.5) - 0.5) * ${f(LIFT)});
  vec3 c = through + outside;
  // Some bays have lost their sheet: the dark scaffold shows, and a bare lamp.
  float torn = step(h2(vec2(bay, lift) + 0.5), 0.05 * smoothstep(0.6, 0.85, vnoise(vec2(bay, lift) * 0.09 + 20.0))) * fine;
  c = mix(c, uSky * 0.12 + vec3(1.0, 0.7, 0.4) * core * 0.5 * uLamps, torn);
  // The tubes print through as faint lines where the sheet is sucked on.
  float fog = 0.93 * (1.0 - exp(-uFog * dist));
  c = mix(c, uFogC, fog * 0.92);
  if (uBanner > 0.5) {
    // The banner: a printed scrim, lit from the front by floods, top and bottom.
    vec2 pg = vec2(p.x / uPanel.x, p.y / uPanel.y), pid = floor(pg), pq = fract(pg);
    // Each panel is printed alone, so the print jumps a little at each seam.
    vec2 uv = vec2(p.x / uSize.x + 0.5, p.y / uSize.y) + N.xy * 0.006 + (vec2(h2(pid + 2.0), h2(pid + 6.0)) - 0.5) * 0.004;
    vec3 ink = texture2D(tLogo, uv).rgb * (0.9 - 0.25 * grime);
    float fx = abs(fract(p.x / 15.3 + 0.5) - 0.5) * 15.3, top = uSize.y - p.y;
    // Light from below shows each fold from underneath; light from the roof, from above.
    float lo = 7.0 / (1.0 + p.y * p.y / 2600.0) * exp(-fx * fx / (24.0 + p.y * 1.6)) * max(dot(N, normalize(vec3(0.0, -0.78, 0.62))), 0.0);
    float hi = 5.0 / (1.0 + top * top / 1800.0) * exp(-fx * fx / (24.0 + top * 1.6)) * max(dot(N, normalize(vec3(0.0, 0.78, 0.62))), 0.0);
    vec3 front = vec3(0.86, 0.93, 1.0) * (lo + hi) * uFlood + outside * 1.4;
    // The print is dull paint on mesh: it never burns out or blooms.
    c = min(ink * front, vec3(0.42)) + through * uBack * (0.25 + 0.75 * ink);
    // The panels are laced edge to edge; lamp light leaks through each seam.
    vec2 edge = min(pq, 1.0 - pq) * uPanel;
    float seamB = 1.0 - smoothstep(0.1, 0.32, min(edge.x, edge.y));
    c = mix(c, c * 0.3 + through * uBack * 1.6, seamB * fine);
    c = mix(c, uFogC, fog * 0.92);
  }
  float a = 1.0 - smoothstep(uCloud, uCloud + 1100.0, vP.y);
  gl_FragColor = vec4(c, a);
}`;

// The print: a mark with no words, for a company that does not exist.
// A ring of nine teeth round a void, with a plumb line hung from it.
function logo(keep, W, H) {
  const cv = document.createElement('canvas'), w = 512, h = Math.round(512 * H / W);
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), bone = '#85817a', oxide = '#5c2018';
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#202125'); bg.addColorStop(1, '#141518');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = oxide;
  g.fillRect(0, 0, w, 26);
  const cx = w / 2, cy = h * 0.31, R = 168;
  // A maw: nine teeth point in from a ring toward a void.
  g.strokeStyle = bone; g.lineWidth = 20;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  g.fillStyle = bone;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 9, d = 0.1;
    g.beginPath();
    g.moveTo(cx + Math.cos(a - d) * (R - 6), cy + Math.sin(a - d) * (R - 6));
    g.lineTo(cx + Math.cos(a + d) * (R - 6), cy + Math.sin(a + d) * (R - 6));
    g.lineTo(cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5);
    g.closePath(); g.fill();
  }
  // In the void, one small red mark.
  g.fillStyle = oxide;
  g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
  // A plumb line drops from the ring to a weight far below.
  g.fillStyle = bone;
  g.fillRect(cx - 4, cy + R, 8, h * 0.3);
  g.beginPath(); g.moveTo(cx - 26, cy + R + h * 0.3); g.lineTo(cx + 26, cy + R + h * 0.3); g.lineTo(cx, cy + R + h * 0.3 + 64); g.closePath(); g.fill();
  // Low on the sheet: two heavy bars, and a row of marks where a name would stand.
  g.fillStyle = oxide;
  g.fillRect(60, h * 0.8, w - 120, 14);
  g.fillStyle = bone;
  g.fillRect(60, h * 0.8 + 26, w - 120, 6);
  const r = (() => { let s2 = 91; return () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; }; })();
  for (let x = 64; x < w - 80;) { const bw = 6 + Math.floor(r() * 3) * 8; g.fillRect(x, h * 0.85, bw, 44); x += bw + 10 + Math.floor(r() * 3) * 6; }
  // Print bands: faint lines across the whole sheet.
  g.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
  const t = keep(new CanvasTexture(cv));
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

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
    uSky: U.uSky, uFogC: U.uFogC, uCam: U.uCam, uKeyD: U.uKeyD, uKeyC: U.uKeyC,
    uGust: { value: Array.from({ length: GUSTS }, () => new Vector4()) },
    uGustT: { value: Array.from({ length: GUSTS }, () => new Vector2()) },
    uT: { value: 0 }, uWind: { value: 1 }, uLamps: { value: 1 }, uFog: { value: 0.0011 }, uCloud: { value: 1300 },
    uBack: { value: 0.25 }, uFlood: { value: 0.5 }, tLogo: { value: logo(keep, W, H) }, uPanel: { value: new Vector2(W / 8, H / 12) },
  };
  const face = (w, seed, fine = false) => {
    // The front face is cut fine enough to bend; the side stays one flat quad.
    const m = new Mesh(keep(new PlaneGeometry(w, H, fine ? 46 : 1, fine ? 118 : 1)), keep(new ShaderMaterial({
      vertexShader: pruneGLSL(VS), fragmentShader: pruneGLSL(FS), transparent: true,
      uniforms: { ...shared, uSize: { value: new Vector2(w, H) }, uSeed: { value: seed }, uBanner: { value: 0 }, uFaceX: { value: new Vector3(1, 0, 0) }, uFaceN: { value: new Vector3(0, 0, 1) } },
    })));
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const front = face(W, 1.7, true);
  front.position.set(0, H / 2, D / 2 + 1.3);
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
  /** The front face as a printed banner, or as site sheeting. */
  const banner = on => { front.material.uniforms.uBanner.value = on ? 1 : 0; };
  banner(true);
  /** Call once the tower is placed: each face learns which way it looks. */
  function placed() {
    group.updateMatrixWorld(true);
    for (const m of [front, side]) {
      m.material.uniforms.uFaceX.value.set(1, 0, 0).transformDirection(m.matrixWorld);
      m.material.uniforms.uFaceN.value.set(0, 0, 1).transformDirection(m.matrixWorld);
    }
  }
  return { group, u: shared, gust, update, banner, placed, wide: W, tall: H, get busy() { return live.length > 0; } };
}
