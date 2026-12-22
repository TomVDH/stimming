// The probe uses metres in its own frame. The nose faces -Z.
import { FLARE } from '../../shared/flare.js';
import { PRECIPFIELD } from '../../shared/precipfield.js';
import { SMOKE } from '../../shared/smoke.js';
import { LOSSES, WAKE_STEPS } from './world.js';

export const PROBE = /* glsl */`
${FLARE}
${PRECIPFIELD}
${SMOKE}
uniform highp sampler3D uVol;
uniform sampler2D uCover, uLut;
uniform vec3 uStorm;
uniform vec4 uPilots[3], uFailures, uSmoke;
uniform vec4 uWakes[${3*WAKE_STEPS}];
uniform vec4 uFlash[4];
uniform float uSmokeG;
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
vec3 probeBody(vec3 bg, vec2 xy, float dist, vec3 angles, mat3 frame, bool escort) {
  vec3 col = bg;
  // Cull the whole march outside the bounding sphere.
  if (dot(xy,xy)*(dist*dist-4.0)<4.0) {
    mat2 roll = turnProbe(angles.x);
    mat2 yaw = turnProbe(angles.y);
    mat2 pitch = turnProbe(angles.z);
    vec3 ro = vec3(0.0,0.0,dist);
    vec3 rd = normalize(vec3(roll*xy,-1.0));
    ro.yz = pitch*ro.yz; rd.yz = pitch*rd.yz;
    ro.xz = yaw*ro.xz; rd.xz = yaw*rd.xz;
    mat3 world = frame*transpose(mat3(roll))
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
        if (escort) {
          // Beneath the deck the ceramic picks up the local cloud light.
          float key = max(0.0,dot(world*n,normalize(vec3(-0.4,0.8,0.3))));
          float tile = smoothstep(0.008,0.066,plateGap(p));
          float carbon = p.y< -0.11 || abs(p.z)>1.55 || abs(p.y+0.076)<0.046 ? 0.055 : 0.86;
          col = (0.038+0.54*key)*(vec3(0.62,0.72,0.83)+0.63*bg)*carbon*(0.34+0.66*tile);
        } else col = probePaint(p,n,world,-world*rd,uPixA*t);
        break;
      }
      t += d*0.9;
      if (t>dist+2.0) break;
    }
  }
  return col;
}
// Find the closest parcel on the flight path, then march across the plume.
// The noise is fixed to the storm so descent carries the eye past each fold.
vec3 wakeAt(vec3 bg, vec3 rd, vec3 head, int i, float cover, float heat) {
  vec3 a = head, centre = head, axis = vec3(0,1,0);
  float best = 1e6, along = 0.0, shear = 0.0, prev = 0.0;
  const int count = ${WAKE_STEPS};
  for (int k=0;k<count;k++) {
    vec4 parcel = uWakes[i*count+k];
    vec3 b = parcel.xyz-a;
    vec3 crossRay = b-rd*dot(rd,b);
    float u = clamp(-dot(a,crossRay)/max(dot(crossRay,crossRay),1e-7),0.0,1.0);
    vec3 point = a+u*b;
    vec3 gap = point-rd*dot(point,rd);
    float d2 = dot(gap,gap);
    if (d2<best) {
      best = d2;
      centre = point;
      axis = normalize(b);
      along = (float(k)+u)/float(count);
      shear = mix(prev,parcel.w,u);
    }
    prev = parcel.w;
    a = parcel.xyz;
  }
  float depth = dot(rd,centre);
  float age = max(0.0,uFailures[i]);
  float spread = 1.0+1.6*smoothstep(22.0,55.0,depth)+2.0*smoothstep(55.0,135.0,depth);
  float width = (0.014+0.12*along+0.016*heat+0.047*age)*(1.0+0.83*shear)*spread;
  if (depth<=0.0 || best>4.0*width*width || depth>cover+0.6) return bg;
  float fade = (1.0-smoothstep(0.35,1.0,along))*exp(-1.1*age);
  fade *= smoothstep(-0.6,0.65,cover-depth);
  float stepSize = width*0.24/max(0.32,length(cross(axis,rd)));
  float tr = 1.0;
  vec3 sum = vec3(0);
  float time = max(0.0,uFailures.w);
  // Sample the same light profile and discharges as the surrounding deck.
  vec3 parcel = uCam+centre;
  float level = clamp((parcel.y-LUT_LO)/(LUT_HI-LUT_LO),0.0,1.0);
  vec4 light = textureLod(uLut,vec2(level,0.5),0.0);
  vec3 sky = mix(light.rgb,vec3(dot(light.rgb,vec3(0.24,0.65,0.11))),0.39);
  vec3 bounce = vec3(0);
  for (int k=0;k<4;k++) {
    vec4 flash = uFlash[k];
    if (flash.w<=0.0) continue;
    vec3 delta = flash.xyz-parcel;
    bounce += vec3(0.63,0.75,1.0)*pfPoint(96.0*flash.w,dot(delta,delta),62.0,0.012);
  }
  float phase = min(3.2,12.56637*smPhase(dot(rd,SUN),uSmokeG));
  vec3 across = SUN-axis*dot(axis,SUN);
  float burst = uFailures[i]>=0.0 && uFailures.w>=0.0 ? exp(-age*6.5-along*6.0) : 0.0;
  for (int j=0;j<14;j++) {
    vec3 p = rd*(depth+(float(j)-6.5)*stepSize);
    vec3 d = p-centre;
    vec3 offset = (d-axis*dot(axis,d))/width;
    vec3 x = (uStorm+p)*0.66+vec3(-0.032,0.013,0.061)*time;
    vec4 curl = textureLod(uVol,x,0.0);
    float fold = textureLod(uVol,x*3.4+0.29*curl.agb,0.0).a;
    float r = length(offset+(curl.agb-0.5)*(1.1+shear));
    float density = 1.0-smoothstep(0.12,1.1,r+0.87*(fold-0.5)+0.46*(curl.a-0.5));
    float tau = density*fade*uSmoke.x*(0.092+0.028*heat);
    float alpha = 1.0-exp(-tau);
    float shadow = 1.0-smoothstep(0.2,1.24,length(offset+0.77*across)+0.5*(curl.a-0.5));
    float trans = smLight(shadow*uSmoke.x,uSmoke.y,uSmoke.z,uSmoke.w*0.42);
    vec3 vapour = sky*(0.79+0.62*curl.a)+bounce;
    vapour += vec3(1.0,0.97,0.91)*light.w*trans*(0.84+0.33*phase);
    float ember = heat*exp(-along*26.0-r*2.5-age*9.0);
    sum += tr*alpha*(vapour+vec3(4.0,1.65,0.52)*(ember+burst));
    tr *= 1.0-alpha;
  }
  return sum+tr*bg;
}
// The blast centre stays in the storm. Each hot fragment has its own
// velocity and sheds an incandescent wake as it slows in the gas.
vec3 wreck(vec3 bg, vec3 rd, vec3 site, float t, int i) {
  float size = i==2 ? 2.8 : i==0 ? 1.0 : 0.68;
  float depth = dot(rd,site);
  vec3 p = (rd*depth-site)/size;
  float radius = length(p);
  if (radius>1.55) return bg;
  vec3 fire = vec3(1.0,0.32,0.045);
  vec3 col = bg+fire*(4.4*exp(-13.0*t-radius*6.3));
  float extent = 0.026+0.275*(1.0-exp(-5.4*t));
  vec3 drift = i==2 ? vec3(-0.32,-0.12,-0.28) : vec3(i==1 ? 0.12 : -0.17,-0.4,0.03);
  if (radius<2.0*extent+length(drift)*t) {
    vec3 cloud = vec3(0.0);
    float tr = 1.0;
    for (int j=0;j<24;j++) {
      vec3 s = (p-drift*t*0.44)/extent+rd*(float(j)*0.15-1.72);
      s.x += s.y*(i==1 ? 0.37 : -0.42);
      s.y *= i==2 ? 1.18 : 0.81;
      vec3 x = s*0.23+vec3(size,t*0.18,0.81);
      vec4 curl = textureLod(uVol,x,0.0);
      float fold = textureLod(uVol,2.7*x+0.21*curl.agb,0.0).a;
      float d = length(s+0.49*(curl.agb-0.5))+1.08*(curl.a-0.5)+0.49*(fold-0.5);
      float mass = (1.0-smoothstep(0.42,0.97,d))*(0.32+fold);
      float tau = mass*uSmoke.x;
      float a = 1.0-exp(-0.63*tau);
      float heat = smoothstep(0.24,0.85,fold+0.58*(curl.g-0.5));
      float hot = exp(-5.2*t)*(0.014+heat*heat*5.3)*(1.3-curl.b)+exp(-14.0*t)*1.9;
      vec3 ash = (bg*0.13+0.068)*smLight(tau,uSmoke.y,uSmoke.z,uSmoke.w);
      vec3 ember = mix(fire,vec3(1.0,0.91,0.61),smoothstep(0.41,1.46,hot))*hot*5.7;
      cloud += tr*a*(ash+ember);
      tr *= 1.0-a;
    }
    col = cloud+tr*col;
  }
  float flight = 1.0-exp(-2.7*t);
  if (radius<0.06+1.4*flight+0.3*t) {
    for (int j=0;j<34;j++) {
      vec3 seed = pfHash3(float(j)+size*7.4);
      vec3 velocity = normalize(seed-0.5)*(0.23+0.69*seed.z)+0.63*drift;
      vec3 tip = velocity*flight+drift*t*t*0.37;
      vec3 gap = tip-p-rd*dot(tip,rd);
      vec3 dir = normalize(velocity-rd*dot(velocity,rd));
      float span = dot(dir,gap);
      float crossD = length(gap-dir*span);
      float len = 0.004+0.34*length(velocity)*flight*(1.0-flight);
      float w = 0.0024+0.004*seed.x;
      float line = pfCover(vec2(span,crossD)*460.0,len*460.0,w*460.0);
      float spark = exp(-length(gap)/w);
      col += (line*fire+spark*vec3(6.5,3.1,1.4))*exp(-t*(1.6+3.4*seed.y));
    }
  }
  return col;
}
vec3 companionAt(vec3 bg, vec3 rd, vec4 pilot, int i) {
  float dist = length(pilot.xyz);
  vec3 bearing = pilot.xyz/dist;
  float ahead = dot(rd,bearing);
  if (ahead<0.5) return bg;
  vec4 path = textureLod(uCover,vUv,0.0);
  float cover = path.r;
  float age = uFailures[i];
  bool soft = uFailures.w<0.0;
  const float losses[3] = float[3](${LOSSES.map(h=>h.toFixed(1)).join(',')});
  float spin = 1.0-smoothstep(0.0,12.0,uCam.y-losses[i]);
  float heat = max(spin,0.64*smoothstep(36.0,105.0,uCam.y));
  float visible = path[i+1];
  vec3 col = mix(bg,wakeAt(bg,rd,pilot.xyz,i,cover,heat),sqrt(visible));
  if (age>=0.0) {
    if (!soft) col = mix(col,wreck(col,rd,pilot.xyz,age,i),visible);
    return mix(bg,col,pilot.w);
  }
  vec3 side = normalize(cross(bearing,vec3(0,1,0)));
  vec3 top = cross(side,bearing);
  vec2 xy = vec2(dot(rd,side),dot(rd,top))/ahead;
  if (dot(xy,xy)>0.04) return mix(bg,col,pilot.w);
  float phase = max(0.0,uFailures.w)+float(i)*0.69;
  vec3 angle = vec3(0.87+0.18*sin(phase*0.46)+(soft ? 0.0 : spin*4.8),1.2+0.15*sin(phase),-0.35);
  vec3 body = probeBody(col,xy,dist*1000.0,angle,mat3(side,top,-bearing),true);
  vec3 lamp = i==2 ? vec3(0.46,0.84,1.0) : vec3(1.0,0.89,0.72);
  vec2 lens = vec2(length(uRight),length(uUp));
  float z = dot(bearing,uFwd);
  if (z>0.0) {
    vec2 src = 0.5+0.5*vec2(dot(bearing,uRight),dot(bearing,uUp))/(z*lens*lens);
    // The flare belongs to the source. Partial cover shifts the centroid
    // toward the exposed edge. There is no free-running lamp pulse.
    vec3 pixel = vec3(0.75/vec2(textureSize(uCover,0)),0.0);
    float left = textureLod(uCover,src-pixel.xz,0.0)[i+1];
    float right = textureLod(uCover,src+pixel.xz,0.0)[i+1];
    float down = textureLod(uCover,src-pixel.zy,0.0)[i+1];
    float up = textureLod(uCover,src+pixel.zy,0.0)[i+1];
    float clear = 0.5*textureLod(uCover,src,0.0)[i+1]+0.125*(left+right+down+up);
    if (!soft) src += 0.45*pixel.xy*vec2(right-left,up-down);
    vec2 d = flOffset(vUv,src,lens.x/lens.y,1.0);
    float strength = (0.55+0.45*exp(-dist/14.0))*clear;
    float size = max(0.0014,0.55*uPixA+0.002*heat/dist)*uGlint.x;
    float r = length(d)/max(size,0.0001);
    float streak = flStreak(d,vec3(1.0,0.23,0.032),vec3(1450,450,105),0.018*uGlint.x+0.0001);
    body += lamp*strength*(12.0*exp(-r*r)+1.7*uGlint.y*exp(-0.26*r));
    float daylight = smoothstep(0.0,50.0,uCam.y);
    body += mix(lamp,vec3(0.49,0.75,1.0),0.63)*strength*uGlint.z*streak*(5.3+5.9*daylight);
    body += vec3(1.0,0.27,0.045)*spin*spin*2.1*exp(-0.31*r);
  }
  return mix(bg,mix(col,body,visible),pilot.w);
}
vec3 probeAt(vec3 bg, vec2 c) {
  vec2 lens = vec2(length(uRight),length(uUp));
  vec2 xy = (c-uProbe.xy)*lens;
  float dist = uProbe.z;
  mat3 frame = mat3(normalize(uRight),normalize(uUp),-normalize(uFwd));
  vec3 col = probeBody(bg,xy,dist,vec3(0.39,1.03,-0.34),frame,false);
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
