// Gas giant dive: the sky over the decks. Space, the sun, the rings and the limb haze.
// The rings show their unlit face: the dense B ring goes dark, the thin rings glow by passed light.
// GLSL only; the composite pastes it after COMMON.

import { SUN, TALL } from './brief.js';

export const SKY = /* glsl */`
const vec3 SUN_C = vec3(1.0, 0.97, 0.92);
const vec3 STAR_C = vec3(1.0, 0.68, 0.32);
const float STAR_R = ${SUN}, STAR_TALL = ${TALL};
const vec3 HAZE_C = vec3(0.38, 0.66, 0.68);
const vec3 RING_C = vec3(1.0, 0.94, 0.86);
float skHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// Faint stars, one per cell on a sphere grid.
float stars(vec3 rd) {
  vec3 q = rd * 260.0, i = floor(q), f = fract(q) - 0.5;
  float h = skHash(i);
  float on = step(0.985, h);
  return on * exp(-dot(f, f) * 30.0) * (0.3 + 2.0 * fract(h * 97.0));
}
// The planet's star, as in brief-tsl.ts: an oblate disc, its corona and an upright dust ring.
vec3 starAt(vec3 rd, float mu) {
  if (mu < 0.998) return vec3(0.0);
  vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), SUN));
  vec2 p = vec2(dot(rd, across), dot(rd, cross(SUN, across))) / STAR_R;
  float r = length(p * vec2(1.0, 1.0 / STAR_TALL));
  vec3 light = STAR_C * 26.0 * smoothstep(1.12, 0.9, r);
  light += vec3(1.0, 0.46, 0.16) * 1.6 * pow(max(r, 1.0), -2.6) * smoothstep(8.0, 4.0, r);
  vec2 g = mat2(0.219, -0.9757, 0.9757, 0.219) * p;
  float rho = length(vec2(g.x, g.y / 0.62));
  float belt = smoothstep(2.0, 2.3, rho) * exp(-max(rho - 2.23, 0.0) / 0.69);
  return light + vec3(1.0, 0.42, 0.14) * 2.2 * belt * (g.y > 0.0 && r < 1.0 ? 0.0 : 1.0);
}
// The sky along rd from ro; camH is the eye's height in km.
// sunVis is how much of the sun's disc the rings let through.
// Alpha is the share of orbital weather left on this ray.
vec4 skyAt(vec3 ro, vec3 rd, float camH) {
  vec3 c = vec3(stars(rd)) * 0.004;
  float mu = dot(rd, SUN);
  // The star and its glare.
  float sunVis = ringShadow(ro);
  c += (starAt(rd, mu) + mix(SUN_C, STAR_C, 0.6) * (pow(max(mu, 0.0), 900.0) * 0.4 + pow(max(mu, 0.0), 60.0) * 0.05)) * sunVis;
  // The rings, unless the planet stands in front of them.
  vec2 pl = sphereHit(ro, rd, R);
  bool surface = uGlobe > 0.0 && pl.x > 0.0 && pl.x < pl.y;
  float globe = uGlobe;
  if (surface) {
    vec4 deck = globeAt(ro + rd * pl.x, rd, pl.x, camH);
    c = deck.rgb;
    globe = deck.a;
  }
  float den = dot(rd, AXIS);
  float s = -dot(ro - PC, AXIS) / (abs(den) > 1e-6 ? den : 1e-6);
  if (s > 0.0 && (pl.x > pl.y || pl.x < 0.0 || s < pl.x)) {
    vec3 hp = ro + rd * s;
    float r = length(hp - PC) / R;
    float tau = ringTau(r);
    if (tau > 0.0) {
      float muV = max(abs(den), 0.02), muS = max(dot(SUN, AXIS), 0.02);
      // Light through a ring: thin parts pass it, dense parts drown it.
      float pass = tau / muS * exp(-tau / muS);
      // Fine dust throws light forward, round the sun.
      float fwd = 0.54 + 2.2 * pow(max(mu, 0.0), 3.0);
      // The planet's shadow on the rings.
      vec3 toPlanet = PC-hp;
      float closest = length(toPlanet-SUN*max(0.0,dot(toPlanet,SUN)));
      float lit = smoothstep(R-620.0,R+740.0,closest);
      float cover = 1.0 - exp(-tau / muV);
      // Light from the deck reaches the underside of the ice.
      vec3 reflected = vec3(0.38, 0.68, 0.86) * cover * (0.34 / (r * r));
      vec3 ice = mix(vec3(0.52, 0.67, 0.84), RING_C, smoothstep(0.02, 0.19, tau));
      // Expose for the crest until the camera clears the night side.
      float dusk = uGlobe*smoothstep(-0.16,0.44,dot(normalize(PC-ro),SUN));
      float distant = smoothstep(1.3*R,5.0*R,camH);
      float iceLight = mix(0.055,0.21,distant);
      reflected *= mix(1.0,0.13+0.62*distant,dusk);
      c = c * (1.0 - cover) + reflected + ice * pass * fwd * lit * 1.88*mix(1.0,iceLight,dusk);
    }
  }
  // The limb has a long column along a tangent, a short one looking up.
  vec3 oc = ro - PC;
  float b = dot(oc, rd);
  float hMin = (b < 0.0 ? length(oc - rd * b) : length(oc)) - R;
  float elevation = b / length(oc);
  float tangent = 1.0 - smoothstep(-0.045, 0.16, elevation);
  float limb = exp(-max(hMin - 14.0, 0.0) / 40.0) * tangent * smoothstep(-6.0, 26.0, camH);
  if (uGlobe>0.0 && b<0.0 && abs(hMin)<13000.0) {
    // One column spans both sides of the silhouette.
    float day = smoothstep(-0.14,0.18,dot(normalize(oc-rd*b),SUN));
    vec3 plane = normalize(cross(oc,rd));
    float arc = pow(max(0.0,mu),9.0)*exp(-64.0*pow(abs(dot(plane,SUN)),2.0));
    float width = max(160.0,1.1*uPixA*length(oc));
    float d = abs(hMin)/width;
    float haze = 0.94*exp(-d*d)+0.33*exp(-0.35*d)+0.07*exp(-abs(hMin)/2100.0);
    // Gold recedes before the cloud relief comes into focus.
    float warmth = smoothstep(log(920.0),log(17000.0),log(max(camH,1.0)));
    vec3 tint = mix(HAZE_C,vec3(1.0,0.68,0.42),warmth);
    c = mix(c,tint*day*0.43,0.83*uGlobe*exp(-d*d));
    c += day*tint*haze*warmth*(0.52+6.5*arc);
  }
  float lit = 0.7 + 0.45 * pow(max(mu, 0.0), 3.0);
  // Rays that hit a deck already include its haze.
  if (!surface) c = mix(c, HAZE_C * 0.63 * lit, (1.0 - exp(-2.15 * limb)) * (1.0 - uGlobe));
  // Inside the air, the sky fills with haze light and the rings fade.
  float inAir = 1.0 - smoothstep(10.0, 80.0, camH);
  float up = max(dot(rd, normalize(oc)), 0.0);
  float col = exp(-max(camH - 15.0, -200.0) / 30.0) * 0.06 / (0.1 + up);
  c = c * exp(-col * 2.0) + HAZE_C * 0.45 * (1.0 - exp(-col)) * inAir;
  return vec4(c,globe);
}
`;
