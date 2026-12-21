// The observation bay, in capsule metres. The window faces negative Z.
// Two layers on the window: what streams past against it, and what sticks on it.
// Under stress the pane bows and cracks; at the crush it shatters.
// Output: one RGBA16F target, linear light before the grade.
import { PANE } from './port.js';
import { RUSH_FOG } from '../../shared/fogvolume.js';

export const CABIN_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene, uBloom, uBok, uPane;
uniform sampler2D uBounceMap, uInspection;
uniform vec4 uGrille;
uniform sampler3D uVol;
uniform vec3 uFlashP;
uniform vec3 uCabin;
uniform float uPortGain, uFog;
// Ice in the white deck, stress 0 to 1, the crush 0 to 1, the near fog's density.
uniform float uIce, uStress, uCrush, uNear;
uniform vec3 uEye;
uniform mat3 uLook;
uniform vec2 uTan, uShake;
// uFrame: 0 takes the window away, so the outside fills the screen.
uniform float uFrame;
uniform float uBloomK, uTime, uWipe, uFrost, uWet, uHeat, uFlash, uAsp, uEntry, uDeck;
const float PI = 3.14159265;
// The window, metres: the rim opening narrows to the outer pane.
${PANE}
const vec2 OUTB = vec2(0.419, 0.293);
const float BZW = 0.026;
const vec3 LAMP = vec3(0.032, 0.045, 0.055);
const vec3 STRIP = vec3(0.52, 0.74, 0.81);
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
float vf(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 7.1) * 0.15; }
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Fire's flame ramp, from the Fire toy by way of Volcano's port: end, mid, then start colour.
const vec3 RAMP_E = vec3(0.45, 0.04, 0.03), RAMP_M = vec3(1.0, 0.32, 0.05), RAMP_S = vec3(1.0, 0.86, 0.6);
vec3 fireRamp(float t) {
  vec3 c = mix(vec3(0.0), RAMP_E, smoothstep(0.05, 0.35, t));
  c = mix(c, RAMP_M, smoothstep(0.35, 0.65, t));
  return mix(c, RAMP_S, smoothstep(0.65, 1.0, t));
}
const vec3 FLASH_C = vec3(0.64, 0.74, 1.0);
${RUSH_FOG}
// Shorten the curtains to fit the window's vertical field.
vec4 rfNoise(vec3 s) {
  vec3 q = vec3(3.2 * s.x, s.y + 0.43 * s.x, 0.75 * s.z);
  // Alpha holds soft Perlin. Green and blue hold cells.
  return textureLod(uVol, q, 0.0).agbr;
}
float rfGust(float u) {
  if (uRfGust == 0.0 && uRfDrift == 0.0) return 0.0;
  return smoothstep(0.55, 0.85, rfNoise(vec3((u - uRfTravel) / 180.0, 0.2, 0.6)).r);
}
// Only lightning varies along a ray. Add skylight after the march.
vec3 rfLight(vec3 p, vec3 d, float t, float g, float fine) {
  vec3 delta = vec3(p.z, p.x, -p.y - DEPTH) - uFlashP;
  return FLASH_C * uFlash * (0.08 + 0.6 / (1.0 + dot(delta, delta) / 900.0));
}
// Cracks on the outer pane: long jagged lines that run in from the edges as stress grows.
// Each crack starts at its own stress and lengthens; two branch off it; arcs join them late.
// It returns the crack's strength; dir bends the view across it.
vec2 h22(vec2 p) { return vec2(h12(p), h12(p + 19.7)); }
float wander(float u, float seed) {
  return 0.018*(vn(vec2(u*18.0,seed*7.0))-0.5) + 0.006*(vn(vec2(u*90.0,seed*3.0))-0.5);
}
float cracks(vec2 p, float s, out vec2 dir) {
  dir = vec2(0.0);
  float res = 0.0;
  if (s > 0.0) {
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      vec2 r = h22(vec2(fi, 3.7));
      // It starts on the rim, most near the corners, and heads inward.
      float side = floor(r.x * 4.0);
    // A flaw at the bond starts each fracture on the seal.
    vec2 o = vec2(side < 2.0 ? -1.0 : 1.0, mod(side,2.0)*2.0-1.0) * INB;
    float inset = mix(0.074,0.145,step(0.0,o.y));
    o.x = sign(o.x)*(INB.x+o.y*0.075-inset-0.085*r.y);
    if (i==0 || i==4 || i==7) {
      o.y = r.y*0.14-0.08;
      o.x = sign(o.x)*(INB.x+o.y*0.075);
    }
      float ang = atan(-o.y, -o.x) + (r.y - 0.5) * 1.6;
      vec2 dv = vec2(cos(ang), sin(ang));
      vec2 q = p - o;
      float u = dot(q, dv);
      // A crack wanders: two scales of jag, its own for each crack.
      vec2 across = vec2(-dv.y, dv.x);
      float v = dot(q, across) - wander(u,fi);
      float growth = clamp((s-0.105*fi)*1.45,0.0,1.0);
      float len = growth*(0.23+0.27*h12(vec2(fi,5.5)));
      float width = 0.0008 + 0.0009*growth;
      float line = (1.0-smoothstep(0.0,width,abs(v))) * step(0.0,u) * smoothstep(u,u+0.009,len);
      // Each branch stays attached as the main tip advances.
      for (int k = 1; k <= 2; k++) {
        float bu = (0.036 + 0.037*h12(vec2(fi,8.1)))*float(k);
        if (len <= bu) continue;
        vec2 bo = o + dv * bu + across * wander(bu,fi);
        float ba = ang + (h12(vec2(fi, float(k))) - 0.5) * 2.2;
        vec2 bd = vec2(cos(ba), sin(ba));
        vec2 bq = p - bo;
        float bu2 = dot(bq, bd);
        float bv = dot(bq, vec2(-bd.y, bd.x)) - 0.01 * smoothstep(0.0,0.012,bu2) * (vn(vec2(bu2 * 25.0, fi + float(k) * 4.0)) - 0.5);
        float bl = max(0.0,len-bu)*0.42;
        line = max(line, (1.0-smoothstep(0.0,width*0.7,abs(bv))) * step(0.0,bu2) * smoothstep(bu2,bu2+0.01,bl));
      }
      // Late on, arcs round the start join the cracks into a web.
      float ring = abs(length(q) - (0.06 + 0.05 * h12(vec2(fi, 8.0)))) - 0.0012;
      float arc = smoothstep(0.0012, 0.0, ring) * smoothstep(0.6, 0.9, s) * step(0.55, vn(vec2(atan(q.y, q.x) * 4.0, fi)));
      line = max(line, arc);
      if (line > res) { res = line; dir = vec2(-dv.y, dv.x) * sign(v + 1e-6); }
    }
  }
  return res;
}
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// Two long shoulders, short lower facets and a slight taper.
float joinFaces(float a, float b) {
  float h = max(0.012-abs(a-b),0.0);
  return max(a,b) + h*h/0.048;
}
float sdRecess(vec2 p, float z) {
  vec2 b = mix(OUTB, INB, clamp(-z/DEPTH,0.0,1.0));
  vec2 q = vec2(abs(p.x)-p.y*0.075, abs(p.y))-b;
  float slope = p.y>0.0 ? 0.145 : 0.074;
  return joinFaces(max(q.x,q.y),(q.x+q.y+slope)*0.7071);
}
// GGX with Smith visibility and Schlick's Fresnel.
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
float vis(float nl, float nv, float a) { float k = a * 0.5; return 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
vec3 fres(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
// The outside along a cabin ray: the eye's own pixel, plus a small offset.
vec3 outside(vec2 uv) {
  uv = clamp(uv, 0.001, 0.999);
  return texture(uScene, uv).rgb + texture(uBloom, uv).rgb * uBloomK;
}
// The two halves of the aperture light opposite sides independently.
vec3 west, east;
vec3 winLight() {
  vec3 spill = uEntry * vec3(0.9, 0.3, 0.09) + uFlash * FLASH_C * 0.6 * uDeck;
  vec3 mid = texture(uBloom, vec2(0.5)).rgb * 0.25 + texture(uBok, vec2(0.5)).rgb * 0.5;
  west = (mid + texture(uBok, vec2(0.36, 0.64)).rgb + texture(uBok, vec2(0.36)).rgb) / 2.75 + spill;
  east = (mid + texture(uBok, vec2(0.64)).rgb + texture(uBok, vec2(0.64, 0.36)).rgb) / 2.75 + spill;
  return (west + east) * 0.5;
}
vec3 indirect(vec3 p) {
  // Each wall occupies one rectangle in the radiosity atlas.
  vec3 cell = clamp(10.0*p + vec3(7,5,0),vec3(0.5),vec3(13.5,9.5,7.5));
  vec2 uv = cell.xy;
  if (abs(p.x) >= 0.699) uv = cell.zy + vec2(p.x > 0.0 ? 0.0 : 8.0,10.0);
  if (abs(p.y) >= 0.499) uv = cell.xz + vec2(0.0,p.y > 0.0 ? 20.0 : 28.0);
  vec4 f = texture(uBounceMap, uv / vec2(16,36)) * 0.25;
  f *= f;
  return uCabin.x * (2.3 * (west*f.r + east*f.g) + uCabin.y * (LAMP * 35.0*f.b + STRIP * 0.4*f.a));
}
// The grille casts its shadow across the wall and into the throat.
float inspection(vec3 p) {
  vec2 q = p.xy - vec2(-0.43,0.06) + vec2(-0.36,0.44)*p.z;
  float s = sin(uGrille.y), c = cos(uGrille.y);
  vec2 at = mat2(c,-s,s,c)*q;
  at.y = (at.y-uGrille.w)/uGrille.z;
  float m = texture(uInspection,clamp(0.5+at,0.001,0.999)).r;
  return m*uGrille.x*(1.0-smoothstep(0.16,0.215,abs(at.y)))*exp(-dot(q,q)*17.0);
}
// A lit surface: base colour, roughness, metalness; the window is an area light.
vec3 shade(vec3 P, vec3 n, vec3 v, vec3 base, float rough, float metal, vec3 W) {
  vec3 Lp = vec3(0.0, 0.0, -DEPTH) - P;
  float d2 = dot(Lp, Lp);
  vec3 l = Lp * inversesqrt(d2);
  // The window's area as seen from P, with its own facing.
  float face = clamp(-l.z, 0.0, 1.0);
  float area = 0.07;
  float E = face * area / (d2 + area * 0.6);
  float nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 1e-3);
  vec3 h = normalize(l + v);
  // A big light widens the lobe: roughness grows with its size over distance.
  float a = clamp(rough * rough + 0.25 * area / (d2 + 0.05), 0.02, 1.0);
  vec3 f0 = mix(vec3(0.04), base, metal);
  vec3 F = fres(f0, dot(h, v));
  vec3 spec = F * ggx(max(dot(n, h), 0.0), a) * vis(nl, nv, a);
  vec3 diff = (1.0 - F) * (1.0 - metal) * base / PI;
  vec3 c = W * E * nl * (diff + spec) * PI;
  // A dim cabin lamp above and behind the eye, so the metal and paint read.
  vec3 Lm = vec3(0.2, 0.49, 0.25) - P;
  float m2 = dot(Lm, Lm);
  vec3 lm = Lm * inversesqrt(m2);
  vec3 hm = normalize(lm + v);
  float ml = max(dot(n, lm), 0.0);
  float am = max(rough * rough, 0.12);
  vec3 Fm = fres(f0, dot(hm, v));
  c += uCabin.y * LAMP * (ml / (m2 + 0.085)) * ((1.0 - Fm) * (1.0 - metal) * base / PI + Fm * ggx(max(dot(n, hm), 0.0), am) * vis(ml, nv, am)) * PI;
  c += base * indirect(P) * (1.0 - 0.42 * metal);
  vec3 beam = normalize(vec3(0.36,-0.44,1.0));
  c += vec3(0.33,0.38,0.55)*base*inspection(P)*max(0.0,dot(n,beam))/uPortGain;
  // Broad reflections of the aperture and the overhead work strip.
  vec3 r = reflect(-v,n);
  vec2 roof = P.xz + r.xz * (0.5-P.y) / max(0.01,r.y);
  float strip = sdBox(roof-vec2(0.2,0.25), vec2(0.2,0.03),0.02);
  float blur = rough*rough*0.34;
  vec3 env = LAMP * 17.0 * uCabin.y * (1.0-smoothstep(-blur,blur,strip)) * step(0.0,r.y);
  vec2 port = P.xy + r.xy * (P.z + DEPTH) / max(0.01,-r.z);
  env += W * (1.0-smoothstep(-blur,blur,sdRecess(port,-DEPTH))) * step(r.z,0.0);
  c += env * fres(f0,nv) * (1.0 - rough*0.75);
  return c;
}
float slit(float x, float h) { return 1.0-smoothstep(h-0.0005,h+0.0005,abs(x)); }
// Captive fasteners have a counterbore, washer and hex socket.
float bolt(vec2 q) {
  float r = length(q);
  vec2 a = abs(q);
  float hex = max(a.x,dot(a,vec2(0.5,0.866)));
  float head = 0.65+0.35*clamp(q.y*160.0,-1.0,1.0);
  return mix(1.0,0.08,slit(r,0.009)) + 1.3*slit(r-0.0089,0.0006)
    + head * 1.6 * slit(r,0.0065)*smoothstep(0.002,0.003,hex);
}
void main() {
  vec2 cc = (vUv + uShake) * 2.0 - 1.0;
  vec3 dE = normalize(vec3(cc.x * uTan.x, cc.y * uTan.y, -1.0));
  vec3 d = uLook * dE;
  vec3 v = -d;
  // The entry's flame and the flashes light the cabin with the window.
  if (uFrame < 0.5) {
    vec3 c0 = outside(clamp(vUv + uShake, 0.001, 0.999));
    c0 = mix(c0, vec3(0.7, 0.74, 0.78), smoothstep(0.0, 0.06, uCrush) * (1.0 - smoothstep(0.06, 0.2, uCrush)));
    o = vec4(c0 * (1.0 - smoothstep(0.15, 0.4, uCrush)), 1.0);
    return;
  }
  vec3 W = winLight();
  vec3 col;
  // Intersect the pressure vessel before tracing the window tunnel.
  vec3 sides = vec3(0.7,0.5,0.4);
  vec3 wall = (sides - sign(d)*(uEye-vec3(0,0,0.4))) / max(abs(d),vec3(1e-6));
  float t = min(min(wall.x,wall.y),wall.z);
  vec3 P = uEye + d * t;
  bool front = wall.z == t && d.z < 0.0;
  float sdw = front ? sdRecess(P.xy,0.0) : 1.0;
  if (sdw > 0.0) {
    if (sdw < BZW) {
      // A flush compression band hides the fasteners from inside.
      vec2 g = normalize(vec2(sdRecess(P.xy + vec2(1e-3, 0.0),0.0) - sdw, sdRecess(P.xy + vec2(0.0, 1e-3),0.0) - sdw) + 1e-6);
      float slope = smoothstep(0.019,0.026,sdw) + smoothstep(0.0,0.006,sdw) - 1.0;
      float brush = vn(vec2(atan(P.y,P.x)*35.0,sdw*2400.0));
      vec3 n = normalize(vec3(g*(slope+0.036*(brush-0.5)),1.0));
      vec3 base = vec3(0.37,0.4,0.42)*(0.82+0.32*brush);
      col = shade(P,n,v,base,0.33+0.13*brush,0.68,W);
      col *= 1.0-0.85*slit(sdw-0.006,0.001)-0.6*slit(sdw-0.019,0.001);
    } else {
      vec3 n = wall.x == t ? vec3(-sign(d.x),0,0) : wall.y == t ? vec3(0,-sign(d.y),0) : vec3(0,0,-sign(d.z));
      vec3 x = n.x != 0.0 ? vec3(0,0,1) : vec3(1,0,0);
      vec3 y = abs(cross(x,n));
      vec2 q = vec2(dot(x,P),dot(y,P));
      vec2 tile = mod(q+vec2(0.18,0.17),vec2(0.36,0.34))-vec2(0.18,0.17);
      float joint = -sdBox(tile,vec2(0.178,0.168),0.008);
      float peel = vf(q*260.0);
      vec2 lip = sign(tile)*smoothstep(vec2(0.172,0.162),vec2(0.178,0.168),abs(tile));
      n = normalize(n+x*(lip.x+0.04*(peel-0.5))+y*lip.y);
      vec3 base = vec3(0.15,0.163,0.17);
      col = shade(P,n,v,base,0.47+0.15*peel,0.16,W);
      col *= (0.1+0.9*smoothstep(0.0,0.006,joint))*bolt(abs(tile)-vec2(0.16,0.15));
      col *= 0.16+0.84*smoothstep(0.0,0.044,sdw-BZW);
      if (front && P.x>0.5) {
        float line = sdBox(P.xy-vec2(0.55,0.0),vec2(0.002,0.134),0.002);
        col *= 0.2+0.8*smoothstep(0.003,0.008,line);
        col += STRIP*uCabin.y*(0.09*(1.0-smoothstep(0.0,0.001,line))+0.012*exp(-abs(line)*65.0))/uPortGain;
      }
      if (P.y>0.499) col += LAMP*24.0*uCabin.y*slit(P.z-0.25,0.03)*slit(P.x-0.2,0.2);
    }
  } else {
    // The tunnel is convex. Only a blocked ray needs refinement.
    float zA = 0.0, zB = -DEPTH;
    vec3 pane = uEye + d * ((-DEPTH - uEye.z) / d.z);
    if (sdRecess(pane.xy,-DEPTH)>0.0) {
      for (int i = 0; i < 9; i++) {
        float z = 0.5 * (zA + zB);
        vec3 X = uEye + d * ((z - uEye.z) / d.z);
        if (sdRecess(X.xy, z) > 0.0) zB = z; else zA = z;
      }
      vec3 Q = uEye + d * ((zB - uEye.z) / d.z);
      // A ceramic throat floats between two graphite seals.
      float s0 = sdRecess(Q.xy, Q.z);
      vec2 g = normalize(vec2(sdRecess(Q.xy + vec2(1e-3, 0.0), Q.z) - s0, sdRecess(Q.xy + vec2(0.0, 1e-3), Q.z) - s0) + 1e-6);
      float deep = clamp(-Q.z / DEPTH, 0.0, 1.0);
      float z = -Q.z;
      float seam = min(abs(z-0.015),abs(z-0.103));
      float band = slit(seam,0.008);
      float rim = slit(seam-0.008,0.0015);
      float sill = slit(z-0.056,0.032);
      float bevel = 0.65*rim*sign(z-0.06)+0.4*slit(z-0.003,0.003);
      vec3 n = normalize(vec3(-g,0.35+bevel));
      float along = dot(abs(g),vec2(Q.y,Q.x));
      float grain = vn(vec2(along*420.0,z*1100.0));
      vec3 base = mix(vec3(0.095,0.11,0.13),vec3(0.25,0.275,0.285),sill);
      base *= (0.94+0.12*grain)*(1.0-0.8*band);
      col = shade(Q,n,v,base,0.44+0.14*grain,0.44-0.36*sill,W);
      col += base*W*(0.03+0.36*deep)*(1.0-0.9*band);
      col *= (1.0-0.77*slit(seam,0.005))*(1.0+1.2*rim);
      col *= 0.12+0.88*(1.0-smoothstep(0.88,0.98,deep));
      col *= 1.0-slit(Q.y+0.045,0.0009)*0.5*sill;
      col += W * (0.18*slit(z-0.112,0.0009)+0.025*exp(-abs(z-0.111)*105.0));
    } else {
      // The panes. The outer pane at the foot of the recess carries the weather.
      vec3 X = pane;
      vec2 p = X.xy;
      float edge = -sdRecess(p, -DEPTH);
      vec2 uv = vUv + uShake;
      // Stress: the pane bows in under the pressure, so the view swells and wavers.
      vec2 pn = p / INB;
      float bow = max(1.0 - dot(pn, pn), 0.0);
      uv -= pn * vec2(1.0 / uAsp, 1.0) * uStress * uStress * 0.06 * bow;
      uv += uStress * 0.002 * vec2(vn(p * 8.0 + uTime * 0.7) - 0.5, vn(p * 8.0 + 3.1 - uTime * 0.6) - 0.5);
      // Heat deep down: the air outside wavers.
      uv += uHeat * 0.004 * vec2(vn(p * 30.0 + vec2(0.0, uTime * 3.0)) - 0.5, vn(p * 30.0 + vec2(5.0, uTime * 2.5)) - 0.5);
      // Cracks bend the view along them; cracked facets each tilt their piece of it.
      vec2 cdir;
      float crack = cracks(p, min(uStress + 2.0 * uCrush, 1.0), cdir);
      uv += cdir * crack * 0.003 * vec2(1.0 / uAsp, 1.0);
      // Refraction through the pressure stack increases towards grazing angles.
      vec2 at = uv - 0.009 * (1.0 - abs(d.z)) * cc;
      // Fog axes: up the pane, out from it, across it.
      vec4 fog = vec4(0.0, 0.0, 0.0, 1.0);
      if (uNear > 0.001) {
        vec3 ray = vec3(d.y, -d.z, d.x);
        float jitter = 0.35 + 0.3 * h12(gl_FragCoord.xy + 5.3);
        fog = rfMarch(vec3(p.y, 0.0, p.x), ray, max(uRfFar, uRfTail), jitter);
        fog.rgb += W * (1.0 - fog.a) * 1.15;
      }
      vec3 sharp = outside(at);
      vec3 bok = texture(uBok, clamp(at, 0.001, 0.999)).rgb;
      vec3 out_ = mix(sharp, bok, min(1.0,uFog)*(0.24+0.7*exp(-edge*26.0)));
      if (uWet > 0.001) {
        vec2 st = 0.5 + 0.5*p/GLASS;
        vec3 wet = texture(uPane,st).rgb / (uPortGain*(1.0-0.35*dot(st-0.5,st-0.5)));
        // Retain the high-resolution view and highlights between the drops.
        vec3 dry = texture(uScene, vUv+uShake).rgb;
        vec3 delta = wet - min(dry, vec3(1.0/uPortGain));
        float cover = smoothstep(0.006,0.027,length(delta)*uPortGain);
        out_ = mix(out_,wet,cover*smoothstep(0.0,0.56,uWet)*0.93);
      }
      out_ = out_*fog.a + fog.rgb;
      // Veils of hue and brightness rush up the glass in the air.
      vec2 wp = vec2(p.x * 5.0, p.y * 1.0 - uTime * 0.9);
      float w1 = vf(wp), w2 = vf(vec2(p.x * 3.0 + 4.0, p.y * 0.7 - uTime * 0.6));
      vec3 hue = mix(vec3(0.82, 1.1, 1.06), vec3(1.12, 0.84, 1.16), smoothstep(0.3, 0.7, w2));
      hue = mix(hue, vec3(0.9, 1.16, 0.9), smoothstep(0.55, 0.8, w1) * 0.6);
      out_ *= mix(vec3(1.0), hue, uWipe * 0.8) * (1.0 + uWipe * (w1 - 0.5) * 1.3);
      // Entry: the plasma round the hull, marched through 1.2 m outside the pane.
      // It streams up from the heat shield below; Fire's ramp colours it by heat.
      if (uEntry > 0.01) {
        vec3 fl = vec3(0.0);
        float tr = 1.0;
        for (int k = 0; k < 10; k++) {
          float zk = -DEPTH - 0.06 - 0.12 * (float(k) + h12(gl_FragCoord.xy));
          vec3 Xk = uEye + d * ((zk - uEye.z) / d.z);
          vec3 q = vec3(Xk.x * 3.0, Xk.y * 1.1 - uTime * 2.6, zk * 3.0);
          float n3 = vn3(q * 2.0) * 0.55 + vn3(q * 4.3 + 7.1) * 0.3 + vn3(q * 9.1 + 3.3) * 0.15;
          float heat = clamp((n3 - 0.35) * 2.2 + (0.25 - Xk.y) * 1.4, 0.0, 1.0) * uEntry;
          float den = smoothstep(0.1, 0.5, heat);
          fl += tr * fireRamp(heat) * pow(heat, 1.1) * 1.5 * den * 0.12;
          tr *= 1.0 - den * 0.08;
        }
        out_ = out_ * tr + fl;
      }
      // Frost grows in from the edge of the outer pane, high and cold.
      // In the white deck ammonia rime streaks up the glass instead, combed by the air.
      float fr = vf(p * 90.0) * 0.6 + vf(p * 300.0) * 0.4;
      float rime = vf(vec2(p.x * 160.0, p.y * 14.0 - uTime * 0.05)) * 0.7 + vf(p * 260.0) * 0.3;
      float frost = max(uFrost * smoothstep(0.03, 0.0, edge - fr * 0.035), uIce * smoothstep(0.55, 0.8, rime) * smoothstep(0.0, 0.06, edge) * 0.8);
      out_ = mix(out_, (W * 1.6 + vec3(0.04)) * vec3(0.85, 0.95, 1.0) * (0.5 + 0.9 * fr) + out_ * 0.3, frost * 0.85);
      // A crack: a dark core with a bright lip where the lamp and the window catch it.
      out_ = mix(out_, out_ * 0.3 + (W * 0.5 + LAMP * 4.0) * (0.3 + 0.7 * h12(floor(p * 400.0))), crack * 0.8);
      // The pane's edge sits in the gasket's shade.
      out_ *= smoothstep(0.0, 0.012, edge);
      // Pressure bows the outer reflection away from the inner one.
      vec3 normal = normalize(vec3(pn*bow*uStress*0.14,1.0));
      vec3 r = reflect(d,normal);
      vec2 ghost = p + r.xy * 0.205 / max(0.05,r.z);
      float glint = sdBox(ghost-vec2(0.55,0),vec2(0.003,0.134),0.003);
      vec3 refl = STRIP*uCabin.y*0.18*exp(-abs(glint)*140.0)/uPortGain;
      vec2 roof = p + r.xy * 1.0/max(0.05,r.z);
      float lamp = sdBox(roof-vec2(0.21,0.49),vec2(0.19,0.018),0.01);
      refl += LAMP*uCabin.y*(9.0*exp(-abs(lamp)*85.0)+2.2*exp(-abs(lamp+0.035)*60.0));
      float dirt = smoothstep(0.5,0.85,vf(p*18.0))+0.25*fr;
      refl += W*(0.055+dirt*0.22)+indirect(X)*0.4;
      vec3 F = fres(vec3(0.038,0.043,0.052),abs(dot(d,normal)));
      vec3 tint = vec3(0.13,0.045,0.06)*exp(-edge*42.0);
      col = out_*(1.0-F-tint) + refl*F*uCabin.z;
    }
  }
  // A flash outside lights the cabin for a moment: it is already in W.
  // The crush: a white burst as the pane goes, then black.
  col = mix(col, vec3(0.7, 0.74, 0.78), smoothstep(0.0, 0.06, uCrush) * (1.0 - smoothstep(0.06, 0.2, uCrush)));
  col *= 1.0 - smoothstep(0.15, 0.4, uCrush);
  o = vec4(col, 1.0);
}`;
