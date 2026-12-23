/* ---------- shaders ---------- */
// Stained glass: seed count for the cells.
import type * as THREE_NS from 'three';
import { game } from '../state.ts';
export const NCELL = 44;
export const DITHER = `float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
export const GLASS_FS = `
uniform float uFinish, uStretch;
uniform sampler2D tGold;
uniform vec3 uWave;
uniform mat4 projectionMatrix;
uniform sampler2D tBack, tCrack;
uniform samplerCube tEnv;
uniform vec2 uRes, uTexel, uPane;
uniform vec4 uBoxA, uBoxB;
uniform vec3 uKey, uAbs, uFlashC;
uniform vec4 uFlash;
uniform vec2 uFlashS;
uniform float uRefr, uOpacity, uCrackK, uEdge, uEnvI, uWallZ, uLine, uDisp, uBend, uQuench, uReed, uDich, uArmor, uStain, uRice;
uniform vec3 uCells[${NCELL}], uPal[6];
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
${DITHER}
// A softbox panel with soft edges, cut by mullions into cells.
float panel(vec2 q, vec4 b, float cols) {
  vec2 d = abs(q - b.xy) - b.zw;
  float m = 1.0 - smoothstep(-0.004, 0.004, max(d.x, d.y));
  vec2 cell = 2.0 * b.zw / vec2(cols, 3.0);
  vec2 f = (0.5 - abs(fract((q - b.xy + b.zw) / cell) - 0.5)) * cell;
  return m * smoothstep(0.0022, 0.0042, min(f.x, f.y));
}
// Two softboxes hang behind the viewer.
vec3 studio(vec3 R) {
  vec2 q = R.xy / max(R.z, 0.05);
  return uKey * smoothstep(0.05, 0.3, R.z) * (panel(q, uBoxA, 2.0) + 0.6 * panel(q, uBoxB, 1.0));
}
void main() {
  vec3 N0 = normalize(vNormal);
  if (!gl_FrontFacing) N0 = -N0;
  vec3 V = normalize(cameraPosition - vWorld);
  // Crack field: ridge in R, cut gap in G, lit edge in B.
  vec4 ck4 = texture2D(tCrack, vPuv);
  vec3 ck = ck4.rgb * uCrackK;
  float hole = ck4.a * uCrackK * (1.0 - vSide);
  vec2 cg = vec2(
    texture2D(tCrack, vPuv + vec2(uTexel.x, 0.0)).r - texture2D(tCrack, vPuv - vec2(uTexel.x, 0.0)).r,
    texture2D(tCrack, vPuv + vec2(0.0, uTexel.y)).r - texture2D(tCrack, vPuv - vec2(0.0, uTexel.y)).r) * uCrackK;
  // Reeded glass: vertical flutes, each a shallow half cylinder.
  float fl = (fract(vPuv.x * uPane.x / 0.055) - 0.5) * uReed * (1.0 - vSide);
  // Stained glass: the nearest seed picks the colour; lead runs on the cell edges.
  vec3 stain = vec3(1.0);
  float lead = 0.0, cid = 0.0;
  vec2 tilt = vec2(0.0);
  if (uStain > 0.0) {
    vec2 q = vPuv * uPane, c1 = vec2(1e3), c2 = vec2(1e3);
    float d1 = 1e9, d2 = 1e9;
    for (int i = 0; i < ${NCELL}; i++) {
      vec2 c = uCells[i].xy * uPane;
      float d = dot(q - c, q - c);
      if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; cid = uCells[i].z; }
      else if (d < d2) { d2 = d; c2 = c; }
    }
    // Distance to the bisector between the two nearest seeds.
    float e = dot(q - 0.5 * (c1 + c2), normalize(c1 - c2)), ea = fwidth(e);
    lead = (1.0 - smoothstep(0.008 - ea, 0.008 + ea, e)) * uStain;
    for (int k = 0; k < 6; k++) if (float(k) == cid) stain = mix(vec3(1.0), uPal[k], uStain);
    // Each piece sits at its own slight tilt and has its own ripple.
    tilt = (vec2(fract(cid * 0.37 + c1.x * 3.1), fract(c1.y * 5.3 + 0.2)) - 0.5) * 0.06 * uStain;
    tilt += vec2(sin(q.y * 23.0 + c1.x * 9.0) + 0.6 * sin(q.x * 31.0 + q.y * 11.0), sin(q.x * 19.0 - c1.y * 7.0) + 0.6 * sin(q.y * 29.0 - q.x * 13.0)) * 0.004 * uStain;
  }
  // Cracks tilt the surface beside them, so reflections break there.
  vec3 N = normalize(N0 + vec3(cg * uBend * (1.0 - vSide) + vec2(fl * 1.6, 0.0) + tilt * (1.0 - vSide), 0.0));
  float cosT = clamp(dot(N, V), 0.0, 1.0);
  // Float glass is never quite flat.
  vec2 wav = vec2(sin(vPuv.y * 23.0 + vPuv.x * 5.0), sin(vPuv.x * 17.0 - vPuv.y * 7.0)) * 0.006;
  vec3 Nv = normalize((viewMatrix * vec4(N0, 0.0)).xyz);
  vec2 suv = gl_FragCoord.xy / uRes;
  float wave = abs(length((vPuv - .5) * uPane - uWave.xy) - uWave.z);
  float ripple = (1.0 - smoothstep(.0,.04,wave)) * (1.0-smoothstep(.55,1.6,uWave.z));
  vec2 off = -(Nv.xy * (1.0 + vSide * 2.0) + wav) * uRefr + cg * 30.0 / uRes;
  off += ripple * .028 * normalize(vPuv - .5 - uWave.xy/uPane + .00001);
  if (uFinish == 4.) off += wav * (3. + 18.*uStretch);
  // Each flute bends the city sideways and repeats it.
  off.x -= fl * 0.05;
  off -= tilt * 0.35;
  // Sugar glass is cast sugar: it ripples more than float glass.
  off += vec2(sin(vPuv.y * 31.0 + vPuv.x * 9.0), sin(vPuv.x * 27.0 - vPuv.y * 13.0)) * 0.007 * uRice;
  // Dispersion: red bends least, blue bends most.
  vec2 dsp = off * uDisp;
  vec3 back = vec3(texture2D(tBack, suv + off - dsp).r, texture2D(tBack, suv + off).g, texture2D(tBack, suv + off + dsp).b);
  // Sugar is faintly cloudy: the view softens and a milky haze lifts it.
  if (uRice > 0.0) {
    vec3 soft = (texture2D(tBack, suv + off + vec2(0.005, 0.002)).rgb + texture2D(tBack, suv + off - vec2(0.002, 0.005)).rgb + texture2D(tBack, suv + off + vec2(-0.004, 0.004)).rgb) / 3.0;
    back = mix(back, (back + 2.0 * soft) / 3.0, uRice) + vec3(0.03, 0.026, 0.018) * uRice;
  }
  // Coloured glass passes its own hue and glows faintly with scattered light.
  back = mix(back, back * stain * 1.5 + stain * 0.03, uStain);
  // Light through glass turns green with path length.
  // Side walls are the longest paths.
  float rim = min(min(vPuv.x, 1.0 - vPuv.x) * uPane.x, min(vPuv.y, 1.0 - vPuv.y) * uPane.y);
  float path = mix(1.0 / max(cosT, 0.2), 20.0, vSide) + ck.r * 5.0 + uEdge * 14.0 * smoothstep(mix(0.035, 0.1, uArmor), 0.0, rim) + uArmor * 1.6;
  vec3 tint = exp(-uAbs * path);
  float F = max(0.04 + 0.96 * pow(1.0 - cosT, 5.0), vSide * 0.2);
  vec3 R = reflect(-V, N);
  vec3 env = textureCube(tEnv, R).rgb * uEnvI + studio(R);
  // Armored glass is many layers: each inner face adds a faint ghost.
  env += uArmor * 0.45 * studio(R + vec3(0.0, 0.012, 0.0));
  // Reflections aimed at the back wall pick up its colours.
  if (R.z < -0.02) {
    vec4 c = projectionMatrix * viewMatrix * vec4(vWorld + R * ((uWallZ - vWorld.z) / R.z), 1.0);
    vec2 ruv = c.xy / c.w * 0.5 + 0.5;
    float k = smoothstep(-0.02, -0.25, R.z) * smoothstep(1.25, 1.0, ruv.y);
    env = mix(env, texture2D(tBack, clamp(ruv, 0.0, 1.0)).rgb * 1.15, k);
  }
  env *= mix(vec3(1.0), vec3(0.55, 1.0, 0.8), vSide);
  // Tempering leaves a lattice of quench marks, seen only in reflections.
  vec2 qm = vPuv * uPane / 0.26;
  float spots = smoothstep(0.35, 0.8, abs(sin(qm.x * 3.14159) * sin(qm.y * 3.14159)));
  env *= 1.0 - 0.4 * uQuench * spots;
  vec3 L = normalize(vec3(-0.45, 0.75, 0.5));
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 300.0) * 5.0;
  // Cracks are hard dark cut gaps with one lit edge.
  // Crack walls darken the glass beside them.
  float face = uLine * (1.0 - vSide), gap = ck.g * face, lit = ck.b * face;
  // Dichroic: a thin film reflects one colour and passes the rest.
  // A thick film turns colour quickly with angle: dents and shards shimmer.
  float sinT = sqrt(max(0.0, 1.0 - cosT * cosT)) / 1.45, cosTt = sqrt(1.0 - sinT * sinT);
  float dnm = 840.0 + 120.0 * (0.5 + 0.5 * sin(vPuv.x * 3.1 + vPuv.y * 1.7 + 0.8));
  vec3 film = sin(6.2832 * 1.45 * dnm * cosTt / vec3(640.0, 540.0, 450.0));
  film *= film;
  vec3 Fr = mix(vec3(F), 0.04 + 0.32 * film, uDich), Ft = mix(vec3(1.0 - F), 1.0 - 0.42 * film, uDich);
  vec3 col = (back * tint * Ft * (1.0 - 0.35 * ck.r * (1.0 - ck.g)) + (env + uDich * 0.04) * Fr + spec) * (1.0 - 0.93 * gap) + lit * vec3(0.9, 1.0, 0.96) * 1.5;
  // Lead came is opaque: dark grey with a dull sheen of the room.
  col = mix(col, vec3(0.016, 0.016, 0.018) + env * 0.12, lead * (1.0 - vSide));
  if (uFinish == 1.) {
    float frost = (1. - smoothstep(.01,.32,rim)) * (.46+.5*hash(floor(vPuv*uPane*400.)));
    col = mix(col,vec3(.52,.82,1.),clamp(frost + ck.r*.6 + .12,0.,.93));
  }
  if (uFinish == 2.) col = col*.18 + env*(.08+.36*film) + lit*vec3(.35,.22,.7);
  if (uFinish == 3.) {
    vec2 mirror = vec2(1.-suv.x,suv.y) + Nv.xy*.82 + cg*.09;
    col = (env*.47 + texture2D(tBack,clamp(mirror,.0,1.)).rgb*.68 + .055) * (1.-gap) + lit;
  }
  if (uFinish == 4.) col += vec3(.86,.112,.014) * (.27+.67*uStretch+ck.r+vSide);
  if (uFinish == 5.) col += film * (vSide*.76 + lit + .025);
  if (uFinish == 6.) col = mix(col,vec3(1.5,.74,.09)+spec,texture2D(tGold,vPuv).r);
  col += ripple * vec3(.36,.55,.73);
  if (uEdge == 0.) col += pow(max(0.,dot(R,normalize(vec3(.42,.55,.73)))),650.)*4.;
  // The muzzle flash is a point light, shaded on the glass.
  // Two GGX lobes: a broad bright sheen and a hot core inside it.
  if (uFlash.w > 0.0) {
    vec3 Lf = uFlash.xyz - vWorld;
    float df2 = dot(Lf, Lf);
    Lf *= inversesqrt(df2);
    vec3 Hf = normalize(Lf + V);
    float nh = max(dot(N, Hf), 0.0), nl = max(dot(N, Lf), 0.0), vh = max(dot(V, Hf), 0.0);
    float nh2 = nh * nh, a1 = 0.025, a2 = 0.0015;
    float d1 = a1 / (3.14159 * pow(nh2 * (a1 - 1.0) + 1.0, 2.0));
    float d2 = a2 / (3.14159 * pow(nh2 * (a2 - 1.0) + 1.0, 2.0));
    float fs = 0.04 + 0.96 * pow(1.0 - vh, 5.0);
    // Dichroic glass throws the flash back in its film colour.
    vec3 ftint = mix(vec3(1.0), 0.3 + 1.6 * film, uDich);
    vec3 fc = uFlashC * uFlash.w;
    col += fc * ftint * (0.3 * d1 + 0.25 * d2) * fs * nl * 25.0 / df2 * (1.0 - vSide * 0.4);
    // The glass warms a little, and crack edges flare.
    col += fc * (0.01 * (1.0 - gap) + lit * 3.0);
  }
  gl_FragColor = vec4(col, uOpacity * vFade * (1.0 - smoothstep(0.3, 0.7, hole)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}`;
export const PANE_VS = `
uniform float uStretch;
uniform vec4 uFlex;
uniform vec4 uDent[8];
uniform vec2 uPane;
uniform float uSag;
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
void main() {
  // The impact dents the pane.
  // The dent's slope bends the light.
  vec3 p = position;
  vec2 d = p.xy - uFlex.xy;
  float s2 = uFlex.w * uFlex.w, g = uFlex.z * exp(-dot(d, d) / s2), z = g;
  vec2 grad = -2.0 * g * d / s2;
  // A broken laminate keeps a dent where it was struck.
  for (int i = 0; i < 8; i++) {
    vec4 D = uDent[i];
    vec2 e = p.xy - D.xy;
    float r2 = D.w * D.w, h = D.z * exp(-dot(e, e) / r2);
    z += h;
    grad -= 2.0 * h * e / r2;
  }
  // It also bows between the frame bars.
  vec2 u = 2.0 * p.xy / uPane, b = 1.0 - u * u;
  z += uSag * b.x * b.y;
  grad += uSag * vec2(-4.0 * u.x / uPane.x * b.y, -4.0 * u.y / uPane.y * b.x);
  p.z += z;
  p.y -= uStretch * b.x * b.y * (.35 + .12*sin(p.x*13.));
  vec3 n = normalize(vec3(-grad, 1.0));
  vPuv = position.xy / uPane + 0.5;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * n);
  vSide = 0.0;
  vFade = 1.0;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const SHARD_VS = `
uniform sampler2D tXf;
attribute vec2 aPuv;
attribute float aSid, aSide;
varying vec3 vWorld, vNormal;
varying vec2 vPuv;
varying float vSide, vFade;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  // Each shard's place and turn come from a float texture.
  int i = int(aSid + 0.5) * 2;
  vec4 P = texelFetch(tXf, ivec2(i, 0), 0), Q = texelFetch(tXf, ivec2(i + 1, 0), 0);
  vWorld = qrot(Q, position) + P.xyz;
  vNormal = qrot(Q, normal);
  vPuv = aPuv;
  vSide = aSide;
  vFade = P.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;
export const CRACK_VS = `
attribute vec4 aInfo;
varying float vCross, vT, vCore, vGlint;
void main() {
  vCross = aInfo.x; vT = aInfo.y; vCore = aInfo.z; vGlint = aInfo.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const CRACK_FS = `
uniform float uTime;
varying float vCross, vT, vCore, vGlint;
void main() {
  if (vT > uTime) discard;
  float a = abs(vCross), ridge = (1.0 - a) * (1.0 - a), aa = 0.5 * fwidth(vCross);
  // A hard gap sits on the centre line.
  float gap = 1.0 - smoothstep(vCore - aa, vCore + aa, a);
  // One edge catches the light: the side the glint's sign names.
  float s = vCross * sign(vGlint);
  float lit = smoothstep(vCore - aa, vCore + aa, s) * (1.0 - smoothstep(vCore * 1.75 - aa, vCore * 1.75 + aa, s));
  gl_FragColor = vec4(ridge, gap, lit * abs(vGlint), 0.0);
}`;
// The muzzle flash: hard stencil rays around a round core.
export const FLASH_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// The muzzle flash: a blown-out globe with six faint spikes.
export const FLASH_FS = `
uniform float uK, uSeed;
uniform vec3 uCore, uRay;
varying vec2 vUv;
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q), a = atan(q.y, q.x) + uSeed * 6.28;
  float globe = exp(-r * r * 16.0);
  float spike = pow(abs(cos(a * 3.0)), 40.0) * (1.0 - smoothstep(0.1, 0.95, r));
  // A tight warm haze, so the bloom has light to spread.
  float haze = exp(-r * r * 8.0) * 0.2;
  float m = (globe * 2.4 + 0.35 * spike + haze) * (1.0 - smoothstep(0.75, 1.0, r));
  vec3 col = mix(uRay, uCore, min(1.0, globe * 1.5)) * m * uK;
  gl_FragColor = vec4(col, 1.0);
}`;
// Bullet holes: an open hole in a frosted cone of crushed glass.
// Alpha marks the hole; the glass there is gone.
export const HOLE_VS = `
attribute vec4 aHole;
varying vec2 vQ;
varying float vT, vSeed, vStuck;
void main() {
  vQ = position.xy;
  vT = aHole.w;
  vSeed = fract(aHole.x * 13.7 + aHole.y * 7.3);
  vStuck = step(aHole.z, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(aHole.xy + position.xy * abs(aHole.z) * 3.4, 0.0, 1.0);
}`;
export const HOLE_FS = `
uniform float uTime;
varying vec2 vQ;
varying float vT, vSeed, vStuck;
void main() {
  if (vT > uTime) discard;
  float d = length(vQ) * 3.4, a = atan(vQ.y, vQ.x), aa = fwidth(d);
  // Ragged outlines: a few lobes, different for each hole.
  float n1 = 0.5 + 0.5 * sin(a * 5.0 + vSeed * 40.0) * sin(a * 3.0 - vSeed * 17.0);
  float n2 = 0.5 + 0.5 * sin(a * 9.0 - vSeed * 23.0);
  float hr = 0.85 + 0.25 * n1, cr = 2.1 + 0.8 * n2 + 0.3 * n1;
  float hole = 1.0 - smoothstep(hr - aa, hr + aa, d);
  float cone = (1.0 - smoothstep(cr - aa, cr + aa, d)) * (1.0 - hole);
  // A thin dark lip rims the hole.
  float lip = cone * (1.0 - smoothstep(hr + 0.14 - aa, hr + 0.14 + aa, d));
  // The cone's frost faces the light on one side.
  float lit = 0.6 + 0.4 * dot(normalize(vQ + 1e-5), vec2(-0.6, 0.8));
  float frost = cone * lit * mix(0.26, 0.08, smoothstep(hr, cr, d));
  // A stuck round: no hole, a dark lead splat with a bright rim.
  if (vStuck > 0.5) {
    float splat = hole;
    frost = (cone + splat) * lit * mix(0.36, 0.12, smoothstep(hr, cr, d)) * (1.0 - splat * 0.7);
    gl_FragColor = vec4(cone * 0.9 + splat, max(lip, splat * 0.85), frost, 0.0);
    return;
  }
  gl_FragColor = vec4(cone * 0.8, lip, frost, hole);
}`;
export const WORLD_VS = `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// A night city far behind the pane, out of focus.
// Three tower rows: far, middle and near. Farther rows blur more.
export const NBF = 44, NBM = 34, NBN = 24, XS = 5.2, BWF = (2 * XS) / NBF, BWM = (2 * XS) / NBM, BWN = (2 * XS) / NBN;
export const f5 = (v: number) => v.toFixed(5);
// One tower row as a mask; neighbouring soft boxes sum to one.
export const ROW = (name: string, arr: string, n: number, bw: number, blur: number, seed: number) => `
float ${name}(vec2 p) {
  float i = floor((p.x + ${f5(XS)}) / ${f5(bw)}), m = 0.0;
  for (int k = -1; k <= 1; k++) {
    float j = i + float(k);
    m += tower(p, -${f5(XS)} + j * ${f5(bw)}, ${f5(bw)}, ${arr}[int(clamp(j, 0.0, ${n - 1}.0))], ${f5(blur)}, j + ${seed}.0);
  }
  return min(m, 1.0);
}`;
export const BOKEH_FS = `
varying vec2 vQ, vEye;
varying vec3 vCol;
void main() {
  // Six blades, turned slightly, set the disc's outline.
  vec2 q = mat2(0.978, -0.208, 0.208, 0.978) * vQ * 1.06;
  q = abs(q);
  float d = max(q.x * 0.8660254 + q.y * 0.5, q.y);
  float aa = fwidth(d) * 1.2;
  float disc = 1.0 - smoothstep(0.9 - aa - 0.03, 0.9, d);
  // Off-axis discs clip to a cat's eye, as the lens barrel cuts them.
  float e = length(vQ * 0.94 + vEye * 0.34), ea = fwidth(e) * 1.2;
  disc *= 1.0 - smoothstep(0.98 - ea - 0.02, 0.98, e);
  // A soft rim, a faint inner cut and a slight colour fringe at the edge.
  float rim = 0.84 + 0.22 * smoothstep(0.5, 0.88, d);
  float cut = 1.0 - 0.22 * exp(-pow((d - 0.66) / 0.03, 2.0));
  vec3 fringe = mix(vec3(1.0), vec3(1.06, 0.95, 1.05), smoothstep(0.72, 0.9, d));
  gl_FragColor = vec4(vCol * fringe * disc * rim * cut, 1.0);
}`;
export const FLOOR_FS = `
uniform vec3 uBase, uPool, uSpill;
uniform vec2 uPoolC;
uniform float uPoolR, uWallZ;
varying vec3 vW;
void main() {
  // A soft pool of light lies where shards land.
  // The city's glow spills onto the floor near the wall.
  vec2 q = (vW.xz - uPoolC) / vec2(uPoolR, uPoolR * 0.45);
  vec3 col = uBase + uPool * exp(-dot(q, q)) + uSpill * exp(-(vW.z - uWallZ) * 1.6);
  gl_FragColor = vec4(col, 1.0);
}`;
// The frame is powder-coated steel: mitred corners and a fine grain.
// The seam constant is half the difference of width and height.
export function frameShader(m: THREE_NS.MeshPhysicalMaterial, seam: { value: number }) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uSeam = seam;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLoc;\nuniform float uSeam;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  // Mitre joints run from each inner corner to the outer one.
  float sd = abs(abs(vLoc.x) - abs(vLoc.y) - uSeam);
  float seamK = mix(0.12, 1.0, smoothstep(0.0, fwidth(sd) * 1.5 + 0.0004, sd - 0.0006));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  // Orange peel: the coat's roughness varies in a fine grain.
  roughnessFactor = clamp(roughnessFactor * (0.82 + 0.36 * fract(sin(dot(floor(vLoc.xy * 320.0), vec2(12.9898, 78.233))) * 43758.5453)), 0.05, 1.0);`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= seamK;\n#include <opaque_fragment>');
  };
}
// The backdrop target is drawn once per frame behind everything.
export const BACK_VS = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const BACK_FS = `
uniform sampler2D tBack;
uniform vec2 uRes;
${DITHER}
void main() {
  gl_FragColor = vec4(texture2D(tBack, gl_FragCoord.xy / uRes).rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

// A ring with a bevel: outer and inner half sizes, depth and bevel.
export function ringGeo(ox: number, oy: number, ix: number, iy: number, depth: number, bev: number) {
  const s = new game.THREE.Shape([[-ox, -oy], [ox, -oy], [ox, oy], [-ox, oy]].map(([x, y]) => new game.THREE.Vector2(x, y)));
  s.holes.push(new game.THREE.Path([[-ix, -iy], [-ix, iy], [ix, iy], [ix, -iy]].map(([x, y]) => new game.THREE.Vector2(x, y))));
  const g = new game.THREE.ExtrudeGeometry(s, { depth: depth - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 1 });
  return g.translate(0, 0, -depth / 2 + bev);
}
