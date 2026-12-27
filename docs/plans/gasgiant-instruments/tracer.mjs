// A small path tracer that sets a solid instrument into a still of the cabin.
// Lengths inside the instrument are millimetres, on its own axes: u right, v up, n out of its seat.
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uStill, uFigures, uSum;
uniform vec2 uSize, uOrigin;
uniform float uScale, uF, uFrame, uGainStill;
uniform vec3 uEye, uTone, uO, uU, uV, uN;
uniform mat3 uLook;
uniform vec4 uK, uHurt;
uniform vec2 uBox;
uniform float uUnit;
uniform int uWay, uState, uAft;
out vec4 o;
const float PI = 3.14159265;
uint seed;
float rnd() { seed = seed*747796405u+2891336453u; uint w = ((seed>>((seed>>28u)+4u))^seed)*277803737u; return float((w>>22u)^w)/4294967296.0; }
float h1(float x) { return fract(sin(x*127.1+3.3)*43758.5453); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
float bevel(vec3 p, vec3 b, float c) { vec3 q = abs(p)-b; float d = max(q.x,max(q.y,q.z)); return max(d,max((q.x+q.z+c)*0.7071,max((q.y+q.z+c)*0.7071,(q.x+q.y+c)*0.7071))); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
// 0 metal, 1 ceramic, 2 light, 3 glass, 4 dark back.
int kind; float glow;
void put(inout float d, float e, int k, float g) { if (e<d) { d = e; kind = k; glow = g; } }
`;
const WAYS = `
// Heavy blades turn on edge and let the light out from behind them.
float blades(vec3 p) {
  float d = 1e5; kind = 0; glow = 0.0;
  bool broken = uState>=4;
  vec3 q = p;
  if (broken) { q -= vec3(1.0,-3.0,5.0); q.xy = turn(0.045)*q.xy; q.yz = turn(-0.05)*q.yz; }
  float shell = bevel(q-vec3(0.0,0.0,15.0),vec3(29.0,86.0,15.0),2.2);
  float a = box(q-vec3(-11.0,0.0,22.0),vec3(12.0,78.0,19.0),0.4);
  float b = box(q-vec3(20.0,0.0,22.0),vec3(4.0,78.0,19.0),0.4);
  // The mouths flare.
  a = min(a,max(abs(q.y)-78.0-max(0.0,q.z-26.5),abs(q.x+11.0)-12.0-max(0.0,q.z-26.5))*0.7+max(0.0,26.5-q.z));
  b = min(b,max(abs(q.y)-78.0-max(0.0,q.z-28.0),abs(q.x-20.0)-4.0-max(0.0,q.z-28.0))*0.7+max(0.0,28.0-q.z));
  // The load tears the casting open across its middle.
  float rip = 1e5;
  if (broken) { float mid = q.y-21.0-0.5*q.x-9.0*(vn(vec2(q.x*0.10+4.0,q.z*0.04))-0.5)-2.2*(vn(vec2(q.x*0.55,q.z*0.30))-0.5); rip = (abs(mid)-0.9-0.075*(q.x+29.0))*0.75; }
  put(d,max(shell,max(-min(a,b),-rip)),0,0.0);
  put(d,box(q-vec3(-11.0,0.0,3.6),vec3(12.0,78.0,0.6),0.0),2,1.0);
  put(d,box(q-vec3(20.0,0.0,3.6),vec3(4.0,78.0,0.6),0.0),2,0.9);
  for (int c = 0; c<2; c++) {
    float x = c==0 ? -11.0 : 20.0, w = c==0 ? 11.6 : 3.7, level = (c==0 ? uK.x : uK.y)*20.0;
    float i0 = floor((q.y+78.0)/7.8);
    for (float j = -1.0; j<=1.0; j++) {
      float i = i0+j; if (i<0.0 || i>19.0) continue;
      float id = i+31.0*float(c), r = h1(id+2.0), open = clamp(level-i,0.0,1.0);
      vec3 s = q-vec3(x,-74.1+7.8*i,18.0);
      float tilt = 0.0, sag = 0.0;
      // Under load they bend, stick and drop out.
      if (uState>=3 && r>0.72) { tilt = (r-0.86)*0.9; open *= 0.62; }
      if (broken) {
        if (c==0 && (i==11.0 || i==12.0 || i==15.0)) continue;
        if (r>0.35) { tilt = (h1(id+7.0)-0.5)*(c==0 ? 0.75 : 0.5); sag = -3.0*h1(id+9.0); open = mix(open,h1(id+4.0),0.6); }
      }
      s.xy = turn(tilt)*(s.xy-vec2(0.0,sag));
      s.yz = turn(1.32*open)*s.yz;
      float e = box(s,vec3(w,3.75,0.75-0.35*smoothstep(1.5,3.75,abs(s.y))),0.25);
      put(d,e*0.8,0,0.0);
    }
  }
  if (broken) {
    // Two blades hang in the open mouth.
    vec3 s = q-vec3(-3.0,-2.0,35.0); s.xy = turn(1.12)*s.xy; s.xz = turn(0.5)*s.xz; put(d,box(s,vec3(11.6,3.75,0.6),0.25)*0.8,0,0.0);
    s = q-vec3(-15.0,-61.0,33.0); s.xy = turn(-0.34)*s.xy; s.yz = turn(0.7)*s.yz; put(d,box(s,vec3(11.6,3.75,0.6),0.25)*0.8,0,0.0);
  }
  return d;
}
// One block of ceramic with three shafts. Light stands in them like water.
float shafts(vec3 p) {
  float d = 1e5; kind = 1; glow = 0.0;
  bool broken = uState>=4;
  for (int half_ = 0; half_<(broken ? 2 : 1); half_++) {
    vec3 q = p;
    if (broken && half_==1) { q -= vec3(4.0,1.0,11.0); q.xy = turn(0.12)*q.xy; q.yz = turn(-0.13)*q.yz; }
    float cut = q.y-22.0+0.62*q.x-11.0*(vn(vec2(q.x*0.085+3.0,q.z*0.055))-0.5)-2.0*(vn(vec2(q.x*0.45,q.z*0.34+7.0))-0.5);
    // The block leans back towards its top.
    float lean = 17.0-0.045*q.y;
    float e = bevel(q-vec3(0.0,0.0,lean),vec3(30.0,92.0,lean),1.6);
    float wells = 1e5;
    for (int i = 0; i<3; i++) {
      float x = i==0 ? -15.5 : i==1 ? 3.5 : 19.5, w = i==0 ? 7.0 : i==1 ? 6.0 : 3.6;
      wells = min(wells,box(q-vec3(x,0.0,30.0),vec3(w,80.0,25.0),0.5));
    }
    // Deep notches mark the tenths.
    float tick = abs(mod(q.y+80.0+8.0,16.0)-8.0);
    float notch = max(max(tick-0.55,2.0*lean-1.6-q.z),max(-(q.x+30.0)+0.0,q.x+22.5));
    notch = min(notch,max(max(tick-0.55,2.0*lean-1.6-q.z),max(-(q.x+8.5),q.x+2.5)));
    e = max(e,-min(wells,notch));
    if (broken) e = max(e,half_==0 ? cut+1.0 : -(cut-1.0));
    put(d,e*0.8,1,0.0);
    for (int i = 0; i<3; i++) {
      float x = i==0 ? -15.5 : i==1 ? 3.5 : 19.5, w = i==0 ? 7.0 : i==1 ? 6.0 : 3.6;
      float k = -80.0+160.0*(i==0 ? uK.x : i==1 ? uK.y : uK.z);
      if (broken && half_==1) continue;
      float top = broken ? min(k,17.0-0.62*x-3.0*float(i)) : k;
      float mid = 0.5*(top-80.0), tall = max(0.5*(top+80.0),0.2);
      float depth = 1.0-exp(-(top-q.y)/34.0);
      float flick = uState>=3 ? mix(1.0,0.35,step(0.62,vn(vec2(q.y*0.10+9.0*float(i),float(uState))))*(uState>=4 ? 1.0 : 0.6)) : 1.0;
      put(d,box(q-vec3(x,mid,12.5),vec3(w-0.4,tall,7.0),0.3),2,(1.25-0.95*depth)*flick);
    }
  }
  return d;
}
// A slab of cast glass in a deep metal seat.
float slab(vec3 p) {
  float d = 1e5; kind = 0; glow = 0.0;
  vec3 q = p;
  if (uState>=4) { q -= vec3(0.0,0.0,3.0); q.xz = turn(0.05)*q.xz; }
  float seat = bevel(q-vec3(0.0,0.0,9.0),vec3(uBox.x+7.0,uBox.y+7.0,9.0),2.5);
  seat = max(seat,-box(q-vec3(0.0,0.0,20.0),vec3(uBox.x+0.8,uBox.y+0.8,18.5),1.0));
  put(d,seat,0,0.0);
  float g = box(q-vec3(0.0,0.0,16.0),vec3(uBox,13.0),4.0);
  put(d,g,3,0.0);
  return d;
}
// A long plate on the wall behind the sleeper.
float plate(vec3 p) {
  float d = 1e5; kind = 0; glow = 0.0;
  vec3 q = p;
  if (uState>=4) { q.xy -= vec2(-uBox.x,uBox.y); q.xy = turn(0.13)*q.xy; q.xy += vec2(-uBox.x,uBox.y); }
  put(d,bevel(q-vec3(0.0,0.0,10.0),vec3(uBox,10.0),3.0),5,0.0);
  return d;
}
float map(vec3 p) { return uWay==0 ? blades(p) : uWay==1 ? shafts(p) : uWay==2 ? slab(p) : plate(p); }
vec3 slope(vec3 p) { vec2 e = vec2(0.06,0.0); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
bool march(vec3 a, vec3 r, float far, out float t) {
  vec3 lo = vec3(-uBox-14.0,-1.0), hi = vec3(uBox+14.0,52.0), i = 1.0/(r+vec3(1e-7)), t0 = (lo-a)*i, t1 = (hi-a)*i, n = min(t0,t1), f = max(t0,t1);
  t = max(0.0,max(n.x,max(n.y,n.z))); far = min(far,min(f.x,min(f.y,f.z)));
  if (t>=far) return false;
  for (int k = 0; k<110; k++) { float d = map(a+r*t); if (d<0.02) return true; t += max(d,0.02); if (t>far) return false; }
  return false;
}
`;
const LIGHT = `
vec3 toLocal(vec3 v) { return vec3(dot(v,uU),dot(v,uV),dot(v,uN)); }
vec3 toWorld(vec3 v) { return uU*v.x+uV*v.y+uN*v.z; }
vec2 onStill(vec3 p) { vec3 d = transpose(uLook)*(p-uEye); return vec2(632.0+d.x/-d.z/uF*352.0,336.0-d.y/-d.z/uF*352.0); }
vec3 lin(vec3 c) { return pow(max(c,0.0),vec3(2.2)); }
vec3 still(vec2 px, float lod) { return lin(textureLod(uStill,clamp(px/vec2(1264.0,688.0),0.01,0.99),lod).rgb); }
bool inPane(vec2 p) { p.x = abs(p.x); return p.x<0.410 && p.x+p.y<0.541 && abs(p.y)<0.213 && 0.468*(p.x-0.066)-p.y<0.213; }
// What a ray meets once it has left the instrument.
vec3 room(vec3 p, vec3 r, float lod) {
  if (r.z<-0.02) { float t = (-0.123-p.z)/r.z; vec2 q = p.xy+r.xy*t; if (t>0.0 && inPane(q)) return still(onStill(vec3(q,-0.123)),lod)*1.35; }
  return uTone*0.30;
}
vec3 lampColour(float g) { return mix(vec3(1.0,0.46,0.17),vec3(1.0,0.83,0.62),clamp(g,0.0,1.0))*g*uHurt.x; }
vec3 cosine(vec3 n) { float a = 6.2831853*rnd(), z = 2.0*rnd()-1.0, s = sqrt(max(0.0,1.0-z*z)); return normalize(n*1.001+vec3(s*cos(a),s*sin(a),z)); }
// Light from one random place in the window.
vec3 window(vec3 pl, vec3 nl) {
  vec3 P = uO+toWorld(pl)*uUnit, n = toWorld(nl);
  vec2 q = vec2(mix(-0.41,0.41,rnd()),mix(-0.213,0.213,rnd()));
  if (!inPane(q)) return vec3(0.0);
  vec3 d = vec3(q,-0.123)-P; float l2 = dot(d,d), l = sqrt(l2); d /= l;
  float g = max(0.0,dot(n,d))*max(0.0,-d.z)/max(l2,0.0009)*0.349/PI;
  if (g<=0.0) return vec3(0.0);
  float t; if (march(pl+nl*0.15,toLocal(d),l/uUnit,t)) return vec3(0.0);
  return still(onStill(vec3(q,-0.123)),4.0)*min(g,6.0)*1.35;
}
// Broken glass: which piece a point is in, and how near its edge.
vec3 piece(vec2 p) {
  p += 2.4*(vec2(vn(p*0.16+5.0),vn(p*0.16+31.0))-0.5)+0.7*(vec2(vn(p*0.8),vn(p*0.8+13.0))-0.5);
  float best = 1e5, second = 1e5; vec2 id = vec2(0.0);
  vec2 hub = vec2(0.32*uBox.x,-0.15*uBox.y), r = p-hub; float a = atan(r.y,r.x), l = log(length(r)+4.0);
  vec2 q = vec2(a*1.4324,l*1.05), i = floor(q);
  for (int y = -1; y<=1; y++) for (int x = -1; x<=1; x++) { vec2 c = i+vec2(x,y); vec2 w = vec2(mod(c.x+9.0,9.0),c.y); vec2 at = c+0.12+0.76*vec2(h2(w+3.0),h2(w+8.0)); float d = length(q-at); if (d<best) { second = best; best = d; id = w; } else second = min(second,d); }
  return vec3(id,(second-best)*exp(l)*0.6);
}
vec4 figures(vec2 p, float lod) { vec2 q = p/uBox*0.5+0.5; if (q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0) return vec4(0.0); return textureLod(uFigures,vec2(q.x,1.0-q.y),lod); }
// Follows a ray inside the cast glass to the lit figures at its back.
vec3 inside(vec3 p, vec3 n, vec3 r, out float lit) {
  lit = 0.0; vec3 add = vec3(0.0), through = vec3(1.0);
  // The sides are left rough, so they only glow.
  if (n.z<0.55) { float side = 0.45+0.55*vn(p.xy*0.5+p.z*0.4); return side*(lampColour(0.42)*(0.05+1.1*figures(clamp(p.xy,-uBox+6.0,uBox-6.0),5.5).r)*(uState>=4 ? 0.35 : 1.0)+uTone*0.35+0.25*window(p,n)); }
  float hurt = uState>=4 ? 1.0 : uState==3 ? 0.35 : 0.0; vec3 cell = vec3(0.0,0.0,99.0); vec2 shift = vec2(0.0);
  if (hurt>0.0) {
    cell = piece(p.xy); vec2 h = vec2(h2(cell.xy+1.0),h2(cell.xy+5.0))-0.5; shift = h*(uState>=4 ? 11.0 : 3.0); n = normalize(n+vec3(h,0.0)*0.34*hurt);
    // Edges of the pieces catch the light.
    float seen = smoothstep(0.42,0.80,vn(p.xy*0.21+cell.xy*3.0)); float edge = (1.0-smoothstep(0.06,0.16+0.30*seen,cell.z))*(0.12+0.88*seen);
    add += edge*hurt*(room(uO+toWorld(p)*uUnit,toWorld(reflect(r,normalize(vec3(h.yx*2.0,0.6)))),3.0)*0.55+uTone*0.4+0.10*lampColour(0.5));
  }
  n = normalize(n+0.030*(vec3(vn(p.xy*0.13),vn(p.xy*0.13+9.0),0.5)-0.5)+0.010*(vec3(vn(p.xy*0.9),vn(p.xy*0.9+9.0),0.5)-0.5));
  vec3 d = refract(r,n,1.0/1.52); p -= n*0.1;
  for (int k = 0; k<4; k++) {
    vec3 lo = vec3(-uBox,4.0), hi = vec3(uBox,29.0), i = 1.0/(d+vec3(1e-6)), f = max((lo-p)*i,(hi-p)*i); float t = min(f.x,min(f.y,f.z)); p += d*t; through *= exp(-t*vec3(0.010,0.0065,0.0075));
    if (t==f.z && d.z<0.0) {
      float dead = uState>=4 && h2(cell.xy+21.0)<0.30 ? 0.06 : 1.0;
      vec2 q = p.xy+shift; vec4 f0 = figures(q,0.0), far = figures(q,4.6);
      float row = uState>=3 ? mix(1.0,0.12,step(uState>=4 ? 0.72 : 0.85,h1(floor(q.y*0.9)+float(uState)))) : 1.0;
      lit = f0.r*dead*row; add += through*(lampColour(1.0)*lit*1.15+lampColour(0.35)*far.r*0.42*dead+lampColour(0.12)*0.16*dead); return add;
    }
    through *= 0.05;
    d = t==f.x ? vec3(-d.x,d.yz) : t==f.y ? vec3(d.x,-d.y,d.z) : vec3(d.xy,-d.z);
  }
  return add;
}
// Light leaving the instrument along -r. lamp counts the light it makes itself.
vec3 leave(vec3 p, vec3 r, bool full, out float lamp) {
  lamp = 0.0; map(p); int k = kind; float g = glow;
  if (k==2) { lamp = min(1.0,g); return lampColour(g); }
  vec3 n = slope(p); map(p); k = kind;
  vec3 P = uO+toWorld(p)*uUnit;
  if (k==3) {
    float f = 0.04+0.96*pow(1.0-clamp(-dot(r,n),0.0,1.0),5.0), l; vec3 m = reflect(r,n); vec3 c = inside(p,n,r,l); lamp = l; return mix(c,room(P,toWorld(m),1.0),f);
  }
  vec4 mark = k==1 || k==0 ? figures(p.xy,0.0) : vec4(0.0); bool front = n.z>0.8;
  float wear = vn(p.xy*0.22+p.z)*0.6+vn(p.xy*1.7)*0.4, grain = vn(vec2(p.x*7.0,p.y*0.25)+p.z);
  vec3 albedo = k==1 ? vec3(0.56,0.54,0.50)*(0.82+0.25*wear) : vec3(0.115,0.110,0.105)*(0.7+0.6*wear);
  vec3 f0 = k==1 ? vec3(0.045) : vec3(0.34,0.325,0.30)*(0.75+0.4*grain);
  float rough = k==1 ? 0.38 : 0.30+0.18*wear;
  if (front && mark.g>0.02) { albedo *= 1.0-0.90*mark.g; f0 *= 1.0-0.90*mark.g; }
  if (k==5) {
    vec4 m = figures(p.xy,0.0); float dead = uState>=4 ? step(p.x+0.4*p.y,0.18*uBox.x)*0.95+0.04 : 1.0, row = uState>=3 ? mix(1.0,0.2,step(0.78,h1(floor(p.y*0.35)+3.0))) : 1.0;
    if (n.z>0.8) { lamp = m.r*dead*row; return lampColour(1.0)*m.r*dead*row*1.6+uTone*0.08*(1.0-m.g); } return uTone*0.08;
  }
  vec3 c = albedo*(window(p,n)+uTone*0.10);
  if (!full) return c;
  float t; vec3 d = cosine(n);
  if (march(p+n*0.15,d,260.0,t)) { vec3 q = p+n*0.15+d*t; map(q); if (kind==2) c += albedo*lampColour(glow)*1.5; }
  else c += albedo*room(P,toWorld(d),4.0)*0.0;
  vec3 m = normalize(reflect(r,n)+rough*rough*1.4*(cosine(n)-n)); if (dot(m,n)<=0.0) m = reflect(m,n);
  vec3 F = f0+(1.0-f0)*pow(1.0-clamp(-dot(r,n),0.0,1.0),5.0)*(1.0-rough);
  vec3 s = vec3(0.0);
  if (march(p+n*0.15,m,260.0,t)) { vec3 q = p+n*0.15+m*t; map(q); s = kind==2 ? lampColour(glow) : uTone*0.10; } else s = room(P,toWorld(m),2.5);
  return c+F*s;
}
// The pane's cracks part a mirror image into pieces.
float runs(vec2 p, vec2 a, vec2 b) { return p.x<min(a.x,b.x) || p.x>max(a.x,b.x) ? 0.0 : p.y-mix(a.y,b.y,(p.x-a.x)/(b.x-a.x)); }
vec2 split(vec2 p) {
  if (uState<2) return vec2(0.0);
  float a = p.x<-0.262 ? -1.0 : p.x<RAIL.x ? runs(p,vec2(-0.262,0.213),RAIL) : p.x<UPPER.x ? runs(p,RAIL,UPPER) : p.x<LATCH.x ? runs(p,UPPER,LATCH) : runs(p,LATCH,CHEEK);
  float b = p.x<-0.196 ? 1.0 : p.x<LOWER.x ? runs(p,vec2(-0.196,-0.049),LOWER) : runs(p,LOWER,SILL);
  float s = uState==2 ? 0.25 : uState==3 ? 0.6 : 1.0;
  return s*((a>0.0 ? vec2(0.010,-0.012) : vec2(-0.012,0.010))+(b<0.0 ? vec2(0.022,0.016)*smoothstep(-0.196,-0.09,p.x) : vec2(0.0)));
}
void main() {
  vec2 px = gl_FragCoord.xy; ivec2 at = ivec2(px);
  seed = uint(at.x)*1973u+uint(at.y)*9277u+uint(uFrame)*26699u; rnd(); rnd();
  vec2 q = uOrigin+vec2(px.x+rnd()-0.5,uSize.y-px.y+rnd()-0.5)/uScale;
  vec2 bg = uOrigin+vec2(px.x,uSize.y-px.y)/uScale;
  vec3 base = still(bg,0.0), c = base; float lamp = 0.0;
  // The stills are a little soft, so the lens is too.
  vec2 blur = vec2(rnd()-rnd(),rnd()-rnd())*0.55; q += blur;
  vec3 r = normalize(uLook*vec3((q.x-632.0)/352.0*uF,(336.0-q.y)/352.0*uF,-1.0));
  vec3 a = toLocal(uEye-uO)/uUnit, d = toLocal(r); float t;
  float tp = (-0.123-uEye.z)/r.z; vec2 pane = uEye.xy+r.xy*tp;
  if (uAft==0 && march(a,d,1e5,t)) c = leave(a+d*t,d,true,lamp);
  else if (r.z<0.0 && inPane(pane)) {
    // Both faces of the thick pane send the image back.
    vec3 P = vec3(pane,-0.123), n = normalize(vec3(split(pane),1.0)), m = reflect(r,n);
    float f = 0.040+0.96*pow(1.0-clamp(-dot(r,n),0.0,1.0),5.0);
    if (rnd()<0.5) P.xy += r.xy/-r.z*0.026; 
    vec3 al = toLocal(P-uO)/uUnit, ml = toLocal(m);
    if (march(al,ml,1e5,t)) { float l; vec3 e = leave(al+ml*t,ml,uAft==0,l); c = base*(1.0-f)+2.0*f*e*uHurt.y; lamp = 2.0*f*l*uHurt.y; }
  } else if (uAft==0) {
    float t0 = -a.z/d.z; vec3 w = a+d*t0; vec3 W = uO+toWorld(w)*uUnit;
    float near = length(max(abs(w.xy)-uBox,0.0));
    if (t0>0.0 && near<150.0 && W.z<0.03 && W.z>-0.125) {
      // The wall loses window light to the instrument, and takes its glow.
      vec3 n = vec3(0.0,0.0,1.0); vec2 k = vec2(mix(-0.41,0.41,rnd()),mix(-0.213,0.213,rnd()));
      if (inPane(k)) { vec3 v = vec3(k,-0.123)-W; if (dot(v,uN)>0.0 && march(w+n*0.2,toLocal(normalize(v)),length(v)/uUnit,t)) c = base*0.10; }
      vec3 e = cosine(n); if (march(w+n*0.2,e,300.0,t)) { vec3 h = w+n*0.2+e*t; map(h); if (kind==2) c += 0.42*lampColour(glow); if (kind==3) { float l; c += 0.42*lampColour(0.4)*0.30*figures(h.xy,5.0).r; } }
    }
  }
  o = vec4(min(c,vec3(8.0)),lamp)+(uFrame>0.0 ? texelFetch(uSum,at,0) : vec4(0.0));
}`;
const LAST = `#version 300 es
precision highp float; uniform sampler2D uSum, uStill; uniform float uFrame, uScale, uGrain; uniform vec2 uSize, uOrigin; out vec4 o;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main() {
  vec2 uv = gl_FragCoord.xy/uSize; vec4 s = textureLod(uSum,uv,0.0)/uFrame; vec3 c = s.rgb;
  // Bright lamps bleed into the lens.
  float k = log2(uScale); vec3 b = vec3(0.0);
  for (int i = 0; i<3; i++) { float l = 2.0+1.6*float(i)+k; vec3 e = vec3(0.0); float w = 0.0; for (int y = -1; y<=1; y++) for (int x = -1; x<=1; x++) { float g = x==0&&y==0 ? 1.0 : 0.55; vec4 q = textureLod(uSum,uv+vec2(x,y)*exp2(l)*0.8/uSize,l)/uFrame; e += g*q.rgb*q.a; w += g; } b += e/w*(i==0 ? 0.22 : i==1 ? 0.16 : 0.13); }
  c += b;
  c = mix(c,0.75+(c-0.75)/(1.0+(c-0.75)/0.3),step(0.75,c));
  c = pow(max(c,0.0),vec3(1.0/2.2));
  c += (h(floor((uOrigin+vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uScale)*1.4))-0.5)*uGrain;
  o = vec4(c,1.0);
}`;
export function makeTracer(canvas, points) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('WebGL2 with float targets is needed');
  gl.getExtension('OES_texture_float_linear');
  const consts = Object.entries(points).map(([k, v]) => `const vec2 ${k} = vec2(${v.map(x => x.toFixed(4))});`).join('\n');
  const program = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID==1 ? 3.0 : -1.0,gl_VertexID==2 ? 3.0 : -1.0); gl_Position = vec4(p,0.0,1.0); }'], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const trace = program(HEAD + consts + WAYS + LIGHT), last = program(LAST), textures = new Map(); let sum = null;
  gl.bindVertexArray(gl.createVertexArray());
  const texture = source => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const targets = (w, h) => { if (sum?.w === w && sum.h === h) return; sum?.t.forEach(t => gl.deleteTexture(t)); sum = { w, h, t: [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA32F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }), f: [0, 1].map(() => gl.createFramebuffer()) }; };
  const set = (p, values) => { for (const [k, v] of Object.entries(values)) { const l = gl.getUniformLocation(p, k); if (!l) continue; if (Array.isArray(v)) v.length === 9 ? gl.uniformMatrix3fv(l, false, v) : gl[`uniform${v.length}fv`](l, v); else if (k === 'uWay' || k === 'uState' || k === 'uAft') gl.uniform1i(l, v); else gl.uniform1f(l, v); } };
  // Draws shot into the canvas over the given number of passes.
  return function draw(shot, frames) {
    const w = canvas.width, h = canvas.height; targets(w, h);
    if (!textures.has(shot.still)) textures.set(shot.still, texture(shot.still));
    const figures = texture(shot.figures), units = (...t) => t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.useProgram(trace); set(trace, { ...shot.values, uSize: [w, h], uOrigin: shot.origin, uScale: shot.scale }); ['uStill', 'uFigures', 'uSum'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(trace, n), i)); gl.viewport(0, 0, w, h);
    const frameAt = gl.getUniformLocation(trace, 'uFrame'); let k = 0;
    const step = n => {
      gl.useProgram(trace);
      for (let i = 0; i < n && k < frames; i++, k++) { gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f[k & 1]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sum.t[k & 1], 0); units(textures.get(shot.still), figures, sum.t[1 - (k & 1)]); gl.uniform1f(frameAt, k); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      const done = sum.t[(k - 1) & 1]; units(textures.get(shot.still), figures, done); gl.activeTexture(gl.TEXTURE2); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(last); set(last, { uFrame: k, uScale: shot.scale, uGrain: shot.grain, uSize: [w, h], uOrigin: shot.origin }); gl.uniform1i(gl.getUniformLocation(last, 'uSum'), 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return k >= frames;
    };
    return { step, end: () => gl.deleteTexture(figures) };
  };
}
