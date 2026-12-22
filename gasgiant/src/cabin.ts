// The observation bay, in capsule metres. The window faces negative Z.
// Two layers on the window: what streams past against it, and what sticks on it.
// Under stress the pane bows and cracks; at the crush it shatters.
// Output: one RGBA16F target, linear light before the grade.
import { PANE } from './port.js';
import { ALARM_SECONDS } from './world.js';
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
uniform float uMeter;
uniform vec4 uShort;
uniform vec4 uSmoke;
uniform vec2 uCabin;
uniform float uPortGain, uFog;
uniform vec4 uFilmTrail;
uniform vec4 uWalk;
// Ice in the white deck, stress 0 to 1, the crush 0 to 1, the near fog's density.
uniform float uIce, uStress, uDamage, uCrush, uNear, uFlowTime;
uniform vec3 uEye;
uniform mat3 uLook;
uniform vec2 uTan, uShake;
// uFrame: 0 takes the window away, so the outside fills the screen.
uniform float uFrame;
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
const vec4 runs[12] = vec4[12](
  vec4(0.126,-0.185,sillTip),
  vec4(sillTip,lowerFork),
  vec4(-0.262,0.213,railTip),
  vec4(sillTip,0.079,-0.036),
  vec4(0.410,0.073,cheekTip),
  vec4(railTip,upperFork),
  vec4(railTip,-0.189,0.026),
  vec4(cheekTip,latch),
  vec4(lowerFork,-0.196,-0.049),
  vec4(cheekTip,0.138,0.147),
  vec4(upperFork,latch),
  vec4(latch,sillTip)
);
float wander(float u, float seed) {
  vec2 x = u*vec2(32.0,179.0);
  vec2 i = floor(x);
  float j = mix(h12(i.xx+seed),h12(i.xx+seed+1.0),fract(x.x));
  float chip = mix(h12(vec2(i.y,seed)),h12(vec2(i.y+1.0,seed)),fract(x.y));
  return 0.013*(j-0.5)+0.0021*(chip-0.5);
}
float cracks(vec2 p, float s, out vec2 dir, out float glint) {
  dir = vec2(0.0);
  glint = 0.0;
  float res = 0.0;
  for (int i = 0; i < 12; i++) {
    float stage = s-float(i);
    if (stage<=0.0) break;
    vec4 path = runs[i];
    vec2 axis = path.zw-path.xy;
    float len = length(axis);
    axis /= len;
    vec2 across = vec2(-axis.y,axis.x);
    vec2 q = p-path.xy;
    float u = dot(q,axis);
    float v = dot(q,across);
    if (u<0.0 || u>len || abs(v)>0.011) continue;
    v -= wander(u,float(i))*smoothstep(0.0,0.018,min(u,len-u));
    // A short arrest separates the initial snap from the run.
    float tip = len*(0.39*smoothstep(0.0,0.19,stage)+0.61*smoothstep(0.31,0.92,stage));
    float walk = i==0 ? uWalk.x : i==2 ? uWalk.y : i==4 ? uWalk.z : i==6 ? uWalk.w : 1.0;
    float creep = 0.48*smoothstep(0.0,0.33,walk)+0.19*smoothstep(0.39,0.54,walk)+0.33*smoothstep(0.69,1.0,walk);
    tip *= 0.65+0.35*creep;
    float width = (0.00094+0.00072*uStress)*(1.0-0.37*u/len);
    float line = (1.0-smoothstep(0.0,width,abs(v)))*smoothstep(-0.0005,0.001,tip-u);
    if (line>res) {
      res = line;
      dir = across*sign(v+1e-6);
      glint = (1.0-smoothstep(0.0,0.024,tip-u))*(1.0-smoothstep(0.8,1.0,stage));
      if (walk>0.0 && walk<1.0) glint = 0.65*(1.0-smoothstep(0.0,0.011,tip-u));
    }
  }
  return res;
}
// The inner ply parts from the loaded cheek. Adjacent pieces share a cut.
vec3 splinters(vec2 p, float front) {
  // Long slivers radiate from the loaded cheek.
  vec2 r = vec2(0.46,0.075)-p;
  vec2 q = vec2(12.0*length(r),23.0*atan(r.y,r.x));
  q += vec2(0.39*sin(q.y*1.74),0.18*sin(q.x*3.1));
  vec2 cell = floor(q), id = cell;
  float a = 10.0, b = 10.0;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {
    vec2 k = cell+vec2(float(x),float(y));
    vec2 d = k+0.12+0.76*h22(k)-q;
    float r = dot(d,d);
    if (r<a) { b=a; a=r; id=k; } else b=min(b,r);
  }
  return vec3(h22(id+8.7)-0.5,1.0-smoothstep(0.0,0.09,b-a))*front;
}
// Low delta: straight cheeks, clipped upper corners and a shallow keel.
float joinFaces(float a, float b) {
  float h = max(0.012-abs(a-b),0.0);
  return max(a,b) + h*h/0.048;
}
// The upper rail bows first. The right cheek folds underneath.
vec2 loadedPort(vec2 p, float z) {
  // The exposed return softens before the cold side of the compression band.
  if (uLoad.y>0.18 && p.y>0.0) {
    float joint = vn(vec2(p.x*15.0,2.7));
    float flow = smoothstep(0.18,1.0,uLoad.y)*smoothstep(0.0,0.135,p.y);
    float sag = 0.006+0.031*joint*joint+0.009*vn(vec2(p.x*42.0,1.8));
    p.y += flow*sag*(0.24+0.76*smoothstep(0.004,DEPTH,-z));
  }
  if (uLoad.z<=0.0) return p;
  float load = uLoad.z*(0.54+0.46*clamp(-z/DEPTH,0.0,1.0));
  float buckle = load*(1.0+0.72*step(0.00001,uCrush));
  float rail = 1.0-smoothstep(0.0,0.37,abs(p.x-0.092));
  float cheek = 1.0-smoothstep(0.0,0.18,abs(p.y-0.055));
  float kink = max(0.0,1.0-abs(p.x-0.092)/0.14);
  p.y += buckle*(0.062*rail+0.014+0.025*kink*step(0.64,uLoad.z))*clamp(p.y/INB.y,-0.47,1.0);
  p.x += buckle*(0.021+0.042*cheek)*clamp(p.x/INB.x,-0.5,1.0);
  return p;
}
float sdRecess(vec2 p, float z) {
  p = loadedPort(p,z);
  vec2 b = mix(OUTB, INB, clamp(-z/DEPTH,0.0,1.0));
  float side = abs(p.x)-b.x;
  float crown = p.y-b.y;
  float keel = -p.y-b.y;
  float cheek = joinFaces(side,(side+crown+0.082)*0.7071);
  float sill = joinFaces(keel,(keel+0.468*(side+0.344))*0.9058);
  return joinFaces(max(cheek,crown),sill);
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
float readout(vec2 p, bool pressure, bool thermal, bool units, float fault) {
  if (abs(p.y)>3.1) return 0.0;
  float value = pressure ? uGauge.x : thermal ? uGauge.w : abs(uGauge.y);
  // Only the display bus is corrupt. Warning logic still sees the real sensors.
  if (fault>0.0) value = fault<0.55 ? value*(0.83+0.72*fault) : floor(fault*(thermal ? 9999.0 : 999.0));
  float places = !pressure ? 0.0 : value < 9.995 ? 2.0 : value < 99.95 ? 1.0 : 0.0;
  float whole = floor(value*pow(10.0,places)+0.5);
  bool thousands = thermal && !units && whole>=1000.0;
  p += vec2(units ? (pressure ? 5.5 : thermal ? 1.5 : 3.5) : thousands ? 7.5 : 5.5,2.5);
  if (!units && !pressure && !thermal) {
    bool minus = uGauge.y <= -0.5;
    float pad = whole<10.0 ? 4.0 : whole<100.0 ? 2.0 : 0.0;
    p.x += pad-(minus ? 1.15 : 0.0);
    if (minus && abs(p.x-2.0*pad+1.35)<0.76 && abs(p.y-2.5)<0.24) return 1.0;
  }
  if (!units && places>0.0 && length(p-vec2(11.5-4.0*places,5.0))<0.38) return 1.0;
  int cell = int(floor(p.x/4.0));
  p.x -= float(cell)*4.0;
  int last = units ? (pressure ? 2 : thermal ? 0 : 1) : thousands ? 3 : 2;
  if (cell<0 || cell>last) return 0.0;
  int place = last-cell;
  float scale = place==3 ? 1000.0 : place==2 ? 100.0 : place==1 ? 10.0 : 1.0;
  if (!units && whole<scale && float(place)>places) return 0.0;
  int code = units ? (pressure ? 10 : 13)+cell : int(mod(floor(whole/scale),10.0));
  if (!units && fault>0.65) {
    float contact = h12(vec2(float(cell),floor(p.y)+fault));
    if (contact<0.23) return 0.0;
    if (contact>0.66) code = 8;
  }
  return engraving((p-vec2(0.4,0.0))*vec2(2.72,2.0),code,units);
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
  // PRESS, WARN, TEMP, MASTER, ALARM
  const int letters[24] = int[24](15,12,16,17,17, 19,11,12,20, 18,16,14,15,
    14,11,17,18,16,12, 11,21,11,12,14);
  int start = word==0 ? 0 : word==1 ? 5 : word==2 ? 9 : word==3 ? 13 : 19;
  int count = word==3 ? 6 : word==1 || word==2 ? 4 : 5;
  p.x = p.x/6.5 + float(count)*0.5;
  int i = int(floor(p.x));
  if (i<0 || i>=count || abs(p.y)>6.5) return 0.0;
  return engraving(vec2(fract(p.x)*10.0-2.0,p.y+5.0),letters[start+i],true);
}
// Recessed annunciators. Their light falls across the ceramic cheek.
vec3 instrument(vec3 liner, vec2 mm) {
  // Keep the arc contact at the top edge. Extend the recess down the cheek.
  mm.y -= 11.0;
  vec2 q = abs(mm)-vec2(20.0,51.0);
  float edge = length(max(q,0.0))+min(max(q.x,q.y),0.0)-3.0;
  bool master = uMeter>=3.0;
  vec3 lamp = (master ? vec3(1.0,0.045,0.012) : vec3(1.0,0.37,0.045))*uGauge.z*clamp(4.0-uMeter,0.0,1.0);
  // The recorded horn sounds for roughly 0.4 s every 0.8 s.
  if (master && uShort.y>0.0 && uShort.w<${ALARM_SECONDS}) {
    float beat = mod(uShort.w,0.8);
    lamp *= mix(0.055,1.25,1.0-smoothstep(0.16,0.24,abs(beat-0.37)));
  }
  if (uMeter>=1.0) {
    float mask = uMeter<2.0 ? 1.0-smoothstep(-10.0,24.0,mm.y) : 1.0;
    float spill = exp(-max(edge,0.0)/16.0)*(1.0-smoothstep(18.0,32.0,edge));
    liner += lamp*mask*(master ? 0.36 : 0.105)*spill;
  }
  if (edge>0.0) return liner;
  if (edge>-2.0) return liner*(0.22+1.3*exp(-abs(edge+1.2)*2.8));
  bool pressure = mm.y < -16.5;
  bool thermal = !pressure && mm.y < 16.5;
  vec2 row = mm-vec2(0.0,pressure ? -33.0 : thermal ? 0.0 : 33.0);
  vec3 dark = liner*0.33;
  if (uMeter>=4.0) {
    float soot = length((mm+vec2(0,48))*vec2(0.78,0.56));
    return dark*(0.18+0.82*smoothstep(3.0,23.0,soot+6.0*vn(mm*0.34)));
  }
  // A few bad samples per channel, then a last burst of scrambled telemetry.
  float tick = floor(uTime*8.0);
  float channel = pressure ? 1.0 : thermal ? 2.0 : 3.0;
  float fault = 0.0;
  if (uShort.y>0.0) {
    bool nearLimit = pressure ? uGauge.x>130.0 : thermal ? uGauge.w>725.0 : uMeter>=2.0;
    if (!master && nearLimit && mod(tick+channel*5.0,17.0)<3.0) fault = 0.05+0.84*h12(vec2(tick,channel));
    if (uMeter>3.12) fault = 0.68+0.31*h12(vec2(tick,channel));
  }
  vec3 phosphor = vec3(0.68,0.94,0.91)*uGauge.z;
  if (master && (uShort.w<${ALARM_SECONDS} || uMeter>3.0)) {
    float loss = uMeter-3.0;
    if (fault>0.0 && loss>0.12 && abs(row.y)<8.0) {
      float ghost = readout(row/vec2(2.28,2.5),pressure,thermal,false,fault);
      return dark+lamp*ghost*1.5;
    }
    if (loss>h12(floor(mm/vec2(6.5,3.0)))) return dark;
    // Raised triangular telltale and a single red, reverse-lit legend plate.
    vec2 a = vec2(abs(mm.x),mm.y+21.0);
    float tri = max(a.y-9.0,(a.x*1.72-a.y-11.0)*0.5);
    float icon = 1.0-smoothstep(0.6,1.45,abs(tri));
    icon = max(icon,1.0-smoothstep(0.8,1.5,min(traceLine(a,vec2(0,-3),vec2(0,2)),length(a-vec2(0,5.5)))));
    vec2 panel = abs(mm-vec2(0,12))-vec2(19.5,17.0);
    float plate = 1.0-smoothstep(-0.55,0.55,max(max(panel.x,panel.y),panel.x+panel.y+2.3));
    bool top = mm.y<12.0;
    float text = legend(vec2(mm.x*1.09,mm.y-(top ? 4.5 : 19.5)),top ? 3 : 4);
    float bus = (1.0-smoothstep(0.45,1.25,abs(mm.y-34.0)))*(1.0-smoothstep(12.0,13.0,a.x));
    return dark+lamp*(0.075+3.4*icon+2.4*plate*(1.0-text)+1.6*bus);
  }
  if ((pressure && uMeter>=1.0) || (thermal && uMeter>=2.0)) {
    bool header = row.y<0.0;
    float text = legend(row+vec2(0.0,header ? 7.5 : -7.5),header ? (pressure ? 0 : 2) : 1);
    vec2 lens = abs(row)-vec2(18.8,14.9);
    float face = max(max(lens.x,lens.y),lens.x+lens.y+2.0);
    float frame = 1.0-smoothstep(0.25,0.95,abs(face));
    float ink = header ? 2.0*(1.0-text) : 2.4*text;
    return dark+lamp*(frame+ink*(1.0-smoothstep(-0.65,0.0,face)));
  }
  bool units = row.y>3.0;
  float pitch = thermal && (uGauge.w>=999.5 || fault>0.0) ? 2.28 : 2.65;
  vec2 p = units ? (row-vec2(0.0,9.0))/vec2(1.95,1.55) : (row+vec2(0.0,5.0))/vec2(pitch,2.6);
  return dark+phosphor*(0.008+(units ? 0.78 : 1.38)*readout(p,pressure,thermal,units,fault));
}
// The window is an area light. Grooves spread its reflection across the grain.
vec3 shade(vec3 P, vec3 n, vec3 v, vec3 base, float rough, float metal, vec3 grainDir) {
  vec3 Lp = vec3(0.0, -0.13*smoothstep(520.0,575.0,uGauge.y), -DEPTH) - P;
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
  vec3 crossGrain = normalize(cross(n,grainDir));
  vec3 tangent = cross(crossGrain,n);
  float stretch = 1.0+0.62*metal;
  vec2 width = vec2(a/stretch,min(1.0,a*stretch));
  vec3 slope = vec3(vec2(dot(h,tangent),dot(h,crossGrain))/width,dot(n,h));
  float len2 = dot(slope,slope);
  float distribution = 1.0/(PI*width.x*width.y*len2*len2);
  vec3 spec = F * distribution * vis(nl, nv, a);
  vec3 diff = (1.0 - F) * (1.0 - metal) * base / PI;
  vec3 incident = mix(west,east,smoothstep(-0.36,0.36,P.x));
  vec3 c = incident * E * nl * (diff + spec) * PI;
  c += base * indirect(P) * (1.0 - 0.42 * metal);
  // Direct light from the rear opening. The recessed lip cuts off grazing light.
  vec3 back = vec3(0.35*uSlit.x,0.15+uSlit.w,0.8)-P;
  vec3 aftDir = back*inversesqrt(max(dot(back,back),0.0001));
  float across = abs(dot(aftDir.xy,vec2(-sin(uSlit.y),cos(uSlit.y))));
  float visible = max(0.0,aftDir.z-0.038*across/uSlit.z);
  float reach = 0.60*uSlit.z*visible/(0.045+dot(back,back));
  vec3 aft = mix(aftLeft,aftRight,smoothstep(-0.32,0.32,-back.x));
  c += aft*base*reach*max(0.0,dot(n,aftDir));
  // The port reflects in the brushed rim.
  vec3 r = reflect(-v,n);
  c += sideLight*throughSlit(P,r)*fres(f0,nv)*(1.0-rough)*0.4;
  float blur = rough*rough*0.34;
  vec2 port = P.xy + r.xy * (P.z + DEPTH) / max(0.01,-r.z);
  vec3 env = mix(west,east,smoothstep(-0.3,0.3,port.x))
    * (1.0-smoothstep(-blur,blur,sdRecess(port,-DEPTH))) * step(r.z,0.0);
  c += env * fres(f0,nv) * (1.0 - rough*0.75);
  return c;
}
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
  vec3 iron = fireRamp(0.22+0.43*uLoad.y)*uLoad.y*uGauge.z;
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
      float brush = vn(vec2(dot(P.xy,vec2(-g.y,g.x))*18.0,sdw*570.0));
      vec3 n = normalize(vec3(g*(slope+0.085*(brush-0.5)),1.0));
      vec3 base = vec3(0.37,0.4,0.42)*(0.84+0.32*brush);
      col = shade(P,n,v,base,0.5+0.15*brush,0.72,vec3(-g.y,g.x,0.0));
      col *= 1.0-0.85*slit(sdw-0.006,0.001)-0.6*slit(sdw-0.019,0.001);
      col += iron*exp(-sdw*105.0)*(0.16+0.4*brush);
    } else {
      vec3 n = wall.x == t ? vec3(-sign(d.x),0,0) : wall.y == t ? vec3(0,-sign(d.y),0) : vec3(0,0,-sign(d.z));
      vec3 x = n.x != 0.0 ? vec3(0,0,1) : vec3(1,0,0);
      vec3 y = abs(cross(x,n));
      vec2 q = vec2(dot(x,P),dot(y,P));
      float peel = vf(q*vec2(13.0,290.0));
      n = normalize(n+y*0.085*(peel-0.5));
      vec3 base = vec3(0.17,0.183,0.19)*(0.83+0.34*peel);
      // The wall curves into a recessed seat under the band.
      float seat = sdw-BZW;
      float roll = 1.0-smoothstep(0.0,0.048,seat);
      if (roll > 0.0) {
        vec2 radial = normalize(vec2(sdRecess(P.xy+vec2(0.001,0),0.0),sdRecess(P.xy+vec2(0,0.001),0.0))-sdw);
        n = normalize(n-vec3(radial,0.0)*roll*0.72);
      }
      col = shade(P,n,v,base,0.62+0.15*peel-0.08*roll,0.32,x);
      col *= 0.18+0.82*smoothstep(0.002,0.028,seat);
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
      vec2 g = normalize(vec2(sdRecess(Q.xy + vec2(1e-3, 0.0), Q.z) - s0, sdRecess(Q.xy + vec2(0.0, 1e-3), Q.z) - s0) + 1e-6);
      float deep = clamp(-Q.z / DEPTH, 0.0, 1.0);
      float z = -Q.z;
      float seam = min(abs(z-0.015),abs(z-0.103));
      float band = slit(seam,0.008);
      float rim = slit(seam-0.008,0.0015);
      float sill = slit(z-0.056,0.032);
      float bevel = 0.65*rim*sign(z-0.06)+0.4*slit(z-0.003,0.003);
      vec3 axis = vec3(-g.y,g.x,0.0);
      float along = dot(axis.xy,Q.xy);
      vec2 mill = vec2(along*17.0,z*425.0);
      float grain = 0.68*vn(mill)+0.32*vn(mill*vec2(3.1,2.2));
      vec3 n = normalize(vec3(-g,0.35+bevel+0.15*(grain-0.5)));
      vec3 base = mix(vec3(0.095,0.11,0.13),vec3(0.25,0.275,0.285),sill);
      base *= (0.79+0.42*grain)*(1.0-0.8*band);
      col = shade(Q,n,v,base,0.56+0.18*grain-0.22*rim,0.53-0.27*sill,axis);
      col += base*W*(0.03+0.36*deep)*(1.0-0.9*band);
      col *= (1.0-0.77*slit(seam,0.005))*(1.0+1.2*rim);
      col *= 0.12+0.88*(1.0-smoothstep(0.88,0.98,deep));
      // The liner turns into the dark seal on a polished edge.
      float returnLip = slit(z-0.094,0.002);
      col += W*returnLip*(0.04+0.12*grain)*(0.4+0.6*abs(g.y));
      col += W * (0.18*slit(z-0.112,0.0009)+0.025*exp(-abs(z-0.111)*105.0));
      if (uLoad.y>0.0) {
        float joint = vn(vec2(along*23.0,1.6))+0.32*grain-0.55*g.y;
        float contact = smoothstep(0.68,1.66,uLoad.y+0.57*joint);
        float heat = exp(-abs(z-0.112)*78.0)+0.15*exp(-seam*120.0);
        col += iron*(0.11+contact)*(heat+2.8*returnLip+0.68*rim);
        col += W*0.09*contact*sill*(0.62+0.55*grain);
      }
      if (contact.r>0.0) {
        vec3 toArc = terminal()-Q;
        float pool = pfPoint(0.0012,dot(toArc,toArc),0.00029,9.0);
        float incidence = max(0.0,dot(n,normalize(toArc)));
        float spec = ggx(max(0.0,dot(n,normalize(normalize(toArc)+v))),0.17);
        col += contact*pool*(0.24+incidence+0.45*spec)*uGauge.z*(0.28+0.72*grain)*(1.0-0.86*band);
      }
      if (Q.x>0.36 && abs(Q.y-0.037)<0.11) {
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
      // Hot pockets climb the pane from the uneven lower seal.
      float soak = uLoad.x;
      float wash = 0.0;
      float melt = 0.0, meniscus = 0.0;
      vec2 slope = vec2(0.0);
      if (soak>0.0) {
        vec2 hotAir = vec2(p.x*31.0,p.y*9.0-uTime*1.24);
        float stream = vn(hotAir*0.37+17.0);
        hotAir.x += 2.1*stream;
        vec2 eddy = vec2(vn(hotAir),vn(1.6*hotAir+9.0))-0.5;
        wash = soak*smoothstep(0.2,1.08,stream+0.35*soak-0.23*pn.y)
          *(1.0-smoothstep(0.015,0.105+0.066*soak,edge));
        uv += wash*vec2(0.031/uAsp,0.019)*(eddy+0.33*(vn(3.4*hotAir)-0.5));
        // Soft laminate hangs from the hot rail. The neck draws thin above
        // each rounded end. The same slope bends the view and the reflection.
        if (soak>0.22 && p.y>0.0) {
          float flow = smoothstep(0.22,1.0,soak)*smoothstep(0.0,0.074,p.y);
          float lane = p.x*14.0+0.15*vn(p*vec2(27.0,9.0));
          vec2 seed = h22(vec2(floor(lane),31.0));
          float x = (fract(lane)-0.3-0.4*seed.x)/14.0;
          flow *= smoothstep(0.14,0.61,seed.y);
          float reach = flow*(0.012+0.082*seed.y*seed.y);
          float bulb = flow*(0.004+0.007*seed.x);
          float y = edge-reach;
          float radius = bulb*(0.36+0.68*exp(-abs(y)*83.0))+0.018*flow*exp(-edge*65.0);
          vec2 delta = vec2(x,max(y,0.0));
          float skin = length(delta)-radius;
          melt = flow*(1.0-smoothstep(-0.003,0.003,skin));
          meniscus = flow*exp(-abs(skin)*650.0);
          slope = vec2(delta.x,-delta.y)*melt/max(0.002,radius);
          uv += vec2(0.047/uAsp,0.038)*slope;
          p.y += 0.014*melt;
        }
      }
      // Cracks bend the view along them; cracked facets each tilt their piece of it.
      vec2 cdir;
      float glint;
      float crack = cracks(p, min(uDamage + uShort.y*150.0*uCrush, 12.0), cdir, glint);
      float breach = uShort.y*step(0.00001+0.009*length(p-vec2(0.41,0.07)),uCrush);
      vec3 shard = vec3(0.0);
      if (breach>0.0) {
        shard = splinters(p,breach);
        uv += (shard.xy-0.42*pn*breach)*uCrush*8.0;
        crack = max(crack,shard.z);
      }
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
      if (uFilmTrail.x>0.0 && uFog>0.0) {
        // The cold spots stay fixed to the glass. Air draws their edges into trails.
        vec2 along = normalize(vec2(uFilmTrail.y,0.64))*uFilmTrail.w;
        float run = uFilmTrail.z;
        vec2 spot = p-along*(0.066*run);
        vec2 lane = vec2(dot(spot,along),dot(spot,vec2(-along.y,along.x)));
        float pool = vf(spot*14.0+1.8*vn(p*6.5)+floor((-uGauge.y+293.0)/26.0)*4.3);
        float streak = vf(lane*vec2(18.0,106.0)+vec2(1.7*run,0.0));
        float bead = smoothstep(0.57,0.82,pool+0.49*(streak-0.5)+0.12*(fr-0.5));
        vec3 soft = textureLod(uBok,clamp(at,0.001,0.999),0.0).rgb;
        out_ = mix(out_,0.83*soft+0.86*W+0.065*uGauge.z,bead*min(0.89,uFog));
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
      vec3 backlight = mix(vec3(1.0,0.095,0.008),vec3(1.0,0.52,0.105),wash);
      if (soak>0.0) {
        // A scalloped heat front advances through the laminate.
        float front = edge-soak*(0.008+0.034*vf(p*21.0)+0.011*fr-0.014*pn.y);
        float skin = 1.0-smoothstep(-0.009,0.018,front);
        float rim = exp(-abs(front)*390.0);
        out_ *= 1.0-0.48*soak*skin-0.32*melt;
        out_ += uGauge.z*backlight*soak*(skin*(0.32+1.8*wash)+1.8*rim+0.15*wash);
        out_ += uGauge.z*(backlight*0.38*melt+vec3(1.0,0.48,0.12)*meniscus*(0.92-0.74*slope.x));
      }
      vec3 lip = W*0.72+bounce+hot*1.15+lamp*uGauge.z*falloff;
      // The fresh split reflects a sliver of the passing cloud.
      lip += out_*(0.9+0.95*(1.0-smoothstep(1.0,4.0,uDamage)));
      lip += (W+out_)*glint*2.4;
      lip += backlight*uGauge.z*(1.3*wash+2.6*soak*smoothstep(756.0,935.0,uGauge.x));
      lip += vec3(1.0,0.42,0.085)*uGauge.z*9.0*breach;
      out_ = mix(out_,out_*0.18+lip*max(0.0,0.26+1.3*fr+0.6*cdir.x),crack);
      out_ += breach*lip*(0.12+0.23*shard.y);
      // The pane's edge sits in the gasket's shade.
      out_ *= smoothstep(0.0, 0.012, edge);
      // Pressure bows the outer reflection away from the inner one.
      vec3 normal = normalize(vec3(pn*bow*(uStress*0.14+0.45*buckle)+shard.xy*0.7+cdir*crack*0.18+slope*0.72,1.0));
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
      vec3 F = fres(vec3(0.038,0.043,0.052),abs(dot(d,normal)));
      vec3 tint = vec3(0.13,0.045,0.06)*exp(-edge*42.0);
      col = out_*(1.0-F-tint) + refl*F*uCabin.y;
      // The failure front crosses the pane from the right.
      if (breach>0.0) {
        float release = 0.009+0.009*shard.x+0.017*length(p-vec2(0.37,0.05));
        if (uCrush>=release) col = outside(vUv+uShake);
      }
    }
  }
  if (uShort.y>0.0 && uShort.x>=0.0 && uShort.x<2.1) {
    vec3 pin = terminal();
    vec4 smoke = burntInsulation(d,pin,uShort.x,contact*uGauge.z,W);
    col = col*(1.0-smoke.a)+smoke.rgb;
    if (spray) col += filings(uEye,d,pin,uShort.x,0.0)*uGauge.z;
  }
  o = vec4(col, 1.0);
}`;
