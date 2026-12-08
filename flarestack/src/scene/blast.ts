// The far rig blows up: a slow fireball, a rolling column, then smoke.
// The smoke is a real volume: each ray is marched through Worley billows.
// The billow recipe follows Railgun's blast (railgun/src/fx/blast.ts).
// The noise is the shared volume noise (shared/volnoise.ts).
import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { Texture, WebGLRenderer } from 'three';
import * as THREE from 'three';
import { volTex } from '../../../shared/volnoise.js';
import { OIL_BODY, OIL_FIRE } from '../fx/oilfire.ts';
import { PLUME } from '../fx/plume.ts';

// The card's width and height in metres; it bounds what the march can show.
const W = 5600, H = 2300;
// t is the seconds since the trigger; it is -1 while nothing happened.
export const blast = { t: -1 };
export const blastU = {
  uBT: { value: 0 }, uBAt: { value: new Vector3() }, uBHaze: { value: new Vector3() }, uBFog: { value: 0 }, uBCover: { value: 0 },
  uVol: { value: null as Texture | null }, uBKey: { value: new Vector3() }, uBKeyDir: { value: new Vector3(0, 1, 0) }, uBWind: { value: new Vector2(8, 3) },
  // uBFireK is the fire's light gain; uBBody is how much the fire hides what lies behind.
  uBFireK: { value: 0.2 }, uBBody: { value: 1.5 },
  // uBWreck is the gain of the oil fire at the wreck.
  uBWreck: { value: 1 },
};
export function triggerBlast() { blast.t = 0; }
export function resetBlast() { blast.t = -1; }
export function stepBlast(dt: number) { if (blast.t >= 0) blast.t += dt; }
// The fireball's middle above the sea, and its radius, at t seconds.
export const ballHeight = (t: number) => 60 + 640 * (1 - Math.exp(-t / 14));
// The fire's middle: low at the rig, then it rides up inside the rising cap.
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const fireHeight = (t: number) => { const a = t / 2.5, k = ease(1.2, 6, a); return (40 + 16 * a) * (1 - k) + ballHeight(t) * k; };
// The wreck fire's strength, 0 to 1: it takes over from the fireball and burns for minutes.
export const wreckFire = (t: number) => ease(6, 20, t) * (1 - ease(200, 260, t)) * blastU.uBWreck.value;
export const ballRadius = (t: number) => 300 * (1 - Math.exp(-t / 3.5)) * (1 + 0.25 * (1 - Math.exp(-t / 20)));
// How bright the blast is: a short flash, then a fire that cools over a minute.
const fireEnv = (a: number) => 0.8 * Math.exp(-a / 0.6) + 0.9 * Math.exp(-a / 8) + 0.12 * Math.exp(-a / 40);
// Oil burns on the water from the first seconds until about four minutes.
export const poolFire = (t: number) => Math.min(1, Math.max(0, (t - 4) / 8)) * (1 - Math.min(1, Math.max(0, (t - 170) / 80)));
// The blast is over after this many seconds; the far rig stays gone.
export const BLAST_END = 420;
export const blastLight = (t: number) => t < 0 || t > BLAST_END ? 0 : 30 * Math.exp(-t * 3) + 16 * fireEnv(t / 2.5) * (1 - Math.min(1, Math.max(0, (t - 50) / 60))) + 1.4 * poolFire(t);
// How far the rig is gone, 0 to 1: it lists and sinks after the first seconds.
export const sink = (t: number) => t < 3 ? 0 : 1 - Math.exp(-(t - 3) / 25);

// Takes the shared billow noise before the first blast; call it with the renderer.
export function bakeBlast(renderer: WebGLRenderer) {
  if (!blastU.uVol.value) blastU.uVol.value = volTex(THREE, renderer);
}

// The card stands between the camera and the blast, so the fire covers the far rig.
const NEAR = 800;
const VS = /* glsl */`
uniform vec3 uBAt;
varying vec3 vP;
void main() {
  // The card stands upright and turns about its own height to face the camera.
  vec3 to = cameraPosition - uBAt;
  vec3 fwd = normalize(vec3(to.x, 0.0, to.z));
  vec3 right = vec3(fwd.z, 0.0, -fwd.x);
  vP = uBAt + fwd * ${NEAR.toFixed(1)} + right * position.x * ${W.toFixed(1)} + vec3(0.0, (position.y + 0.5) * ${H.toFixed(1)} - 20.0, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
// Two volumes, after Railgun's blast: a fire ball that blows out and pulls in, and a soot cloud that rises.
// The fire's clock runs 2.5 times slower than Railgun's, so the blast is slow and heavy.
const FS = /* glsl */`
precision highp float;
precision highp sampler3D;
uniform float uBT, uBFog, uBCover, uBFireK, uBBody, uBWreck;
uniform vec3 uBAt, uBHaze, uBKey, uBKeyDir;
uniform vec2 uBWind;
uniform sampler3D uVol;
varying vec3 vP;
float gC, gR, gRf, gAge, gPool, gMain, gRise, gWH, gWEnv;
vec3 gF;
// The cap's billow noise at the last soot sample; the risen fire reads it.
vec2 gCapN;
float fireEnv(float a) { return 0.8 * exp(-a / 0.6) + 0.9 * exp(-a / 8.0) + 0.12 * exp(-a / 40.0); }
// Fire colour by heat: ember red, fire orange, then white hot.
vec3 bbody(float T) {
  vec3 c = mix(vec3(0.5, 0.05, 0.01), vec3(1.4, 0.42, 0.07), smoothstep(0.1, 0.45, T));
  c = mix(c, vec3(1.4, 0.42, 0.07) + vec3(1.6, 1.36, 0.96), smoothstep(0.4, 0.75, T));
  return mix(c, vec3(4.0, 3.4, 2.4), smoothstep(0.8, 1.2, T));
}
${OIL_BODY}
${OIL_FIRE}
${PLUME}
// Hill's spherical vortex, in units of the cap radius.
// The gas climbs the middle, rolls out over the top, sinks down the sides and comes back in below.
vec3 capFlow(vec3 c) {
  return 1.5 * vec3(c.x * c.y, 1.0 - 2.0 * dot(c.xz, c.xz) - c.y * c.y, c.z * c.y) * (1.0 - smoothstep(1.0, 1.4, length(c)));
}
// The billows at w: x is their Worley body, y the fine cells.
vec2 billows(vec3 w) {
  // A slow curl warp turns the ball into torn billows.
  w += (texture(uVol, w * 0.6 + vec3(gAge * 0.006)).rgb - 0.5) * 0.4;
  // Worley cells round each billow off, like a heap's turrets.
  float n = 0.6 * texture(uVol, w * 0.26).b + 0.28 * texture(uVol, w * 0.6).b + 0.12 * texture(uVol, w * 1.4).r;
  return vec2(n, texture(uVol, w * 2.6).g);
}
// The cap's billows roll with the flow.
// Two noise phases ride it; each fades out before it starts again.
vec2 capNoise(vec3 c, vec3 cs) {
  // About 20 m/s on the surface at first; the roll slows as the cap cools.
  vec3 v = capFlow(cs) * 0.22 * (0.4 + 0.6 * exp(-uBT / 40.0));
  float f1 = fract(uBT / 5.0), f2 = fract(uBT / 5.0 + 0.5);
  float wa = 1.0 - abs(2.0 * f1 - 1.0), wb = 1.0 - wa;
  vec2 na = billows(c + vec3(0.37, 0.0, 0.11) - v * f1);
  vec2 nb = billows(c + vec3(0.81, 0.43, 0.29) - v * f2);
  // A plain mix flattens the noise; this blend keeps its contrast.
  return 0.5 + ((na - 0.5) * wa + (nb - 0.5) * wb) * inversesqrt(wa * wa + wb * wb);
}
// The soot cloud: a cap that rises on a column. Worley cells shape every billow.
float soot(vec3 p) {
  gCapN = vec2(0.5);
  float t = uBT;
  vec3 q = p - uBAt;
  if (q.y < 0.0) return 0.0;
  // The wind leans the cloud over: the higher the smoke, the farther it goes.
  q.xz -= uBWind * min(t, 90.0) * 0.5 * clamp(q.y / 700.0, 0.0, 1.3);
  vec3 b = q - vec3(0.0, gC, 0.0);
  // Under the cloud ceiling the cap cannot climb: it flattens and spreads out, as an anvil.
  float spread = smoothstep(0.0, 1.0, (gC + gR - 860.0) / 320.0) * uBCover;
  b.xz /= 1.0 + 0.7 * spread;
  b.y *= 1.0 + 1.3 * spread;
  // The cap is flat below and round above.
  vec3 cs = b * vec3(1.0, b.y < 0.0 ? 1.7 : 1.05, 1.0) / gR;
  float r = length(cs);
  float d = 0.0;
  if (r < 1.45) {
    // Big lobes swell and sink round the ball, slowly changing.
    float lob = texture(uVol, normalize(b) * 0.33 + vec3(0.3, gAge * 0.008, 0.0)).r;
    r *= 1.0 + 0.6 * (0.55 - lob) * (0.5 + 0.5 * smoothstep(0.5, 6.0, gAge));
    gCapN = capNoise(b / gR, cs);
    float shape = smoothstep(0.95, 0.75, r + (0.48 - gCapN.x) * 1.7) * smoothstep(1.3, 1.15, r);
    // Fine cells carve small lobes into each billow.
    d = clamp(shape * (0.55 + 0.6 * gCapN.y) - 0.12, 0.0, 1.0) * 1.4;
  }
  // The column under the cap: Worley billows that climb.
  float ws = 50.0 + 55.0 * (1.0 - exp(-t / 6.0)) + 60.0 * exp(-q.y / 70.0);
  float rs = length(q.xz) / ws;
  if (rs < 1.6 && q.y < gC) {
    vec3 sw = vec3(q.x, q.y - t * 28.0, q.z) / 380.0;
    float sn = 0.7 * texture(uVol, sw).b + 0.3 * texture(uVol, sw * 2.3).g;
    // The smoke rises from the flame tips, so the wreck fire shows below it.
    float foot = mix(1.0, smoothstep(0.4 * gWH, gWH, q.y), min(gWEnv, 1.0));
    d = max(d, 0.9 * smoothstep(1.0, 0.6, rs + (0.5 - sn) * 1.1) * smoothstep(0.0, 1.5, t) * foot);
  }
  d *= gMain;
  return d;
}
// The fire ball: it forms at the rig, then rides up in the cap. em is its light per metre; fd says where fire clears the soot; vd is its dark veins.
// fb is the fire's own body: soot in the flame hides the sky behind it.
void fireAt(vec3 p, out vec3 em, out float fd, out float vd, out float fb) {
  em = vec3(0.0); fd = 0.0; vd = 0.0; fb = 0.0;
  float age = gAge;
  vec3 qf = p - gF;
  // Once it rises, the fire takes the cap's shape: flat below, round above.
  qf.y *= mix(1.0, qf.y < 0.0 ? 1.7 : 1.05, gRise);
  vec3 nd = qf / max(length(qf), 1.0);
  // The pull-in is uneven: lobes collapse and bulge. Big heads bulge out from the first moment.
  float pk = smoothstep(1.6, 3.2, age) * (1.0 - smoothstep(7.0, 11.0, age));
  float lobe = texture(uVol, nd * 0.55 + vec3(0.3, 0.12 * age, 0.31)).r - 0.5 + 0.6 * (texture(uVol, nd * 1.3 + vec3(0.2 * age, 0.3, 0.7)).g - 0.5);
  float head = texture(uVol, nd * 0.8 + vec3(0.41, 0.3, 0.05 * age)).b - 0.45;
  float eb = 0.35 * smoothstep(0.0, 0.8, age) * (1.0 - 0.5 * smoothstep(6.0, 12.0, age));
  float rs = length(qf) / (gRf * (1.0 + pk * 0.45 * lobe + eb * head));
  if (rs >= 1.15 || age >= 20.0 || p.y < uBAt.y) return;
  float cool = smoothstep(1.5, 12.0, age);
  // The noise scales with the ball, so every cell runs outward with it.
  vec3 u = qf / gRf;
  // Once risen, the fire burns in the cap's own billows, so fire and smoke roll together.
  float fn = gCapN.x;
  if (gRise < 1.0) fn = mix(0.6 * texture(uVol, u * 0.9 + vec3(0.3, 0.0, age * 0.03)).r + 0.4 * texture(uVol, u * 2.3 + vec3(0.0, 0.3, age * 0.05)).g, fn, gRise);
  float ball = smoothstep(1.0, 0.8, rs + (0.6 - fn) * 0.45);
  // The shock heats the outer shell at first; later the core stays hot and the skin cools.
  float front = smoothstep(0.55, 0.95, rs) * exp(-age / 0.7);
  float core = mix(1.0, mix(1.25, 0.6, smoothstep(0.35, 1.0, rs)), smoothstep(0.4, 1.6, age));
  // As it cools, holes open and the fire breaks into pockets.
  float hold = smoothstep(0.3, 0.55, fn + 0.45 * (1.0 - cool) - 0.15 * cool);
  float fire = ball * hold * (1.0 - smoothstep(9.0, 20.0, age));
  // Hot knots and cool cells: the ball is never one flat colour.
  float kn = texture(uVol, u * 0.42 + vec3(0.5, 0.3, age * 0.02)).b;
  float knot = smoothstep(0.36, 0.7, 0.65 * kn + 0.35 * fn);
  float kk = smoothstep(0.6, 1.8, age) * (1.0 - 0.6 * smoothstep(4.0, 7.0, age));
  float T = fireEnv(age) * (0.6 + 0.8 * front) * core * mix(0.25 + 1.3 * fn * fn, 0.1 + 2.1 * knot * knot, kk);
  float dip = 1.0 - 0.45 * smoothstep(0.8, 2.2, age) * (1.0 - smoothstep(3.5, 6.0, age));
  // White heat shows only in the first second; then the oil burns orange-red.
  vec3 heat = mix(bbody(T), oilbody(T), smoothstep(0.05, 0.5, age));
  float glow = min(1.0, T * 2.5);
  em = heat * fire * glow * 5.0 * dip / gRf;
  // The fire body fades as the fire cools, so no pale ball stays.
  fb = fire * glow * uBBody / gRf;
  // The fire shows through the billows while they climb.
  fd = fire * (1.0 - smoothstep(5.0, 14.0, age)) * max(knot, smoothstep(0.35, 0.6, fn));
  // Dark soot veins fill the cool cells between the knots.
  float vein = ball * (1.0 - knot) * smoothstep(0.25, 1.4, age) * (1.0 - smoothstep(3.0, 5.5, age));
  vd = vein * (0.6 + 0.9 * smoothstep(0.5, 1.0, rs)) * 3.2 / gRf;
}
// Oil burns on the water in patches: flame tongues that climb and flicker.
vec3 poolAt(vec3 p) {
  vec3 q = p - uBAt;
  if (q.y < 0.0 || q.y > 60.0 || gPool <= 0.0) return vec3(0.0);
  // The slick drifts slowly down the wind.
  vec2 h = q.xz - uBWind * min(uBT, 200.0) * 0.25;
  float rr = length(h) / 330.0;
  if (rr > 1.0) return vec3(0.0);
  float slick = texture(uVol, vec3(h / 420.0, uBT * 0.004)).b;
  float lick = texture(uVol, vec3(h / 60.0, q.y / 50.0 - uBT * 0.35)).g;
  float top = 14.0 + 38.0 * lick;
  float f = smoothstep(0.42, 0.62, slick) * smoothstep(1.0, 0.6, rr) * smoothstep(top, top * 0.3, q.y);
  return oilbody(0.3 + 0.6 * lick) * f * gPool * 0.0008;
}
void main() {
  float t = uBT;
  gAge = t / 2.5;
  gPool = smoothstep(4.0, 12.0, t) * (1.0 - smoothstep(170.0, 250.0, t));
  // The blast's own soot thins out; the water fire and its plume go on.
  gMain = 1.0 - smoothstep(80.0, 170.0, t);
  gC = 60.0 + 640.0 * (1.0 - exp(-t / 14.0));
  gR = 300.0 * (1.0 - exp(-t / 3.5)) * (1.0 + 0.25 * (1.0 - exp(-t / 20.0))) + 1.0;
  float pull = smoothstep(2.0, 5.5, gAge) - 0.35 * smoothstep(7.0, 12.0, gAge);
  gRf = 50.0 * (1.0 + 7.0 * (1.0 - exp(-gAge / 1.1))) * (1.0 - 0.45 * pull);
  // The fire rides up inside the cap and leans with it; the stem stays dark.
  gRise = smoothstep(1.2, 6.0, gAge);
  float fy = mix(40.0 + 16.0 * gAge, gC, gRise);
  // The rising fire fills the cap, so the billows carry it.
  gRf = mix(gRf, 0.85 * gR, gRise);
  gF = uBAt + vec3(0.0, fy, 0.0);
  gF.xz += uBWind * min(t, 90.0) * 0.5 * clamp(fy / 700.0, 0.0, 1.3);
  vec3 ro = cameraPosition, rd = normalize(vP - ro);
  // One sphere bounds the cap, the column and the fire; a ray that misses it does no work.
  // The sphere also takes in the cloud's lean and the burning water as it drifts.
  float wl0 = length(uBWind), drift = min(t, 200.0) * 0.25 * wl0;
  vec2 wd0 = uBWind / max(wl0, 0.01);
  vec3 bc = uBAt + vec3(wd0.x, 0.0, wd0.y) * drift * 0.5 + vec3(0.0, gC * 0.5, 0.0);
  float br = max(max(gC * 0.5 + gR * 1.45 + 60.0 + min(t, 90.0) * 0.5 * wl0, length(gF - bc) + gRf * 1.3), drift * 0.5 + 520.0);
  float tb = dot(bc - ro, rd), h2 = br * br - dot(bc - ro, bc - ro) + tb * tb;
  // The fire lights its own soot from the fire's middle.
  vec3 c0 = gF;
  float miss = length(cross(rd, c0 - ro)) / (gRf * 2.0 + 80.0);
  // The flash is short and warm: a bright core with a soft fall, not a disc.
  float flash = exp(-t * 6.0) * (exp(-miss * miss * 3.0) + 0.2 * exp(-miss * 1.5));
  vec3 col = vec3(1.0, 0.8, 0.55) * 18.0 * flash;
  float T = 1.0;
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  // The oil fire at the wreck takes over from the fireball and burns for minutes.
  float wEnv = smoothstep(6.0, 20.0, t) * (1.0 - smoothstep(200.0, 260.0, t)) * uBWreck;
  float wH = 170.0 * (0.6 + 0.4 * smoothstep(6.0, 30.0, t)) * (1.0 - 0.4 * smoothstep(150.0, 250.0, t));
  gWH = wH; gWEnv = wEnv;
  float wz;
  vec4 wf = oilFire(ro, rd, uBAt, wH, 45.0, t, uBWind, wEnv * 0.6, jit, uVol, wz);
  vec3 wc = uBAt + vec3(0.0, wH * 0.4, 0.0);
  // The wreck fire's black plume drags down the wind for minutes, then drifts off.
  float pz, fogFar = length(uBAt - ro) / max(uBFog, 0.001);
  vec4 pf = smokePlume(ro, rd, uBAt, uBWind, t, wH * 0.75, 870.0, vec2(8.0, 250.0), 6000.0,
                       uBKey, uBHaze, vec3(1.0, 0.3, 0.05) * 0.25 * wEnv, 0.05, fogFar, jit, uVol, pz);
  float gone = 1.0 - smoothstep(330.0, 420.0, t);
  pf = vec4(pf.rgb * gone, mix(1.0, pf.a, gone));
  if (h2 > 0.0) {
    float hw = sqrt(h2);
    const int STEPS = 44;
    float dt = 2.0 * hw / float(STEPS);
    float tt = tb - hw + dt * jit;
    // The soot skin starts thin and thickens as the fire dies; it turns to pale ash as it cools.
    float skin = mix(0.4, 1.0, smoothstep(0.5, 7.0, gAge));
    vec3 alb = mix(vec3(0.1, 0.09, 0.085), vec3(0.36, 0.34, 0.32), smoothstep(4.0, 24.0, gAge));
    // The fire's light on its own soot follows the fire, with no early boost.
    float inner = fireEnv(gAge);
    for (int i = 0; i < STEPS; i++) {
      if (T < 0.02) break;
      // The wreck fire joins the march at its own depth.
      if (wz >= 0.0 && tt >= wz) { col += T * wf.rgb; T *= wf.a; wz = -1.0; }
      if (pz >= 0.0 && tt >= pz) { col += T * pf.rgb; T *= pf.a; pz = -1.0; }
      vec3 p = ro + rd * tt;
      // The soot goes first: it leaves the billow noise for the fire.
      float d = soot(p);
      vec3 em; float fd, vd, fb;
      fireAt(p, em, fd, vd, fb);
      em = em * uBFireK + poolAt(p);
      d *= skin * (1.0 - 0.85 * fd);
      float ss = d * 0.014 + vd;
      float sig = (ss + fb) * mix(1.0, 1.0 - min(1.0, uBCover * 1.25), smoothstep(830.0, 980.0, p.y - uBAt.y));
      if (sig > 0.00002 || em.r > 0.0) {
        float a = 1.0 - exp(-sig * dt);
        // One step toward the key light models the billows; the fire lights the soot from inside.
        float sh = d > 0.03 ? soot(p + uBKeyDir * gR * 0.3) : 0.0;
        vec3 b = p - c0;
        // The wreck fire lights the smoke close above it.
        vec3 lit = alb * (uBKey * exp(-sh * 2.6) + uBHaze * 0.5 + vec3(1.0, 0.3, 0.05) * 4.0 * inner * gRf * gRf / (dot(b, b) + gRf * gRf)
          + vec3(1.0, 0.3, 0.05) * 1.2 * wEnv * 6400.0 / (dot(p - wc, p - wc) + 6400.0));
        lit = mix(lit, uBHaze, uBFog * 0.6);
        // Only the soot takes light; the fire body shows by its own glow.
        col += T * (a * lit * ss / max(ss + fb, 1e-6) + em * dt * 1.6);
        T *= 1.0 - a;
      }
      tt += dt;
    }
  }
  // What the march did not reach joins last, the nearer first.
  if (pz >= 0.0 && (wz < 0.0 || pz < wz)) { col += T * pf.rgb; T *= pf.a; pz = -1.0; }
  if (wz >= 0.0) { col += T * wf.rgb; T *= wf.a; }
  if (pz >= 0.0) { col += T * pf.rgb; T *= pf.a; }
  // Premultiplied: fire light adds to what lies behind; only soot covers it.
  float alpha = 1.0 - T;
  if (alpha < 0.003 && max(col.r, max(col.g, col.b)) < 0.003) discard;
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const blastMesh = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: blastU, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide,
}));
blastMesh.frustumCulled = false;
blastMesh.renderOrder = 5;
blastMesh.visible = false;
