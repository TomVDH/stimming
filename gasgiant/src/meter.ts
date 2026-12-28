// The two meters on trial. Each has a light at its back.
// Blades: an iron casting, left of the window. Each blade turns on edge at its own step.
// Shafts: three slots cut into the right wall. Light stands in them like water.

export const BLADES = 20;
const SPRING = 210, DAMP = 9;
const ramp = (x: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };
// The share of each channel that stands open, on a log scale and a straight one.
export const hullLevel = (pressure: number) => Math.min(1, Math.log10(1 + Math.max(0, pressure)) / Math.log10(1001));
export const gasLevel = (kelvin: number) => Math.max(0, Math.min(1, kelvin / 1200));

// The coolant boils away as the gas heats.
export const coolantLevel = (kelvin: number) => 1 - ramp(kelvin, 380, 1230) ** 2;

export interface MeterState { at: Float32Array; v: Float32Array; level: Float32Array; rise: Float32Array; tilt: number; swing: number; fall: number; dev: number; bend: number; tear: number; glow: number }
export const makeMeter = (): MeterState => ({ at: new Float32Array(2 * BLADES), v: new Float32Array(2 * BLADES), level: new Float32Array(3), rise: new Float32Array(3), tilt: 0, swing: 0, fall: -1, dev: -1, bend: 0, tear: 0, glow: 1 });

// lean is the light's true level across a shaft, as a slope. shake is the hull's.
// dead says that the electrical short has passed.
export interface MeterLoad { hull: number; kelvin: number; peak: number; cheek: number; short: number; lean: number; shake: number; dead: boolean; soft: boolean }
// Where blade i of a channel comes to rest. Bent blades stick part of the way.
export function bladeRest(i: number, channel: number, level: number, bend: number) {
  const open = Math.max(0, Math.min(1, level * BLADES - i)), r = hash(i + 31 * channel);
  return r > 0.72 ? open * (1 - 0.42 * bend) : open;
}
// The preview runs the load to the break in 3.4 s and holds it.
export const PREVIEW_SECONDS = 9;
// Moves the load, the damage and the lamp on. Both meters share them.
function stepLoad(b: MeterState, dt: number, load: MeterLoad): { pressure: number; kelvin: number; peak: number; dead: boolean; moving: boolean } {
  let pressure = load.hull, { kelvin, peak, cheek, dead } = load;
  if (b.dev >= 0) {
    b.dev += dt;
    if (b.dev >= PREVIEW_SECONDS) { b.dev = -1; return stepLoad(b, dt, load); }
    const k = ramp(b.dev, 0, 3.4);
    pressure += (900 - pressure) * k; kelvin += (1150 - kelvin) * k;
    dead ||= b.dev > 0.8;
    peak = Math.max(peak, pressure); cheek = Math.max(cheek, ramp(b.dev, 3.4, 3.62));
  }
  b.bend = load.soft ? 0 : ramp(peak, 560, 790);
  b.tear = load.soft ? 0 : cheek;
  if (b.tear <= 0) b.fall = -1;
  else if (b.fall < 0) b.fall = dt > 0 ? 0 : 60;
  else b.fall = Math.min(60, b.fall + dt);
  // The lamp dips once when the supply shorts and once when the wall breaks.
  const dip = (age: number) => age >= 0 && age < 2 ? 0.8 * Math.exp(-age * 5) : 0;
  b.glow = load.soft ? 1 : 1 - Math.max(dip(load.short), dip(b.fall));
  return { pressure, kelvin, peak, dead, moving: b.dev >= 0 || (b.fall >= 0 && b.fall < 6) || b.glow < 0.99 };
}
// Small steps keep a spring stable at a low frame rate.
function spring(at: number, v: number, to: number, stiff: number, damp: number, dt: number) {
  for (let n = Math.ceil(dt / 0.012), s = dt / n; n > 0; n--) { v += (stiff * (to - at) - damp * v) * s; at += v * s; }
  return [at, v];
}
// Steps the blades and says whether they still move. A zero dt sets them at rest.
export function stepBlades(b: MeterState, dt: number, load: MeterLoad) {
  let { pressure, kelvin, moving } = stepLoad(b, dt, load);
  const levels = [hullLevel(pressure), gasLevel(kelvin)];
  for (let k = 0; k < b.at.length; k++) {
    const channel = k < BLADES ? 0 : 1, to = bladeRest(k % BLADES, channel, levels[channel], b.bend);
    if (dt <= 0 || load.soft) { b.at[k] = to; b.v[k] = 0; continue; }
    [b.at[k], b.v[k]] = spring(b.at[k], b.v[k], to, SPRING, DAMP, dt);
    if (Math.abs(b.v[k]) > 0.01 || Math.abs(to - b.at[k]) > 0.002) moving = true;
  }
  return moving;
}
// The right cheek's fold crosses the shafts at this share of their height.
export const SHAFT_BREAK = 0.58;
// Where the light of each shaft goes as the pod fails, or -1 while it still reads.
// The short empties the coolant. The gas light leaks at 665 bar and is lost at 770.
// The pressure light runs out through the fold.
export function shaftLoss(k: number, dead: boolean, peak: number, fall: number) {
  if (k === 2 && dead) return 0;
  if (k === 1 && peak >= 770) return 0;
  if (fall >= 0) return Math.max(0, SHAFT_BREAK * Math.exp(-Math.max(0, fall - 0.35) / 1.3) - 0.01);
  return k === 1 && peak >= 665 ? 0.38 : -1;
}
// Steps the light in the shafts. It rises slowly, runs past its mark and sloshes.
export function stepShafts(b: MeterState, dt: number, load: MeterLoad) {
  let { pressure, kelvin, peak, dead, moving } = stepLoad(b, dt, load);
  const marks = [hullLevel(pressure), gasLevel(kelvin), coolantLevel(kelvin)];
  for (let k = 0; k < 3; k++) {
    const loss = shaftLoss(k, dead, peak, b.fall), to = loss < 0 ? marks[k] : Math.min(marks[k], loss);
    if (dt <= 0 || load.soft) { b.level[k] = to; b.rise[k] = 0; continue; }
    if (loss >= 0 && b.level[k] > to) {
      // Escaping light runs out without a slosh.
      b.level[k] = to + (b.level[k] - to) * Math.exp(-dt / (b.fall >= 0 ? 0.10 : 0.75)); b.rise[k] = 0;
    } else [b.level[k], b.rise[k]] = spring(b.level[k], b.rise[k], to, 26, 3.4, dt);
    b.level[k] = Math.max(0, Math.min(1, b.level[k]));
    if (Math.abs(b.rise[k]) > 0.002 || Math.abs(to - b.level[k]) > 0.0008) moving = true;
  }
  const lean = Math.max(-0.35, Math.min(0.35, load.lean));
  if (dt <= 0 || load.soft) { b.tilt = load.soft ? 0 : lean; b.swing = 0; return moving; }
  // A jolt throws the light against one side.
  if (load.shake > 0.05) b.swing += (b.swing < 0 ? -1 : 1) * load.shake * 9 * dt;
  [b.tilt, b.swing] = spring(b.tilt, b.swing, lean, 60, 1.9, dt);
  b.tilt = Math.max(-0.6, Math.min(0.6, b.tilt));
  return moving || Math.abs(b.swing) > 0.01 || Math.abs(lean - b.tilt) > 0.003;
}
// How far the two loose blades have dropped, and their swing.
export function bladeHang(b: MeterState) {
  const t = Math.max(0, b.fall), swing = (delay: number, rate: number) => { const s = Math.max(0, t - delay); return 0.55 * Math.exp(-1.1 * s) * Math.sin(rate * s); };
  return [ramp(t, 0.02, 0.30), swing(0.26, 7.3), ramp(t, 0.10, 0.52), swing(0.48, 6.1)];
}

// GLSL. Lengths in the casting are millimetres: x towards the pane, y up, z out of the wall.
export const BLADE_UNIFORMS = /* glsl */`
uniform vec4 uBlade[${BLADES / 2}];
// 0 none, 1 blades, 2 shafts. Then bend, tear and the lamp.
// For the shafts, uBlade[0] holds three levels and the surface's slope.
uniform vec4 uBladeIs;
uniform vec4 uBladeHang;`;
// The meters' middle on the left wall, and the height of the shafts' break, in metres.
// The right wall is its mirror.
export const SHAFT_CUT_GLSL = /* glsl */`const vec3 METER_SEAT = vec3(-0.4378,0.0395,-0.056);
const float SHAFT_TALL = 98.0, SHAFT_CUT = 0.055;`;
export const BLADE_GLSL = /* glsl */`
const vec3 BLADE_X = vec3(0.38302,0.0,-0.92374), BLADE_Z = vec3(0.92374,0.0,0.38302);
// 0 iron, 1 a blade, 2 the lamp.
float bladeKind;
vec3 bladeAt;
vec3 bladeLocal(vec3 v) { return vec3(dot(v,BLADE_X),v.y,dot(v,BLADE_Z)); }
vec3 bladeWorld(vec3 v) { return BLADE_X*v.x+vec3(0.0,v.y,0.0)+BLADE_Z*v.z; }
// The casting rides on the wall as the frame bends.
vec3 bladeSeat() {
  vec3 seat = METER_SEAT;
  vec2 p = seat.xy+(seat.xy-loadedPort(seat.xy,seat.z));
  p += seat.xy-loadedPort(p,seat.z);
  return vec3(p,seat.z);
}
float bladeHash(float x) { return fract(sin(x*127.1+3.3)*43758.5453); }
float bladeOpen(int i) {
  vec4 v = uBlade[i/4];
  return dot(v,vec4(equal(ivec4(i-4*(i/4)),ivec4(0,1,2,3))));
}
float bladeBox(vec3 p, vec3 b, float r) { vec3 q = abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
vec2 bladeTurn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c*p.x+s*p.y,c*p.y-s*p.x); }
void bladePut(inout float d, float e, float kind) { if (e<d) { d = e; bladeKind = kind; } }
float bladeMap(vec3 p) {
  float tear = uBladeIs.z, bend = uBladeIs.y, d = 1e5;
  vec3 q = p-tear*vec3(1.0,-3.0,5.0);
  q += tear*vec3(0.045*q.y,-0.045*q.x-0.05*q.z,0.05*q.y);
  bladeAt = q;
  vec3 h = abs(q-vec3(0.0,0.0,15.0))-vec3(29.0,86.0,15.0);
  float shell = max(max(h.x,max(h.y,h.z)),0.7071*max(h.x+h.z,max(h.y+h.z,h.x+h.y))+1.55);
  float wide = max(abs(q.x+11.0)-12.0,abs(q.y)-78.0), narrow = max(abs(q.x-20.0)-4.0,abs(q.y)-78.0);
  float mouth = min(max(wide,3.0-q.z)-max(0.0,min(3.0,q.z-26.5))*0.8,max(narrow,3.0-q.z)-max(0.0,min(2.0,q.z-28.0))*0.8);
  float rip = 1e5;
  if (tear>0.0) {
    float path = q.y-21.0-0.5*q.x-9.0*(vn(vec2(q.x*0.10+14.0,q.z*0.04+3.0))-0.5)-2.2*(vn(vec2(q.x*0.55+30.0,q.z*0.30))-0.5);
    rip = (abs(path)-tear*(0.9+0.075*(q.x+29.0)))*0.75;
  }
  bladePut(d,max(shell,max(-mouth,-rip)),0.0);
  bladePut(d,max(min(wide,narrow),abs(q.z-3.6)-0.6),2.0);
  // The strip between the channels parts their distances.
  int channel = q.x>8.5 ? 1 : 0;
  float x = channel==0 ? -11.0 : 20.0, w = channel==0 ? 11.6 : 3.7, base = floor((q.y+78.0)/7.8);
  for (int j=-1; j<=1; j++) {
    float i = base+float(j);
    if (i<0.0 || i>${BLADES - 1}.0) continue;
    if (tear>0.0 && channel==0 && (i==11.0 || i==12.0)) continue;
    float id = i+31.0*float(channel), r = bladeHash(id);
    vec3 s = q-vec3(x,-74.1+7.8*i,18.0);
    float tilt = r>0.72 ? (r-0.86)*0.9*bend : 0.0;
    if (r>0.35) { tilt += tear*(bladeHash(id+7.0)-0.5)*(channel==0 ? 0.75 : 0.5); s.y += tear*3.0*bladeHash(id+9.0); }
    s.xy = bladeTurn(s.xy,tilt);
    s.yz = bladeTurn(s.yz,1.32*bladeOpen(int(i)+${BLADES}*channel));
    bladePut(d,0.8*bladeBox(s,vec3(w,3.75,0.75-0.35*smoothstep(1.5,3.75,abs(s.y))),0.25),1.0);
  }
  if (tear>0.0) {
    // Two blades leave their slots and hang in the mouth.
    vec4 k = uBladeHang;
    vec3 s = q-mix(vec3(-11.0,19.5,18.0),vec3(-3.0,-2.0,35.0),k.x);
    s.xy = bladeTurn(s.xy,1.12*k.x+k.y);
    s.xz = bladeTurn(s.xz,0.5*k.x);
    bladePut(d,0.8*bladeBox(s,vec3(11.6,3.75,0.6),0.25),1.0);
    s = q-mix(vec3(-11.0,11.7,18.0),vec3(-15.0,-61.0,33.0),k.z);
    s.xy = bladeTurn(s.xy,-0.34*k.z+0.6*k.w);
    s.yz = bladeTurn(s.yz,0.7*k.z);
    bladePut(d,0.8*bladeBox(s,vec3(11.6,3.75,0.6),0.25),1.0);
  }
  return d;
}
// Where a ray enters and leaves the space the casting can fill.
vec2 bladeBounds(vec3 a, vec3 r) {
  vec3 i = 1.0/(r+vec3(1e-6)), m = (vec3(-34.0,-94.0,-1.0)-a)*i, n = (vec3(38.0,94.0,48.0)-a)*i;
  vec3 lo = min(m,n), hi = max(m,n);
  return vec2(max(0.0,max(lo.x,max(lo.y,lo.z))),min(hi.x,min(hi.y,hi.z)));
}
bool bladeMarch(vec3 a, vec3 r, out float t) {
  vec2 span = bladeBounds(a,r);
  t = span.x;
  float far = span.y;
  for (int k=0; k<72; k++) {
    if (t>=far) return false;
    float d = bladeMap(a+r*t);
    if (d<0.03) return true;
    t += max(d,0.03);
  }
  return false;
}
// The grade cools as the gas heats, so the lamp warms to match.
vec3 bladeLamp() { return mix(vec3(2.35,1.70,1.22),vec3(2.55,1.42,0.66),smoothstep(780.0,1080.0,uGauge.w))*uGauge.z*uBladeIs.w; }
// Digits cut into the strip between the channels, at each decade.
float bladeScale(vec2 p) {
  float cut = 0.0;
  for (int k=0; k<4; k++) {
    float y = min(76.0,-78.0+156.0*log(1.0+pow(10.0,float(k)))/log(1001.0));
    vec2 q = p-vec2(8.5,y);
    if (abs(q.y)>5.5 || abs(q.x)>5.2) continue;
    cut = max(cut,1.0-smoothstep(0.15,0.55,abs(q.y+2.6)));
    float count = float(k+1), at = q.x/2.3+0.5*count, n = floor(at);
    if (n<0.0 || n>=count) continue;
    cut = max(cut,engraving(vec2((at-n)*7.6-0.8,(3.7-q.y)*2.2),n<0.5 ? 1 : 0,true));
  }
  return cut;
}
// p is the hit in the casting's millimetres. seat is its origin in the cabin.
vec3 bladeShade(vec3 p, vec3 seat, vec3 d) {
  bladeMap(p);
  float kind = bladeKind;
  vec3 q = bladeAt;
  if (kind>1.5) return bladeLamp()*(0.86+0.14*smoothstep(0.0,3.0,78.0-abs(q.y)));
  vec2 e = vec2(0.07,-0.07);
  vec3 n = normalize(e.xyy*bladeMap(p+e.xyy)+e.yyx*bladeMap(p+e.yyx)+e.yxy*bladeMap(p+e.yxy)+e.xxx*bladeMap(p+e.xxx));
  vec3 P = seat+0.001*bladeWorld(p), world = bladeWorld(n);
  float wear = 0.6*vn(q.xy*0.22+40.0)+0.4*vn(q.xy*1.7+90.0), grain = kind>0.5 ? vn(vec2(q.x*0.25+9.0,q.y*7.0+200.0)) : vn(vec2(q.x*7.0+70.0,q.y*0.25+30.0));
  Skin m;
  m.diffuse = vec3(0.105,0.102,0.098)*(0.7+0.6*wear);
  m.f0 = vec3(0.36,0.345,0.32)*(0.72+0.45*grain);
  m.rough = 0.40+0.16*wear;
  m.brush = 0.7;
  bool deep = q.z<29.0 && abs(q.x)<27.5 && abs(q.y)<83.0;
  vec3 c;
  if (deep) {
    // The mouth's own wall shades the channel from the pane.
    vec3 to = normalize(bladeLocal(vec3(0.05,0.03,-0.123)-P));
    float t = 1.2, sun = 1.0;
    for (int k=0; k<7; k++) { float h = bladeMap(p+n*0.3+to*t); sun = min(sun,5.0*h/t); t += clamp(h,1.5,9.0); if (sun<0.02 || t>40.0) break; }
    m.open = (0.12+0.88*clamp(sun,0.0,1.0))*mix(0.22,1.0,smoothstep(5.0,29.0,q.z));
    c = shade(P,world,-d,m,BLADE_X,false)+west*(m.diffuse+0.5*m.f0)*(0.10+0.45*max(0.0,dot(n,to)))*m.open;
  } else {
    m.open = 1.0;
    if (n.z>0.7 && abs(q.x-8.5)<5.5) { float cut = bladeScale(q.xy); m.diffuse *= 1.0-0.85*cut; m.f0 *= 1.0-0.85*cut; }
    c = shade(P,world,-d,m,kind>0.5 ? BLADE_X : vec3(0.0,1.0,0.0),true);
  }
  if (deep) {
    // The lamp lights the backs of the blades and the walls beside open ones.
    int i = int(clamp(floor((q.y+78.0)/7.8),0.0,${BLADES - 1}.0));
    float open = bladeOpen(i+(q.x>8.5 ? ${BLADES} : 0));
    float reach = clamp(0.62-0.55*n.z,0.0,1.0)*exp(-max(0.0,q.z-4.0)/11.0)*mix(0.05,1.0,open);
    c += bladeLamp()*reach*(2.2*m.diffuse+0.95*m.f0);
  }
  return c;
}
// The lit channels as a mirror sees them, from P along r.
vec3 bladeMirror(vec3 P, vec3 r) {
  vec3 a = 1000.0*bladeLocal(P-bladeSeat()), d = bladeLocal(r);
  if (d.z>-0.02) return vec3(0.0);
  vec2 p = a.xy+d.xy*((26.0-a.z)/d.z);
  float wide = max(abs(p.x+11.0)-12.0,abs(p.y)-78.0), narrow = max(abs(p.x-20.0)-4.0,abs(p.y)-78.0);
  if (min(wide,narrow)>0.0) return vec3(0.0);
  float row = (p.y+78.0)/7.8, i = clamp(floor(row),0.0,${BLADES - 1}.0);
  float open = bladeOpen(int(i)+(p.x>8.5 ? ${BLADES} : 0));
  if (uBladeIs.z>0.5 && p.x<8.5 && (i==11.0 || i==12.0)) return bladeLamp();
  return bladeLamp()*smoothstep(0.25,1.0,open)*(1.0-smoothstep(0.30,0.44,abs(row-i-0.5)));
}
// The wall's light where the casting shades it. l is on the wall, in millimetres.
float bladeShadow(vec2 l) {
  vec2 e = max(abs(l)-vec2(29.0,86.0),0.0);
  float far = max(0.0,-29.0-l.x), side = 1.0-smoothstep(0.0,14.0+0.5*far,e.y);
  return (1.0-0.65*exp(-length(e)/3.5))*(1.0-0.80*exp(-far/20.0)*side*step(l.x,-29.0));
}
// Draws the casting over col. step_ holds one pixel's width across and up.
vec3 bladesOver(vec3 col, vec3 d, mat2x3 step_) {
  vec3 seat = bladeSeat(), a = 1000.0*bladeLocal(uEye-seat), r = bladeLocal(d);
  if (r.z>-0.02) return col;
  vec2 p = a.xy+r.xy*((26.0-a.z)/r.z);
  // The bright channels bleed into the lens.
  float top = -78.0+156.0*log(1.0+uGauge.x)/log(1001.0);
  float gap = length(vec2(max(0.0,abs(p.x+11.0)-12.0),max(0.0,max(p.y-top,-78.0-p.y))));
  vec3 veil = bladeLamp()*(0.050*exp(-gap/6.0)+0.016*exp(-gap/26.0));
  vec2 span = bladeBounds(a,r);
  if (span.x>=span.y) return col+veil;
  vec3 sum = vec3(0.0);
  for (int k=0; k<4; k++) {
    vec2 o = vec2((k&1)==0 ? -0.25 : 0.25,(k&2)==0 ? -0.25 : 0.25)+vec2((k&2)==0 ? 0.125 : -0.125,(k&1)==0 ? -0.125 : 0.125);
    vec3 dk = normalize(d+step_*o), rk = bladeLocal(dk);
    float t;
    sum += bladeMarch(a,rk,t) ? bladeShade(a+rk*t,seat,dk) : col;
  }
  return 0.25*sum+veil;
}
/* Shafts. x and y lie on the wall in millimetres, and z goes into it below 0. */
const float SHAFT_FRONT = 5.0, SHAFT_DEEP = 26.0;
bool shaftsOn() { return uBladeIs.x>1.5; }
vec3 shaftLocal(vec3 v) { return bladeLocal(vec3(-v.x,v.yz)); }
// The master alarm turns the light red and beats with the horn.
vec3 shaftLamp() {
  vec3 c = bladeLamp();
  if (uMeter<3.0) return c;
  if (uMeter>=4.0) return 0.90*c;
  float beat = 0.55;
  if (uShort.y>0.0 && uShort.w<ALARM_FOR) beat = mix(0.22,1.0,1.0-smoothstep(0.16,0.24,abs(mod(uShort.w,0.8)-0.37)));
  return vec3(4.4,0.26,0.08)*uGauge.z*beat*(1.0-0.85*(uMeter-3.0));
}
// Each shaft's middle and half width: pressure, gas heat and coolant.
vec2 shaftAt(int i) { return i==0 ? vec2(-13.5,5.6) : i==1 ? vec2(4.0,4.0) : vec2(17.5,2.1); }
float shaftLevel(int i) { vec4 v = uBlade[0]; return (i==0 ? v.x : i==1 ? v.y : v.z)<0.012 ? -1e3 : -SHAFT_TALL+2.0*SHAFT_TALL*(i==0 ? v.x : i==1 ? v.y : v.z); }
// Height over the break, along the same path as the crack in the ceramic.
float shaftPath(vec2 p) {
  float z = 0.056+0.00092374*p.x;
  return p.y-1000.0*(SHAFT_CUT-METER_SEAT.y)-12.0*(vn(vec2(z*62.0,3.1))-0.5)-3.5*(vn(vec2(z*330.0,8.2))-0.5);
}
// The light is brightest at its surface. Under load it fades in slow drifts.
vec3 shaftGlow(int i, float below) {
  float patchy = vn(vec2(0.040*below+9.0*float(i),0.30*uTime+4.0*float(i)));
  return shaftLamp()*(0.30+0.95*exp(-max(0.0,below)/36.0))*(1.0-0.66*uBladeIs.y*smoothstep(0.28,0.78,patchy));
}
// What a ray meets inside shaft i. p is where it enters, from the shaft's middle.
vec3 shaftInside(int i, float w, vec2 p, vec3 r, float top, float slope) {
  float side = ((r.x>0.0 ? w : -w)-p.x)/(abs(r.x)<1e-4 ? 1e-4 : r.x);
  float end = ((r.y>0.0 ? SHAFT_TALL : -SHAFT_TALL)-p.y)/(abs(r.y)<1e-4 ? 1e-4 : r.y);
  float wall = min(side,end), front = -SHAFT_FRONT/r.z;
  vec2 q = p+r.xy*front;
  float surface = top+slope*q.x;
  if (front<wall) {
    if (q.y<=surface) return shaftGlow(i,surface-q.y);
    // Past the front, the ray can still fall on the light from above.
    float dip = r.y-slope*r.x, fall = dip<0.0 ? (top+slope*p.x-p.y)/dip : 1e5, back = -SHAFT_DEEP/r.z;
    if (fall<min(wall,back)) return 1.25*shaftGlow(i,0.0);
    wall = min(wall,back);
  }
  vec3 h = vec3(p,0.0)+r*wall;
  float over = h.y-top-slope*h.x;
  vec3 lit = over>0.0 ? 0.42*exp(-over/20.0)*shaftGlow(i,0.0) : 0.50*shaftGlow(i,-over);
  // Daylight reaches only the lip.
  return 0.58*lit+0.20*east*exp(h.z/6.0);
}
// Cuts the shafts into the ceramic. rest is the point on the unbent wall.
vec3 shaftsIn(vec3 col, vec3 rest, vec3 d, vec3 across, vec3 up) {
  vec3 l = 1000.0*bladeLocal(vec3(-rest.x,rest.yz)-METER_SEAT), r = shaftLocal(d);
  if (abs(l.x)>36.0 || abs(l.y)>SHAFT_TALL+3.0 || r.z>-0.02) return col;
  vec3 ax = 1000.0*shaftLocal(across), ay = 1000.0*shaftLocal(up);
  vec2 stepX = ax.xy-r.xy*ax.z/r.z, stepY = ay.xy-r.xy*ay.z/r.z;
  float tear = uBladeIs.z, slope = uBlade[0].w;
  vec3 sum = vec3(0.0);
  for (int k=0; k<4; k++) {
    vec2 o = vec2((k&1)==0 ? -0.25 : 0.25,(k&2)==0 ? -0.25 : 0.25)+vec2((k&2)==0 ? 0.125 : -0.125,(k&1)==0 ? -0.125 : 0.125);
    vec2 p = l.xy+stepX*o.x+stepY*o.y;
    float path = tear>0.0 ? shaftPath(p) : -1.0;
    bool past = path>0.0;
    // The upper wall has slipped sideways off the lower one.
    if (past) p.x += 2.0*tear;
    vec3 c = col;
    float lip = 1e5;
    for (int i=0; i<3; i++) {
      vec2 at = shaftAt(i);
      float e = max(abs(p.x-at.x)-at.y,abs(p.y)-SHAFT_TALL);
      if (e<0.0) { c = shaftInside(i,at.y,vec2(p.x-at.x,p.y),r,past ? -1e3 : shaftLevel(i),slope); lip = -1.0; break; }
      lip = min(lip,e);
      // The ground edge catches the light that stands behind it.
      if (e<0.8 && !past) c += 0.12*shaftLamp()*smoothstep(8.0,-8.0,p.y-shaftLevel(i));
    }
    if (lip>0.0) {
      // Ten fine cuts mark the pressure shaft.
      float tick = abs(mod(p.y+SHAFT_TALL+9.8,19.6)-9.8);
      if (tick<0.28 && p.x>-26.0 && p.x<-20.8) c *= 0.22;
      if (tear>0.0) {
        float reach = exp(-max(0.0,abs(p.x)-22.0)/5.0);
        // The leak dies as the shaft behind it empties.
        c += tear*reach*clamp(uBlade[0].x/0.5,0.06,1.0)*shaftLamp()*(0.85*exp(-abs(path)/0.5)+0.07*exp(-abs(path)/7.0));
      }
    }
    // The short leaves soot round its contact.
    if (uMeter>=4.0) c *= 1.0-0.86*exp(-length((p-vec2(1.0,34.0))*vec2(0.9,0.55))/(5.0+5.0*vn(p*0.22+60.0)));
    sum += c;
  }
  return 0.25*sum;
}
// The lit shafts as a mirror sees them, from P along r.
vec3 shaftMirror(vec3 P, vec3 r) {
  vec3 a = 1000.0*bladeLocal(vec3(-P.x,P.yz)-METER_SEAT), d = shaftLocal(r);
  if (d.z>-0.02) return vec3(0.0);
  vec2 p = a.xy+d.xy*((-SHAFT_FRONT-a.z)/d.z), lip = a.xy-d.xy*a.z/d.z;
  if (max(abs(p.y),abs(lip.y))>SHAFT_TALL) return vec3(0.0);
  for (int i=0; i<3; i++) {
    vec2 at = shaftAt(i);
    if (max(abs(p.x-at.x),abs(lip.x-at.x))<at.y && p.y<shaftLevel(i)) return shaftGlow(i,shaftLevel(i)-p.y);
  }
  return vec3(0.0);
}
// The lit shafts bleed into the lens.
vec3 shaftVeil(vec3 d) {
  vec3 a = 1000.0*bladeLocal(vec3(-uEye.x,uEye.yz)-METER_SEAT), r = shaftLocal(d);
  if (r.z>-0.02) return vec3(0.0);
  vec2 p = a.xy-r.xy*a.z/r.z;
  float top = shaftLevel(0), gap = length(vec2(max(0.0,abs(p.x+13.5)-5.6),max(0.0,max(p.y-top,-SHAFT_TALL-p.y))));
  // The surface glares most.
  float head = length(vec2(p.x+13.5,p.y-top+6.0));
  return shaftLamp()*(0.022*exp(-gap/6.0)+0.007*exp(-gap/26.0)+0.05*exp(-head/9.0));
}`;
