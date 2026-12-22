// The probe uses metres in its own frame. The nose faces -Z.
import { FLARE } from '../../shared/flare.js';
import { PRECIPFIELD } from '../../shared/precipfield.js';
import { SMOKE } from '../../shared/smoke.js';
import { LOSSES, SHEDDING, WAKE_GROUPS, WAKE_SECTIONS, WAKE_STEPS } from './world.js';

export const PROBE = /* glsl */`
${FLARE}
${PRECIPFIELD}
${SMOKE}
uniform highp sampler3D uVol;
uniform sampler2D uCover, uLut;
uniform vec3 uStorm, uRanges, uCourse;
uniform vec4 uChip;
uniform vec2 uLamp, uJit;
uniform vec4 uPilots[3], uFailures, uSmoke;
uniform vec4 uWakes[${3*WAKE_STEPS}];
uniform vec4 uWakeBounds[${3*WAKE_GROUPS}];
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
// The three samples follow the active heads. Interpolate at the depth
// of each smoke section, not at the range of the probe that released it.
float throughAt(vec4 path, float depth) {
  vec3 start = vec3(0.0,uRanges.xy);
  vec3 part = clamp((depth-start)/max(uRanges-start,vec3(0.001)),0.0,1.0);
  return clamp(1.0+dot(path.gba-vec3(1.0,path.gb),part),0.0,1.0);
}
// Intersect the ray with every finite section of the swept volume. The
// wake can cross itself around a funnel or run straight toward the eye.
vec4 wakeSection(vec3 rd, vec3 a, vec3 b, float k, float shear, int i, vec4 path, float heat, float fire) {
  float len = length(b);
  if (len<1e-6) return vec4(0);
  vec3 axis = b/len;
  float cosA = dot(rd,axis);
  vec3 perp = rd-axis*cosA;
  vec3 radial = a-axis*dot(a,axis);
  float slope = max(dot(perp,perp),1e-7);
  float mid = dot(perp,radial)/slope;
  vec3 delta = mid*perp-radial;
  float age = max(0.0,uFailures[i]);
  float deep = smoothstep(0.0,235.0,-(uCam.y+a.y));
  float width = (0.043+0.24*k+deep*(0.038+0.43*k)+0.05*age)*(1.0+shear*0.48);
  width += 0.18*fire*(1.0-smoothstep(0.0,0.35,k));
  float footprint = length(a)*(0.94*uLamp.x+0.0011);
  float sigma = sqrt(width*width+footprint*footprint);
  float disc = 4.0*sigma*sigma-dot(delta,delta);
  if (disc<=0.0) return vec4(0);
  float chord = sqrt(disc/slope);
  float lo = max(0.0,mid-chord), hi = mid+chord;
  float base = dot(a,axis);
  if (abs(cosA)>0.0001) {
    vec2 ends = (base+vec2(-0.4*sigma,len+0.4*sigma))/cosA;
    lo = max(lo,min(ends.x,ends.y));
    hi = min(hi,max(ends.x,ends.y));
  } else if (base>sigma || base< -len-sigma) return vec4(0);
  if (hi<=lo) return vec4(0);
  float depth = 0.5*(lo+hi);
  float behind = smoothstep(-1.0,4.0+0.06*depth,depth-path.r);
  float transmission = throughAt(path,depth)*(1.0-behind);
  if (transmission<0.003) return vec4(0);
  float stepSize = (hi-lo)/12.0;
  float tr = 1.0;
  vec3 sum = vec3(0);
  float time = max(0.0,uFailures.w);
  // Sample the same light profile and discharges as the surrounding deck.
  vec3 parcel = uCam+rd*depth;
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
  float burst = uFailures[i]>=0.0 && uFailures.w>=0.0 ? exp(-age*9.0-k*12.0) : 0.0;
  for (int j=0;j<12;j++) {
    vec3 p = rd*(lo+(float(j)+0.5)*stepSize);
    float s = dot(p-a,axis);
    float along = k+(clamp(s/len,0.0,1.0)-0.5)/${WAKE_STEPS}.0;
    float join = smoothstep(-0.4,0.4,min(s,len-s)/sigma);
    float fade = join*(1.0-smoothstep(0.18,1.0,along))*exp(-1.1*age-1.7*(1.0-deep)*along);
    vec3 offset = (p-a-axis*s)/sigma;
    // Larger eddies pull the cold plume into filaments. Sample in storm
    // coordinates, with no per-frame random shift or camera-relative seed.
    vec3 x = (uStorm+p)*0.045+vec3(-0.008,0.003,0.007)*time;
    vec4 curl = textureLod(uVol,x,0.0);
    float fold = textureLod(uVol,x*3.7+0.17*curl.agb,0.0).a;
    float old = smoothstep(0.0,0.27,along);
    float r = length(offset+(curl.agb-0.5)*(1.05+shear+1.65*deep)*old);
    float density = 1.0-smoothstep(0.03,1.16,r+(0.48+deep)*(fold-0.5));
    density *= mix(1.0,smoothstep(0.18,0.69,curl.a+0.43*(fold-0.5)),(0.64+0.36*deep)*old);
    float tau = density*fade*uSmoke.x*stepSize*width/(sigma*sigma)*mix(0.28,0.17,deep);
    float alpha = 1.0-exp(-tau);
    float shadow = 1.0-smoothstep(0.2,1.24,length(offset+0.77*across)+0.5*(curl.a-0.5));
    float trans = smLight(shadow*uSmoke.x,uSmoke.y,uSmoke.z,uSmoke.w*0.42);
    vec3 vapour = sky*(0.72+0.55*curl.a+deep*(1.9+1.5*fold))+bounce;
    if (i==2) vapour += sky*vec3(0.31,0.88,1.35)*smoothstep(0.0,80.0,-parcel.y);
    vapour += vec3(1.0,0.97,0.91)*light.w*trans*(0.58+0.24*phase);
    // The ionised sheath stays close to the leading edge. Burning fuel
    // sheds down the much longer wake after the two casing failures.
    float ember = heat*exp(-along*12.0-r*r*1.8-age*9.0);
    float flame = fire*smoothstep(0.26,0.74,fold+0.31*(curl.a-0.5))
      *(1.0-smoothstep(0.04,0.12+0.19*fire,along))*exp(-r*r);
    vec3 emission = vec3(13.2,3.2,0.42)*(ember+burst)+vec3(5.8,0.94,0.08)*flame;
    sum += tr*alpha*(vapour+emission);
    tr *= 1.0-alpha;
  }
  // Fine strands lose contrast in the blue haze before the banks vanish.
  return vec4(sum,1.0-tr)*transmission*exp(-depth*mix(0.004,0.008,deep));
}
vec3 wakeAt(vec3 bg, vec3 rd, vec3 head, int i, vec4 path, float heat, float fire) {
  const int count = ${WAKE_STEPS};
  const int groupSize = ${WAKE_SECTIONS};
  vec4 plume = vec4(0);
  for (int g=0;g<${WAKE_GROUPS};g++) {
    vec4 sphere = uWakeBounds[i*${WAKE_GROUPS}+g];
    vec3 miss = sphere.xyz-rd*max(0.0,dot(rd,sphere.xyz));
    if (dot(miss,miss)>sphere.w*sphere.w) continue;
    int first = i*count+g*groupSize;
    vec4 a = vec4(head,0);
    if (g>0) a = uWakes[first-1];
    for (int j=0;j<groupSize;j++) {
      vec4 b = uWakes[first+j];
      vec3 side = cross(a.xyz,rd), stepRay = cross(b.xyz-a.xyz,rd);
      float t = clamp(-dot(side,stepRay)/max(dot(stepRay,stepRay),1e-8),0.0,1.0);
      vec3 gap = side+t*stepRay;
      float k = (float(g*groupSize+j)+0.5)/float(count);
      float bound = 0.32+2.2*k+0.47*fire+0.18*max(0.0,uFailures[i])+0.006*length(a.xyz);
      if (dot(gap,gap)<bound*bound) {
        vec4 section = wakeSection(rd,a.xyz,b.xyz-a.xyz,k,0.5*(a.w+b.w),i,path,heat,fire);
        plume += (1.0-plume.a)*section;
      }
      a = b;
    }
  }
  return plume.rgb+bg*(1.0-plume.a);
}
// The blast centre stays in the storm. Each hot fragment has its own
// velocity and sheds an incandescent wake as it slows in the gas.
vec3 wreck(vec3 bg, vec3 rd, vec3 site, float t, int i, bool chip) {
  float size = chip ? 1.25 : i==2 ? 5.2 : i==0 ? 2.2 : 1.7;
  float depth = dot(rd,site);
  vec3 p = (rd*depth-site)/size;
  float radius = length(p);
  if (depth<=0.0 || radius>2.1) return bg;
  // The casing coasts along the last tangent. Gas brakes loose insulation
  // sooner than the core. Both leave the rupture site behind.
  vec3 forward = normalize(uCourse);
  float flight = 1.0-exp(-3.2*t);
  vec3 carry = forward*flight;
  vec3 fire = vec3(1.0,0.32,0.045);
  vec3 col = bg+fire*((chip ? 1.3 : 2.7)*exp(-17.0*t-radius*9.0));
  float extent = 0.018+(i==2 ? 0.32 : 0.16)*(1.0-exp(-6.4*t));
  vec3 drift = carry*0.39;
  if (radius<2.6*extent+length(drift)) {
    vec3 cloud = vec3(0.0);
    float tr = 1.0;
    for (int j=0;j<24;j++) {
      vec3 s = (p-drift+rd*dot(rd,drift))/extent+rd*(float(j)*0.18-2.07);
      s -= forward*dot(s,forward)*(i==2 ? 0.21 : 0.47);
      vec3 x = s*0.23+vec3(size,t*0.18,0.81);
      vec4 curl = textureLod(uVol,x,0.0);
      float fold = textureLod(uVol,2.7*x+0.21*curl.agb,0.0).a;
      float d = length(s+0.49*(curl.agb-0.5))+1.08*(curl.a-0.5)+0.49*(fold-0.5);
      float mass = (1.0-smoothstep(0.42,0.97,d))*(0.32+fold);
      float tau = mass*uSmoke.x*exp(-2.7*t);
      float a = 1.0-exp(-0.63*tau);
      float heat = smoothstep(0.24,0.85,fold+0.58*(curl.g-0.5));
      float hot = exp(-(i==2 ? 5.6 : 10.0)*t)*(0.014+heat*heat*3.7)*(1.3-curl.b)+exp(-20.0*t)*1.4;
      vec3 ash = (bg*0.4+vec3(0.012,0.014,0.023))*smLight(tau,uSmoke.y,uSmoke.z,uSmoke.w);
      vec3 ember = mix(fire,vec3(1.0,0.91,0.61),smoothstep(0.41,1.46,hot))*hot*(chip ? 1.1 : 3.6);
      cloud += tr*a*(ash+ember);
      tr *= 1.0-a;
    }
    col = cloud+tr*col;
  }
  if (radius<0.04+1.92*flight) {
    for (int j=0;j<16;j++) {
      if ((chip && j>=3) || (i!=2 && j>=6)) break;
      vec3 seed = pfHash3(float(j)+size*7.4);
      vec3 velocity = forward*(0.32+0.97*seed.y)+(seed-0.5)*(i==2 ? 1.03 : 0.54);
      vec3 tip = velocity*flight;
      vec3 gap = tip-p-rd*dot(tip,rd);
      vec3 dir = normalize(velocity-rd*dot(velocity,rd));
      float span = dot(dir,gap);
      float crossD = length(gap-dir*span);
      float len = 0.003+0.61*length(velocity)*flight*(1.0-flight);
      float w = max(0.005+0.009*seed.x,0.83*uLamp.x*depth/size);
      float line = pfCover(vec2(span,crossD)*460.0,len*460.0,w*460.0);
      float spark = exp(-length(gap)/w);
      col += (line*fire*0.48+spark*vec3(5.4,2.0,0.47))*exp(-t*(1.4+4.1*seed.z));
    }
  }
  return chip ? mix(col,bg,smoothstep(0.22,0.8,t)) : col;
}
// Fireworks' warm line and ghosts live only for the rupture. Test the
// source against the cloud, not each pixel of the image on the lens.
vec3 burstFlare(vec3 site, float age, bool chip) {
  float z = dot(site,uFwd);
  if (z<=0.0 || age>0.55 || uLamp.x==0.0) return vec3(0);
  vec2 lens = vec2(length(uRight),length(uUp));
  vec2 src = 0.5+0.5*vec2(dot(site,uRight),dot(site,uUp))/(z*lens*lens);
  if (any(greaterThan(abs(src-0.5),vec2(0.5)))) return vec3(0);
  float asp = lens.x/lens.y;
  float clear = throughAt(textureLod(uCover,src-uJit,0.0),length(site));
  vec2 d = flOffset(vUv,src,asp,1.0);
  vec3 warm = flWarm(vec3(1.0,0.87,0.63),0.2);
  float pulse = exp(-age*(chip ? 17.0 : 11.0))*(chip ? 1.6 : 6.0+8.0*smoothstep(0.0,65.0,uCam.y));
  float line = flLine(d,chip ? 250.0 : 160.0,(chip ? 0.15 : 0.35)*uGlint.x+0.0001);
  float ghosts = flGhosts(vUv,src,asp,1.0,1.0,0.0);
  return warm*clear*pulse*uLamp.y*(line*uGlint.z+0.06*ghosts*uGlint.w+flOrb(d,48.0)*uGlint.y);
}
vec3 companionAt(vec3 bg, vec3 rd, vec4 pilot, int i) {
  float dist = length(pilot.xyz);
  vec3 bearing = pilot.xyz/dist;
  float ahead = dot(rd,bearing);
  float age = uFailures[i];
  bool shedding = i==2 && uChip.w>=0.0;
  vec4 path = textureLod(uCover,vUv-uJit,0.0);
  bool soft = uFailures.w<0.0;
  float altitude = uCam.y+pilot.y;
  float entry = (1.0-smoothstep(179.0,228.0,altitude))*smoothstep(87.0,131.0,altitude);
  float fire = i==2 && !soft ? (1.0-smoothstep(${LOSSES[2]}.0,${SHEDDING[0]}.0,uCam.y))*exp(-1.8*max(age,0.0)) : 0.0;
  float visible = throughAt(path,dist);
  // The tiny cabin-light buffer cannot resolve a beacon or its wake.
  vec3 col = bg;
  if (uLamp.x>0.0) col = wakeAt(bg,rd,pilot.xyz,i,path,entry,fire);
  if (shedding) {
    col = mix(col,wreck(col,rd,uChip.xyz,uChip.w,i,true),throughAt(path,length(uChip.xyz)));
    col += burstFlare(uChip.xyz,uChip.w,true);
  }
  if (age>=0.0) {
    if (!soft) {
      col = mix(col,wreck(col,rd,pilot.xyz,age,i,false),visible);
      col += burstFlare(pilot.xyz,age,false);
    }
    return mix(bg,col,pilot.w);
  }
  if (uLamp.x==0.0 || ahead<0.996) return mix(bg,col,pilot.w);
  vec3 side = normalize(cross(bearing,vec3(0,1,0)));
  vec3 top = cross(side,bearing);
  vec2 xy = vec2(dot(rd,side),dot(rd,top))/ahead;
  float phase = max(0.0,uFailures.w)+float(i)*0.69;
  vec3 angle = vec3(0.87+0.18*sin(phase*0.46)+fire*4.8,1.2+0.15*sin(phase),-0.35);
  float resolved = smoothstep(0.4,1.4,0.002/(uLamp.x*dist));
  vec3 body = col;
  if (resolved>0.0) body = mix(col,probeBody(col,xy,dist*1000.0,angle,mat3(side,top,-bearing),true),resolved*visible);
  vec3 lamp = i==2 ? vec3(0.46,0.84,1.0) : vec3(1.0,0.89,0.72);
  vec2 lens = vec2(length(uRight),length(uUp));
  float z = dot(bearing,uFwd);
  if (z>0.0) {
    vec2 src = 0.5+0.5*vec2(dot(bearing,uRight),dot(bearing,uUp))/(z*lens*lens);
    // Undo the march jitter. Integrate the source disc once, without
    // moving the light or sampling a second noisy mask over the streak.
    vec2 pixel = 0.86/vec2(textureSize(uCover,0));
    float clear = 0.0, low = 1.0, high = 0.0;
    for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {
      float weight = (x==0 ? 2.0 : 1.0)*(y==0 ? 2.0 : 1.0);
      float ray = throughAt(textureLod(uCover,src-uJit+pixel*vec2(x,y),0.0),dist);
      clear += weight*ray/16.0;
      low = min(low,ray);
      high = max(high,ray);
    }
    vec2 d = flOffset(vUv,src,lens.x/lens.y,1.0);
    // Mist softens the core first. Only partial cover modulates the veil.
    float edge = 4.0*clear*(1.0-clear)*smoothstep(0.02,0.36,high-low);
    float shimmer = soft ? 0.0 : 0.12*edge*sin(phase*8.6+sin(phase*4.2));
    float strength = (0.64+0.36*exp(-dist/50.0))*sqrt(clear)*(1.0+shimmer)*uLamp.y;
    float size = max(0.00115,1.08*uLamp.x)*uGlint.x;
    float r = length(d)/max(size,0.0001);
    float streak = flStreak(d,vec3(1.0,0.12,0.015),vec3(980,420,140),0.007*uGlint.x+0.0001);
    float daylight = smoothstep(0.0,50.0,uCam.y);
    body += lamp*strength*((0.88+0.78*daylight)*sqrt(clear)*exp(-r*r)+0.085*uGlint.y*exp(-0.53*r));
    body += mix(lamp,vec3(0.49,0.75,1.0),0.63)*strength*uGlint.z*streak*(0.16+0.19*daylight);
    body += vec3(1.0,0.33,0.065)*(entry+fire)*clear*2.1*exp(-0.78*r);
  }
  return mix(bg,body,pilot.w);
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
