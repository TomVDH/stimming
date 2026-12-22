// The probe uses metres in its own frame. The nose faces -Z.
import { FLARE } from '../../shared/flare.js';

export const PROBE = /* glsl */`
${FLARE}
uniform vec3 uProbe;
uniform vec4 uGlint;
mat2 turnProbe(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
float bevel(float a, float b, float width) {
  float h = max(width-abs(a-b),0.0);
  return max(a,b)+0.25*h*h/width;
}
float plateGap(vec3 p) {
  float a = abs(p.z+0.42*p.y+0.12*abs(p.x)-0.55);
  return min(a,min(abs(p.z+0.54*p.y-1.41),abs(p.z+1.14)));
}
// A single ceramic shell over a recessed carbon shield.
float hull(vec3 p) {
  float x = abs(p.x), y = p.y, z = p.z;
  float nose = max(0.0,-z-0.28);
  float tail = max(0.0,z-0.78);
  float side = x-0.482+0.204*nose+0.105*tail;
  float roof = y-0.343+0.198*nose+0.092*tail;
  float floorD = -y-0.31+0.094*nose+0.06*tail;
  float ends = max(-z-1.84, z-1.62+0.54*y);
  float shell = bevel(side,max(roof,floorD),0.044);
  shell = bevel(shell,(side+roof+0.21)*0.707,0.04);
  shell = bevel(shell,(side+floorD+0.175)*0.707,0.025);
  shell = bevel(shell,0.707*(x-z-1.91),0.043);
  shell = bevel(shell,ends,0.036);
  float d = shell*0.86-0.033;
  // The shell stands clear of the radiator core.
  float slot = max(abs(y+0.076)-0.042,abs(z-0.23)-1.12);
  slot = max(slot,0.84*(abs(z-0.23)+0.7*abs(y+0.076)-1.123));
  return max(d,min(-slot,d+0.022));
}
// Filter the ring and cloud reflections over the specular lobe.
vec3 probeReflection(vec3 ray, float rough) {
  float spread = rough*rough;
  float ground = 1.0-smoothstep(-0.086-spread,-0.086+spread,ray.y);
  vec3 sky = min(skyAt(uCam,ray,altOf(uCam)).rgb,vec3(1.6));
  vec3 clouds = vec3(0.34,0.57,0.58);
  if (ground>0.0) {
    float range = uCam.y/max(0.1,-ray.y);
    vec2 hit = uCam.xz+ray.xz*range;
    vec2 r = vec2(range*spread*0.52,0.0);
    vec4 w = 0.25*(textureLod(uMap,mapUV(hit+r.xy),0.0)+textureLod(uMap,mapUV(hit-r.xy),0.0)
                 + textureLod(uMap,mapUV(hit+r.yx),0.0)+textureLod(uMap,mapUV(hit-r.yx),0.0));
    clouds = mix(mix(vec3(0.86,0.9,0.88),pal(w.g),w.b)*(0.3+w.r),clouds,rough);
  }
  return mix(sky*(1.0-spread),clouds,ground);
}
// Directions in world space. The shell dimensions stay in probe space.
vec3 probePaint(vec3 p, vec3 localN, mat3 world, vec3 v, float footprint) {
  float x = abs(p.x), y = p.y, z = p.z;
  float end = z+0.54*y;
  bool carbon = y < -0.117 || end>1.566 || z < -1.71;
  float white = carbon ? 0.029 : 0.83;
  float rough = carbon ? 0.56 : 0.31;
  float metal = 0.0;
  float gap = plateGap(p);
  float seam = 1.0-smoothstep(0.002,0.005+footprint,gap);
  white *= 1.0-0.94*seam;
  if (abs(end-1.56)<0.008 || abs(y+0.118)<0.004) {
    metal = 1.0; white = 0.58; rough = 0.21;
  }
  if (abs(y+0.076)<0.044 && abs(z-0.23)<1.122) {
    white = 0.023+0.14*step(0.87,fract(z*63.0));
    rough = 0.45; metal = 0.8;
  }
  if (y>0.22 && x<0.038 && abs(z-0.35)<0.635) {
    white = x>0.032 ? 0.36 : 0.012;
    rough = 0.16;
  }
  if (end>1.64) {
    float edge = max(max(x-0.322,abs(y)-0.187),0.707*(x+abs(y)-0.4));
    if (edge<0.0) white = 0.012;
    if (abs(edge)<0.004) { white = 0.39; metal = 1.0; rough = 0.25; }
  }
  // Resolve the ceramic grain and rolled edges only at close range.
  float fine = 1.0-smoothstep(0.001,0.009,footprint);
  vec3 grain = floor(p*390.0);
  vec3 bump = vec3(skHash(grain),skHash(grain.yzx),skHash(grain.zxy))-0.5;
  vec3 groove = vec3(plateGap(p+vec3(0.001,0,0)),plateGap(p+vec3(0,0.001,0)),
                     plateGap(p+vec3(0,0,0.001)))-gap;
  vec3 n = normalize(world*(localN+fine*(bump*0.046-groove*seam*230.0)));
  rough = clamp(rough+fine*bump.x*0.072+footprint*1.8,0.14,0.75);
  // GGX distribution, height-correlated Smith visibility and Schlick Fresnel.
  vec3 h = normalize(SUN+v);
  float nv = clamp(dot(n,v),0.001,1.0), nl = max(0.0,dot(n,SUN));
  float nh = clamp(dot(n,h),0.0,1.0), vh = clamp(dot(v,h),0.0,1.0);
  float a = rough*rough, a2 = a*a;
  float b = nh*nh*(a2-1.0)+1.0;
  float D = a2/(3.141593*b*b);
  float vis = 0.5/max(0.0001,nl*sqrt(nv*nv*(1.0-a2)+a2)+nv*sqrt(nl*nl*(1.0-a2)+a2));
  float f0 = mix(0.042,white,metal);
  float F = f0+(1.0-f0)*pow(1.0-vh,5.0);
  float diffuse = (1.0-metal)*white/3.141593;
  vec3 key = SUN_C*nl*8.6*((1.0-F)*diffuse+F*D*vis)*ringShadow(uCam);
  // The cloud hemisphere fills the shade. The ice catches grazing rays.
  float ao = clamp(hull(p+localN*0.052)/0.045,0.12,1.0)*(1.0-0.64*seam);
  vec3 fill = vec3(0.49,0.67,0.7)*(0.5-0.46*n.y) + vec3(0.08,0.085,0.09);
  float fr = f0+(max(1.0-rough,f0)-f0)*pow(1.0-nv,5.0);
  vec3 reflected = probeReflection(reflect(-v,n),rough);
  return key + ao*((1.0-fr)*diffuse*3.141593*fill + fr*reflected);
}
vec3 probeAt(vec3 bg, vec2 c) {
  vec2 lens = vec2(length(uRight),length(uUp));
  vec2 xy = (c-uProbe.xy)*lens;
  float dist = uProbe.z;
  vec3 col = bg;
  // Cull the whole march outside the bounding sphere.
  if (dot(xy,xy)*(dist*dist-4.0)<4.0) {
    // The sightline stays fixed through the final approach.
    mat2 roll = turnProbe(0.39);
    mat2 yaw = turnProbe(1.03);
    mat2 pitch = turnProbe(-0.34);
    vec3 ro = vec3(0.0,0.0,dist);
    vec3 rd = normalize(vec3(roll*xy,-1.0));
    ro.yz = pitch*ro.yz; rd.yz = pitch*rd.yz;
    ro.xz = yaw*ro.xz; rd.xz = yaw*rd.xz;
    mat3 world = mat3(normalize(uRight),normalize(uUp),-normalize(uFwd));
    world = world*transpose(mat3(roll))
      *transpose(mat3(vec3(1,0,0),vec3(0,pitch[0]),vec3(0,pitch[1])))
      *transpose(mat3(yaw[0].x,0,yaw[0].y,0,1,0,yaw[1].x,0,yaw[1].y));
    float t = max(0.0,dist-2.0);
    float eps = clamp(uPixA*dist*0.24,0.00025,0.014);
    for (int i=0; i<56; i++) {
      vec3 p = ro + rd*t;
      float d = hull(p);
      if (d<eps) {
        vec2 e = vec2(max(0.001,eps),0.0);
        vec3 n = normalize(vec3(hull(p+e.xyy),hull(p+e.yxy),hull(p+e.yyx))-d+1e-7);
        col = probePaint(p,n,world,-world*rd,uPixA*t);
        break;
      }
      t += d*0.9;
      if (t>dist+2.0) break;
    }
  }
  // Only the unresolved probe casts a glint across the lens.
  float gain = smoothstep(45.0,310.0,dist);
  if (gain>0.0) {
    vec2 src = 0.5+0.5*uProbe.xy;
    float asp = lens.x/lens.y;
    float size = max(0.0011,0.48*uPixA/lens.y)*uGlint.x;
    vec3 flare = flFlare(vUv,src,asp,vec3(0.9,0.96,1.0),0.023*uGlint.x,uGlint.yzw);
    col += gain*(flare*4.2 + vec3(19.0)*flGhost(vUv,src,asp,size));
  }
  return col;
}
`;
