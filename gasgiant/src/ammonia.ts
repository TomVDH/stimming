// The descent crosses a downdraft between two ammonia cells.
export const BANK_SIZE = [144, 144, 112] as const;
const BOUNDS = /* glsl */`
const vec3 BANK_LO = vec3(-16.0, -23.0, -5.0);
const vec3 BANK_SPAN = vec3(36.0, 36.0, 28.0);
`;

export const BANK_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler3D uVol;
uniform float uZ;
${BOUNDS}
// Wind shears the crowns eastward. The roots spread below them.
float cell(vec3 p) {
  vec3 q = p;
  q.x -= 0.22*(p.y-11.0);
  vec4 a = textureLod(uVol, q/29.0+vec3(0.12,0.38,0.4),0.0);
  q += 3.7*(a.agb-0.5);
  vec4 b = textureLod(uVol,q/11.6,0.0);
  vec4 c = textureLod(uVol,(q+0.9*b.agb)/3.9,0.0);
  float rolls = 3.5*(a.b-0.46)+1.85*(b.b-0.46)+0.73*(c.g-0.46);
  // Offset lobes overlap across the sightline at different heights.
  float west = length((q-vec3(-4.9,10.0,-5.8))*vec3(0.89,0.56,0.83))-4.2;
  float east = length((q-vec3(7.8,12.6,-3.0))*vec3(0.93,0.69,0.86))-4.7;
  float shelf = length((q-vec3(2.7,3.0,-10.8))*vec3(0.61,1.0,0.67))-3.1;
  float wall = 0.36*(q.z+14.0)+0.8*(a.a-0.5);
  float skin = min(min(west,east),min(shelf,wall));
  float core = 0.46-0.31*skin+0.55*rolls;
  // The wind tears streamers from the sides into the gap.
  float scud = 0.14+0.52*rolls+0.24*(a.a-0.5);
  float gap = smoothstep(1.0,4.2,length(p.xz));
  float bank = max(core,scud)*gap*smoothstep(-3.8,1.5,p.y+1.8*rolls);
  float lid = 0.41*(p.y-18.7)+0.68*rolls;
  return clamp(max(lid,bank),0.0,1.0);
}
void main() {
  vec3 p = (BANK_LO+vec3(vUv,uZ)*BANK_SPAN).xzy;
  float core = cell(p);
  // The thin side of the lid admits diffuse light from above.
  vec3 l = normalize(vec3(0.55,1.0,-0.29));
  float stepKm = 0.32, depth = 0.0, rim = 0.0;
  for (int i=0; i<8; i++) {
    p += l*stepKm;
    float d = cell(p);
    if (i==0) rim = core-d;
    depth += smoothstep(0.34,0.86,d)*stepKm*(1.0-smoothstep(16.0,20.0,p.y));
    stepKm *= 1.42;
  }
  o = vec4(core, exp(-depth*0.41), 0.5+rim, exp(-depth*0.12));
}`;

export const BANK = /* glsl */`
uniform sampler3D uBank;
${BOUNDS}
// Keep the moving edge and its baked shadow together.
vec4 ammoniaBank(vec3 p, float fine) {
  vec3 q = p+vec3(-0.035,-0.053,0.012)*uT;
  vec4 curl = textureLod(uVol,q/6.2,0.0);
  vec3 offset = (curl.agb-0.5)*0.82;
  vec4 bank = textureLod(uBank, (p.xzy+offset.xzy-BANK_LO)/BANK_SPAN,0.0);
  float edge = textureLod(uVol,(q+offset)/2.1,0.0).g;
  float fray = (curl.b-0.46)*0.4+fine*(edge-0.46)*0.23;
  bank.r = smoothstep(0.35,0.85,bank.r+fray);
  bank.b = clamp(bank.b+0.48*fray,0.0,1.0);
  return bank;
}
vec3 bankLight(vec4 bank, float phase, float ring) {
  float rim = smoothstep(0.26,0.74,bank.b);
  float through = bank.g*(0.21+2.2*rim)*(1.0-0.76*bank.r);
  vec3 shade = mix(vec3(0.14,0.17,0.32),vec3(0.38,0.72,0.67),bank.a);
  vec3 fill = shade*(0.12+0.46*bank.a)*uTune.y;
  return fill+vec3(1.0,0.97,0.86)*through*(0.88+uTune.x*phase)*ring;
}`;
