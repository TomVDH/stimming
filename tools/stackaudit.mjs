// Audits each toy: shipped size, libraries, WebGL extensions, shared modules.
// It also flags hand-rolled code that a shared module already does.
// Usage: node tools/stackaudit.mjs [--write] [--table] [--hand] [id ...]
// --write puts the result in docs/inventory-stack.json.
// --hand prints each toy's own copies of shared code: { id: [module] }.
// Doc: docs/inventory-stack.md. Bean stimming-eard.
import { readFileSync, existsSync, statSync, readdirSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { gradeFromOutput } from '../shared/grade-fx.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const toys = JSON.parse(readFileSync(join(ROOT, 'toys.json'), 'utf8'));
const args = process.argv.slice(2);
const pick = args.filter(a => !a.startsWith('--'));
const MB = 1024 * 1024;

// Budget bands: docs/standards/code.md, Loading.
const BANDS = [[2.5, 'recommended'], [5, 'comfortable'], [10, 's-tier'], [Infinity, 'over']];
const band = b => BANDS.find(([cap]) => b / MB <= cap)[1];

const TEXT = new Set(['.html', '.js', '.mjs', '.ts', '.css', '.json', '.glsl', '.wgsl', '.svg', '.txt', '.yaml', '.yml', '.csv']);
const CODE = new Set(['.html', '.js', '.mjs', '.ts']);

// Tracked files are what Pages ships; dist/ is built, so read it from disk.
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const byTop = new Map();
for (const f of tracked) {
  const top = f.split('/')[0];
  if (!byTop.has(top)) byTop.set(top, []);
  byTop.get(top).push(f);
}
function walk(dir) {
  if (!existsSync(join(ROOT, dir))) return [];
  return readdirSync(join(ROOT, dir)).flatMap(n => {
    const p = `${dir}/${n}`;
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
}

// Pages skips these; the audit skips them too.
const unshipped = f => f.endsWith('.md') || /\/src\//.test(f) || f.endsWith('tsconfig.json');
// Dev files ship today but no player loads them (bean stimming-z9je).
// A subfolder with its own index.html is a side page, not the toy.
const sidePages = tracked.filter(f => /^[^/]+\/.+\/index\.html$/.test(f)).map(f => f.replace(/index\.html$/, ''));
const devFile = f => /\/(qa|captures?|spikes?|probes?|tests?|tools?|dev|archive|protos|bake)\//.test(f)
  || /\/(spike|probe|qa)[^/]*$/.test(f) || /\.(py|DS_Store)$/.test(f)
  || (/\.html$/.test(f) && !/^[^/]+\/(index|legacy)\.html$/.test(f))
  || sidePages.some(d => f.startsWith(d));
// A dev build of dist/ carries an inline source map; Pages builds without one.
const size = f => {
  try {
    if (/\/dist\/.+\.js$/.test(f)) { const t = readFileSync(join(ROOT, f)); const i = t.lastIndexOf('//# sourceMappingURL=data'); return i > 0 ? i : t.length; }
    return statSync(join(ROOT, f)).size;
  } catch { return 0; }
};
const read = f => { try { return readFileSync(join(ROOT, f), 'utf8'); } catch { return ''; } };
const gz = f => TEXT.has(extname(f)) ? gzipSync(readFileSync(join(ROOT, f)).subarray(0, size(f))).length : size(f);

// Copy FX in the bar loads every module's Dev rows; no player runs them.
const DEV_EDGE = { from: 'shared/signal.js', to: 'shared/devrows.js' };
// The shared module graph: static imports, dynamic imports, new URL() and CSS links.
const sharedRefs = text => [...text.matchAll(/(?:\.\.\/)+shared\/([A-Za-z0-9_./-]+\.(?:js|css|json|svg|png|jpg|webp|webm|mp4|woff2|mp3))/g)].map(m => 'shared/' + m[1]);
// Dev rows read fronts. A file reached only through devrows.js is not a use.
const ROWS = 'shared/devrows.js';
function sharedClosure(start, cut = '') {
  const seen = new Set(), followed = new Set();
  const stack = start.map(f => [f, true]);
  while (stack.length) {
    const [f, follow] = stack.pop();
    if (!existsSync(join(ROOT, f))) continue;
    seen.add(f);
    if (!follow || followed.has(f) || f === cut) continue;
    followed.add(f);
    // Wiring examples are quoted imports, not dependencies of a system's users.
    const t = read(f).replace(/["'`]import \{[^}]*\} from [^\n;]+;/g, '');
    // A file fetched as text downloads, but its imports never run.
    for (const m of t.matchAll(/(fetch\(\s*)?(?:from\s*|import\(\s*|new URL\(\s*|url\()['"]?(\.{1,2}\/[A-Za-z0-9_./-]+|[A-Za-z0-9_/-]+\.(?:css|woff2))['"]?/g)) {
      const to = normalize(join(dirname(f), m[2]));
      if (f !== DEV_EDGE.from || to !== DEV_EDGE.to) stack.push([to, !m[1]]);
    }
  }
  return [...seen].sort();
}

// The shell every toy loads: stim.js and its graph, the Signal bar, the CSS and its fonts.
// Fonts count at full weight; a page downloads only the faces it draws.
const SHELL = sharedClosure(['shared/stim.js', 'shared/stim.css', 'shared/intro.css', 'shared/signal.js', 'shared/signal.css']);
const sum = (list, fn = size) => list.reduce((a, f) => a + fn(f), 0);

// Pinned set: docs/standards/code.md.
const PINNED = { three: ['0.170.0', '0.186.1'], culori: ['4.0.1'], tone: ['15.0.4'], gsap: ['3.13.0'], 'simplex-noise': ['4.0.3'], 'js-yaml': ['4.1.0'], zzfx: ['1.3.2'] };
const LIBS = {
  three: /from\s*['"]three['"]|import\(\s*['"]three['"]|from\s*['"]three\/addons/,
  'three/webgpu': /['"]three\/webgpu['"]/,
  'three/tsl': /['"]three\/tsl['"]/,
  culori: /from\s*['"]culori['"]|import\(\s*['"]culori['"]|npm\/culori@/,
  tone: /from\s*['"]tone['"]|import\(\s*['"]tone['"]|\.tone\(\)/,
  gsap: /from\s*['"]gsap['"]|import\(\s*['"]gsap['"]|gsap@[\d.]+\/dist/,
  'simplex-noise': /from\s*['"]simplex-noise['"]|import\(\s*['"]simplex-noise['"]/,
  'js-yaml': /js-yaml@/,
  zzfx: /zzfx@/,
};

// A toy draws a flare when it calls one; a loaded file draws nothing.
const FLARE_CALL = /\bfl(Flare|Buoy|Veil|Streak|Ghosts)\(|\bflarePass\(\{|\bmakeFlare\(TSL/;
// How a toy draws a shared flare: 'lens' traces it, 'formula' is flare.js, null is none.
function flareBy(text) {
  if (/\blensLights\(/.test(text)) return 'lens';
  if (FLARE_CALL.test(text)) return 'formula';
  // environment.js flares unless the toy switches it off for good.
  if (/shared\/environment\.js/.test(text) && !(/\bflGain:\s*0\b/.test(text) && !/\.flGain\s*=/.test(text)) && !(/\bflare:\s*false/.test(text) && !/\bon\.flare\s*=/.test(text))) return 'formula';
  return null;
}

// A toy that matches `own` and does not use `module` hand-rolls the module.
const HAND = [
  { module: 'gl.js', use: /shared\/(gl|environment)\.js/, own: /\.createShader\(/, note: 'compiles its own shaders' },
  { module: 'stim.js audioKit()', use: /audioKit\(/, own: /new\s*\(?\s*(window\.)?(AudioContext|webkitAudioContext)/, note: 'makes its own AudioContext' },
  { module: 'stim.js fitCanvas()/pixelRatio()', use: /fitCanvas\(|pixelRatio\(|fitRenderer\(/, own: /devicePixelRatio/, note: 'reads devicePixelRatio itself' },
  { module: 'stim.js whenVisible()', use: /whenVisible\(/, own: /visibilitychange|document\.hidden/, note: 'watches visibility itself' },
  { module: 'stim.js oklchLinear()', use: /oklchLinear\(|oklchRgb\(/, own: /(function\s+lin\s*\(|const\s+lin\s*=)/, note: 'copies the sRGB to linear lin()' },
  { module: 'output.js', use: /shared\/(output|environment)\.js|OUTPUT/, own: /\bvec3\s+(aces|acesFilm|ACESFilm|tonemap|toneMap)\w*\s*\(/i, note: 'copies an ACES curve in GLSL' },
  { module: 'sky.js', use: /shared\/(sky|daytime|environment)\.js/, own: /rayleigh|\bmiePhase|\bbetaR\b|\bbetaM\b/i, note: 'copies Rayleigh or Mie sky maths' },
  { module: 'smoke.js / fire.js', use: /shared\/(smoke|fire|clouds)\.js/, own: /henyey|\bhgPhase|\bphaseHG|powder\s*\(/i, note: 'copies a Henyey-Greenstein or powder term' },
  { module: 'daytime.js', use: /shared\/daytime\.js/, own: /sunElev|sunAlt|solarElev|\bhourOfDay\b|\bdayFrac\b|\btimeOfDay\b|\bskyAt\(/, note: 'runs its own time of day, or skyAt() alone' },
  { module: 'glow.js bloomChain', use: /shared\/(glow|environment)\.js/, own: /(bloom|glow)\w*(Fbo|Fb|Target|Mips?|Chain|Blur|Down|Up)\w*\s*=|function\s+\w*(bloom|Bloom)\w*\s*\(/, note: 'builds its own bloom (raw WebGL2)', gl: true },
  { module: 'grade.js', use: /shared\/(grade|environment)\.js/, own: /float\s+(grain|vignette|vig)\w*\s*\(|vec3\s+grade\w*\s*\(/, note: 'grades or vignettes in its own shader', gl: true },
  { module: 'precip.js / precipfield.js', use: /shared\/(precip|precipfield|environment)\.js/, own: /rainStreak|snowflake|\bsnowFall|\bprecip\w*\s*[(=]/i, note: 'draws its own rain or snow' },
  { module: 'flare.js', use: { test: flareBy }, own: /\b(float|vec3)\s+(lens)?[Ff]lare\w*\s*\(|\b(float|vec3)\s+ghost\w*\s*\(|\bfunction\s+makeFlares\s*\(|\bconst\s+flare\s*=\s*new\s+(ShaderPass|Mesh)\(|\bvec3\s+spikes\s*\(/, note: 'draws its own lens flare' },
  { module: 'water.js', use: /shared\/(water|environment)\.js/, own: /gerstner|(float|vec3)\s+swell\w*\s*\(/i, note: 'copies a swell or Gerstner wave' },
  // Name matches from a scan of every toy's GLSL (2026-11-29). Confirm each in the toy.
  { module: 'output.js', use: /shared\/(output|environment)\.js|OUTPUT/, own: /\b(vec3|float)\s+(film\w*|srgb\w*|toSrgb|linToSrgb|knee|softKnee)\s*\(\s*(in\s+)?(vec3|float)/, note: 'defines its own film curve, sRGB or knee' },
  { module: 'sky.js', use: /shared\/(sky|daytime|environment)\.js/, own: /\b(vec3|float)\s+(sky|skyCol\w*|stars|starField|k2sky|k2haze\w*)\s*\(/, note: 'draws its own sky or stars' },
  { module: 'smoke.js / fire.js', use: /shared\/(smoke|fire|clouds)\.js/, own: /\bfloat\s+hg\s*\(/, note: 'defines its own hg() phase' },
  { module: 'bokeh.js', use: /shared\/bokeh\.js/, own: /\bfloat\s+coc\s*\(/, note: 'computes its own depth-of-field blur' },
  { module: 'flashguard.js', use: /shared\/flashguard(-three)?\.js/, own: /\bisnan\s*\(|\bisinf\s*\(|\bfgSafe\s*=|\bfgCh\s*=/, note: 'scrubs NaN or Inf in its own code' },
];
// Repeated code with no shared module yet.
const GAPS = {
  'noise.js (GLSL noise)': /\bfbm\s*\(|\bsnoise\s*\(|\bhash1[123]\s*\(|\bvnoise\s*\(|\bvalueNoise\s*\(/,
  'pointer.js (tap, drag, hold)': /setPointerCapture[\s\S]*?(260|\b8\s*\*\s*8|> ?8\b|>= ?8\b)/,
  'voices.js (synth voices)': /createOscillator\(/,
  'bloomPass (three.js bloom)': /UnrealBloomPass|BloomNode|bloom\(\s*/,
  'envmap (three.js room light)': /RoomEnvironment|PMREMGenerator/,
  'orbit rig (three.js camera)': /OrbitControls/,
  'composer (three.js post)': /EffectComposer|PostProcessing\(/,
  'volume kit (3D grid fluid on an atlas)': /\bfloat\s+lightT\s*\(|\bvec\d\s+tuv\s*\(|\bfloat\s+Pr\s*\(/,
  'bicubic bloom (B-spline upsample)': /\b(float|vec\d)\s+(bsw|bic)\s*\(/,
  'sdf.js (shape helpers)': /\bfloat\s+(sdBox|smin|sdSeg|sdRBox|sdCapsule)\s*\(/,
  'pbr (Fresnel, GGX)': /\b(float|vec3)\s+(fres\w*|ggx\w*|fresnel\w*)\s*\(/,
  'fluid.js (grid fluid solver)': /divergence|\bjacobi\b|advect/i,
  'dispose kit (three.js leave)': /\.dispose\(\)/,
  'sample loader (sound files)': /decodeAudioData|new Audio\(/,
};

// Module call sites and the values a toy passes. shaderbench/ reads them.
// A literal becomes a number; anything else stays as its source text.
const num = v => (/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/.test(v.trim()) ? Number(v) : { expr: v.trim() });
// Splits a call's arguments at top-level commas.
function callArgs(t, open) {
  const out = []; let depth = 0, cur = '';
  for (let i = open; i < t.length; i++) {
    const c = t[i];
    if (c === '(' || c === '[' || c === '{') { depth++; if (depth === 1) continue; }
    if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) { out.push(cur); return out; } }
    if (c === ',' && depth === 1) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  return null;
}
const objArgs = body => Object.fromEntries([...body.matchAll(/(\w+)\s*:\s*([^,}]+(?:\([^)]*\))?)/g)].map(m => [m[1], num(m[2])]));
const vec3 = v => { const m = v.match(/^\s*vec3\(([^)]*)\)\s*$/); if (!m) return num(v); const a = m[1].split(',').map(x => num(x)); return a.length === 1 ? [a[0], a[0], a[0]] : a; };
const SITES = [
  { module: 'clouds', re: /\$\{STORM_BASE\}|\bmakeStormBase\(/g, read: () => ({ mode: 'storm' }) },
  { module: 'glow', re: /\.render\(([^;]*?)\{([^}]*threshold[^}]*)\}/g, read: m => objArgs(m[2]) },
  { module: 'grade', re: /\bgdGrade\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    return a && a.length >= 8 ? { tint: vec3(a[4]), vig: num(a[5]), vigIn: num(a[6]), grain: num(a[7]) } : null;
  } },
  { module: 'grade', re: /\bgradePass\(\s*(\{[^}]*\})?\s*\)/g, read: m => ({ via: 'gradePass', ...(m[1] ? objArgs(m[1]) : {}) }) },
  { module: 'output', re: /\bouFilm(Aces)?\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    return a && a.length >= 3 ? { curve: m[1] ? 'ouFilmAces' : 'ouFilm', exposure: num(a[1]) } : null;
  } },
  // flFlare(uv, src, asp, col, size, k): k holds veil, streak, ghost.
  { module: 'flare', re: /\bflFlare\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    if (!a || a.length < 6 || /vec3 k\)|float size/.test(a.join())) return null;
    const k = vec3(a[5]);
    return { mode: 'flare', size: num(a[4]), ...(Array.isArray(k) ? { veil: k[0], streak: k[1], ghost: k[2] } : { k }) };
  } },
  // flBuoy(uv, src, asp, col, size, k, look, warmth): k holds orb, streak, ghost.
  { module: 'flare', re: /\bflBuoy\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    if (!a || a.length < 8 || /vec4 look/.test(a.join())) return null;
    const k = vec3(a[5]);
    return { mode: 'buoy', size: num(a[4]), ...(Array.isArray(k) ? { orb: k[0], streak: k[1], ghost: k[2] } : { k }), look: num(a[6]), warmth: num(a[7]) };
  } },
  // skyAt(hour) in JS. A file with its own GLSL skyAt(vec3) is not a site.
  { module: 'sky', re: /\bskyAt\(/g, read: (m, t) => {
    if (/vec3\s+skyAt\s*\(/.test(t)) return null;
    const a = callArgs(t, m.index + m[0].length - 1);
    return a && a.length === 1 && !/:/.test(a[0]) ? { skHour: num(a[0]) } : null;
  } },
  // skClouds(dir, sun, t, cover, lit, shade) and skCloudsN(..., octaves).
  { module: 'sky', re: /\bskClouds(N)?\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    return a && a.length >= 6 && !/vec3 dir/.test(a[0]) ? { skCover: num(a[3]), ...(m[1] ? { octaves: num(a[6]) } : {}) } : null;
  } },
  // skHaze(cam, P, density, height).
  { module: 'sky', re: /\bskHaze\(/g, read: (m, t) => {
    const a = callArgs(t, m.index + m[0].length - 1);
    return a && a.length === 4 && !/vec3 cam/.test(a[0]) ? { hazeD: num(a[2]), hazeH: num(a[3]) } : null;
  } },
  // A JS toy that takes a FLARE_BUOY lamp takes its numbers.
  { module: 'flare', re: /\bFLARE_BUOY\.(sun|searchlight|nav|buoy)\b/g, read: m => ({ mode: 'buoy', via: `FLARE_BUOY.${m[1]}`, ...FLARE_BUOY[m[1]] }) },
];
// flare.js lamps, for a toy that names one.
const FLARE_BUOY = { searchlight: { orb: 2, streak: 0.69, ghost: 0.81 }, nav: { orb: 0.37, streak: 0, ghost: 0 }, buoy: { orb: 0.4, streak: 0.06, ghost: 0 }, sun: { orb: 0.5, streak: 0.4, ghost: 0.3, size: 2.5 } };
// daytime.js presets, to read HOURS.name as a number.
const HOURS = { dawn: 6.2, day: 12.5, afternoon: 16, golden: 18.3, dusk: 19.3, blue: 20.6, night: 23 };
const hourOf = v => (typeof v === 'object' && /^HOURS\.(\w+)$/.test(v.expr) ? HOURS[v.expr.slice(6)] ?? v : v);
// One daytime site per file: the clock's settings, the presets named, the local clock.
function daySite(t) {
  if (!/shared\/daytime\.js/.test(t)) return null;
  const c = t.match(/\bdayClock\(\s*\{([^}]*)\}/);
  const v = c ? objArgs(c[1]) : {};
  if ('hour' in v) v.hour = hourOf(v.hour);
  const presets = Object.keys(HOURS).filter(k => new RegExp(`HOURS\\.${k}\\b|['"]${k}['"]`).test(t));
  return { clock: !!c, ...v, presets, local: /\blocalHour\(/.test(t), dayAt: /\bdayAt\(/.test(t), photocell: /\bphotocell\(/.test(t) };
}
// A bare name resolves to its literal in the same file: const float BASE = 1.5.
const resolve = (v, t) => {
  if (typeof v !== 'object' || !/^[A-Za-z_]\w*$/.test(v.expr)) return v;
  const all = [...t.matchAll(new RegExp(`\\b${v.expr}\\s*=\\s*(-?[\\d.]+)\\b`, 'g'))];
  // A GLSL constant wins over a JS one of the same name.
  const glsl = all.find(m => /\bfloat\b/.test(t.slice(t.lastIndexOf('\n', m.index), m.index)));
  const m = glsl || all[0];
  return m ? Number(m[1]) : v;
};
// One clouds site per file: the field's arguments, the toy's ray gain, the phase.
function cloudSite(t) {
  if (!/\bcl(Phase|ShaftLook|ShaftsField|ShaftGate)\(/.test(t)) return null;
  const v = { phase: /\bclPhase\(/.test(t), shafts: /\bclShaftLook\(/.test(t) };
  const f = t.match(/\bclShaftsField\(/g) && [...t.matchAll(/\bclShaftsField\(/g)].find(m => !/vec2\s+$/.test(t.slice(m.index - 6, m.index)));
  if (f) {
    const a = callArgs(t, f.index + f[0].length - 1);
    if (a && a.length >= 9) Object.assign(v, { tMax: resolve(num(a[2]), t), base: resolve(num(a[3]), t), top: resolve(num(a[4]), t), ext: resolve(num(a[6]), t), reach: resolve(num(a[7]), t) });
  }
  const g = t.match(/\b(shaftGain|shafts)\s*[:=]\s*(\d+\.?\d*)\b/);
  if (g) v.gain = Number(g[2]);
  return v;
}
// smoke.js's preset, to read a look that spreads it.
const SM_FIRE = { absorb: 2.0, ambient: 0.5, powder: 0.59, multi: 1.0, g: 0.55 };
// One smoke site per smConsts() call: the look, and the ambient scale at smLight().
function smokeSites(t) {
  const out = [];
  for (const m of t.matchAll(/\bsmConsts\(\s*([A-Za-z_]\w*)?\s*\)/g)) {
    const name = m[1];
    let look = { ...SM_FIRE }, via = name || 'SM_FIRE';
    if (name && name !== 'SM_FIRE') {
      const d = t.match(new RegExp(`\\b${name}\\s*=\\s*\\{([^}]*)\\}`));
      if (d) look = { ...(/\.\.\.SM_FIRE/.test(d[1]) ? SM_FIRE : {}), ...objArgs(d[1].replace(/\.\.\.SM_FIRE\s*,?/, '')) };
      else look = { look: { expr: name } };
    }
    const k = t.match(/smAmbient\s*\*\s*(\d*\.?\d+)/);
    if (k && typeof look.ambient === 'number') look.ambient = +(look.ambient * Number(k[1])).toFixed(4);
    out.push({ index: m.index, values: { via, ...look, ambientScale: k ? Number(k[1]) : 1 } });
  }
  return out;
}
// precipfield.js presets: a toy that names one takes its numbers.
const PF = {
  PF_SNOW: { fall: 1.1, radius: 0.0018, radiusVar: 0.0016, flutter: 0.35, rate: 1.3, rateVar: 2.1, lobe: 0.55, expo: 1 / 60 },
  PF_RAIN: { fall: 8.5, radius: 0.001, radiusVar: 0.001, flutter: 0, rate: 0, rateVar: 0, lobe: 0.8, expo: 1.6 / 30 },
};
// One flash guard site per file: the three.js patch, a pasted guard, or the bloom chain.
function guardSite(t) {
  const three = t.search(/shared\/flashguard-three\.js/), paste = t.search(/import\s*\{[^}]*FLASHGUARD[^}]*\}\s*from\s*['"][./]*shared\/flashguard\.js/);
  const chain = /\bbloomChain\(/.test(t) && /shared\/glow\.js/.test(t) ? t.search(/\bbloomChain\(/) : -1;
  const at = [three, paste, chain].filter(i => i >= 0);
  if (!at.length) return null;
  const via = [three >= 0 && 'flashguard-three', paste >= 0 && 'FLASHGUARD', chain >= 0 && 'bloomChain'].filter(Boolean).join(' + ');
  const calls = (t.match(/\bfgSafe\s*\(/g) || []).length;
  return { line: t.slice(0, Math.min(...at)).split('\n').length, values: { via, ...(paste >= 0 ? { fgSafe: calls } : {}) } };
}
function sites(files) {
  const out = [];
  for (const f of files) {
    const t = read(f);
    for (const sm of smokeSites(t)) out.push({ module: 'smoke', file: f, line: t.slice(0, sm.index).split('\n').length, values: sm.values });
    // One precipfield site per preset a file imports.
    for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][./]*shared\/precipfield\.js['"]/g))
      for (const n of Object.keys(PF).filter(n => new RegExp(`\\b${n}\\b`).test(m[1])))
        out.push({ module: 'precip', file: f, line: t.slice(0, m.index).split('\n').length, values: { via: n, ...PF[n] } });
    const cs = cloudSite(t);
    if (cs) out.push({ module: 'clouds', file: f, line: t.slice(0, t.search(/\bcl(Phase|ShaftLook|ShaftsField|ShaftGate)\(/)).split('\n').length, values: cs });
    const ds = daySite(t);
    if (ds && (ds.clock || ds.presets.length || ds.local || ds.dayAt)) out.push({ module: 'daytime', file: f, line: (t.slice(0, t.search(/shared\/daytime\.js/)).split('\n').length), values: ds });
    for (const s of SITES) for (const m of t.matchAll(s.re)) {
      const v = s.read(m, t);
      if (v) out.push({ module: s.module, file: f, line: t.slice(0, m.index).split('\n').length, values: v });
    }
    // The flash guard: the route a file takes.
    const fg = guardSite(t);
    if (fg) out.push({ module: 'guard', file: f, line: fg.line, values: fg.values });
    // Output parts a toy calls in its own order.
    const parts = [...new Set([...t.matchAll(/\b(ouAcesFit|ouAces|ouKnee|ouSrgb|ouDither)\(/g)].map(m => m[1]))];
    if (parts.length && !/\bouFilm/.test(t)) out.push({ module: 'output', file: f, line: 0, values: { curve: 'parts', parts } });
  }
  return out;
}

// The first place a pattern matches: file, line and three lines of source.
function where(files, re) {
  for (const f of files) {
    const t = read(f), m = t.match(re);
    if (!m) continue;
    const line = t.slice(0, m.index).split('\n').length;
    const code = t.split('\n').slice(line - 1, line + 2).map(l => l.trim().slice(0, 140)).join('\n');
    return { file: f, line, code };
  }
  return {};
}

// Modules with no picture: the lab lists each export and the toys that call it.
const PLAIN = ['gl.js', 'detail.js', 'loadwatch.js', 'glsl-prune.js'];
const EXPORTS = Object.fromEntries(PLAIN.map(m => [m, [...read(`shared/${m}`).matchAll(/^export (?:async )?(?:function\*?|const|let|class) ([A-Za-z0-9_]+)/gm)].map(x => x[1])]));

// The names a toy imports from a shared module; an empty list means it comes through another module.
function imported(text, m) {
  const names = [...text.matchAll(new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*['"][./]*shared/${m.replace('.', '\\.')}['"]`, 'g'))]
    .flatMap(x => x[1].split(',').map(n => n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]).filter(Boolean));
  return [...new Set(names)];
}

function audit(id) {
  const top = byTop.get(id) || [];
  const dist = walk(`${id}/dist`).filter(f => !f.endsWith('.DS_Store'));
  const all = [...top.filter(f => !unshipped(f)), ...dist];
  const legacy = all.filter(f => /\/legacy\.html$/.test(f));
  const dev = all.filter(f => devFile(f));
  const payload = all.filter(f => !dev.includes(f) && !legacy.includes(f));
  // The TypeScript source holds the imports; dist/ is minified.
  const src = top.filter(f => /\/src\//.test(f) && CODE.has(extname(f)));
  const codeFiles = [...payload.filter(f => CODE.has(extname(f)) && !f.includes('/dist/')), ...src];
  const text = codeFiles.map(read).join('\n');
  if (!text) return null;
  const html = read(`${id}/index.html`);

  const libs = Object.entries(LIBS).filter(([, re]) => re.test(text)).map(([k]) => k);
  const addons = [...new Set([...text.matchAll(/['"]three\/addons\/([A-Za-z0-9_/.-]+?)(?:\.js)?['"]/g)].map(m => m[1]))].sort();
  const pins = [...html.matchAll(/npm\/(three|culori|tone|gsap|simplex-noise|js-yaml|zzfx)@([\d.]+)/g)].map(m => [m[1], m[2]]);
  const offPin = [...new Set(pins.filter(([k, v]) => !PINNED[k].includes(v)).map(([k, v]) => `${k}@${v}`))];
  const otherCdn = [...new Set([...text.matchAll(/https:\/\/(?:cdn\.jsdelivr\.net\/npm|cdnjs\.cloudflare\.com\/ajax\/libs)\/([@A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?)/g)]
    .map(m => m[1].replace(/@[\d.]+.*/, '')).filter(n => !Object.keys(PINNED).some(p => n.startsWith(p))))];
  const three = (html.match(/three@([\d.]+)/) || [])[1] || null;
  const ext = [...new Set([...text.matchAll(/getExtension\(\s*['"`]([A-Za-z0-9_]+)['"`]/g)].map(m => m[1]))].sort();

  const direct = [...new Set(sharedRefs(text))].filter(f => existsSync(join(ROOT, f)));
  const closure = sharedClosure(direct);
  const modules = closure.filter(f => /\.js$/.test(f)).map(f => f.replace('shared/', ''));
  const used = sharedClosure(direct, ROWS).filter(f => /\.js$/.test(f)).map(f => f.replace('shared/', ''));
  const extra = closure.filter(f => !SHELL.includes(f));
  const assets = direct.filter(f => !/\.(js|css)$/.test(f));

  const raw = /getContext\(\s*['"]webgl2['"]|shared\/(gl|environment)\.js/.test(text);
  const hand = HAND.filter(h => (!h.gl || raw) && h.own.test(text) && !h.use.test(text)).map(h => ({ module: h.module, note: h.note, ...where(codeFiles, h.own) }));
  const gaps = Object.entries(GAPS).filter(([, re]) => re.test(text)).map(([k]) => k);

  const own = sum(payload);
  const shared = sum(extra);
  const t = toys[id];
  return {
    id, name: t.name, shelf: t.sub ? 'lab' : 'main', number: t.number ?? null,
    renderer: t.tech?.tier ?? null, webgpu: !!t.tech?.webgpu, typescript: src.length > 0,
    size: {
      own, ownGzip: sum(payload, gz), sharedExtra: shared, total: own + shared,
      band: band(own), legacy: sum(legacy), dev: sum(dev),
      top: payload.map(f => [f.slice(id.length + 1), size(f)]).sort((a, b) => b[1] - a[1]).slice(0, 4),
    },
    libraries: libs, three, addons, offPin, otherCdn, extensions: ext,
    shared: { direct: direct.map(f => f.replace('shared/', '')), modules, used, assets: assets.map(f => f.replace('shared/', '')), shell: direct.includes('shared/stim.js') },
    handRolled: hand, gaps, flare: flareBy(text),
    sites: sites(codeFiles),
    calls: Object.fromEntries(PLAIN.filter(m => modules.includes(m)).map(m => [m, imported(text, m)])),
  };
}

const ids = (pick.length ? pick : Object.keys(toys)).filter(id => existsSync(join(ROOT, id)));
const rows = ids.map(audit).filter(Boolean);

const count = (fn) => { const m = {}; for (const r of rows) for (const k of fn(r)) m[k] = (m[k] || 0) + 1; return Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1])); };
const out = {
  date: new Date().toISOString().slice(0, 10),
  bands: { recommendedMB: 2.5, comfortableMB: 5, sTierMB: 10 },
  shell: { files: SHELL.map(f => f.replace('shared/', '')), bytes: sum(SHELL), gzip: sum(SHELL, gz) },
  totals: {
    toys: rows.length,
    bands: count(r => [r.size.band]),
    libraries: count(r => r.libraries),
    extensions: count(r => r.extensions),
    modules: count(r => r.shared.modules),
    handRolled: count(r => r.handRolled.map(h => h.module)),
    gaps: count(r => r.gaps),
    addons: count(r => r.addons),
  },
  toys: rows,
};

if (args.includes('--write')) writeFileSync(join(ROOT, 'docs/inventory-stack.json'), JSON.stringify(out, null, 1) + '\n');
// shaderbench/ ships on Pages and docs/ does not, so the lab gets its own slice.
const LAB = { glow: { file: 'glow.js', hand: 'glow.js bloomChain' }, grade: { file: 'grade.js', hand: 'grade.js' }, output: { file: 'output.js', hand: 'output.js' }, daytime: { file: 'daytime.js', hand: 'daytime.js' }, clouds: { file: 'clouds.js', hand: 'smoke.js / fire.js' }, smoke: { file: 'smoke.js', hand: 'smoke.js / fire.js' }, fire: { file: 'fire.js', hand: 'smoke.js / fire.js' }, glass: { file: 'glassrain.js', hand: 'glassrain.js' }, precip: { file: 'precipfield.js', hand: 'precip.js / precipfield.js' }, flare: { file: 'flare.js', hand: 'flare.js' }, sky: { file: 'sky.js', hand: 'sky.js' }, guard: { file: 'flashguard.js', hand: 'flashguard.js' } };
if (args.includes('--write') && !pick.length) {
  const order = (x, y) => (x.shelf === y.shelf ? x.name.localeCompare(y.name) : x.shelf === 'main' ? -1 : 1);
  const lab = { date: out.date, modules: Object.fromEntries(Object.entries(LAB).map(([k, m]) => [k, {
    file: m.file,
    users: rows.filter(r => r.shared.used.includes(m.file)).map(r => ({ id: r.id, name: r.name, shelf: r.shelf })).sort(order),
    sites: rows.flatMap(r => r.sites.filter(x => x.module === k).map(x => ({ id: r.id, ...x }))),
    hand: rows.flatMap(r => r.handRolled.filter(h => h.module === m.hand).map(h => ({ id: r.id, name: r.name, shelf: r.shelf, note: h.note, file: h.file, line: h.line, code: h.code }))).sort(order),
  }])) };
  const handOf = key => rows.flatMap(r => r.handRolled.filter(h => h.module === key).map(h => ({ id: r.id, name: r.name, shelf: r.shelf, note: h.note, file: h.file, line: h.line, code: h.code }))).sort(order);
  lab.plain = Object.fromEntries(PLAIN.map(m => [m, {
    exports: EXPORTS[m],
    users: rows.filter(r => r.calls[m]).map(r => ({ id: r.id, name: r.name, shelf: r.shelf, calls: r.calls[m] })).sort(order),
  }]));
  lab.plainHand = handOf('gl.js');
  // shaderbench/: one record per card's module file: its toys, their read values, own copies.
  const FX = ['farlights-tsl.js', 'reflectprobe-tsl.js', 'vehicles/compact-tsl.js', 'surfaces.js', 'bakedlight-tsl.js', 'system-skyweather.js', 'system-picture.js', 'system-wetpane.js', 'wetglass.js', 'water.js', 'precip.js', 'sky.js', 'flare.js', 'glow.js', 'grade.js', 'output.js', 'daytime.js', 'clouds.js', 'smoke.js', 'fire.js', 'glassrain.js', 'precipfield.js', 'flashguard.js', 'volnoise.js', 'oilfire.js', 'fogvolume.js', 'fogvolume-tsl.js', 'three-post.js', 'gobo.js', 'weather.js', 'film.js', 'probecam.js', 'ocean.js', 'photon2d.js', 'crtscreen.js', 'screenlight-tsl.js', 'bokeh-tsl.js', 'jet.js', 'opal.js', 'lens-fx.js', 'grade-fx.js', 'operatorcam.js', 'burnin-tsl.js', 'probegi.js', 'raygi.js', 'fluid3d.js', 'explosion-tsl.js', 'billows-tsl.js', 'litter-tsl.js', 'pollen-tsl.js', 'caustics.js', 'wetground.js', 'surge-tsl.js', 'vehicles/index.js', 'diorama/cut.js', 'diorama/skin.js', 'diorama/light.js', 'diorama/shade.js', 'diorama/screen.js', 'diorama/lampshade.js', 'diorama/puddle.js', 'diorama/rain.js', 'diorama/fountain.js', 'diorama/water.js', 'diorama/ridge.js'];
  // One card shows both backends, so a toy that loads either file counts.
  // Explosion carries the billows, so its toys count for them.
  const BACKENDS = { 'explosion-tsl.js': ['explosion.js'], 'surge-tsl.js': ['surge.js'], 'litter-tsl.js': ['litter.js'], 'pollen-tsl.js': ['pollen.js'], 'surfaces.js': ['surfaces-outdoor.js', 'surfaces-gl.js'], 'billows-tsl.js': ['billows.js', 'explosion.js'], 'film.js': ['film-gl.js', 'film-tsl.js'], 'lens-fx.js': ['film-gl.js', 'film-tsl.js', 'flare.js'], 'grade-fx.js': ['grade-gl.js', 'grade-tsl.js', 'output.js'] };
  BACKENDS['clouds.js'] = ['stormbase.js', 'stormbase-tsl.js'];
  // Lens draws flare.js's two formulas: a toy's call becomes Lens's keys.
  const lensSite = ({ values: { mode, via, look, k, orb, ...v }, ...x }) => ({ ...x, values: { flare: mode === 'buoy' ? 3 : 2, veil: orb ?? k, streak: k, ghost: k, ...v, streakTint: 0, ghostBack: mode === 'buoy' ? 0 : 1 } });
  // Grade draws output.js's curves: a toy's exposure and curve become its keys.
  const gradeSite = x => { const values = gradeFromOutput(x.values); return values ? [{ ...x, values }] : []; };
  const sitesOf = (r, f) => (f === 'grade-fx.js' ? r.sites.filter(x => x.module === 'output').flatMap(gradeSite) : f === 'lens-fx.js' ? r.sites.filter(x => x.module === 'flare').map(lensSite) : r.sites.filter(x => x.module === keyOf[f]));
  const loads = (r, f) => [f, ...(BACKENDS[f] ?? [])].some(x => r.shared.used.includes(x));
  // Every Film toy loads the lens: a flare record counts the toys that draw one.
  const uses = (r, f) => (f === 'lens-fx.js' ? !!r.flare : f === 'flare.js' ? r.flare === 'formula' : loads(r, f));
  const keyOf = Object.fromEntries(Object.entries(LAB).map(([k, m]) => [m.file, k]));
  const fx = { date: out.date, files: Object.fromEntries(FX.map(f => [f, {
    users: rows.filter(r => uses(r, f)).map(r => ({ id: r.id, name: r.name, shelf: r.shelf, ...(f === 'lens-fx.js' && { by: r.flare }) })).sort(order),
    ...(f === 'lens-fx.js' && { loads: rows.filter(r => loads(r, f) && !r.flare).map(r => ({ id: r.id, name: r.name, shelf: r.shelf })).sort(order) }),
    sites: rows.filter(r => uses(r, f)).flatMap(r => sitesOf(r, f).map(x => ({ id: r.id, ...x }))),
    hand: rows.flatMap(r => r.handRolled.filter(h => h.module.split(/ \/ | /).includes(f === 'lens-fx.js' ? 'flare.js' : f === 'grade-fx.js' ? 'output.js' : f) || (f === 'clouds.js' && h.module === 'smoke.js / fire.js')).map(h => ({ id: r.id, name: r.name, shelf: r.shelf, note: h.note, file: h.file, line: h.line, code: h.code }))).sort(order),
  }])) };
  fx.plain = lab.plain; fx.plainHand = lab.plainHand;
  // A toy with a bloom that loads no flash guard skips it.
  fx.files['flashguard.js'].skip = rows.filter(r => !r.shared.modules.includes('flashguard.js') && (r.gaps.includes('bloomPass (three.js bloom)') || r.handRolled.some(h => h.module === 'glow.js bloomChain')) && !r.handRolled.some(h => h.module === 'flashguard.js'))
    .map(r => ({ id: r.id, name: r.name, shelf: r.shelf })).sort(order);
  writeFileSync(join(ROOT, 'shaderbench/data.json'), JSON.stringify(fx, null, 1) + '\n');
}
if (args.includes('--hand')) {
  console.log(JSON.stringify(Object.fromEntries(rows.filter(r => r.handRolled.length).map(r => [r.id, [...new Set(r.handRolled.map(h => h.module))].sort()]))));
} else if (args.includes('--table')) {
  for (const r of [...rows].sort((a, b) => b.size.own - a.size.own))
    console.log([r.id, r.shelf, (r.size.own / MB).toFixed(2), (r.size.sharedExtra / 1024).toFixed(0) + 'K', r.size.band, (r.size.dev / MB).toFixed(1), r.size.top.map(([f, b]) => `${f}:${(b / MB).toFixed(1)}`).join(' ')].join('\t'));
} else if (!args.includes('--write')) console.log(JSON.stringify(out.totals, null, 1));
