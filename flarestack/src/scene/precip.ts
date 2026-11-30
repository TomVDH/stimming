// Precipitation: streaks in a box of air in front of the camera.
// Ported from Tarp wrap's use of shared/precipfield.js.
// The sky lights the drops; the flare lights them from far off.
import { AdditiveBlending, HemisphereLight, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { PRECIPFIELD, PF_RAIN, PF_SNOW } from '../../../shared/precipfield.js';
import { reduced } from '../../../shared/stim.js';
import { flames } from './flame.ts';
import { qs } from '../setup.ts';
import { windAt } from './wind.ts';

// What falls: each kind is a precipfield preset, a count and a light gain.
const FALLS = {
  rain: { ...PF_RAIN, count: 1, gain: 1 },
  drizzle: { ...PF_RAIN, fall: 3.2, radius: 0.0004, radiusVar: 0.0003, flutter: 0.05, rate: 2, lobe: 0.85, count: 1.7, gain: 0.8 },
  downpour: { ...PF_RAIN, fall: 9.6, radius: 0.0016, radiusVar: 0.0014, lobe: 0.78, count: 2.6, gain: 1.1 },
  sleet: { ...PF_RAIN, fall: 5.5, radius: 0.0014, radiusVar: 0.001, flutter: 0.08, rate: 3, lobe: 0.6, expo: 1 / 40, count: 1.2, gain: 1.2 },
  snow: { ...PF_SNOW, count: 1.5, gain: 1.5 },
  hail: { ...PF_RAIN, fall: 14, radius: 0.004, radiusVar: 0.003, lobe: 0.3, expo: 1 / 90, count: 0.35, gain: 1.3 },
};
export type FallKey = keyof typeof FALLS | 'none';
const isFall = (v: string): v is keyof typeof FALLS => v in FALLS;

// Every live setting; each one has a Dev row.
// Nothing falls until Tom picks a kind.
// QA can open a kind with ?precip=<kind>; it is not saved.
const asked = qs.get('precip') ?? '';
export const PRECIP = { kind: (isFall(asked) ? asked : 'none') as FallKey, drops: 1, light: 1, wind: 1 };

// The most drops, at Drops 3 in a downpour.
const N = 9000, N_MAX = Math.ceil(N * 3 * 2.6);
// The box of air, in metres; its middle stands ahead of the camera.
const SIZE = new Vector3(40, 26, 40), AHEAD = 15;

const VS = /* glsl */`
${PRECIPFIELD}
uniform vec3 uSky, uVel, uCam, uLo, uSize, uFlameP, uFlameC;
uniform vec2 uRes, uDrift;
uniform float uFall, uGain, uT;
// uKind: fall speed, drop radius, its spread, exposure. uKind2: lobe, flutter size, flutter rate.
uniform vec4 uKind;
uniform vec3 uKind2;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float id = float(gl_InstanceID);
  vec3 r = pfHash3(id * 1.37 + 0.5);
  vec3 r2 = pfHash3(id * 2.91 + 7.0);
  float spd = 0.8 + 0.4 * r2.x;
  float w1 = uKind2.z * (0.6 + 0.8 * r2.z), ph = r2.x * 6.283;
  // The box wraps, so the drops hold their place as the camera moves.
  vec3 p = pfPlace(r, uLo, uSize, uDrift * spd, uFall * spd, pfFlutter(uT, w1, ph, uKind2.y));
  vec3 vel = vec3(uVel.x, -uKind.x, uVel.z) * spd + pfFlutterVel(uT, w1, ph, uKind2.y);
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.w, 1.0);
  if (c1.w < 0.4 || c0.w < 0.4) { gl_Position = pfOff; return; }
  vec3 v = normalize(uCam - p);
  vec3 rad = uSky * 0.05;
  // The flare is far off, but it is the brightest thing at sea.
  vec3 dl = p - uFlameP;
  float d2 = dot(dl, dl);
  rad += uFlameC * pfPoint(1.0, d2, 400.0, 0.0015) * pfPhase(dot(dl * inversesqrt(d2), v), uKind2.x);
  float pxPerM = uRes.y * projectionMatrix[1][1] / (2.0 * c1.w);
  float rad0 = (uKind.x > 0.0 ? uKind.y + uKind.z * r.x : 0.0) * pxPerM;
  float w = pfWidth(rad0, 0.0, 26.0);
  PfStreak s = pfStreak(pfPx(c0, uRes), pfPx(c1, uRes), w, pfPlaneCorner(position.xy), uRes, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  // The drops thin out at the far side of the box, so its edge does not show.
  float edge = 1.0 - smoothstep(0.7, 1.0, c1.w / (uSize.x * 1.1));
  vCol = rad * edge * pfSpread(rad0, s.len, s.w) * uGain;
  gl_Position = s.pos;
}`;
const FS = /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen;
varying float vW;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

let made: { geo: InstancedBufferGeometry; quad: PlaneGeometry; mat: ShaderMaterial } | null = null;
export function disposePrecip() { made?.geo.dispose(); made?.quad.dispose(); made?.mat.dispose(); made = null; }

// One mesh for the whole scene; its place in the scene tree does not matter.
export function precipMesh() {
  const geo = new InstancedBufferGeometry(), quad = new PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.instanceCount = 0;
  const U = {
    uSky: { value: new Vector3() }, uVel: { value: new Vector3() }, uCam: { value: new Vector3() }, uLo: { value: new Vector3() }, uSize: { value: SIZE },
    uFlameP: { value: new Vector3() }, uFlameC: { value: new Vector3() },
    uRes: { value: new Vector2(1, 1) }, uDrift: { value: new Vector2() }, uFall: { value: 0 }, uGain: { value: 1 }, uT: { value: 0 },
    uKind: { value: new Vector4() }, uKind2: { value: new Vector3() },
  };
  const mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, transparent: true, blending: AdditiveBlending, depthWrite: false });
  made = { geo, quad, mat };
  const mesh = new Mesh(geo, mat);
  mesh.name = 'precip';
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  let last = 0, clock = 0, sky: HemisphereLight | null = null;
  const fwd = new Vector3();
  // The drops move only in a frame that draws them, so an idle page rests.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const now = performance.now(), dt = reduced() ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    const kind = isFall(PRECIP.kind) ? FALLS[PRECIP.kind] : FALLS.rain;
    clock += dt;
    // The weather's wind moves the drops, as it moves the flare.
    windAt(clock, U.uVel.value, PRECIP.wind);
    const wx = U.uVel.value.x, wz = U.uVel.value.z;
    U.uDrift.value.x += wx * dt; U.uDrift.value.y += wz * dt;
    U.uFall.value += kind.fall * dt;
    U.uT.value = clock;
    U.uKind.value.set(kind.fall, kind.radius, kind.radiusVar, kind.expo);
    U.uKind2.value.set(kind.lobe, kind.flutter, kind.rate + kind.rateVar * 0.5);
    U.uGain.value = 2600 * PRECIP.light * kind.gain;
    renderer.getDrawingBufferSize(U.uRes.value);
    camera.getWorldPosition(U.uCam.value);
    camera.getWorldDirection(fwd);
    U.uLo.value.copy(U.uCam.value).addScaledVector(fwd, AHEAD).addScaledVector(SIZE, -0.5);
    // The scene's sky light is the drops' ambient light.
    if (!sky) scene.traverse(o => { if (o instanceof HemisphereLight) sky = o; });
    if (sky) U.uSky.value.set(sky.color.r, sky.color.g, sky.color.b).multiplyScalar(sky.intensity * 0.16);
    const f = flames[0];
    if (f) { U.uFlameP.value.copy(f.pos); U.uFlameC.value.set(f.color.r, f.color.g, f.color.b).multiplyScalar(8000 * f.level); }
  };
  setPrecip(PRECIP.kind);
  return mesh;
}

// Picks what falls; 'none' hides the mesh, so it costs nothing.
export function setPrecip(kind: FallKey) {
  PRECIP.kind = kind;
  if (!made) return;
  const k = isFall(kind) ? FALLS[kind] : null;
  made.geo.instanceCount = k ? Math.min(N_MAX, Math.round(N * PRECIP.drops * k.count)) : 0;
}

/* ---------- Dev rows ---------- */
// The rows for the bar's Dev sheet; wake starts the frame loop again.
export function precipDev(wake: () => void) {
  const LABEL: Record<FallKey, string> = { rain: 'Rain', drizzle: 'Drizzle', downpour: 'Downpour', sleet: 'Sleet', snow: 'Snow', hail: 'Hail', none: 'None' };
  const row = (id: 'drops' | 'light' | 'wind', label: string) => ({
    id: `precip.${id}`, label, type: 'slider' as const, min: 0, max: 3, step: 0.05, value: PRECIP[id], group: 'Weather',
    onInput: (v: number) => { PRECIP[id] = v; setPrecip(PRECIP.kind); wake(); },
  });
  return [
    {
      id: 'precip.kind', label: 'Falling', type: 'choice' as const, value: PRECIP.kind as string, persist: true, group: 'Weather',
      options: (Object.keys(LABEL) as FallKey[]).map(value => ({ value, label: LABEL[value] })),
      onPick: (v: string) => { setPrecip(v === 'none' || isFall(v) ? v : 'none'); wake(); },
    },
    row('drops', 'Drops'),
    row('light', 'Drop light'),
    row('wind', 'Drop wind'),
  ];
}
