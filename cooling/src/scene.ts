// Cooling towers: the shared scene for the toy and its steam spikes.
// The scene holds the dawn sky, the land, five towers, the stack, the bar and the sleep rule.
// Each steam method gives one GLSL function: vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd).
// It returns premultiplied colour and cover for the frame point.
// P is the point on the tower plane in metres; S points to the sun; ro and rd are the eye ray.
import { initPage, whenVisible, reduced, stage as mark, pageReady } from '../../shared/stim.js';
import { intro as playIntro } from '../../shared/intro.js';
import { environment } from '../../shared/environment.js';
import { HOURS, dayAt } from '../../shared/daytime.js';
import { SMOKE, smConsts } from '../../shared/smoke.js';

/** Five towers in one row, 2.6 km off; the eye stands 30 m up. */
export const TOWERS = 5;
/** The eye's frame: height, distance to the tower plane, horizon height on the frame, lens. */
export const CAM = { h: 30, dist: 2600, hz: 0.2, foc: 2.7 };
/** The lens on a frame of this aspect: a narrow frame takes a wider lens. */
export const focFor = (asp: number) => CAM.foc * Math.min(1, asp / 1.1);
// Tower sizes follow Ratcliffe-on-Soar: 115 m tall, 88 m across the foot.
/** The hyperboloid: waist radius, waist height, its curve, the top, the first centre, the spacing. */
export const TOWER_GLSL = /* glsl */`
const float TW = 27.0, TY = 88.0, TC = 68.4, TH = 115.0, TX0 = -300.0, TDX = 150.0;
float towR(float y) { float k = (y - TY) / TC; return TW * sqrt(1.0 + k * k); }
`;
export const TOWER = { top: 115, mouthR: 29.1, x0: -300, dx: 150 };

/** One steam source: a cooling tower or a thin stack. */
export interface Source {
  name: string;
  /** Centre across the plane, m. */
  x: number;
  /** Mouth height, m. A tower's size scales with it. */
  top: number;
  /** Mouth radius, m. */
  mouth: number;
  /** Exit speed, m/s. */
  speed: number;
  /** Steam out, 1 = a full tower. */
  rate: number;
  /** Heat per steam, 1 = a tower's warm damp air. */
  heat: number;
  tower: boolean;
  /** Billow size: 0 big soft rolls, 1 fine fast curls. */
  fine: number;
  /** Eddy strength the exhaust stirs in, 1 = a tower's. */
  churn: number;
  /** Soot: 0 white steam, 1 dark smoke. */
  soot: number;
  /** Puffs per second at the mouth. */
  surge: number;
}
// The test rig: towers at five loads, and three stacks that spew hard.
export const SOURCES: Source[] = [
  // A tall thin stack: a weak wisp that shears into fine threads.
  { name: 'tall stack', x: -470, top: 200, mouth: 4, speed: 14, rate: 0.5, heat: 3, tower: false, fine: 0.85, churn: 0.5, soot: 0.12, surge: 0.15 },
  // Towers: big soft cauliflower rolls, at five loads.
  { name: 'tower A', x: -300, top: 115, mouth: 29.1, speed: 5, rate: 1, heat: 1, tower: true, fine: 0.1, churn: 1, soot: 0, surge: 0.5 },
  { name: 'tower B, small and low', x: -150, top: 86, mouth: 21.8, speed: 3.5, rate: 0.35, heat: 0.8, tower: true, fine: 0.2, churn: 0.6, soot: 0, surge: 0.4 },
  { name: 'tower C, full load', x: 0, top: 115, mouth: 29.1, speed: 7, rate: 2.5, heat: 1.3, tower: true, fine: 0.05, churn: 1.4, soot: 0, surge: 0.7 },
  { name: 'tower D, big', x: 150, top: 127, mouth: 32.1, speed: 5, rate: 1, heat: 1, tower: true, fine: 0.15, churn: 0.9, soot: 0, surge: 0.5 },
  { name: 'tower E, small', x: 300, top: 98, mouth: 24.8, speed: 4.5, rate: 0.6, heat: 0.9, tower: true, fine: 0.25, churn: 0.8, soot: 0, surge: 0.6 },
  // A hot fast flue: a tight jet in quick puffs, torn into small curls.
  { name: 'flue', x: 470, top: 150, mouth: 3, speed: 25, rate: 2, heat: 4, tower: false, fine: 0.95, churn: 1.6, soot: 0.05, surge: 2.5 },
  // A short stub: heavy dark smoke that rolls low in lumps.
  { name: 'stub', x: 560, top: 55, mouth: 6, speed: 8, rate: 3, heat: 0.7, tower: false, fine: 0.5, churn: 1, soot: 0.75, surge: 0.3 },
];
const g4 = (a: number[]) => `vec4(${a.map(v => v.toFixed(2)).join(', ')})`;
/** The sources in GLSL: SRC (x, top, mouth, speed), SRC2 (rate, heat, tower, 0), SRC3 (fine, churn, soot, surge), srcShell. Needs TOWER_GLSL. */
export const SOURCES_GLSL = /* glsl */`
const int NSRC = ${SOURCES.length};
const vec4 SRC[NSRC] = vec4[](${SOURCES.map(q => g4([q.x, q.top, q.mouth, q.speed])).join(', ')});
const vec4 SRC2[NSRC] = vec4[](${SOURCES.map(q => g4([q.rate, q.heat, q.tower ? 1 : 0, 0])).join(', ')});
const vec4 SRC3[NSRC] = vec4[](${SOURCES.map(q => g4([q.fine, q.churn, q.soot, q.surge])).join(', ')});
// The shell radius of source i at height y; below 0 means no shell there.
float srcShell(int i, float y) {
  vec4 q = SRC[i];
  if (y < 0.0 || y > q.y) return -1.0;
  if (SRC2[i].z > 0.5) { float k = q.y / TH; return k * towR(y / k); }
  return q.z * (1.0 + 0.8 * (1.0 - y / q.y));
}
`;
/** The steam's light: Fire's smoke, with a darker shadow for a big plume. */
export const LOOK = { absorb: 1.0, ambient: 0.12, powder: 0.45, multi: 1.0, g: 0.55 };
/** Value noise in 3D: cvN and a three-octave cvFbm. */
export const NOISE_GLSL = /* glsl */`
float cvH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cvN(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cvH(i), cvH(i + vec3(1, 0, 0)), f.x), mix(cvH(i + vec3(0, 1, 0)), cvH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(cvH(i + vec3(0, 0, 1)), cvH(i + vec3(1, 0, 1)), f.x), mix(cvH(i + vec3(0, 1, 1)), cvH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float cvFbm(vec3 p) { return 0.55 * cvN(p) + 0.3 * cvN(p * 2.07 + 3.1) + 0.15 * cvN(p * 4.3 + 7.7); }
`;

/* ---------- light of the hour ---------- */
const day = dayAt(HOURS.dawn);
/** The sun's light on the steam, linear RGB. */
export const SUN_C = day.light.map(c => c * day.level * 1.5);
/** The sky's light on the steam, linear RGB. */
export const SKY_C = day.ambient.map((c, i) => (c * 0.6 + day.sky.mid[i] * 0.4) * 0.55);
/** Unit direction to the sun at dawn; y is up, z toward the eye. */
export const SUN_D = day.sun.slice();

const sceneGLSL = (steam: string) => `
uniform vec3 uSunC, uSkyC;
uniform float uWindMs, uSim;
${SMOKE}
${smConsts(LOOK)}
${TOWER_GLSL}
${SOURCES_GLSL}
${NOISE_GLSL}
const float HZ = ${CAM.hz.toFixed(3)}, CAMH = ${CAM.h.toFixed(1)}, DIST = ${CAM.dist.toFixed(1)};
${steam}
vec3 envScene(vec2 uv) {
  float asp = uRes.x / uRes.y;
  float foc = ${CAM.foc.toFixed(3)} * min(1.0, asp / 1.1);
  vec3 d = normalize(vec3((uv.x - 0.5) * asp, uv.y - HZ, -foc));
  vec3 S = normalize(uSunD);
  vec3 c = skSky(d, S, uZen, uMid, uBand, uAnti, uStars, uTime);
  vec4 cl = skCloudsN(d, S, uTime * 0.3, uCloud, uCloudLit, uCloudShade, uCloudOct);
  c = mix(c, cl.rgb, cl.a);
  vec3 hazeC = skDusk(normalize(vec3(d.x, 0.02, d.z)), S, uZen, uMid, uBand, uAnti);
  // Low far land: a soft ridge just over the horizon.
  float ridge = HZ + 0.006 + 0.008 * cvFbm(vec3(uv.x * asp * 6.0, 0.0, 1.0));
  if (uv.y < ridge) c = mix(vec3(0.004, 0.005, 0.009), hazeC, 0.72);
  // The near land, dark, with scattered lamps.
  if (d.y < 0.0) {
    float dist = CAMH / -d.y;
    c = mix(vec3(0.002, 0.0025, 0.004), hazeC, 1.0 - exp(-dist * 0.00018));
    vec2 g = vec2(uv.x * asp * 160.0, log(dist) * 60.0), gi = floor(g), gf = fract(g) - 0.5;
    if (skH(gi) > 0.993 && dist < 2400.0) {
      vec2 o = (vec2(skH(gi + 3.1), skH(gi + 7.7)) - 0.5) * 0.6;
      c += vec3(1.0, 0.55, 0.2) * exp(-dot(gf - o, gf - o) * 90.0) * 0.6 * (0.4 + skH(gi + 1.3));
    }
  }
  // The tower plane: world metres, x across and y up.
  vec2 P = vec2((uv.x - 0.5) * asp / foc * DIST, CAMH + (uv.y - HZ) / foc * DIST);
  float hazeT = 0.25;
  // The towers and stacks: lit from the low sun, mostly in silhouette.
  for (int i = 0; i < NSRC; i++) {
    float r = srcShell(i, P.y);
    if (r <= 0.0) continue;
    float nx = (P.x - SRC[i].x) / r;
    if (abs(nx) >= 1.0) continue;
    float top = SRC[i].y;
    if (SRC2[i].z > 0.5) {
      float k = top / TH, yk = P.y / k, kk = (yk - TY) / TC, drdy = TW * kk / (TC * sqrt(1.0 + kk * kk));
      vec3 n = normalize(vec3(nx, -drdy, sqrt(1.0 - nx * nx)));
      float stain = 0.8 + 0.3 * cvN(vec3(nx * 6.0 + float(i) * 9.0, yk * 0.05, 0.0));
      vec3 lit = 0.12 * stain * (uSunC * max(dot(n, S), 0.0) * 0.8 + uSkyC * (0.5 + 0.5 * n.z));
      // The rim band, and the open legs at the foot.
      if (P.y > top - 4.0 * k) lit *= 1.25;
      if (yk < 7.0) lit *= fract(nx * 14.0) < 0.55 ? 0.15 : 0.7;
      c = mix(lit, hazeC, hazeT);
    } else {
      vec3 n = vec3(nx, 0.0, sqrt(1.0 - nx * nx));
      vec3 lit = vec3(0.02, 0.02, 0.025) + 0.05 * uSunC * max(dot(n, S), 0.0);
      // A pale band near the top of a stack.
      if (P.y > top - 12.0 && P.y < top - 6.0) lit *= 3.0;
      c = mix(lit, hazeC, hazeT);
    }
    break;
  }
  // Red lamps on the tall stack.
  float blink = step(0.5, fract(uTime * 0.5));
  vec2 lamp = vec2(SRC[0].x, SRC[0].y - 3.0);
  c += vec3(1.0, 0.06, 0.03) * blink * exp(-dot(P - lamp, P - lamp) / 18.0) * 3.0;
  // The steam, over the towers.
  vec4 st = steam(P, S, vec3(0.0, CAMH, 0.0), d);
  st.rgb = mix(st.rgb, hazeC * st.a, hazeT * 0.8);
  return c * (1.0 - st.a) + st.rgb;
}`;

type EnvState = typeof import('../../shared/environment.js').ENV_DEFAULTS & {
  on: Record<string, boolean>;
  light: number[];
  lightColor: number[] | null;
  frame: boolean;
};
export type EnvRunner = Omit<ReturnType<typeof environment>, 'state' | 'clock'> & {
  state: EnvState;
  clock: { time: number; seed: number; frame: number };
  gl: WebGL2RenderingContext;
};

export interface SteamMethod {
  /** GLSL that defines vec4 steam(vec2 P, vec3 S, vec3 ro, vec3 rd), with its own uniforms. */
  glsl: string;
  uniforms?: Record<string, () => number | number[]>;
  textures?: Record<string, () => WebGLTexture | null>;
  /** Runs once on the scene's context, before the first frame. May be async. */
  boot?: (gl: WebGL2RenderingContext, env: EnvRunner) => void | Promise<void>;
  /** One step of the steam: dt in seconds, wind in m/s. */
  step?: (dt: number, windMs: number) => void;
  /** Builds a settled plume at once, for the first frame and for reduced motion. */
  warm?: (windMs: number) => void;
}

export interface Cooling {
  env: EnvRunner;
  stage: HTMLElement;
  windMs: () => number;
  wake: () => void;
}

/** Boots the page: bar, intro, scene, steam, sleep. */
export async function bootCooling(id: string, method: SteamMethod): Promise<Cooling> {
  mark('libs');
  const stage = document.getElementById('stage') as HTMLElement;
  playIntro({ ready: pageReady(15000) });
  mark('build');
  let wind = 0.25, simT = 0, visible = true, asleep = false, lastInput = performance.now();
  // The slider runs from -1 to 1: a gale of 14 m/s either way.
  const windMs = () => wind * 14;
  const act = { wind(_v: number) {} };
  const ui = initPage({ id, bar: {
    slider: { label: 'Wind', min: -1, max: 1, step: 0.01, value: wind, onInput: v => act.wind(v) },
    quality: true,
  } });
  const canvas = document.createElement('canvas');
  canvas.className = 'scene';
  stage.prepend(canvas);
  const frame = (raw: number) => {
    // Asleep 60 s after the last input: the steam eases to a stop over 2 s.
    const idle = (performance.now() - lastInput) / 1000;
    const speed = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 2);
    if (speed === 0) { asleep = true; return; }
    const dt = Math.min(raw, 0.05) * speed;
    simT += dt;
    method.step?.(dt, windMs());
  };
  let env: EnvRunner;
  try {
    env = environment(canvas, {
      scene: sceneGLSL(method.glsl),
      active: () => visible && !asleep,
      onFrame: frame,
      animated: true,
      textures: method.textures ?? {},
      uniforms: { uSunC: () => SUN_C, uSkyC: () => SKY_C, uWindMs: windMs, uSim: () => simT, ...method.uniforms },
    }) as EnvRunner;
    await method.boot?.(env.gl, env);
  } catch (err) {
    (stage.querySelector('.fail') as HTMLElement).hidden = false;
    ui.hideControls?.();
    mark('first-frame');
    throw err;
  }
  const S = env.state;
  Object.assign(S, { hour: HOURS.dawn, clouds: 0.2, stars: 0.15, haze: 0.4, bloom: 0.25, thr: 0.9, vig: 0.4, grain: 0.04, expo: 1, flGain: 0 });
  S.on.glass = false;
  S.on.water = false;
  S.on.air = false;
  S.frame = false;
  S.lightColor = [0, 0, 0];
  const wake = () => { lastInput = performance.now(); asleep = false; env.touch(); };
  act.wind = v => {
    wind = v;
    // With reduced motion the steam takes the new wind at once.
    if (reduced()) method.warm?.(windMs());
    wake();
  };
  stage.addEventListener('pointerdown', wake);
  stage.addEventListener('keydown', wake);
  method.warm?.(windMs());
  env.draw();
  canvas.classList.add('on');
  mark('first-frame');
  // A hidden tab stops the loop and the steam.
  whenVisible(stage, (v: boolean) => { visible = v; if (v) env.touch(); });
  return { env, stage, windMs, wake };
}
