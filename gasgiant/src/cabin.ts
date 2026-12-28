// The observation bay, in capsule metres. The window faces negative Z.
// Two layers on the window: what streams past against it, and what sticks on it.
// Under stress the pane bows and cracks; at the crush it shatters.
// Output: one RGBA16F target, linear light before the grade.
import { PANE } from './port.js';
import { ALARM_SECONDS } from './world.js';
import { BLADE_GLSL, BLADE_UNIFORMS, SHAFT_CUT_GLSL } from './meter.js';
import { RUSH_FOG } from '../../shared/fogvolume.js';
import { PRECIPFIELD } from '../../shared/precipfield.js';
import { SMOKE } from '../../shared/smoke.js';

// Integrate the port's solid angle once for each half.
export const PORT_W = 12, PORT_H = 8;
export const LIGHT_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uPortView;
uniform float uAft;
void main() {
  vec3 sum = vec3(0.0);
  float weight = 0.0;
  for (int y=0; y<${PORT_H}; ++y) {
    for (int x=0; x<${PORT_W / 2}; ++x) {
      vec2 uv = (vec2(x,y)+0.5)/vec2(${PORT_W},${PORT_H});
      uv.x += 0.5*step(0.5,vUv.x);
      vec2 pane = (uv*2.0-1.0)*vec2(0.410,0.213);
      if (uAft<0.5 && (abs(pane.x)+pane.y>0.541 || -pane.y+0.468*(abs(pane.x)-0.066)>0.213)) continue;
      vec2 ray = uAft>0.5 ? (uv*2.0-1.0)*vec2(0.84,0.24) : pane/0.4;
      float cosine2 = 1.0/(1.0+dot(ray,ray));
      float w = cosine2*cosine2;
      vec3 radiance = texture(uPortView,uv).rgb;
      // Keep a single sun sample from bleaching the cabin.
      sum += w*radiance/(1.0+dot(radiance,vec3(0.025,0.05,0.01)));
      weight += w;
    }
  }
  o = vec4(sum/weight,1.0);
}`;

export const CABIN_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene, uBloom, uBok, uPane;
uniform sampler2D uBounceMap, uSlitMask, uPortLight, uAftLight;
uniform vec4 uSlit;
uniform float uSlitLight;
uniform sampler3D uVol;
uniform vec3 uFlashP;
uniform vec4 uGauge;
// Glass temperature, liner temperature and pressure deflection.
uniform vec3 uLoad;
// Elastic bow, rail fold, cheek fold and the last slip, 0 to 1.
uniform vec4 uBend;
uniform float uMeter;
uniform vec4 uShort;
uniform vec4 uSmoke;
uniform vec2 uCabin;
uniform float uPortGain, uFog;
uniform float uSoot;
uniform vec4 uWalk;
// Ice in the white deck, stress 0 to 1, the crush 0 to 1, the near fog's density.
uniform float uIce, uStress, uDamage, uCrush, uFold, uNear, uFlowTime;
uniform vec3 uEye;
uniform mat3 uLook;
uniform vec2 uTan, uShake;
// uFrame: 0 takes the window away, so the outside fills the screen.
uniform float uFrame;
${BLADE_UNIFORMS}
uniform float uBloomK, uTime, uWipe, uFrost, uWet, uHeat, uFlash, uAsp, uEntry;
const float PI = 3.14159265;
// The window, metres: the rim opening narrows to the outer pane.
${PANE}
const vec2 OUTB = vec2(0.461, 0.254);
const float BZW = 0.026;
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
${PRECIPFIELD}
${SMOKE}
vec2 h22(vec2 p) { return vec2(h12(p), h12(p + 19.7)); }
// Hot fragments follow the same vertical slipstream as the sheets.
vec3 ablation(vec2 p, float layer) {
  vec2 flow = vec2(p.x,p.y-uTime*(3.6+1.7*layer));
  vec2 tile = vec2(0.031,0.175)*(1.0+0.38*layer);
  vec2 id = floor(flow/tile);
  vec2 seed = id + layer*83.2;
  float r = h12(seed);
  if (r < 0.67) return vec3(0.0);
  vec2 q = (fract(flow/tile)-0.5)*tile;
  q.x -= (h12(seed+7.1)-0.5)*tile.x*0.64;
  float len = 0.006 + 0.068*pow(h12(seed+2.5),2.0);
  q.y += 0.5*len + (h12(seed+4.2)-0.5)*(tile.y-len-0.012);
  // Streak dimensions use the pane's reference pixel pitch.
  vec2 at = q.yx*1300.0;
  float width = 0.95 + 0.54*h12(seed+9.2);
  float core = pfCover(at,len*1300.0,width);
  float glow = pfCover(at,len*1300.0,width*3.8);
  float tip = clamp(q.y/len,0.0,1.0);
  float hot = (0.09+tip*tip)*smoothstep(0.67,0.96,r);
  return hot*(core*vec3(15.0,8.6,3.4)+glow*vec3(1.6,0.57,0.1));
}
// Each sheet keeps its bearing as the tip advances and retreats.
vec4 entrySheet(vec2 p, float layer) {
  float side = sign(p.x);
  float breadth = mix(0.58,1.0,smoothstep(0.48,1.2,uAsp));
  float x = abs(p.x)/breadth - (0.225+0.151*layer+0.016*side);
  float span = 0.055+0.028*layer;
  float lane = x/span;
  float seed = 4.1*layer+1.7*side;
  float phase = uTime*(4.6+1.17*layer+0.34*side)+seed;
  phase += 0.32*vn(vec2(uTime*3.0,seed));
  float strength = h12(vec2(floor(phase),seed));
  float t = fract(phase);
  float pulse = smoothstep(0.0,0.26,t)*(1.0-smoothstep(0.29,1.0,t));
  float surge = pulse*(0.48+0.52*strength);
  // Fine parallel strands share a surge but end at different heights.
  float fibre = vf(vec2(x*116.0,seed));
  float y = p.y-uTime*(3.4+0.9*layer);
  float flow = vn(vec2(x*61.0+seed,y*3.0));
  float reach = uEntry*(0.225+0.49*surge+0.22*(fibre-0.5)+0.08*(flow-0.5));
  float h = p.y+0.29+0.08*layer;
  float front = reach-h;
  float distanceToLip = front-abs(lane)*max(0.16,reach)*0.76;
  float sheet = smoothstep(-0.045,0.12,distanceToLip)*exp(-1.28*abs(lane));
  float halo = exp(-1.25*abs(lane))*smoothstep(-0.15,0.2,front);
  float stripe = smoothstep(0.22,0.83,fibre*0.72+flow*0.28);
  float core = sheet*(0.09+1.42*stripe)*(0.47+0.68*surge);
  float mass = uEntry*(0.26*halo+core);
  vec3 col = mix(vec3(1.0,0.52,0.09),vec3(1.0,0.93,0.65),smoothstep(0.22,1.28,mass));
  return vec4(col*mass*(1.6+2.9*uEntry),exp(-mass*0.92));
}
// March the first 1.2 m of hot gas outside the pane.
vec4 entrySheath(vec3 ray, out vec2 bend) {
  vec3 fl = vec3(0.0);
  float tr = 1.0;
  bend = vec2(0.0);
  float jitter = 0.5 + 0.22*(h12(gl_FragCoord.xy)-0.5);
  for (int k = 0; k < 10; k++) {
    float z = -DEPTH - 0.12*(float(k)+jitter);
    vec3 p = uEye + ray*((z-uEye.z)/ray.z);
    float x = p.x;
    float side = smoothstep(0.14,0.54,abs(x));
    vec3 q = vec3(x*3.0,p.y*1.1-uTime*2.6,z*2.5);
    float roll = vn3(q*vec3(1.8,1.7,1.2));
    float fold = vn3(q*vec3(4.3,2.5,2.1)+7.1);
    float fine = vn3(q*vec3(10.0,4.0,3.8)+3.3);
    float n = roll*0.48 + fold*0.34 + fine*0.18;
    float heat = clamp((n-0.38)*2.4 + clamp(0.2-1.25*p.y,-0.75,0.62) + 0.17*side,0.0,1.0)*uEntry;
    float den = smoothstep(0.12,0.66,heat);
    // The nearest folds stay distinct through the diffuse glow.
    float near = 1.0-smoothstep(0.0,0.54,-z-DEPTH);
    float glow = 1.16 + (0.28+side)*near*smoothstep(0.4,0.77,n)*2.4;
    fl += tr * fireRamp(heat) * pow(heat,1.1) * glow * den * 0.12;
    bend.y += tr * den * (roll-0.5) * 0.001;
    tr *= exp(-den*(0.08+near*0.14));
  }
  // The fast boundary layer lies between the hot gas and glass.
  for (int i = 1; i >= 0; i--) {
    float layer = float(i);
    float z = -DEPTH-0.055-0.13*layer;
    vec2 p = uEye.xy + ray.xy*((z-uEye.z)/ray.z);
    vec4 sheet = entrySheet(p,layer);
    fl = fl*sheet.a + sheet.rgb + ablation(p,layer)*uEntry*uEntry;
    tr *= sheet.a;
  }
  return vec4(fl,tr);
}
const vec3 FLASH_C = vec3(0.64, 0.72, 1.0);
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
// The laminate arrests each run before the next load.
// Shared endpoints pin later forks to the original split.
const vec2 sillTip = vec2(0.084,-0.104);
const vec2 railTip = vec2(-0.164,0.090);
const vec2 cheekTip = vec2(0.238,0.050);
const vec2 lowerFork = vec2(-0.027,-0.079);
const vec2 upperFork = vec2(-0.057,0.043);
const vec2 latch = vec2(0.106,0.014);
// The outer ply, metres. A crack is a wall through it, from the near face to the far face.
const float PLY = 0.010;
struct Crack { float cover; float edge; vec2 across; float depth; float along; float back; float rough; float rib; float id; };
Crack crack;
vec2 plyShift;
float halfPixel;
// A long sweep, a slow waver and a fine tooth.
float sweep(float u, float seed) {
  return 0.026*(vn(vec2(u*8.0,seed*7.3))-0.5)+0.0052*(vn(vec2(u*41.0,seed+3.7))-0.5)+0.0009*(vn(vec2(u*330.0,seed))-0.5);
}
// arrest holds the two places where the front stopped, metres from the start.
void fracture(vec2 p, vec2 from, vec2 axis, float len, float tip, vec2 arrest, float root, float joined, float id) {
  if (tip<=0.0) return;
  vec2 across = vec2(-axis.y,axis.x);
  vec2 q = p-from;
  float u = dot(q,axis), v = dot(q,across);
  float du = dot(plyShift,axis), dv = dot(plyShift,across);
  if (max(u,u+du)<0.0 || min(u,u+du)>tip || min(abs(v),abs(v+dv))>0.018+abs(dv)) return;
  // It leans away from the seat's line of sight, so a sliver always shows.
  float lean = dot(from+axis*0.5*min(len,0.1)-vec2(-0.137,0.008),across)>0.0 ? 0.24 : -0.24;
  float pin = smoothstep(0.0,0.030,min(u,len-u));
  // The wall leans and twists on its way through the glass.
  float near = v-sweep(u,id)*pin;
  // A side branch cuts part of the ply. Every run thins out towards its tip.
  // Where another run takes over, the wall stays whole.
  float through = root*max(joined,smoothstep(-0.004,0.060,tip-u));
  float far = near+through*(dv+PLY*(lean+0.26*(vn(vec2(u*13.0,id*5.1+20.0))-0.5)+0.12*(vn(vec2(u*75.0,id))-0.5)));
  float w = clamp(-near/(abs(far-near)<1e-6 ? 1e-6 : far-near),0.0,1.0);
  float at = u+du*w;
  // The front leads in mid-ply and trails at both faces.
  float back = tip+0.002*joined-0.007*(1.0-joined)*(2.0*w-1.0)*(2.0*w-1.0)-at;
  float live = smoothstep(-halfPixel,halfPixel,back)*step(0.0,at);
  if (live<=0.0) return;
  float cover = clamp(min(max(near,far),halfPixel)-max(min(near,far),-halfPixel),0.0,2.0*halfPixel)/(2.0*halfPixel)*live;
  float edge = max(1.0-smoothstep(0.3*halfPixel,1.5*halfPixel,abs(near)),0.65*(1.0-smoothstep(0.3*halfPixel,1.5*halfPixel,abs(far))))*live;
  if (cover+edge<=crack.cover+crack.edge) return;
  // Each stop leaves a rib, and a frosted patch just before it.
  vec2 stop = at-arrest+0.004*(2.0*w-1.0)*(2.0*w-1.0);
  vec2 rib = exp(-abs(stop)*1500.0);
  vec2 frost = exp(-abs(stop+0.006)*170.0)*step(stop,vec2(0.0));
  float rough = 0.10+0.62*max(frost.x,frost.y)+0.30*(1.0-joined)*exp(-back*160.0);
  crack = Crack(cover,edge,across,w,at,back+0.04*joined,min(1.0,rough),max(rib.x,rib.y),id);
}
void run(vec2 p, vec2 from, vec2 to, float stage, float walk, float root, float next, float id) {
  if (stage<=0.0) return;
  vec2 axis = to-from;
  float len = length(axis);
  axis /= len;
  // A short arrest separates the initial snap from the run.
  float creep = 0.48*smoothstep(0.0,0.33,walk)+0.19*smoothstep(0.39,0.54,walk)+0.33*smoothstep(0.69,1.0,walk);
  float reach = 0.65+0.35*creep;
  float tip = len*(0.39*smoothstep(0.0,0.19,stage)+0.61*smoothstep(0.31,0.92,stage))*reach;
  vec2 arrest = len*vec2(0.39*reach,0.65);
  float joined = smoothstep(0.0,0.2,next)*step(len-0.001,tip);
  fracture(p,from,axis,len,tip,arrest,root,joined,id);
  // One side branch leaves a stop at a shallow angle and dies in the glass.
  float stop = h12(vec2(id,5.5))<0.5 ? arrest.x : arrest.y;
  float grown = smoothstep(stop+0.004,stop+0.055,tip);
  if (grown>0.0) {
    vec2 seed = vec2(id*3.1,17.0);
    float turn = (h12(seed)<0.5 ? -1.0 : 1.0)*(0.24+0.26*h12(seed+4.0));
    float cs = cos(turn), sn = sin(turn), size = 0.030+0.050*h12(seed+9.0);
    vec2 fork = vec2(axis.x*cs-axis.y*sn,axis.x*sn+axis.y*cs);
    vec2 base = from+axis*stop+vec2(-axis.y,axis.x)*sweep(stop,id)*smoothstep(0.0,0.030,min(stop,len-stop));
    fracture(p,base,fork,1.0,size*grown,vec2(-1.0),0.42,0.0,id+0.37);
  }
}
void cracks(vec2 p, float s) {
  crack = Crack(0.0,0.0,vec2(0.0),0.0,0.0,1.0,0.0,0.0,0.0);
  if (s<=0.0) return;
  run(p,vec2(0.126,-0.185),sillTip,s,uWalk.x,1.0,s-1.0,0.0);
  run(p,sillTip,lowerFork,s-1.0,1.0,1.0,s-8.0,1.0);
  run(p,vec2(-0.262,0.213),railTip,s-2.0,uWalk.y,1.0,s-5.0,2.0);
  run(p,sillTip,vec2(0.079,-0.036),s-3.0,1.0,0.7,0.0,3.0);
  run(p,vec2(0.410,0.073),cheekTip,s-4.0,uWalk.z,1.0,s-7.0,4.0);
  run(p,railTip,upperFork,s-5.0,1.0,1.0,s-10.0,5.0);
  run(p,railTip,vec2(-0.189,0.026),s-6.0,uWalk.w,0.7,0.0,6.0);
  run(p,cheekTip,latch,s-7.0,1.0,1.0,s-11.0,7.0);
  run(p,lowerFork,vec2(-0.196,-0.049),s-8.0,1.0,1.0,0.0,8.0);
  run(p,cheekTip,vec2(0.138,0.147),s-9.0,1.0,0.7,0.0,9.0);
  run(p,upperFork,latch,s-10.0,1.0,1.0,1.0,10.0);
  run(p,latch,sillTip,s-11.0,1.0,1.0,1.0,11.0);
}
// A shell chips out of the seat where a run starts. Returns its slope and cover.
vec3 shell(vec2 p, vec2 seat, float grown, float seed) {
  vec2 q = p-seat;
  float r = length(q);
  if (grown<=0.0 || r>0.026) return vec3(0.0);
  float a = atan(q.y,q.x);
  float size = 0.013*(0.75+0.6*vn(vec2(a*1.7+9.0,seed)));
  float t = r/size;
  // Ripples ring the point of failure.
  float bowl = 0.60*t+0.10*sin(r*1050.0+5.0*vn(q*110.0+seed))*t;
  return vec3(q/max(r,1e-5)*bowl,(1.0-smoothstep(0.92,1.0,t))*grown);
}
// Straight cuts radiate from the loaded cheek. Chords split each wedge.
float cut(float i) { return (i+0.7*(h12(vec2(i,4.3))-0.5))/5.1; }
vec3 splinters(vec2 p, float front) {
  vec2 r = p-vec2(0.41,0.07);
  float len = length(r);
  float a = atan(r.y,-r.x);
  float i = floor(a*5.1);
  if (a<cut(i)) i -= 1.0;
  else if (a>cut(i+1.0)) i += 1.0;
  float lo = cut(i), hi = cut(i+1.0);
  float u = max(0.004,len*cos(a-0.5*(lo+hi)));
  float row = 1.6*log(u/0.02)+h12(vec2(i,11.0));
  float ring = floor(row);
  float chord = u*min(row-ring,1.0-row+ring)/1.6;
  float d = min(chord,len*min(sin(a-lo),sin(hi-a)));
  return vec3(h22(vec2(i,ring)+8.7)-0.5,1.0-smoothstep(0.0,0.0015,d))*front;
}
// Low delta: straight cheeks, clipped upper corners and a shallow keel.
float joinFaces(float a, float b) {
  float h = max(0.012-abs(a-b),0.0);
  return max(a,b) + h*h/0.048;
}
// Two stiff spans meet at a fold. bend is the fold's radius in metres.
float hinge(float x, float left, float right, float bend) {
  return max(0.0,1.0-(sqrt(x*x+bend*bend)-bend)/(x<0.0 ? left : right));
}
// The rail folds first, then the right cheek. The rim holds more than the seat.
vec2 loadedPort(vec2 p, float z) {
  float deep = clamp(-z/DEPTH,0.0,1.0);
  if (uFold>0.0) {
    float shut = uFold*mix(0.68,1.0,deep);
    p.y += shut*(0.02+0.05*hinge(p.x-0.092,0.6,0.4,0.0055));
    p.x += 0.04*shut;
    p /= max(vec2(0.015),1.0-vec2(0.5*shut*shut,1.04*shut));
  }
  float soft = 0.12*uLoad.y;
  if (uBend.x+soft<=0.0) return p;
  float give = mix(0.28,1.0,deep)*(1.0+0.5*step(0.00001,uCrush));
  // Thick metal bows as one arc. A fold takes up part of the bow.
  vec2 arc = max(vec2(0.0),1.0-(p-vec2(0.04,0.03))*(p-vec2(0.04,0.03))/vec2(0.21,0.034));
  vec2 bow = (uBend.x+soft)*(1.0-0.45*uBend.zy);
  // The fold is tight at the seat and fans out towards the rim.
  float fan = mix(0.060,0.013,deep);
  float rail = bow.y*(0.004+0.019*arc.x)+0.057*uBend.y*hinge(p.x-0.092,0.43,0.26,fan)
    +0.017*uBend.w*hinge(p.x+0.17,0.17,0.262,fan);
  float cheek = bow.x*(0.003+0.011*arc.y)+0.035*uBend.z*(1.0-uFold)*hinge(p.y-0.055,0.2,0.13,0.6*fan);
  vec2 q = p/INB;
  p.y += give*(rail*clamp(q.y,0.0,1.0)-(0.006*bow.y+0.006*uBend.y)*clamp(-q.y,0.0,1.0));
  p.x += give*(cheek*clamp(q.x,0.0,1.0)-(0.005*bow.x+0.005*uBend.z)*clamp(-q.x,0.0,1.0));
  return p;
}
// The outward normal of the unloaded face at p.
vec2 faceOf(vec2 p, float z) {
  vec2 b = mix(OUTB,INB,clamp(-z/DEPTH,0.0,1.0));
  float sx = p.x<0.0 ? -1.0 : 1.0;
  float side = abs(p.x)-b.x, crown = p.y-b.y, keel = -p.y-b.y;
  vec3 best = vec3(sx,0.0,side);
  if (crown>best.z) best = vec3(0.0,1.0,crown);
  float corner = (side+crown+0.082)*0.7071;
  if (corner>best.z) best = vec3(0.7071*sx,0.7071,corner);
  if (keel>best.z) best = vec3(0.0,-1.0,keel);
  float slope = (keel+0.468*(side+0.344))*0.9058;
  if (slope>best.z) best = vec3(0.4239*sx,-0.9058,slope);
  return best.xy;
}
${SHAFT_CUT_GLSL}
// Distance along the face from the nearest fold, and how far it has yielded.
vec2 foldAt(vec2 p, vec2 face) {
  if (face.y>0.9) {
    vec2 main = vec2(p.x-0.092,uBend.y);
    return uBend.w>0.0 && abs(p.x+0.17)<abs(main.x) ? vec2(p.x+0.17,0.6*uBend.w) : main;
  }
  // The shafts weaken the left cheek, so it breaks across them.
  if (uBladeIs.x>1.5 && face.x<-0.9) return vec2(p.y-SHAFT_CUT,uBladeIs.z);
  return face.x>0.9 ? vec2(p.y-0.055,uBend.z) : vec2(1.0,0.0);
}
float sdSill(vec2 p, vec2 b) {
  float keel = -p.y-b.y;
  return joinFaces(keel,(keel+0.468*(abs(p.x)-b.x+0.344))*0.9058);
}
float sdRecess(vec2 p, float z) {
  p = loadedPort(p,z);
  vec2 b = mix(OUTB, INB, clamp(-z/DEPTH,0.0,1.0));
  float side = abs(p.x)-b.x;
  float crown = p.y-b.y;
  float cheek = joinFaces(side,(side+crown+0.082)*0.7071);
  return joinFaces(max(cheek,crown),sdSill(p,b));
}
// GGX with Smith visibility and Schlick's Fresnel.
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
float vis(float nl, float nv, float a) { float k = a * 0.5; return 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
vec3 fres(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
// Follow the upper contact as the pressure bends the right cheek.
vec3 terminal() {
  vec3 p = vec3(0.438,0.076,-0.056);
  p.x -= sdRecess(p.xy,p.z)+0.004;
  return p;
}
// Two local shorts precede the break. A paused dive cannot sustain them.
vec3 contactLight() {
  if (uMeter<3.0) return vec3(0);
  if (uShort.x<0.0) {
    float t = uShort.x;
    float arc = 0.32*(1.0-smoothstep(0.012,0.065,abs(t+0.51)))
      + 0.63*(1.0-smoothstep(0.018,0.083,abs(t+0.10)));
    return vec3(0.24,0.48,1.0)*arc*uShort.y;
  }
  float t = uShort.x;
  vec3 flash = vec3(1.25,1.47,1.68)*exp(-26.0*t)*uShort.y;
  vec3 copper = vec3(1.0,0.21,0.028)*(0.57*exp(-5.4*t)+0.065);
  return flash+copper*(1.0-smoothstep(0.22,1.68,t))*mix(0.08,1.0,uShort.y);
}
// A thin arc follows a broken trace from the pin to ground.
vec3 trackingArc(vec2 mm, vec3 light) {
  vec2 p = mm+vec2(0,39);
  float side = uShort.x< -0.30 ? -1.0 : 1.0;
  vec2 end = vec2(side*20.0,side<0.0 ? 11.0 : 31.0);
  float h = clamp(dot(p,end)/dot(end,end),0.0,1.0);
  vec2 q = vec2(h*6.0,side*4.0+floor(uShort.x*23.0));
  float kink = (vn(q)+0.43*vn(q*2.9)-0.715)*sin(PI*h);
  float gap = length(p-end*h-normalize(vec2(-end.y,end.x))*kink*12.0);
  float live = uShort.x<0.0 ? 1.0 : exp(-35.0*uShort.x);
  vec3 wire = light*live*(16.0*exp(-2.2*gap)+1.4*exp(-0.37*gap))*uShort.y;
  float seam = length(p*vec2(0.46,1.4));
  return wire+light*(27.0*exp(-0.85*seam)+1.3*exp(-0.14*length(p)));
}
// Both sightlines use the same positions and velocities in capsule metres.
vec3 filings(vec3 eye, vec3 ray, vec3 pin, float age, float blur) {
  vec3 result = vec3(0);
  vec3 origin = pin-eye;
  float range = dot(origin,ray);
  if (length(origin-ray*max(0.0,range))>0.028+2.7*age) return result;
  int first = age>0.98 ? 45 : age>0.844 ? 38 : 0;
  for (int i=first; i<48; i++) {
    vec2 seed = h22(vec2(float(i),31.4));
    vec2 scatter = h22(vec2(7.7,float(i)));
    float birth = i<38 ? 0.084*seed.y*seed.y : i<45 ? 0.14+0.08*seed.y : 0.49+0.23*float(i-45);
    float t = age-birth;
    float life = 0.24+0.52*scatter.y;
    if (t<0.0 || t>=life) continue;
    vec3 launch = vec3(-0.26-1.76*seed.x,scatter.x*2.35-0.91,0.035+0.83*seed.y);
    if (i>=38) launch *= 0.56;
    float drag = 1.0/(1.0+1.35*t);
    vec3 move = launch*(t*drag)-vec3(0,2.05*t*t,0);
    vec3 head = origin+move;
    float depth = dot(head,ray);
    vec3 delta = head-ray*depth;
    if (depth<0.02 || dot(delta,delta)>0.0025) continue;
    vec3 velocity = launch*drag*drag-vec3(0,4.1*t,0);
    vec3 tangent = velocity-ray*dot(ray,velocity);
    float speed = max(0.0001,length(tangent));
    vec3 along = tangent/speed;
    vec2 at = 1000.0*vec2(dot(delta,along),dot(delta,cross(ray,along)));
    float heat = 1.0-smoothstep(0.03,life,t);
    float len = speed*min(1000.0*t,6.0+10.0*heat);
    float width = 0.82+0.7*scatter.y+blur;
    float tail = 1.0-smoothstep(0.0,len+width,at.x);
    float streak = pfCover(at,len,width)+0.062*pfCover(at,len,3.6*width);
    if (streak<=0.0) continue;
    // A turning facet catches the terminal in a narrow white glint.
    float spin = 6.28*seed.x+t*(21.0+25.0*scatter.y);
    vec3 facet = normalize(vec3(cos(spin),sin(spin),0.65-scatter.x));
    vec3 halfRay = normalize(ray+normalize(move+vec3(0.0001,0,0)));
    float shine = min(28.0,4.0*ggx(abs(dot(facet,halfRay)),0.19));
    vec3 copper = mix(vec3(1,0.072,0.008),vec3(1,0.53,0.14),heat*heat);
    float tip = pfCover(at,0.0,width*1.42);
    result += heat*(copper*(7.0*streak*tail+9.0*tip)+vec3(1,0.94,0.81)*tip*(4.0*heat+shine));
  }
  return result;
}
// The first hot puff lifts off. A thinner thread follows it.
vec4 burntInsulation(vec3 d, vec3 pin, float age, vec3 heat, vec3 sky) {
  vec3 origin = uEye-pin;
  vec3 axis = vec3(-0.68,1.0,0.22);
  vec2 offset = origin.xz-origin.y*axis.xz;
  vec2 slope = d.xz-d.y*axis.xz;
  float along = -dot(offset,slope)/max(0.0001,dot(slope,slope));
  vec3 mid = origin+along*d;
  float top = 0.035+0.19*age;
  float width = 0.012+0.20*clamp(mid.y,0.0,0.27);
  if (along<0.0 || mid.y< -0.06 || mid.y>top+0.09 || length(offset+slope*along)>2.6*width) return vec4(0);
  float stepSize = 0.36*width/max(0.4,length(slope));
  vec4 smoke = vec4(0);
  for (int i=0; i<12; i++) {
    vec3 p = mid+stepSize*(float(i)-5.5)*d;
    float y = p.y;
    if (y< -0.014 || y>top) continue;
    vec3 air = p-axis*age*0.144;
    vec3 curl = textureLod(uVol,air*3.9+0.36,0.0).agb-0.5;
    vec3 fold = textureLod(uVol,air*9.4+curl*0.36,0.0).agb;
    float radius = 0.005+0.18*max(y,0.0)+0.013*smoothstep(0.0,0.26,age);
    vec2 core = p.xz-axis.xz*y+radius*(2.7*curl.xz+0.93*(fold.xy-0.5));
    float front = smoothstep(0.0,0.044,top-y)*smoothstep(-0.014,0.012,y);
    float puff = exp(-pow(abs(y-0.14*age)/(radius*1.22),2.0));
    float trail = 1.0-smoothstep(0.58,1.59,age-y*6.0);
    float dist = dot(core,core)/(radius*radius);
    float density = puff*exp(-dist)+0.54*trail*exp(-3.6*dist);
    density *= smoothstep(0.34,0.77,fold.x+0.72*curl.y);
    vec2 thread = (p.xz-axis.xz*y)/radius+curl.xy;
    density += 0.24*trail*exp(-5.0*dot(thread,thread)-11.0*max(0.0,y));
    density *= front*(1.0-smoothstep(0.82,2.10,age));
    float tau = density*uSmoke.x;
    float scatter = smLight(tau,uSmoke.y,uSmoke.z,uSmoke.w);
    float phase = smPhase(dot(d,normalize(p+vec3(0,0.002,0))),uShort.z)*12.56637;
    vec3 lit = (sky*0.35+uGauge.z*vec3(0.26,0.29,0.34))*(0.35+1.4*fold.y);
    lit += heat*phase*5.4*exp(-21.0*length(p));
    float alpha = (1.0-smoke.a)*(1.0-exp(-tau*stepSize*34.0));
    smoke += alpha*vec4(lit*scatter,1.0);
  }
  return smoke;
}
// The outside along a cabin ray: the eye's own pixel, plus a small offset.
vec3 outside(vec2 uv) {
  uv = clamp(uv, 0.001, 0.999);
  return texture(uScene, uv).rgb + texture(uBloom, uv).rgb * uBloomK;
}
// The two halves of the aperture light opposite sides independently.
vec3 west, east, sideLight, aftLeft, aftRight;
vec3 winLight() {
  vec3 spill = uEntry * vec3(1.4, 0.38, 0.07);
  west = texture(uPortLight,vec2(0.25,0.5)).rgb + spill;
  east = texture(uPortLight,vec2(0.75,0.5)).rgb + spill;
  aftLeft = (texture(uAftLight,vec2(0.25,0.5)).rgb+spill)*uSlitLight;
  aftRight = (texture(uAftLight,vec2(0.75,0.5)).rgb+spill)*uSlitLight;
  sideLight = mix(aftLeft,aftRight,0.5+0.5*uSlit.x);
  return (west + east) * 0.5;
}
vec2 wallUV(vec3 p) {
  // Each wall occupies one rectangle in the radiosity atlas.
  vec3 cell = clamp(10.0*p + vec3(7,5,0),vec3(0.5),vec3(13.5,9.5,7.5));
  vec2 uv = cell.xy;
  if (abs(p.x) >= 0.699) uv = cell.zy + vec2(p.x > 0.0 ? 0.0 : 8.0,10.0);
  if (abs(p.y) >= 0.499) uv = cell.xz + vec2(0.0,p.y > 0.0 ? 20.0 : 28.0);
  return uv / vec2(16,36);
}
vec3 indirect(vec3 p) {
  vec4 f = texture(uBounceMap, wallUV(p)) * 0.25;
  f *= f;
  vec3 aft = aftLeft*f.b + aftRight*f.a;
  if (abs(uSlit.x) > 0.5) aft = 2.0*sideLight*(uSlit.x < 0.0 ? f.b : f.a);
  return uCabin.x * (2.3 * (west*f.r + east*f.g) + aft*(uSlit.z/0.1));
}
// The back lip masks the opening as the eye moves.
float throughSlit(vec3 p, vec3 ray) {
  if (ray.z <= 0.0) return 0.0;
  vec2 hit = p.xy + ray.xy * ((0.8-p.z)/ray.z);
  vec2 q = hit - vec2(0.35*uSlit.x,0.15+uSlit.w);
  float s = sin(uSlit.y), c = cos(uSlit.y);
  mat2 axes = mat2(c,-s,s,c);
  vec2 at = axes*q;
  vec2 back = at + axes*ray.xy*(0.038/ray.z);
  vec2 gap = vec2(0.30,0.5*uSlit.z) - abs(at);
  float aperture = smoothstep(-0.007,0.007,min(gap.x,gap.y));
  vec2 uv = 0.5 + back*vec2(0.28/0.60,0.03/uSlit.z);
  float light = textureLod(uSlitMask,clamp(uv,0.001,0.999),0.0).r;
  float falloff = 1.0-0.38*smoothstep(0.14,0.30,abs(at.x));
  return aperture * falloff * (0.13 + 0.87*light);
}
float traceLine(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
float engraving(vec2 p, int code, bool small);
float readout(vec2 p, float value, float decimals, float fault) {
  // Five positions, right justified. SI symbols and polarity stay independent.
  if (abs(p.y)>11.0) return 0.0;
  float whole = floor(abs(value)*pow(10.0,decimals)+0.5);
  float point = 27.5-11.0*decimals;
  if (decimals>0.0) {
    if (abs(p.x-point)<2.5) return 1.0-smoothstep(1.25,2.1,length(p-vec2(point,7.6)));
    if (p.x<point) p.x += 5.0;
  }
  float place = floor((30.0-p.x)/11.0);
  float x = p.x-24.5+place*11.0;
  if (place<0.0 || place>4.0) return 0.0;
  if (value<0.0 && whole>0.0 && place==3.0) return 1.0-smoothstep(0.6,1.5,max(abs(x)-3.1,abs(p.y)));
  float scale = pow(10.0,place);
  if (whole<scale && place>decimals) return 0.0;
  int code = int(mod(floor(whole/scale),10.0));
  if (fault>0.0) {
    float bit = h12(vec2(place,floor(p.y)+fault));
    if (bit<0.23) return 0.0;
    if (bit>0.66) code = 8;
  }
  return engraving(vec2(x*0.79,p.y*0.59)+vec2(3,5),code,false);
}
float engraving(vec2 p, int code, bool small) {
  float d = 50.0;
  // Engraved paths for 0-9, BAR and KM. Each pair is x,y in a 6 by 10 cell.
  ${[
    '105061695A1A090110','02303A','0110506163090A6A','005061645515 5566695A0A',
    '404A 400666','6000055566695A0A','501001091A5A69665505','00602A',
    '105061645515040110 1506091A5A696655','6555150401105061695A1A',
    '0A005061645505 5566695A0A','0A021050626A 0666','0A005061645505 356A',
    '000A 6006 256A','0A0035606A',
    // P E S T W N L
    '0A005061645505','60000A6A 0555','60100104155566695A0A','0060 303A',
    '000A356A60','0A006A60','000A6A',
    // b, a, r, k, m
    '000A5A69655505','1565656A 6559090A6A','0A04 075465',
    '000A 6409 276A','0A0414353A 3554656A',
  ].map((paths, code) => {
    const lines = paths.split(' ').map(path => {
      const points = path.match(/../g)!.map(([x,y]) => `vec2(${x},${parseInt(y,16)})`);
      return points.slice(1).map((end,i) => `d=min(d,traceLine(p,${points[i]},${end}));`).join('');
    });
    return `if (code==${code}) {${lines.join('')}}`;
  }).join('\n')}
  return small ? 1.0-smoothstep(0.18,1.48,d) : 1.0-smoothstep(0.18,1.02,d);
}
float legend(vec2 p, int word) {
  // ERR, WARN, MASTER, ALARM
  const int letters[18] = int[18](16,12,12, 19,11,12,20, 14,11,17,18,16,12, 11,21,11,12,14);
  int start = word==0 ? 0 : word==1 ? 3 : word==2 ? 7 : 13;
  int count = word==0 ? 3 : word==1 ? 4 : word==2 ? 6 : 5;
  p.x = p.x/6.5 + float(count)*0.5;
  int i = int(floor(p.x));
  if (i<0 || i>=count || abs(p.y)>6.5) return 0.0;
  return engraving(vec2(fract(p.x)*10.0-2.0,p.y+5.0),letters[start+i],true);
}
// Recessed annunciators. Their light falls across the ceramic cheek.
vec3 instrument(vec3 liner, vec2 mm) {
  // Keep the arc contact at the top edge. Extend the recess down the cheek.
  mm = (mm-vec2(0.0,10.0))/0.71;
  vec2 q = abs(mm)-vec2(35.0,72.0);
  float edge = length(max(q,0.0))+min(max(q.x,q.y),0.0)-3.0;
  bool master = uMeter>=3.0;
  vec3 lamp = (master ? vec3(1.0,0.045,0.012) : vec3(1.0,0.37,0.045))*uGauge.z*clamp(4.0-uMeter,0.0,1.0);
  // The recorded horn sounds for roughly 0.4 s every 0.8 s.
  if (master && uShort.y>0.0 && uShort.w<${ALARM_SECONDS}) {
    float beat = mod(uShort.w,0.8);
    lamp *= mix(0.24,1.25,1.0-smoothstep(0.16,0.24,abs(beat-0.37)));
  }
  if (uMeter>=1.0) {
    float mask = uMeter<2.0 ? 1.0-smoothstep(-10.0,24.0,mm.y) : 1.0;
    float spill = exp(-max(edge,0.0)/16.0)*(1.0-smoothstep(18.0,32.0,edge));
    liner += lamp*mask*(master ? 0.36 : 0.105)*spill;
  }
  if (edge>0.0) return liner;
  if (edge>-3.0) return liner*(0.15+1.7*exp(-abs(edge+1.2)*2.8));
  bool pressure = mm.y < -23.0;
  bool thermal = !pressure && mm.y < 23.0;
  vec2 row = mm-vec2(0.0,pressure ? -46.0 : thermal ? 0.0 : 46.0);
  vec3 dark = liner*0.095;
  if (uMeter>=4.0) {
    float soot = length((mm+vec2(0,71))*vec2(0.78,0.56));
    return dark*(0.18+0.82*smoothstep(3.0,23.0,soot+6.0*vn(mm*0.34)));
  }
  if (abs(row.y)>22.0 || abs(row.x)>33.0) return dark;
  // Keep two channels visible under the master annunciator.
  if (master && pressure && uShort.w<${ALARM_SECONDS}) {
    bool top = row.y<0.0;
    float text = legend((row-vec2(0.0,top ? -9.0 : 9.0))/vec2(1.53,1.38),top ? 2 : 3);
    return dark+lamp*(2.35-2.26*text);
  }
  // The low range saturates, drops out, then hands over to the high range.
  float reading = pressure ? uGauge.x : thermal ? uGauge.w : uGauge.y;
  bool warn = pressure ? uMeter>=1.0 : thermal ? uMeter>=2.0 : reading>=390.0;
  bool error = pressure ? reading>=108.0 && reading<116.0 : thermal && reading>=659.0 && reading<667.0;
  bool over = pressure ? reading>=100.0 && reading<116.0 : thermal && reading>=650.0 && reading<667.0;
  float loss = max(0.0,uMeter-3.0);
  float fault = 0.0;
  if (loss>0.0 && uShort.y>0.0) {
    // The three bus lines fail from the feed pin downwards.
    float strip = h12(vec2(floor(mm.y*0.32),floor(uTime*16.0)));
    if (loss>(mm.y+72.0)/184.0+0.24*strip) return dark;
    row.x += (strip-0.5)*19.0*loss;
    fault = 0.69+0.29*strip;
  }
  vec3 ink = uGauge.z*vec3(0.78,0.94,0.91)*(1.0-loss);
  vec3 status = warn ? lamp : over ? vec3(1.0,0.48,0.07)*uGauge.z : ink;
  if (row.y>5.0) {
    if (warn) return dark+lamp*legend((row-vec2(0.0,12.0))/1.18,1)*1.65;
    float count = pressure ? 3.0 : thermal ? 1.0 : 2.0;
    float unit = row.x/10.0+0.5*count;
    if (unit<0.0 || unit>=count) return dark;
    vec2 glyph = vec2(fract(unit)*9.0-1.5,row.y-7.0);
    return dark+ink*engraving(glyph,pressure ? 22+int(unit) : thermal ? 13 : 25+int(unit),true);
  }
  vec2 digits = row+vec2(0.0,7.0);
  float decimals = pressure ? (reading<1.0 ? 4.0 : reading<10.0 ? 2.0 : reading<100.0 ? 1.0 : 0.0) : 0.0;
  if (error) return dark+status*legend(digits/vec2(2.4,1.65),0)*1.8;
  if (decimals<4.0) {
    digits.x /= 1.22;
    digits.x += reading<0.0 ? 8.0 : decimals>0.0 ? 11.0 : 13.5;
  }
  return dark+status*readout(digits,reading,decimals,fault)*1.84;
}
// Distance outside the unloaded pane. Reflections need no more.
float paneEdge(vec2 p) {
  p.x = abs(p.x);
  return max(max(p.x-0.410,(p.x+p.y-0.541)*0.7071),max(abs(p.y)-0.213,(0.468*(p.x-0.066)-p.y-0.213)*0.9058));
}
// One edge of a polygon light, after Heitz and Hill.
vec3 edgeForm(vec3 a, vec3 b) {
  float x = dot(a,b), y = abs(x);
  float k = (0.8543985+(0.4965155+0.0145206*y)*y)/(3.4175940+(4.1616724+y)*y);
  return cross(a,b)*(x>0.0 ? k : 0.5*inversesqrt(max(1.0-x*x,1e-6))-k);
}
// The share of a surface's sky that the pane fills, 0 to 1.
float paneForm(vec3 P, vec3 n) {
  P.z = max(P.z,0.002-DEPTH);
  // The pane's corners, clockwise as the cabin sees them.
  float z = -DEPTH-P.z;
  vec3 a = normalize(vec3(vec2(-0.328,0.213)-P.xy,z)), b = normalize(vec3(vec2(0.328,0.213)-P.xy,z));
  vec3 c = normalize(vec3(vec2(0.410,0.131)-P.xy,z)), d = normalize(vec3(vec2(0.410,-0.052)-P.xy,z));
  vec3 e = normalize(vec3(vec2(0.066,-0.213)-P.xy,z)), f = normalize(vec3(vec2(-0.066,-0.213)-P.xy,z));
  vec3 g = normalize(vec3(vec2(-0.410,-0.052)-P.xy,z)), h = normalize(vec3(vec2(-0.410,0.131)-P.xy,z));
  vec3 sum = edgeForm(a,b)+edgeForm(b,c)+edgeForm(c,d)+edgeForm(d,e)+edgeForm(e,f)+edgeForm(f,g)+edgeForm(g,h)+edgeForm(h,a);
  float len = max(length(sum),1e-5);
  return max(0.0,(len*len+dot(sum,n)/len)/(len+1.0))*len*(1.0-uFold);
}
// The sky along a cabin ray. The port's mean fills in beyond the screen.
vec3 skyAlong(vec3 ray, float x) {
  vec3 mean = mix(west,east,smoothstep(-0.3,0.3,x));
  vec3 e = ray*uLook;
  vec2 q = e.xy/(max(0.05,-e.z)*uTan);
  float seen = (1.0-smoothstep(0.86,1.0,max(abs(q.x),abs(q.y))))*step(0.05,-e.z);
  if (seen<=0.0) return mean;
  vec3 c = textureLod(uScene,0.5+0.5*q,0.0).rgb;
  return mix(mean,c/(1.0+dot(c,vec3(0.025,0.05,0.01))),seen);
}
struct Skin { vec3 diffuse; vec3 f0; float rough; float brush; float open; };
// Brushing narrows the reflection along the grain and spreads it across.
// Six rays follow that spread through the port.
vec3 shade(vec3 P, vec3 n, vec3 v, Skin m, vec3 grainDir, bool facesPort) {
  vec3 across = normalize(cross(n,grainDir));
  float a = m.rough*m.rough;
  vec2 lobe = vec2(a/(1.0+m.brush),min(0.6,a*(1.0+m.brush)));
  float nv = max(dot(n,v),0.02);
  vec3 F = fres(m.f0,nv)*(1.0-0.55*m.rough);
  vec3 mean = mix(west,east,smoothstep(-0.36,0.36,P.x));
  vec3 c = vec3(0.0);
  if (facesPort) {
    vec3 mirror = vec3(0.0), near = vec3(0.0);
    float share = 0.0, total = 0.0;
    float blur = 0.007+0.10*lobe.x;
    // The jitter blends the six images. Film grain covers it.
    float jitter = h12(gl_FragCoord.xy+2.7);
    for (int i=0; i<6; i++) {
      float s = (float(i)-3.0+jitter)*0.4;
      vec3 r = reflect(-v,normalize(n+across*s*1.5*lobe.y));
      float w = exp(-1.7*s*s);
      total += w;
      w *= step(0.0,dot(r,n));
      vec3 far = 0.08*mean;
      if (r.z<-0.01) {
        vec2 hit = P.xy-r.xy*(P.z+DEPTH)/r.z;
        float inside = (1.0-smoothstep(-blur,blur,paneEdge(hit)))*w;
        if (inside>0.0) {
          vec3 sky = skyAlong(r,hit.x);
          mirror += sky*inside;
          near += sky*inside;
          share += inside;
          w -= inside;
        }
      }
      mirror += far*w;
    }
    c += F*mirror/total*m.open;
    // The nearest sky tints the light on the matte part.
    vec3 light = mix(mean,near/max(share,0.001),0.6*smoothstep(0.0,0.8,share));
    // Light crosses the recess more than once.
    c += (light*paneForm(P,n)+0.11*mean*step(P.z,-0.001))*m.diffuse*m.open;
  }
  c += (m.diffuse+2.4*m.f0)*indirect(P)*m.open;
  // The rear slit is a narrow strip light. Its recessed lip cuts off grazing light.
  vec3 back = vec3(0.35*uSlit.x,0.15+uSlit.w,0.8);
  vec2 along = vec2(cos(uSlit.y),sin(uSlit.y));
  vec3 r = reflect(-v,n);
  vec2 hit = P.xy+r.xy*((back.z-P.z)/max(0.08,r.z));
  back.xy += along*clamp(dot(hit-back.xy,along),-0.30,0.30);
  vec3 L = back-P;
  float d2 = max(dot(L,L),0.0001);
  vec3 l = L*inversesqrt(d2);
  float lip = max(0.0,l.z-0.038*abs(dot(l.xy,vec2(-along.y,along.x)))/uSlit.z);
  vec3 aft = mix(aftLeft,aftRight,smoothstep(-0.32,0.32,back.x));
  vec3 E = aft*0.60*uSlit.z*lip/(0.045+d2)*max(0.0,dot(n,l));
  vec3 h = normalize(l+v);
  // The strip's own width softens the lobe.
  vec2 wide = lobe+vec2(0.12,0.5*uSlit.z)/sqrt(d2)*0.5;
  vec3 slope = vec3(vec2(dot(h,grainDir),dot(h,across))/wide,dot(n,h));
  float len2 = dot(slope,slope);
  float lobeD = 1.0/(PI*wide.x*wide.y*len2*len2);
  c += E*(m.diffuse+fres(m.f0,dot(h,v))*lobeD*vis(max(dot(n,l),0.0),nv,a))*m.open;
  return c;
}
// Brushed lines at three scales. Each fades before it is finer than two pixels.
// x is the mean tone and y the slope across the grain.
vec2 brushing(float along, float across, float foot) {
  vec3 k = vec3(150.0,430.0,1150.0);
  vec3 w = vec3(0.30,0.50,0.40)*(1.0-smoothstep(vec3(0.35),vec3(1.0),k*foot));
  vec3 line = vec3(vn(vec2(along*5.0,across*k.x)),vn(vec2(along*14.0+7.3,across*k.y)),vn(vec2(along*31.0+2.9,across*k.z)));
  return vec2(dot(w,line-0.5),dot(w,vec3(vn(vec2(along*5.0,across*k.x+0.5)),vn(vec2(along*14.0+7.3,across*k.y+0.5)),vn(vec2(along*31.0+2.9,across*k.z+0.5)))-line));
}
${BLADE_GLSL}
float slit(float x, float h) { return 1.0-smoothstep(h-0.0005,h+0.0005,abs(x)); }
void main() {
  vec2 cc = (vUv + uShake) * 2.0 - 1.0;
  vec3 dE = normalize(vec3(cc.x * uTan.x, cc.y * uTan.y, -1.0));
  vec3 d = uLook * dE;
  vec3 v = -d;
  // The entry's flame and the flashes light the cabin with the window.
  if (uFrame < 0.5) {
    vec3 c0 = outside(clamp(vUv + uShake, 0.001, 0.999));
    o = vec4(c0, 1.0);
    return;
  }
  vec3 W = winLight();
  vec3 contact = contactLight();
  bool spray = uShort.y>0.0 && uShort.x>=0.0 && uShort.x<1.72;
  // The glass heats first. The ceramic seat retains the heat.
  vec3 iron = fireRamp(0.2+0.27*uLoad.y)*uLoad.y*uGauge.z;
  // Hot metal scales over, so the brushed grain fades.
  float brushed = 1.0-0.8*smoothstep(0.1,0.7,max(uLoad.y,0.6*uLoad.z));
  vec3 col;
  // Intersect the pressure vessel before tracing the window tunnel.
  vec3 sides = vec3(0.7,0.5,0.4);
  vec3 wall = (sides - sign(d)*(uEye-vec3(0,0,0.4))) / max(abs(d),vec3(1e-6));
  float t = min(min(wall.x,wall.y),wall.z);
  vec3 P = uEye + d * t;
  bool front = wall.z == t && d.z < 0.0;
  // One pixel's width on the surface, in metres.
  float pixel = 2.0*uTan.y/float(textureSize(uScene,0).y);
  float sdw = front ? sdRecess(P.xy,0.0) : 1.0;
  if (sdw > 0.0) {
    float foot = pixel*t/max(0.12,wall.x == t ? abs(d.x) : wall.y == t ? abs(d.y) : abs(d.z));
    if (sdw < BZW) {
      // A flush compression band hides the fasteners from inside.
      vec2 g = normalize(vec2(sdRecess(P.xy + vec2(1e-3, 0.0),0.0) - sdw, sdRecess(P.xy + vec2(0.0, 1e-3),0.0) - sdw) + 1e-6);
      float slope = smoothstep(0.019,0.026,sdw) + smoothstep(0.0,0.006,sdw) - 1.0;
      vec3 axis = vec3(-g.y,g.x,0.0);
      float along = dot(P.xy,axis.xy);
      vec2 brush = brushing(along,sdw,foot)*brushed;
      // Handling wears the oxide off both arrises.
      float rub = vf(vec2(along*13.0,3.7));
      float arris = exp(-abs(sdw-0.0035)*620.0)+0.7*exp(-abs(sdw-0.0225)*620.0);
      float bare = arris*smoothstep(0.34,0.68,rub);
      float stain = vf(P.xy*vec2(9.0,15.0)+4.0);
      vec2 rest = loadedPort(P.xy,0.0);
      vec2 yielded = foldAt(rest,faceOf(rest,0.0));
      float strain = yielded.y*exp(-abs(yielded.x)/0.034);
      // Pressed metal wrinkles beside the fold and sheds its oxide in slanted bands.
      float wrinkle = strain*sin(yielded.x*165.0);
      float shed = vn(vec2((yielded.x+0.9*sdw)*230.0,(yielded.x-sdw)*38.0));
      bare = max(bare,strain*smoothstep(0.50,0.78,shed));
      vec3 n = normalize(vec3(g*(0.62*slope+0.30*brush.y+0.05*(rub-0.5))+axis.xy*0.55*wrinkle,1.0));
      float groove = 1.0-0.88*slit(sdw-0.006,0.001)-0.7*slit(sdw-0.019,0.001);
      groove *= 0.42+0.58*smoothstep(0.0,0.006,min(abs(sdw-0.006),abs(sdw-0.019)));
      Skin m;
      m.diffuse = vec3(0.030,0.032,0.033)*(0.7+0.6*stain);
      m.f0 = mix(vec3(0.42,0.425,0.43)*(0.62+0.76*stain),vec3(0.72,0.70,0.66),bare)*(1.0+0.5*brush.x);
      m.rough = clamp(0.47+0.16*(stain-0.5)-0.13*bare+0.12*brush.x,0.2,0.9);
      m.brush = 0.9;
      m.open = groove*(1.0-0.55*yielded.y*exp(-abs(yielded.x)/0.009));
      col = shade(vec3(rest,P.z),n,v,m,axis,abs(slope)>0.02 || strain>0.05);
      col += iron*0.16*exp(-sdw*105.0);
    } else {
      vec3 n = wall.x == t ? vec3(-sign(d.x),0,0) : wall.y == t ? vec3(0,-sign(d.y),0) : vec3(0,0,-sign(d.z));
      vec3 x = n.x != 0.0 ? vec3(0,0,1) : vec3(1,0,0);
      vec3 y = abs(cross(x,n));
      vec2 q = vec2(dot(x,P),dot(y,P));
      vec2 peel = brushing(q.x,q.y,foot);
      float stain = vf(q*vec2(5.0,11.0));
      n = normalize(n+y*(0.16*peel.y+0.03*(stain-0.5)));
      // The wall curves into a recessed seat under the band.
      float seat = sdw-BZW;
      float roll = 1.0-smoothstep(0.0,0.048,seat);
      if (roll > 0.0) {
        vec2 radial = normalize(vec2(sdRecess(P.xy+vec2(0.001,0),0.0),sdRecess(P.xy+vec2(0,0.001),0.0))-sdw);
        n = normalize(n-vec3(radial,0.0)*roll*0.72);
      }
      Skin m;
      m.diffuse = vec3(0.105,0.112,0.116)*(0.72+0.5*stain+0.4*peel.x);
      m.f0 = vec3(0.075,0.078,0.082);
      m.rough = 0.62+0.16*(stain-0.5)-0.08*roll;
      m.brush = 0.45;
      // The band shades its own seat.
      m.open = 0.10+0.90*smoothstep(0.001,0.034,seat);
      col = shade(P,n,v,m,x,!front);
      if (wall.z == t && d.z > 0.0) {
        vec2 local = P.xy-vec2(0.35*uSlit.x,0.15+uSlit.w);
        float cs = cos(uSlit.y), sn = sin(uSlit.y);
        vec2 gap = abs(mat2(cs,-sn,sn,cs)*local)-vec2(0.30,0.5*uSlit.z);
        float bleed = exp(-length(max(gap,0.0))*42.0);
        col = mix(col+sideLight*bleed*0.12,sideLight,throughSlit(uEye,d));
      }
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
      vec3 grad = vec3(sdRecess(Q.xy + vec2(1e-3, 0.0), Q.z), sdRecess(Q.xy + vec2(0.0, 1e-3), Q.z), sdRecess(Q.xy, Q.z + 1e-3)) - s0;
      float steep = max(1e-6,length(grad.xy));
      vec2 g = grad.xy/steep;
      // The seat gives more than the rim, so a bent face leans into the light.
      vec2 rest = loadedPort(Q.xy,Q.z);
      vec2 face = faceOf(rest,Q.z);
      float lean = clamp(0.35-grad.z/steep-dot(abs(face),(OUTB-INB)/DEPTH),-0.4,1.6);
      vec2 yielded = foldAt(rest,face);
      float deep = clamp(-Q.z / DEPTH, 0.0, 1.0);
      float z = -Q.z;
      float seam = min(abs(z-0.015),abs(z-0.103));
      float band = slit(seam,0.008);
      float rim = slit(seam-0.008,0.0015);
      float sill = slit(z-0.056,0.032);
      float bevel = 0.65*rim*sign(z-0.06)+0.4*slit(z-0.003,0.003);
      vec3 axis = vec3(-g.y,g.x,0.0);
      float along = dot(vec2(-face.y,face.x),rest);
      float foot = pixel*length(Q-uEye)/max(0.12,abs(dot(d.xy,g)));
      // The ceramic takes only a light grinding.
      vec2 grain = brushing(along,z,foot)*mix(brushed,0.16+0.29*brushed,sill);
      // Knocks and hand wear turn the metal by a degree or two.
      float knock = vn(vec2(along*9.0,z*38.0))-0.5;
      float rub = vf(vec2(along*15.0+1.7,z*21.0));
      float stain = mix(vf(vec2(along*6.0,z*31.0)+9.0),vf(vec2(along*17.0,z*19.0)+4.0),sill);
      // Two graphite gaskets, a ceramic sill and a metal seat.
      float metal = 1.0-sill;
      float arris = exp(-abs(seam-0.0085)*900.0)+exp(-abs(z-0.0025)*700.0)+0.8*exp(-abs(z-0.0945)*900.0);
      float bare = min(1.0,arris)*smoothstep(0.32,0.70,rub);
      // Hot gas leaves soot at the seat. It creeps along the gaskets.
      float grime = smoothstep(0.22,0.80,mix(stain,0.28+0.30*stain,sill)+0.30*exp(-(DEPTH-z)*70.0)+0.42*exp(-seam*150.0)-0.18);
      // Scorch fades up the ceramic in broad drifts and deepens with the heat.
      float burn = 0.25+0.75*smoothstep(620.0,1120.0,uGauge.w);
      float drift = 0.7*vn(vec2(along*7.0,2.3))+0.3*vf(vec2(along*24.0,z*30.0));
      float scorch = exp(-max(0.0,0.095-z)/(0.005+0.052*drift*burn))*sill;
      grime = max(grime,scorch*(0.7+0.3*vn(vec2(along*90.0,z*90.0)))*(0.4+0.6*burn));
      grime *= 1.0-0.85*bare;
      // Each gasket stands proud as a rounded bead.
      float bead = band*clamp(((z<0.06 ? 0.015 : 0.103)-z)/0.008,-1.0,1.0);
      float strain = yielded.y*exp(-abs(yielded.x)/0.020);
      float split = 0.0, spall = 0.0;
      vec2 facet = vec2(0.0);
      vec2 fine = vec2(yielded.x,z);
      if (strain>0.02) {
        // Metal stretches bright in slanted bands.
        float shed = vn(vec2((fine.x+0.9*z)*310.0,(fine.x-z)*42.0))+0.6*vn(vec2((fine.x-1.1*z)*270.0,(fine.x+z)*36.0+5.0));
        bare = max(bare,metal*(1.0-band)*min(1.0,1.6*strain)*smoothstep(0.66,0.98,shed));
      }
      // Ceramic cannot bend. A hairline warns at full bow, then the fold splits it.
      float warned = 0.30*smoothstep(0.82,1.0,uBend.x)*step(yielded.x,0.9);
      float broken = max(yielded.y,warned)*sill;
      if (broken>0.0 && abs(fine.x)<0.060) {
        float pen = max(0.00035+0.0012*yielded.y,0.7*pixel*length(Q-uEye));
        float path = fine.x-0.012*(vn(vec2(z*62.0,3.1))-0.5)-0.0035*(vn(vec2(z*330.0,8.2))-0.5);
        split = (1.0-smoothstep(0.35*pen,pen,abs(path)))*min(1.0,3.0*broken);
        for (int i=0; i<4; i++) {
          float k = float(i);
          float sweep = (i<2 ? 1.0 : -1.0)*(0.55+0.5*h12(vec2(k,6.1)));
          float from = 0.030+0.052*h12(vec2(k,2.7));
          float run = (z-from)*(h12(vec2(k,9.4))<0.5 ? 1.0 : -1.0);
          float off = fine.x-sweep*run-0.006*(vn(vec2(z*150.0,k*7.0))-0.5);
          float thin = 0.7*pen;
          split = max(split,(1.0-smoothstep(0.35*thin,thin,abs(off)))*step(0.0,run)*smoothstep(0.045,0.020,run)*0.85*yielded.y);
        }
        // Chips fall from the lips and bare the coarse core.
        float chip = 0.0015+0.013*vn(vec2(z*105.0,1.4))*vn(vec2(z*31.0,7.7));
        spall = smoothstep(0.0,0.0012,chip*yielded.y-abs(path+0.002))*sill;
        facet = (vec2(vn(fine*520.0),vn(fine*520.0+31.0))-0.5)*spall;
      }
      float pucker = strain*sin(yielded.x*mix(150.0,230.0,deep))*(1.0-0.7*sill);
      vec3 n = normalize(vec3(-g*(1.0+0.05*knock)+axis.xy*(0.52*pucker+1.1*facet.x),lean+0.9*facet.y+bevel+1.1*bead+0.55*grain.y*(1.0-band)+0.07*knock));
      Skin m;
      m.diffuse = mix(vec3(0.034,0.036,0.038),vec3(0.60,0.60,0.575),sill)*(0.86+0.28*stain+0.5*grain.x);
      m.diffuse = mix(m.diffuse,vec3(0.017,0.016,0.015),max(0.72*grime,band));
      vec3 steel = mix(vec3(0.44,0.44,0.435),vec3(0.70,0.68,0.64),bare);
      // Above 500 K the bare seat takes on straw and violet oxide.
      float temper = smoothstep(500.0,760.0,uGauge.w)*metal*smoothstep(0.35,0.95,deep+0.3*(stain-0.5));
      steel *= mix(vec3(1.0),mix(vec3(1.0,0.82,0.54),vec3(0.62,0.52,0.72),smoothstep(0.72,0.98,deep)),0.55*temper);
      m.f0 = mix(steel,vec3(0.15,0.152,0.15),sill*(1.0-0.75*bare))*(1.0+0.45*grain.x);
      m.f0 = mix(m.f0,vec3(0.040),max(0.8*grime,band));
      m.rough = clamp(mix(0.36,0.47,sill)+0.20*(stain-0.5)+0.20*grime-0.10*bare+0.10*grain.x,0.2,0.92);
      m.rough = mix(m.rough,0.60,band);
      m.brush = mix(1.0,0.35,max(sill,band));
      // Contact shade: the gaskets sit below the faces and the glass meets the seat.
      m.open = mix(1.0,0.30,band)*(0.40+0.60*smoothstep(0.0,0.0045,abs(seam-0.0085)));
      m.open *= 1.0-0.9*smoothstep(0.955,1.0,deep);
      m.diffuse = mix(m.diffuse,vec3(0.23,0.205,0.175),spall*(1.0-0.5*grime));
      m.f0 = mix(m.f0,vec3(0.04),spall);
      m.rough = mix(m.rough,0.9,spall);
      // The fold hides its own floor from the pane.
      m.open *= 1.0-0.72*yielded.y*exp(-abs(yielded.x)/mix(0.012,0.0032,deep));
      m.open *= 1.0-0.9*split;
      if (abs(uBladeIs.x-1.0)<0.5 && Q.x<-0.36) m.open *= bladeShadow(1000.0*bladeLocal(Q-bladeSeat()).xy);
      col = shade(vec3(rest,Q.z),n,v,m,axis,true);
      // A polished return lip catches the pane.
      float returnLip = slit(z-0.094,0.0015);
      col += W*returnLip*(0.03+0.11*bare)*(0.4+0.6*abs(g.y));
      // Soot and oxide glow. Bare metal stays darker.
      float emit = mix(0.22,0.9,max(grime,0.7*band))*(0.55+0.45*m.open)*(0.55+0.9*stain);
      col += iron*(emit*(0.85*exp(-(DEPTH-z)*46.0)+0.05)+0.20*split*yielded.y);
      if (shaftsOn() && face.x<-0.9 && sill>0.5) {
        float far = pixel*length(Q-uEye)*-dE.z;
        col = shaftsIn(col,vec3(rest,Q.z),d,uLook[0]*far,uLook[1]*far);
      }
      if (contact.r>0.0) {
        vec3 toArc = terminal()-Q;
        float pool = pfPoint(0.0012,dot(toArc,toArc),0.00029,9.0);
        float incidence = max(0.0,dot(n,normalize(toArc)));
        float spec = ggx(max(0.0,dot(n,normalize(normalize(toArc)+v))),0.17);
        col += contact*pool*(0.24+incidence+0.45*spec)*uGauge.z*(0.64+0.72*grain.x)*(1.0-0.86*band);
      }
      if (uBladeIs.x<0.5 && Q.x>0.34 && abs(Q.y-0.005)<0.11) {
        vec2 mm = vec2(0.056-z,0.037-Q.y)*1000.0;
        col = instrument(col,mm);
        if (contact.r>0.0) col += trackingArc(mm,contact)*uGauge.z;
      }
    } else {
      // The panes. The outer pane at the foot of the recess carries the weather.
      vec3 X = pane;
      vec2 p = X.xy;
      float edge = -sdRecess(p, -DEPTH);
      p = loadedPort(p,-DEPTH);
      vec2 uv = vUv + uShake;
      // Stress: the pane bows in under the pressure, so the view swells and wavers.
      vec2 pn = p / INB;
      float bow = smoothstep(0.0,0.145,edge);
      float buckle = uLoad.z*(0.5+0.5*step(0.00001,uCrush));
      uv -= pn * vec2(1.0 / uAsp, 1.0) * (uStress*0.042+0.13*buckle) * bow;
      // Heat deep down: the air outside wavers.
      float shimmer = uHeat * (1.0-smoothstep(0.0,0.06+0.12*uHeat,edge));
      if (shimmer>0.0) {
        vec2 plume = p*vec2(62.0,18.0)-vec2(0.0,uTime*1.7);
        uv += shimmer*vec2(0.008,0.003)*(vec2(vn(plume),vn(plume*1.8+32.0))-0.5);
      }
      // The pane softens from the hot seat inwards.
      float soak = uLoad.x;
      float wash = 0.0;
      vec2 slope = vec2(0.0);
      if (soak>0.0) {
        wash = soak*exp(-edge*mix(64.0,21.0,soak));
        // Heavy glass slumps in broad vertical folds. The slope bends the view.
        vec2 q = vec2(p.x*8.5+1.3*vn(p*3.1+5.0),p.y*2.3+0.035*uTime);
        float h0 = vn(q);
        slope = vec2(vn(q+vec2(0.12,0.0))-h0,0.35*(vn(q+vec2(0.0,0.12))-h0))/0.12;
        slope *= soak*soak*(0.3+0.7*smoothstep(0.0,0.09,edge));
        uv += slope*vec2(0.013/uAsp,0.013)+vec2(0.0,0.03*wash);
      }
      // The far face of the ply sits behind the near face along the bent ray.
      plyShift = PLY*d.xy/sqrt(2.25-dot(d.xy,d.xy));
      halfPixel = 0.5*pixel*length(X-uEye);
      float split = min(uDamage + uShort.y*150.0*uCrush, 12.0);
      cracks(p,split);
      vec3 chip = shell(p,vec2(0.126,-0.206),smoothstep(0.0,0.1,split),1.0)
        +shell(p,vec2(-0.262,0.208),smoothstep(2.0,2.1,split),2.0)
        +shell(p,vec2(0.405,0.073),smoothstep(4.0,4.1,split),3.0);
      float breach = uShort.y*step(0.00001+0.009*length(p-vec2(0.41,0.07)),uCrush);
      vec3 shard = vec3(0.0);
      if (breach>0.0) {
        shard = splinters(p,breach);
        uv += (shard.xy-0.42*pn*breach)*uCrush*8.0;
      }
      uv += chip.xy*chip.z*0.05*vec2(1.0/uAsp,1.0);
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
      vec4 plasma = vec4(0.0,0.0,0.0,1.0);
      if (uEntry > 0.001) {
        vec2 bend;
        plasma = entrySheath(d,bend);
        at += bend;
      }
      vec3 sharp = outside(at);
      vec3 out_ = sharp;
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
      out_ = out_*plasma.a + plasma.rgb;
      vec3 bounce = indirect(X);
      float fr = vn(p*234.0);
      if (uSoot>0.0 && p.y<0.0) {
        // Only the lower sill feeds carbon. Resolve the fine deposit in
        // pane coordinates at scene resolution, independent of cloud scale.
        float rise = max(0.0,-sdSill(p,INB));
        vec2 q = vec2(p.x*(1.0-0.14*rise)+0.0026*vn(p*19.0),p.y);
        float lane = vf(q*vec2(46.0,9.0));
        float fibre = vf(q*vec2(223.0,31.0));
        float fine = smoothstep(410.0,1200.0,float(textureSize(uScene,0).y));
        float dust = mix(fr,vn(p*1040.0),fine);
        float reach = 0.024+0.14*lane+0.041*(fibre-0.5);
        float veil = (1.0-smoothstep(0.0,reach,rise))*smoothstep(0.0,0.085,-p.y);
        float ash = 0.38*lane+0.38*fibre+0.14*fr+0.1*dust;
        float charred = veil*(0.11+0.78*smoothstep(0.3,0.77,ash)+0.12*dust);
        float washFront = 0.66-2.6*rise+0.43*(vn(q*vec2(105.0,5.0))-0.5);
        float coat = mix(uSoot,smoothstep(washFront-0.16,washFront+0.16,uSoot),smoothstep(-27.0,-23.0,uGauge.y));
        out_ *= exp(-vec3(1.34,1.6,1.85)*coat*charred);
      }
      if (edge<0.125 && uFog+uFrost+uIce>0.0) {
        // Fixed cold spots pin the retreating front. Air clears narrow lanes.
        float depth = 0.023+0.052*vf(p*18.0)+0.013*(fr-0.5);
        float lane = vn(p*vec2(95.0,11.0)-vec2(0.0,uFlowTime));
        float mist = min(1.0,uFog)*(1.0-smoothstep(0.0,depth*1.4,edge))*(1.0-uWipe*lane);
        vec3 soft = textureLod(uBok,clamp(at,0.001,0.999),0.0).rgb;
        out_ = mix(out_,soft*0.82+0.24*(W+bounce),mist);
        // A thin breath of moisture follows the cold gasket.
        float dew = (1.0-smoothstep(0.002,0.46*depth,edge))*smoothstep(0.022,0.064,depth);
        out_ = mix(out_,0.78*out_+0.49*W+0.27*bounce,dew*(0.34*uFrost+0.2*uIce));
      }
      // The split faces pick up the warning lamp, arc and hot seal.
      float falloff = exp(-5.4*length(p-vec2(0.41,0.07)));
      float pulse = uShort.y>0.0 && uShort.w<${ALARM_SECONDS} ? 1.0-smoothstep(0.16,0.24,abs(mod(uShort.w,0.8)-0.37)) : 1.0;
      vec3 lamp = vec3(1.0,0.06,0.012)*pulse*step(3.0,uMeter)*clamp(4.0-uMeter,0.0,1.0);
      lamp += contact;
      vec3 hot = vec3(0.19,0.028,0.005)*smoothstep(0.72,1.0,uHeat)*uGauge.z;
      out_ += hot*exp(-edge*52.0);
      vec3 backlight = mix(vec3(1.0,0.095,0.008),vec3(1.0,0.36,0.06),wash);
      if (soak>0.0) {
        // Soft glass scatters the view, then glows along the seat.
        vec3 soft = textureLod(uBok,clamp(at,0.001,0.999),0.0).rgb;
        out_ = mix(out_,soft,min(0.8,0.24*soak*soak+wash));
        out_ += uGauge.z*backlight*0.75*wash*wash;
      }
      // Light inside a crack: the seat, the warning lamp and the arc.
      vec3 caught = hot*1.4+lamp*uGauge.z*falloff;
      caught += backlight*uGauge.z*(0.35*wash+0.55*soak*smoothstep(756.0,935.0,uGauge.x));
      if (crack.cover+crack.edge>0.0) {
        // Ridges fan out along the run and frost its face.
        float ridge = vn(vec2(crack.along*620.0+9.0*crack.depth,crack.depth*2.6+crack.id*7.0));
        float frost = clamp(crack.rough*(0.6+0.8*ridge),0.0,1.0);
        vec2 facing = normalize(crack.across+0.30*(ridge-0.5)*crack.rough*vec2(-crack.across.y,crack.across.x));
        // Past the critical angle the wall is a mirror. It shows the sky from the other side.
        vec3 mirror = vec3(d.xy-2.0*dot(d.xy,facing)*facing,d.z);
        mirror.xy += 0.10*frost*(vec2(h12(gl_FragCoord.xy),h12(gl_FragCoord.yx+4.0))-0.5);
        vec3 far = skyAlong(mirror,p.x)*mix(vec3(0.90,0.97,0.95),vec3(1.0),0.4);
        vec3 wall = mix(far,0.42*W+0.30*far+0.6*bounce,frost);
        // One flank turns away from the light and carries the dark cabin.
        float flank = 0.5+0.5*dot(facing,normalize(vec2(-0.45,0.89)))*(d.x*crack.across.x+d.y*crack.across.y>0.0 ? 1.0 : -1.0);
        wall *= mix(0.55,1.18,flank)*(1.0+0.9*(ridge-0.5)*crack.rough);
        wall += caught*(0.25+0.75*frost)+0.55*(W+far)*crack.rib;
        // The faces still touch at the tip, so it fades there.
        float gape = smoothstep(0.0,0.030,crack.back)*0.86+0.08;
        out_ = mix(out_,wall,crack.cover*gape);
        // The line on each face is a groove with one lit side.
        float lit = smoothstep(0.46,0.80,vn(vec2(crack.along*64.0,crack.id*3.0+2.0*crack.depth))+0.24*dot(crack.across,normalize(vec2(0.35,-1.0))));
        out_ = mix(out_,0.22*out_+lit*(0.95*W+0.80*max(far,out_)+caught),crack.edge*(0.46+0.34*gape));
      }
      if (chip.z>0.0) {
        vec3 far = skyAlong(vec3(d.xy+0.9*chip.xy,d.z),p.x);
        out_ = mix(out_,(0.45*far+0.18*W+0.5*caught)*(0.7+0.6*dot(chip.xy,vec2(0.35,-0.94))+0.3),0.72*chip.z);
      }
      if (shard.z>0.0) {
        // Broken edges take the light only where they face it.
        float lit = pow(clamp(0.5+shard.x+0.6*shard.y,0.0,1.0),2.0);
        out_ = mix(out_,0.16*out_+lit*(1.1*W+0.7*out_+caught),shard.z*(0.35+0.65*breach));
      }
      out_ *= 1.0+breach*(0.9*shard.y-0.12);
      // The pane's edge sits in the gasket's shade.
      out_ *= smoothstep(0.0, 0.012, edge);
      // Pressure bows the outer reflection away from the inner one.
      vec3 normal = normalize(vec3(pn*bow*(uStress*0.14+0.45*buckle)+shard.xy*0.7+chip.xy*chip.z*0.5+slope*0.22,1.0));
      vec3 r = reflect(d,normal);
      vec3 inner = X - d * (0.038/max(0.05,-d.z));
      float outerBand = throughSlit(X,r);
      float innerBand = throughSlit(inner,vec3(d.xy,-d.z));
      float dirt = smoothstep(0.5,0.85,vf(p*18.0))+0.25*fr;
      float aftX = X.x+r.x*(0.8-X.z)/max(0.01,r.z);
      vec3 slitSource = mix(aftLeft,aftRight,smoothstep(-0.30,0.30,aftX));
      vec3 refl = slitSource * (1.05*outerBand + 2.9*innerBand) * (1.0-0.32*dirt);
      refl += W*(0.055+dirt*0.22)+bounce*0.4;
      if (spray && uCabin.y>0.0) {
        vec3 reflected = filings(inner,vec3(d.xy,-d.z),terminal(),uShort.x,0.62);
        refl += reflected*uGauge.z*(2.65-0.84*dirt)*smoothstep(0.0,0.008,edge);
      }
      if (shaftsOn()) refl += (1.0-0.3*dirt)*(shaftMirror(X,r)+shaftMirror(inner,vec3(d.xy,-d.z)));
      else if (uBladeIs.x>0.5) refl += (1.0-0.3*dirt)*(bladeMirror(X,r)+bladeMirror(inner,vec3(d.xy,-d.z)));
      vec3 F = fres(vec3(0.038,0.043,0.052),abs(dot(d,normal)));
      vec3 tint = vec3(0.13,0.045,0.06)*exp(-edge*42.0);
      col = out_*(1.0-F-tint) + refl*F*uCabin.y;
    }
  }
  if (shaftsOn()) col += shaftVeil(d);
  else if (uBladeIs.x>0.5) col = bladesOver(col,d,mat2x3(uLook[0]*pixel*-dE.z,uLook[1]*pixel*-dE.z));
  if (uShort.y>0.0 && uShort.x>=0.0 && uShort.x<2.1) {
    vec3 pin = terminal();
    vec4 smoke = burntInsulation(d,pin,uShort.x,contact*uGauge.z,W);
    col = col*(1.0-smoke.a)+smoke.rgb;
    if (spray) col += filings(uEye,d,pin,uShort.x,0.0)*uGauge.z;
  }
  o = vec4(col, 1.0);
}`;
