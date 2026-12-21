// The probe crosses three shear layers under the water clouds.
export const SHELF_SIZE = [160, 160, 96] as const;

const BOUNDS = /* glsl */`
const vec2 SHELF_C = vec2(0.0, -12.0);
const float SHELF_SPAN = 88.0;
const float SHELF_GAP = 28.0 / 3.0;
// The middle sheet dips across the descent column.
float shelfHeight(vec2 xz, float h) {
  float wave = sin(0.115*xz.x + 0.054*xz.y + 0.8);
  float dip = 1.0 - smoothstep(0.0, 13.0, abs(h - 14.0));
  return h + (1.65*wave + 1.8*dip) * smoothstep(0.0, 6.0, min(h,28.0-h));
}
`;

export const SHELF_FS = /* glsl */`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 o;
uniform sampler3D uVol;
uniform float uZ;
${BOUNDS}
// Heights run from zero at the veil to 28 at water.
float shelfCell(vec3 p) {
  if (p.y <= 0.0 || p.y >= 28.0) return 0.0;
  float h = shelfHeight(p.xz, p.y);
  float tier = floor(h / SHELF_GAP);
  float y = h - (4.5 + SHELF_GAP * tier);
  // Shear turns the lowest bank across the other two.
  vec2 axis = tier < 0.5 ? vec2(0.94, -0.34) : vec2(0.97, 0.24);
  vec2 xz = vec2(dot(p.xz, axis), dot(p.xz, vec2(-axis.y, axis.x)));
  vec3 q = vec3(xz.x - 1.25*y, y, xz.y);
  vec4 mass = textureLod(uVol, q/vec3(80.0,46.0,54.0) + tier*0.31, 0.0);
  q.xz += 5.2*(mass.ag - 0.5);
  vec4 curl = textureLod(uVol, q/vec3(32.0,17.0,18.0) + 0.37, 0.0);
  q += 1.9*(curl.agb - 0.5);
  vec4 roll = textureLod(uVol, q/vec3(12.0,6.4,7.0), 0.0);
  // Offset the tears so the probe passes alternate banks.
  float side = tier == 1.0 ? -1.0 : 1.0;
  vec2 cut = q.xz - vec2(3.1*side, -4.0);
  float lip = length(cut*vec2(0.15,0.083)) - 1.0;
  float lace = 0.58*(mass.a-0.5) + 0.38*(curl.a-0.5) + 0.2*(roll.g-0.5);
  float cover = smoothstep(-0.24,0.14,lip + lace);
  cover *= smoothstep(-0.15,0.11,lace + 0.08 + 0.07*tier);
  // Flat bases carry rolled crowns and torn strands underneath.
  float relief = 2.4*(mass.b-0.46) + 1.7*(curl.b-0.46) + 0.9*(roll.g-0.46);
  float level = y - 2.7*(mass.a-0.5) - 0.85*(curl.a-0.5);
  float skin = min(1.85 + 1.65*relief - level, 1.32 + 0.67*relief + level);
  float body = smoothstep(-0.85,0.72,skin) * (0.63 + 0.37*curl.b);
  return body * cover * (1.0-smoothstep(3.4,4.46,abs(y)));
}
void main() {
  vec2 xz = SHELF_C + (vUv-0.5)*SHELF_SPAN;
  vec3 p = vec3(xz.x, uZ*28.0, xz.y);
  float core = shelfCell(p);
  // Transmitted light comes from the thinner water clouds to starboard.
  vec3 light = normalize(vec3(0.55,1.0,-0.29));
  // Project the break in the water clouds onto each shelf.
  vec2 gap = (xz + (28.0-p.y)*light.xz/light.y - vec2(10.0,-17.0))/vec2(11.0,16.0);
  float pool = exp(-dot(gap,gap));
  float depth = 0.0, rim = 0.0, stepKm = 0.38;
  for (int i=0; i<8; i++) {
    p += light*stepKm;
    float d = shelfCell(p);
    if (i==0) rim = core-d;
    depth += d*min(stepKm,3.0);
    stepKm *= 1.52;
  }
  o = vec4(core,(0.24+0.76*pool)*exp(-depth*0.72),0.5+rim,exp(-depth*0.21));
}`;

export const SHELVES = /* glsl */`
uniform sampler3D uShelf;
${BOUNDS}
vec4 shelfBank(vec3 p, float fine) {
  float h = p.y + 140.0;
  // Keep each current uniform through its cloud to limit stretching.
  float middle = smoothstep(6.0,9.0,h) * (1.0-smoothstep(16.0,19.0,h));
  vec3 wind = vec3(mix(0.068,-0.046,middle),0.0,-0.012)*uT;
  vec4 curl = textureLod(uVol,(p-wind)/vec3(14.0,7.0,8.0),0.0);
  vec3 shift = (curl.agb-0.5)*vec3(2.6,1.25,1.7);
  vec3 uv = vec3((p.xz+shift.xz-SHELF_C)/SHELF_SPAN+0.5,(h+shift.y)/28.0);
  vec4 bank = textureLod(uShelf,uv,0.0);
  if (bank.r > 0.01) {
    float fringe = textureLod(uVol,(p+shift-wind)/vec3(5.4,2.3,3.2),0.0).g;
    float fray = 0.49*(curl.b-0.46) + fine*0.42*(fringe-0.46);
    bank.r = smoothstep(0.04,0.86,bank.r + fray*smoothstep(0.01,0.15,bank.r));
    bank.b = clamp(bank.b + 0.6*fray,0.0,1.0);
  }
  return bank;
}`;
