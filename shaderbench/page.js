// The Shader bench page: the bar, the picker, the home and the card frame.
// index.html loads this file as a module; its import map stands in the page.
import { forceGL } from '../shared/backend.js';
import { softCompile } from '../shared/softcompile.js';
import { FLARE } from '../shared/flare.js';
import { GRADE, gradePass } from '../shared/grade.js';
import { GLASS_RAIN } from '../shared/glassrain.js';
import { WET_GLASS } from '../shared/wetglass.js';
import { WATER } from '../shared/water.js';
import { SKY } from '../shared/sky.js';
import { OUTPUT } from '../shared/output.js';
import { PRECIP } from '../shared/precip.js';
import { GLOW } from '../shared/glow.js';
import { environment } from '../shared/environment.js';
import { POST, bench as makeBench } from './bench.js';
import { BENCH, FAMILIES } from './cards.js';
import { cardFrame } from './frame.js';
import { cardPanel } from './panel.js';
import { ROWS, closeRows } from './rows.js';
import { sharedCard } from './sharedcard.js';
import { callOf, sidesOf, sideValues, presetOf, sitePatch, startValues, toyPatch } from './values.js';
import { loadClips } from './explosionclips.js';
import { DEV_WIRES } from '../shared/devrows.js';
import { KNOBS, FXS, TINT, uName, LIGHTS, BACKS, WALKER_A, PRESETS, H_INT, kitA, kitB, KIT, SKY_PRE, OUT_PRE } from './compare.js';
import { SYSTEMS, wiringOf, wiringHtml } from './wiring.js';
import { homeHtml, pickerGroups, pickerHtml, pickerMatch, pickerStep, cardFacts, factsHtml, flagsAfter } from './home.js';
import './tips.js';

// The bench was the FX lab until 2026-12-24: its stored values move to the new keys once.
try {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('stimming.fxlab.')) continue;
    const to = k.replace('stimming.fxlab.', 'stimming.shaderbench.');
    if (localStorage.getItem(to) === null) localStorage.setItem(to, localStorage.getItem(k));
    localStorage.removeItem(k);
  }
} catch { /* storage is off */ }

const $ = id => document.getElementById(id);
const cv = $('cv'), view = $('view');
// Firefox and Zen: before the first WebGL2 context, so its cards wait with no stop in the page.
softCompile();
const gl = cv.getContext('webgl2', { antialias: false, alpha: false });

/* ---------- shaders ---------- */
const UNI = `uniform vec2 uSrc, uRes; uniform vec3 uCol, uTint; uniform int uBack; uniform float uAsp;
uniform float ${Object.keys(KNOBS).map(uName).join(', ')};`;
// The backdrop: plain bands of light, so the flare is all that changes.
const SCENE = `
vec3 scene(vec2 uv) {
  vec3 c;
  float hz = 0.4, up = max(uv.y - hz, 0.0);
  if (uBack == 0) {
    vec3 sky = mix(vec3(0.03, 0.06, 0.16), vec3(0.2, 0.16, 0.2), exp(-up * 4.0));
    sky = mix(sky, vec3(0.75, 0.34, 0.14), exp(-up * 14.0));
    vec3 sea = mix(vec3(0.012, 0.018, 0.035), vec3(0.16, 0.08, 0.045), exp(-(hz - uv.y) * 9.0));
    c = uv.y > hz ? sky : sea;
  } else if (uBack == 1) {
    c = vec3(0.004, 0.006, 0.012) + vec3(0.02, 0.016, 0.03) * exp(-abs(uv.y - hz) * 12.0);
    if (uv.y < hz) c *= 0.4;
  } else if (uBack == 2) {
    c = vec3(0.18);
  } else {
    c = uv.y > hz ? mix(vec3(0.75, 0.82, 0.9), vec3(0.22, 0.42, 0.8), 1.0 - exp(-up * 3.0)) : vec3(0.1, 0.2, 0.3) * (0.5 + uv.y);
  }
  // The light itself: a small hot disc.
  vec2 d = (uv - uSrc) * vec2(uAsp, 1.0);
  return c + uCol * 3.0 * smoothstep(0.011, 0.007, length(d));
}`;
// Every module goes into every shader, so a name clash shows at once.
const body = p => `${UNI}\n${SCENE}\n${FLARE}\n${GRADE}\n${SKY}\n${GLASS_RAIN}\n${WET_GLASS}\n${WATER}\n${OUTPUT}\n${PRECIP}\n${GLOW}\n${p.pre || ''}
vec3 sideA(vec2 uv, vec3 base) {${p.A}\n}
vec3 sideB(vec2 uv, vec3 base) {${p.B}\n}`;
// An encoded copy returns screen colour; the rest get the lab's plain gamma.
const OUT = (side, p) => (p.encoded ? `vec4(side${side}(vUv, scene(vUv)), 1.0)` : `vec4(pow(max(side${side}(vUv, scene(vUv)), 0.0), vec3(1.0 / 2.2)), 1.0)`);
const rawFS = (p, side) => `#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 outC;\n${body(p)}\nvoid main() { outC = ${OUT(side, p)}; }`;
// three.js adds the version, the precision and gl_FragColor itself.
const threeFS = p => `varying vec2 vUv;\n${body(p)}\nvoid main() { gl_FragColor = ${OUT('B', p)}; }`;
const TRI_VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const MIX_FS = `#version 300 es
precision highp float;
uniform sampler2D tA, tB; uniform float uSplit; uniform int uMode;
in vec2 vUv; out vec4 outC;
void main() {
  vec3 a = texture(tA, vUv).rgb, b = texture(tB, vUv).rgb;
  vec3 c = uMode == 1 ? abs(a - b) * 32.0 : uMode == 2 ? abs(a - b) : (vUv.x < uSplit ? a : b);
  outC = vec4(c, 1.0);
}`;

function compile(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const locs = new Map();
  return { p, loc: n => (locs.has(n) ? locs.get(n) : (locs.set(n, gl.getUniformLocation(p, n)), locs.get(n))) };
}

/* ---------- state ---------- */
let preset = PRESETS[0], val = {}, back = 0, light = 'sun', bMode = 'raw', vMode = 0, split = 0.5;
const src = [0.32, 0.52];
// 0 by 0 at the start: the first draw then gives the targets a size.
let W = 0, H = 0, progA = null, progB = null, dirty = false, measureT = 0;
const progMix = compile(TRI_VS, MIX_FS);
const MW = 480, MH = 270;
function target() {
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo };
}
const tA = target(), tB = target(), tM = target();
function sizeTarget(t, w, h) {
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
}
sizeTarget(tM, MW, MH);

/* ---------- side B in three.js ---------- */
// The same B source runs in a ShaderMaterial; its canvas feeds the B texture.
let T = null, threeLoad = null;
function loadThree() {
  return threeLoad ??= import('three').then(THREE => {
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.debug.onShaderError = (g, prog, vs, fs) => { $('err').textContent = 'three.js: ' + g.getShaderInfoLog(fs); };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }));
    const out = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } }, depthTest: false, vertexShader: QUAD_VS,
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = vec4(pow(max(texture2D(tDiffuse, vUv).rgb, 0.0), vec3(1.0 / 2.2)), 1.0); }',
    });
    T = { THREE, renderer, scene, mesh, cam: new THREE.Camera(), id: '', rt, out, main: null, pass: null };
    touch();
  }).catch(e => { $('err').textContent = 'three.js did not load: ' + e.message; });
}
const QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const tintNow = () => TINT.map(x => x * (val.tintK ?? 1));
const knob = k => val[k] ?? KNOBS[k][4];
function drawThree() {
  const { THREE } = T;
  if (T.id !== preset.id) {
    T.main?.dispose();
    T.pass?.dispose();
    const uniforms = {
      uSrc: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uCol: { value: new THREE.Vector3() },
      uTint: { value: new THREE.Vector3() }, uBack: { value: 0 }, uAsp: { value: 1 },
    };
    for (const k in KNOBS) uniforms[uName(k)] = { value: 0 };
    // With a pass, the first material draws only the scene.
    const fs = preset.pass ? `varying vec2 vUv;\n${UNI}\n${SCENE}\nvoid main() { gl_FragColor = vec4(scene(vUv), 1.0); }` : threeFS(preset);
    T.main = new THREE.ShaderMaterial({ uniforms, depthTest: false, fragmentShader: fs, vertexShader: QUAD_VS });
    T.pass = preset.pass ? new THREE.ShaderMaterial({ ...gradePass(preset.pass), depthTest: false }) : null;
    T.id = preset.id;
  }
  const u = T.main.uniforms;
  u.uSrc.value.set(src[0], src[1]);
  u.uRes.value.set(W, H);
  u.uCol.value.fromArray(LIGHTS[light][1]);
  u.uTint.value.fromArray(tintNow());
  u.uBack.value = back;
  u.uAsp.value = W / H;
  for (const k in KNOBS) u[uName(k)].value = knob(k);
  T.renderer.setSize(W, H, false);
  const run = (mat, rt) => { T.mesh.material = mat; T.renderer.setRenderTarget(rt); T.renderer.render(T.scene, T.cam); };
  if (T.pass) {
    // Scene to a target, gradePass() to a second, then the lab's output curve.
    for (const rt of T.rt) rt.setSize(W, H);
    run(T.main, T.rt[0]);
    const pu = T.pass.uniforms;
    pu.tDiffuse.value = T.rt[0].texture;
    pu.uRes.value = [W, H];
    pu.uTint.value = tintNow();
    pu.uVig.value = knob('vig'); pu.uVigIn.value = knob('vigIn'); pu.uGrain.value = knob('grain'); pu.uSeed.value = knob('seed');
    run(T.pass, T.rt[1]);
    T.out.uniforms.tDiffuse.value = T.rt[1].texture;
    run(T.out, null);
  } else run(T.main, null);
  gl.bindTexture(gl.TEXTURE_2D, tB.tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, T.renderer.domElement);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
}

/* ---------- draw ---------- */
function setU(prog) {
  gl.useProgram(prog.p);
  gl.uniform2f(prog.loc('uSrc'), src[0], src[1]);
  gl.uniform2f(prog.loc('uRes'), W, H);
  gl.uniform3fv(prog.loc('uCol'), LIGHTS[light][1]);
  gl.uniform3fv(prog.loc('uTint'), tintNow());
  gl.uniform1i(prog.loc('uBack'), back);
  gl.uniform1f(prog.loc('uAsp'), W / H);
  for (const k in KNOBS) gl.uniform1f(prog.loc(uName(k)), knob(k));
}
function pass(prog, fbo, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.viewport(0, 0, w, h);
  gl.useProgram(prog.p);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function mix(fbo, w, h, mode) {
  gl.useProgram(progMix.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA.tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB.tex);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(progMix.loc('tA'), 0);
  gl.uniform1i(progMix.loc('tB'), 1);
  gl.uniform1f(progMix.loc('uSplit'), split);
  gl.uniform1i(progMix.loc('uMode'), mode);
  pass(progMix, fbo, w, h);
}
// fw and fh force a frame size; the check uses them.
function draw(fw, fh) {
  dirty = false;
  if (!progA || !progB) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = fw || Math.max(1, Math.round(view.clientWidth * dpr)), h = fh || Math.max(1, Math.round(view.clientHeight * dpr));
  if (w !== W || h !== H) {
    W = cv.width = w; H = cv.height = h;
    sizeTarget(tA, W, H); sizeTarget(tB, W, H);
  }
  // The glass check may have resized the canvas.
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  setU(progA); pass(progA, tA.fbo, W, H);
  if (bMode === 'three' && T) drawThree();
  else { setU(progB); pass(progB, tB.fbo, W, H); }
  mix(null, W, H, vMode);
  clearTimeout(measureT);
  measureT = setTimeout(measure, 120);
}
// The largest gap between A and B, in 8-bit steps.
function measure() {
  mix(tM.fbo, MW, MH, 2);
  const px = new Uint8Array(MW * MH * 4);
  gl.readPixels(0, 0, MW, MH, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let m = 0, over = 0;
  for (let i = 0; i < px.length; i += 4) {
    const d = Math.max(px[i], px[i + 1], px[i + 2]);
    if (d > m) m = d;
    if (d > 1) over++;
  }
  // The share of pixels that differ by more than one step.
  const share = over / (MW * MH) * 100;
  const el = $('diff');
  el.textContent = `Largest difference: ${m} / 255` + (m > 1 ? `, in ${pct(share)} of pixels` : '');
  el.className = 'diff ' + (m <= 1 ? 'ok' : 'off');
  el.dataset.max = m;
  el.dataset.share = share;
  // The measure pass drew to its own target; the canvas keeps the last frame.
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { m, share };
}
const pct = x => (x < 0.1 ? x.toFixed(3) : x.toFixed(1)) + ' %';
// Every copy against the module, in both runtimes, over odd knob values.
// It draws and measures at once, so it also runs in a hidden tab.
const CASES = [[0, 'sun', null], [1, 'burst', 0.8], [3, 'cyan', 0.55], [2, 'violet', 0.15]];
async function checkAll() {
  const keep = { preset, back, light, bMode };
  await loadThree();
  const rows = [];
  for (const p of PRESETS) {
    usePreset(p);
    const row = { name: FXS[p.fx || 'flare'] + ', ' + p.name };
    for (const mode of T ? ['raw', 'three'] : ['raw']) {
      bMode = mode;
      row[mode] = 0;
      row[mode + 'Share'] = 0;
      for (const [bk, li, f] of CASES) {
        back = bk; light = li;
        for (const k in p.knobs) val[k] = f === null ? p.knobs[k] : KNOBS[k][1] + (KNOBS[k][2] - KNOBS[k][1]) * f;
        draw(1280, 720);
        const r = measure();
        row[mode] = Math.max(row[mode], r.m);
        row[mode + 'Share'] = Math.max(row[mode + 'Share'], r.share);
      }
    }
    rows.push(row);
  }
  const wg = checkGlass();
  rows.push({ name: 'Wet glass, Train Ride', raw: wg.m, rawShare: wg.share });
  ({ back, light, bMode } = keep);
  usePreset(keep.preset);
  $('preset').value = keep.preset.id;
  light = keep.light;
  $('light').value = light;
  const out = $('checkOut');
  out.hidden = false;
  const cell = (r, mode) => r[mode] + (r[mode] > 1 ? ` (${pct(r[mode + 'Share'])} of pixels)` : '');
  out.textContent = rows.map(r => `${r.name}: raw ${cell(r, 'raw')}` + ('three' in r ? `, three.js ${cell(r, 'three')}` : '')).join('\n') + '\nLargest difference per copy, in steps of 255.';
  return rows;
}
$('check').addEventListener('click', checkAll);
window.shaderbench = { checkAll };
// The modes: home (the collection), bench (one card) and check (a toy's copy against a module).
let mode = 'bench';
const touch = () => {
  // Home has no picture: it draws no frame.
  if (mode === 'home') return;
  if (dirty) return;
  dirty = true;
  // The mode can change before the frame runs: ask it then.
  requestAnimationFrame(() => {
    if (mode === 'home') dirty = false;
    else if (mode === 'bench') drawBench();
    else draw();
  });
};

// A frame checksum for same-frame checks (stimming-dm33): the visible canvas, read in the frame after a redraw.
// Run it on a no-change task before and after; the two strings must match. Resolves to 'hash:width x height'.
window.fxHash = () => new Promise(res => {
  touch();
  requestAnimationFrame(() => {
    const c = [...view.querySelectorAll('canvas, video')].reverse().find(x => x.style.display !== 'none' && (x.videoWidth || x.width) && !x.hidden && x.offsetParent);
    if (!c) { res('no canvas'); return; }
    const t = document.createElement('canvas');
    t.width = c.videoWidth || c.width; t.height = c.videoHeight || c.height;
    const x = t.getContext('2d', { willReadFrequently: true });
    x.drawImage(c, 0, 0);
    const d = x.getImageData(0, 0, t.width, t.height).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
    res(`${(h >>> 0).toString(16).padStart(8, '0')}:${t.width}x${t.height}`);
  });
});

/* ---------- panel ---------- */
function knobRows(host, set) {
  host.textContent = '';
  for (const [k, def] of Object.entries(set)) {
    const [label, lo, hi, step] = KNOBS[k];
    val[k] = def;
    const row = document.createElement('label');
    row.className = 'row';
    const name = document.createElement('span'), inp = document.createElement('input'), out = document.createElement('output');
    name.textContent = label;
    Object.assign(inp, { type: 'range', min: lo, max: hi, step, value: def });
    out.textContent = def;
    inp.addEventListener('input', () => { val[k] = +inp.value; out.textContent = inp.value; touch(); });
    row.append(name, inp, out);
    host.append(row);
  }
}
function usePreset(p) {
  preset = p;
  val = {};
  $('err').textContent = '';
  try {
    progA = compile(TRI_VS, rawFS(p, 'A'));
    progB = compile(TRI_VS, rawFS(p, 'B'));
  } catch (e) { progA = progB = null; $('err').textContent = e.message; }
  knobRows($('knobs'), p.knobs);
  knobRows($('knobsB'), p.bOnly || {});
  $('bOnlyH').hidden = !p.bOnly;
  light = p.light;
  $('light').value = light;
  $('code').textContent = p.B.replace(/^\n/, '').replace(/^ {2}/gm, '') + (p.use ? '\n\n' + p.use : '');
  tags();
  touch();
}
function tags() {
  const cmp = mode === 'bench' && tab === 'tune' && cmpNow()?.left ? cmpNow() : null;
  $('tagA').textContent = cmp ? sideName(cmp.left) : 'Toy · ' + preset.a;
  $('tagB').textContent = cmp ? sideName(cmp.right) : 'Shared · ' + (bMode === 'three' ? (preset.pass ? 'gradePass()' : preset.b) + ' · three.js' : preset.b);
  $('split').style.left = split * 100 + '%';
  const off = cmp ? false : vMode !== 0 || mode !== 'check';
  $('split').hidden = $('tagA').hidden = $('tagB').hidden = off;
}
function seg(id, on) {
  $(id).addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const x of $(id).children) x.setAttribute('aria-pressed', x === b);
    on(b.dataset.v);
    tags();
    touch();
  });
}
// The effect picks which copies the list shows.
function useFx(fx) {
  $('preset').textContent = '';
  const list = PRESETS.filter(p => (p.fx || 'flare') === fx);
  for (const p of list) $('preset').add(new Option(p.name, p.id));
  usePreset(list[0]);
}
for (const [k, name] of Object.entries(FXS)) $('fx').add(new Option(name, k));
$('fx').addEventListener('change', e => useFx(e.target.value));
for (const [k, [name]] of Object.entries(LIGHTS)) $('light').add(new Option(name, k));
BACKS.forEach((name, i) => $('back').add(new Option(name, i)));
$('preset').addEventListener('change', e => usePreset(PRESETS.find(p => p.id === e.target.value)));
$('light').addEventListener('change', e => { light = e.target.value; touch(); });
$('back').addEventListener('change', e => { back = +e.target.value; touch(); });
seg('bmode', v => { bMode = v; if (v === 'three') loadThree(); });
seg('vmode', v => { vMode = +v; });

/* ---------- the glass check's frame ---------- */
// shared/environment.js runs the frame, on one scene: a harbour town. The page never shows it.
const HARBOUR = `
// The camera stands 3 m over the water; the far shore lies just under the horizon.
const float HZ = 0.38, SHORE = 0.376, FOC = 1.6, CAMH = 3.0;
vec3 lightCol(float pick) {
  return pick < 0.25 ? vec3(1.0, 0.12, 0.08) : pick < 0.45 ? vec3(0.15, 1.0, 0.45) : pick < 0.8 ? vec3(1.0, 0.62, 0.25) : vec3(0.9, 0.95, 1.0);
}
// sky.js: the haze takes the colour of the low sky that way.
vec3 hazeCol(vec3 dir) { return skDusk(normalize(vec3(dir.x, 0.04, dir.z)), uSunD, uZen, uMid, uBand, uAnti) * 0.9; }
// The far shore lies 2.4 km off; haze covers a share of it.
float farHaze() { return uSkyOn > 0.5 ? skHaze(vec3(0.0, CAMH, 0.0), vec3(0.0, 30.0, -2400.0), uHazeD, 150.0) : 0.0; }
float ridge(float qx) { return 0.44 + 0.04 * sin(qx * 3.0) + 0.02 * sin(qx * 9.0); }
// The sky, the clouds and the ridge. full 0 is the cheap copy for the water's mirror.
vec3 backdrop(vec2 uv, float full) {
  float asp = uRes.x / uRes.y;
  // sky.js: the sky by direction, with stars. Off, the sky is one flat colour.
  vec3 dir = normalize(vec3((uv.x - 0.5) * asp, max(uv.y - HZ, 0.0), -FOC));
  vec3 c = vec3(0.012, 0.015, 0.03);
  if (uSkyOn > 0.5) {
    c = skSky(dir, uSunD, uZen, uMid, uBand, uAnti, uStars * full, uTime);
    // sky.js: a cloud deck covers the stars.
    vec4 cl = skCloudsN(dir, uSunD, uTime, uCloud, uCloudLit, uCloudShade, full > 0.5 ? uCloudOct : 3);
    c = mix(c, cl.rgb, cl.a);
  }
  if (uv.y < ridge(uv.x * asp)) c = mix(mix(vec3(0.006, 0.008, 0.01), vec3(0.16, 0.2, 0.14), uDay) * (0.7 + 0.3 * uv.y), hazeCol(dir), farHaze());
  return c;
}
// The lights: the town, the quay or the street, and the lamp you drag.
vec3 lights(vec2 uv, float lamp) {
  float asp = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * asp, uv.y);
  vec3 c = vec3(0.0);
  // Town lights go out by day; haze dims them.
  float lit = (1.0 - smoothstep(0.3, 0.8, uDay)) * (1.0 - 0.6 * farHaze());
  if (lit > 0.0) {
    // Small town lights in a band under the ridge.
    vec2 g = vec2(q.x * 140.0, (uv.y - ridge(q.x)) * 140.0);
    vec2 id = floor(g), f = fract(g) - 0.25 - 0.5 * grH2(id + 3.0);
    float on = step(0.62, grH(id)) * step(-6.0, id.y) * step(id.y, -1.0);
    vec3 lc = mix(vec3(1.0, 0.72, 0.4), vec3(0.85, 0.9, 1.0), step(0.8, grH(id + 9.0)));
    c += lc * on * exp(-dot(f, f) * 60.0) * 3.0 * lit;
    if (uWaterOn > 0.5) {
      // Quay lights in one row on the shore.
      float cx = q.x * 14.0, ci = floor(cx);
      vec2 dq = vec2((fract(cx) - 0.3 - 0.4 * grH(vec2(ci, 7.0))) / 14.0, uv.y - SHORE - 0.006);
      c += lightCol(grH(vec2(ci, 4.1))) * step(0.35, grH(vec2(ci, 2.0))) * exp(-dot(dq, dq) * 60000.0) * 5.0 * lit;
      // glow.js: an orb round each quay light; the neighbours' skirts reach here too.
      if (uOrbs > 0.0) for (int j = -1; j <= 1; j++) {
        float cj = ci + float(j);
        vec2 at = vec2((cj + 0.3 + 0.4 * grH(vec2(cj, 7.0))) / 14.0 / asp, SHORE + 0.006);
        c += lightCol(grH(vec2(cj, 4.1))) * step(0.35, grH(vec2(cj, 2.0))) * gwOrb(uv, at, asp, 0.22) * 0.35 * uOrbs * lit;
      }
    } else {
      // Street lights on the land below.
      vec2 g2 = q * 22.0;
      vec2 id2 = floor(g2), f2 = fract(g2) - 0.25 - 0.5 * grH2(id2 + 5.0);
      float on2 = step(0.86, grH(id2 + 1.3)) * step(1.0, id2.y) * step(id2.y, 7.0);
      c += lightCol(grH(id2 + 4.1)) * on2 * exp(-dot(f2, f2) * 900.0) * 2.5 * lit;
    }
  }
  // The near lamp: the light you drag.
  vec2 d = q - vec2(uLamp.x * asp, uLamp.y);
  float r2 = dot(d, d);
  c += uLampCol * (exp(-r2 * 900.0) * 6.0 + exp(-r2 * 30.0) * 0.12) * lamp;
  // glow.js: the lamp's own orb.
  if (uOrbs > 0.0) c += uLampCol * gwOrb(uv, uLamp, asp, 0.6) * 0.5 * uOrbs * lamp;
  return c;
}
vec3 envScene(vec2 uv) {
  float asp = uRes.x / uRes.y;
  vec3 c;
  if (uWaterOn > 0.5 && uv.y < SHORE) {
    // water.js: the ray meets the water; waves tilt the mirror.
    vec3 d = normalize(vec3((uv.x - 0.5) * asp, uv.y - HZ, -FOC));
    float dist = CAMH / -d.y;
    vec2 p = d.xz * dist;
    float sig2, foot = wtFoot(dist, -d.y, uRes.y * FOC);
    vec2 slope = wtWavesN(p, uTime, foot, uSwell, uChop, uSets, uOct, sig2);
    // Rain lays rings on the water.
    slope += wtRingsN(p, uTime, foot, uRings, 0.6, uRingN, sig2);
    vec3 n = wtNormal(slope);
    vec3 r = reflect(d, n);
    r.y = abs(r.y);
    float F = wtFresnel(d, n);
    // The mirrored ray lands back on the frame.
    float rz = max(-r.z, 0.05);
    vec2 ur = vec2(0.5 + r.x / rz * FOC / asp, HZ + r.y / rz * FOC);
    // The sky and the ridge mirror once; they are smooth.
    // Rough water smears each light into a tall streak, so the lights take the taps.
    float len = 2.0 * sqrt(sig2) * FOC;
    vec3 refl = vec3(0.0);
    float ws = 0.0;
    for (int i = -3; i <= 3; i++) {
      // Low detail takes five taps, not seven.
      if (abs(i) > uTapN) continue;
      float fi = float(i) / float(uTapN), w = exp(-fi * fi * 2.0);
      vec2 at = ur + vec2(0.0, fi * len);
      at.y = SHORE + abs(at.y - SHORE);
      refl += lights(at, 0.0) * w;
      ws += w;
    }
    refl = refl / ws + backdrop(vec2(ur.x, SHORE + abs(ur.y - SHORE)), 0.0);
    vec3 deep = mix(vec3(0.004, 0.008, 0.012), vec3(0.02, 0.07, 0.1), uDay);
    c = mix(deep, refl, F);
    // The lamp lays a glitter path on the water.
    if (uLamp.y > HZ) {
      vec3 l = normalize(vec3((uLamp.x - 0.5) * asp, uLamp.y - HZ, -FOC));
      c += uLampCol * 6.0 * wtGlint(r, l, sig2, 0.03) * F;
    }
    // sky.js: far water fades into the haze, so the horizon has no hard line.
    if (uSkyOn > 0.5) c = mix(c, hazeCol(d), skHaze(vec3(0.0, CAMH, 0.0), vec3(p.x, 0.0, p.y), uHazeD, 150.0));
  } else c = backdrop(uv, 1.0) + lights(uv, 1.0);
  return c;
}`;
// Train Ride's own lines, for the check. They have no zoom and no scatter.
const GLASS_HAND = `
    vec2 p = pane;
    vec2 off = vec2(0.0);
    float cv = 0.0, rm = 0.0, spec = 0.0, clear = 0.0;
    vec3 Ls = vec3(0.28, 0.5, 0.82);
    vec2 pr = p * 0.45;
    grBeads(pr, uWet, 1.0 - 0.5 * smoothstep(5.0, 40.0, uWind), 0.4, Ls, off, rm, spec, cv);
    grRuns(pr, uM, uFlow, uWet, 1.0 + uWind / 18.0, 1.0 - smoothstep(4.0, 18.0, uWind), Ls, off, rm, spec, cv, clear);
    off /= 0.45;
    float fg = grFog(p, uFog, edge, uPatch);
    fg = clamp(fg * (1.0 - clear * 0.95) * (1.0 - cv * 0.8), 0.0, 1.0);
    vec2 su = uv + off / vec2(asp, 1.0);
    vec3 sharp = texture(tScene, su).rgb;
    vec3 blur = sharp;
    if (fg > 0.02) blur = mix(sharp, texture(tBok, su).rgb, smoothstep(0.02, 0.45, fg));
    col = mix(sharp, blur, smoothstep(0.05, 0.55, fg));
    col *= vec3(0.8, 0.84, 0.81);
    col = col * (1.0 - 0.8 * fg) + (blur * 1.1 + veil) * fg * 0.9;
    col *= 1.0 - 0.7 * rm;
    col += glint * spec;
    rim = rm; cover = cv; fog = fg;`;
// The runner draws only when the glass check asks, so its shaders wait for that too.
const env = environment(cv, { scene: HARBOUR, active: () => false, lazy: true });
// A second runner with Train Ride's lines, on the same state and clock.
const envHand = environment(cv, { scene: HARBOUR, glass: GLASS_HAND, share: env, active: () => false, lazy: true });
const S = env.state;
// The light you drag is the runner's key light.
S.light = src;

// The audit's record per module file; tools/stackaudit.mjs --write makes it.
const DATA = await fetch('data.json').then(r => r.json()).catch(() => ({}));
const TOYS = { ...DATA.files };
// The cards that have a tile picture (tools/benchtiles.mjs).
const TILES = await fetch('tiles/index.json').then(r => (r.ok ? r.json() : [])).catch(() => []);
await loadClips();
// A card with two modules counts the toys of both.
for (const c of Object.values(BENCH)) for (const f of c.also ?? []) {
  const a = TOYS[c.file], b = TOYS[f], ids = new Set(a?.users.map(u => u.id));
  if (a && b) TOYS[c.file] = { ...a, users: [...a.users, ...b.users.filter(u => !ids.has(u.id))], sites: [...a.sites, ...b.sites], hand: [...a.hand, ...b.hand] };
}
// A grade site's tint is three numbers; the knobs take them one by one.
for (const x of TOYS['grade.js']?.sites ?? []) if (Array.isArray(x.values.tint)) ['tintR', 'tintG', 'tintB'].forEach((n, i) => { x.values[n] = x.values.tint[i]; });
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A read value prints as is.
// A run-time value prints "varies"; its code sits in the tooltip.
const num = x => +(+x).toFixed(4);
const show = v => (v && typeof v === 'object' && !Array.isArray(v) ? (v.expr ? `<span class="vy" title="${esc(v.expr)}">varies</span>` : Object.entries(v).map(([k, x]) => `${k} ${show(x)}`).join(', ')) : Array.isArray(v) ? `(${v.map(show).join(', ')})` : esc(typeof v === 'number' ? num(v) : v));
// The wired module of a shared file, as glow.js gives glow.
const wiresOf = file => Object.values(BENCH).find(b => b.file === file)?.wires;
const QUALITY = ['Low', 'Medium', 'High'];
// One value of a semantic row, as a short name.
function rowWord([k, label, lo, hi], v, last) {
  if (label === 'Quality') return QUALITY[v] ?? `Quality ${v}`;
  if (lo === 0 && hi === 1) return v ? label.toLowerCase() : `no ${label.toLowerCase()}`;
  return `${label.toLowerCase()} ${v}${last && v < hi ? '+' : ''}`;
}
// A toy's call as numbers: each root's value, then what changes it.
// Example: levels 5 · Low: 3.
function callValues(c) {
  const sem = Object.fromEntries(c.rows.map(r => [r[0], r[5]]));
  const base = { ...c.fixed, ...c.drive(sem, 0, {}) }, alt = {};
  for (const r of c.rows) {
    const [k, label, lo, hi, step, d] = r;
    // A slider with many stops: name the row only.
    if ((hi - lo) / step > 6) { for (const root of Object.keys(c.drive(sem, 0, {}))) if (c.drive({ ...sem, [k]: hi }, 0, {})[root] !== base[root]) (alt[root] ??= []).push(`by ${label.toLowerCase()}`); continue; }
    // Steps that give the same values run together.
    let run = null;
    const flush = () => { if (!run) return; for (const [root, x] of Object.entries(run.out)) if (x !== base[root]) (alt[root] ??= []).push(`${rowWord(r, run.from, run.to === hi && run.to > run.from)}: ${num(x)}`); run = null; };
    for (let v = lo; v <= hi; v += step) {
      if (v === d) { flush(); continue; }
      const out = c.drive({ ...sem, [k]: v }, 0, {}), key = JSON.stringify(out);
      if (run && run.key === key) run.to = v; else { flush(); run = { key, out, from: v, to: v }; }
    }
    flush();
  }
  return { base, alt };
}
// A site's values, with numbers from the toy's call where one exists.
function siteLine(file, x) {
  const w = wiresOf(file), c = w && DEV_WIRES[w][callOf({ wires: w }, x.id)];
  const cv = c && callValues(c);
  return Object.entries(x.values).map(([k, v]) => cv && k in cv.base ? `${k} ${num(cv.base[k])}${(cv.alt[k] ?? []).map(a => ` · ${esc(a)}`).join('')}` : `${k} ${show(v)}`).join(' · ');
}
// A toy's name, then an arrow that opens the toy.
const nameHtml = u => `<span><span class="nm ${u.shelf}">${esc(u.name)}</span><a class="go" href="../${u.id}/" target="_blank" aria-label="Open ${esc(u.name)}" title="Open the toy">\u2197</a></span>`;
// One row per toy: its calls and the values each passes.
// A row the card can pick takes a click.
function toyHtml(t, ctx, file) {
  return t.users.map(u => {
    const mine = t.sites.filter(x => x.id === u.id), pick = ctx.can(u.id, t);
    return `<div class="u${pick ? ' pick' : ''}"${pick ? ` data-pick="${u.id}" tabindex="0" role="button"` : ''}>${nameHtml(u)}<small>${mine.length ? mine.length + ' call' + (mine.length > 1 ? 's' : '') : 'no call read'}</small>`
      + mine.map(x => `<div class="v">${esc(x.file.slice(x.id.length + 1))}:${x.line} · ${siteLine(file, x)}</div>`).join('') + (ctx.preset?.(u.id) ?? '') + '</div>';
  }).join('');
}
// A click or Enter on a row picks its toy; the arrow still opens it.
function onPick(box, t, ctx) {
  const go = e => { if (e.target.closest('a')) return; const r = e.target.closest('[data-pick]'); if (r) { e.preventDefault(); ctx.pick(r.dataset.pick, t); } };
  box.addEventListener('click', go);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
}
// One row per own copy: the toy, where the copy sits, its code.
const copyHtml = hand => hand.map(h => `<div class="cp">${nameHtml(h)} <small>${h.note ? esc(h.note) + ' · ' : ''}${esc(h.file.slice(h.id.length + 1))}:${h.line}</small><pre>${esc(h.code)}</pre></div>`).join('');
const nameOf = (file, id) => TOYS[file]?.users.find(u => u.id === id)?.name ?? id;
const shelfOf = (file, id) => TOYS[file]?.users.find(u => u.id === id)?.shelf ?? 'lab';
// The ticks and the run-time line under one knob.
function ticksFor(file, k, lo, hi, ctx) {
  if (!ctx.arg[k] || !TOYS[file]) return [];
  const [arg, sc] = ctx.arg[k], box = document.createElement('div'), run = [];
  box.className = 'ticks';
  for (const site of TOYS[file].sites) {
    const v = site.values[arg];
    if (v == null) continue;
    if (typeof v !== 'number') { run.push(`${nameOf(file, site.id)}: ${v.expr ?? '?'}`); continue; }
    const x = v / sc, t = (x - lo) / (hi - lo), i = document.createElement('i');
    i.style.left = `${Math.min(1, Math.max(0, t)) * 100}%`;
    i.className = (shelfOf(file, site.id) === 'main' ? 'main' : '') + (t < 0 || t > 1 ? ' out' : '');
    i.title = `${nameOf(file, site.id)}: ${+x.toFixed(4)} (${site.file.slice(site.id.length + 1)}:${site.line}). Click to load.`;
    i.addEventListener('click', () => ctx.load(site));
    box.append(i);
  }
  const out = box.children.length ? [box] : [];
  if (run.length) {
    const r = document.createElement('div');
    r.className = 'run';
    const n = new Set(run.map(x => x.split(':')[0])).size;
    r.innerHTML = `At run time: <b title="${esc(run.join('\n'))}">${n} toy${n > 1 ? 's' : ''}</b>`;
    out.push(r);
  }
  return out;
}

// wetglass.js against Train Ride's own lines, on one frozen frame.
function checkGlass() {
  const keep = { on: { ...S.on }, zoom: S.zoom, defocus: S.defocus, paused: env.paused };
  Object.assign(S, { zoom: 1, defocus: 0 });
  S.on.glass = true;
  env.paused = true;
  const grab = e => {
    e.draw(640, 360);
    const px = new Uint8Array(640 * 360 * 4);
    gl.readPixels(0, 0, 640, 360, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const a = grab(envHand), b = grab(env);
  let m = 0, over = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    if (d > m) m = d;
    if (d > 1) over++;
  }
  Object.assign(S, { zoom: keep.zoom, defocus: keep.defocus });
  S.on = keep.on;
  env.paused = keep.paused;
  touch();
  return { m, share: over / (640 * 360) * 100 };
}
$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; compareFrom = null; setMode(b.dataset.v, b.dataset.t ?? tab); });
Object.assign(window.shaderbench, { state: S, env, checkGlass });

/* ---------- bench: one module on its own scene ---------- */
const B = await makeBench(gl);
// ?m= opens a module on the bench; the last mode and module stay across loads.
const KEEP = 'stimming.shaderbench.view', kept = JSON.parse(localStorage.getItem(KEEP) ?? '{}'), qm = new URLSearchParams(location.search).get('m');
// A card that joined another: its old address and its copy checks open the other.
const JOINED = { filmgl: 'film', finish: 'film', flare: 'lens', output: 'grade', gi: 'screenlight', ssr: 'screenlight', rushfog: 'fog', rushgpu: 'fog', ocean: 'water', post3: 'picture' }, cardAt = id => (id === 'plain' || BENCH[id] ? id : JOINED[id]);
let benchId = cardAt(qm) ?? cardAt(kept.m) ?? 'daytime';
// The picker's groups, in step order: Systems first; the modules with no picture come last.
const GROUPS = pickerGroups(BENCH, FAMILIES);
const ORDER = GROUPS.flatMap(([, ks]) => ks);
if (!ORDER.includes(benchId)) benchId = 'daytime';
const modName = id => (id === 'plain' ? 'Plain' : BENCH[id].name);
// Copies is a dev tab: ?dev shows it (Tom, 2026-12-06).
const DEV = new URLSearchParams(location.search).has('dev');
const FLAGS = location.search.slice(1).split('&').filter(f => /^(dev|gl|gpu)$/.test(f));
// Zen and Firefox take WebGL2 by themselves, as the toys do.
const GL = forceGL(location.search, navigator.userAgent), OWN_GL = forceGL('', navigator.userAgent);
document.querySelector('#mode [data-t="copies"]').hidden = !DEV;
let tab = ['tune', 'toys', 'wiring', ...(DEV ? ['copies'] : [])].includes(kept.t) ? kept.t : 'tune';
// A check opened from Copies keeps the Copies tab lit and offers a way back.
let compareFrom = null;
function compare(id) {
  const p = PRESETS.find(x => x.id === id), fx = p.fx || 'flare';
  $('fx').value = fx; useFx(fx);
  $('preset').value = id; usePreset(p);
  compareFrom = benchId;
  setMode('check', 'copies');
}
$('backCopies').addEventListener('click', () => setMode('bench', 'copies'));
$('views').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; compareFrom = null; $('more').hidePopover?.(); setMode(b.dataset.v); });
function setMode(v, t = tab) {
  mode = v; tab = t;
  // A card with no wiring to show opens on Tune.
  if (tab === 'wiring' && !wiringOf(benchId, BENCH)) tab = 'tune';
  if (v !== 'check') compareFrom = null;
  $('backCopies').hidden = !compareFrom;
  for (const x of document.querySelectorAll('#mode button, #views button')) {
    const lit = compareFrom ? x.dataset.t === 'copies' : x.dataset.v === v && (v !== 'bench' || x.dataset.t === tab);
    x.setAttribute('aria-pressed', String(lit));
  }
  $('pCheck').hidden = v !== 'check'; $('pBench').hidden = v !== 'bench';
  $('home').hidden = v !== 'home';
  document.body.classList.toggle('at-home', v === 'home');
  // The home is made once: its data does not change.
  if (v === 'home' && !$('home').firstChild) $('home').innerHTML = homeHtml(BENCH, FAMILIES, TOYS, TILES);
  localStorage.setItem(KEEP, JSON.stringify({ mode, m: benchId, t: tab }));
  // The address keeps the page's flags: a card's file reads them when it loads.
  const query = [...(v === 'bench' ? [`m=${benchId}`] : []), ...FLAGS].join('&');
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
  if (v === 'bench') benchPanel(); else bar();
  if (v !== 'bench') { frame.hide(); closeRows(); stateNow(); }
  tags(); touch();
}
const plural = (n, w) => `<b>${n}</b> ${w}${n === 1 ? '' : 's'}`;
// The bar, the facts line and the picker follow the mode and module.
function bar() {
  const bench = mode === 'bench' || !!compareFrom, i = ORDER.indexOf(benchId);
  $('who').innerHTML = bench ? `${modName(benchId)} <small>${i + 1} / ${ORDER.length}</small>` : mode === 'home' ? `Shader bench <small>▾ pick a module</small>` : `All checks <small>▾ pick a module</small>`;
  for (const b of document.querySelectorAll('[data-step]')) b.hidden = !bench;
  // The module tabs show only while a module is open; the name opens the picker.
  $('mode').hidden = !bench;
  $('flags').hidden = !bench;
  let facts;
if (mode === 'home') {
    facts = [plural(ORDER.length - 1, 'module'), plural(SYSTEMS.length, 'system'), plural(new Set(Object.values(TOYS).flatMap(f => f.users.map(u => u.id))).size, 'toy')];
  } else if (mode === 'check' && !compareFrom) {
    facts = [plural(PRESETS.length, 'copy').replace('copys', 'copies'), plural(new Set(PRESETS.map(p => p.fx || 'flare')).size, 'effect')];
  } else if (benchId === 'plain') {
    const p = DATA.plain ?? {};
    facts = [Object.keys(p).map(f => `shared/${f}`).join(', '), plural(new Set(Object.values(p).flatMap(x => x.users.map(u => u.id))).size, 'toy')];
  } else {
    // The standard head: role, family, systems, backends with WebGPU first. The files stand on the Wiring tab.
    const f = TOYS[BENCH[benchId].file], list = cardFacts(benchId, BENCH, FAMILIES, TOYS);
    if (f && DEV) list.push({ text: (f.hand?.length ?? 0) === 1 ? 'own copy' : 'own copies', strong: String(f.hand?.length ?? 0) });
    facts = factsHtml(list);
  }
  // A card's facts start with the way home.
  $('head').innerHTML = (mode === 'home' ? '' : '<button type="button" id="toHome">‹ All modules</button>') + (typeof facts === 'string' ? facts : facts.map(f => `<span>${f}</span>`).join(''));
  const plain = benchId === 'plain', file = plain ? null : TOYS[BENCH[benchId].file];
  $('nToys').textContent = plain ? new Set(Object.values(DATA.plain ?? {}).flatMap(x => x.users.map(u => u.id))).size : file?.users.length ?? 0;
  document.querySelector('#mode [data-t="wiring"]').hidden = !wiringOf(benchId, BENCH);
  $('nCopies').textContent = plain ? (DATA.plainHand ?? []).length : file?.hand.length ?? 0;
  $('strip').innerHTML = pickerHtml(GROUPS, BENCH, bench ? benchId : null, TILES);
}
// A picked module opens on the bench.
function go(k, group) {
  if (!ORDER.includes(k)) return;
  BENCH[benchId]?.share?.(benchId, bval);
  benchId = k;
  $('picker').hidePopover?.();
  setMode('bench');
  if (group) panel?.reveal(group);
}
$('strip').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) go(b.dataset.id); });
// The picker's search: it hides the cards and the headings that do not match.
const shown = () => [...$('strip').querySelectorAll('[data-id]:not([hidden])')];
function findNow() {
  const q = $('find').value;
  for (const b of $('strip').querySelectorAll('[data-id]')) b.hidden = !pickerMatch(q, b.dataset.id, b.dataset.family, BENCH);
  for (const h of $('strip').querySelectorAll('.hd')) { let n = h.nextElementSibling, any = false; while (n && !n.matches('.hd')) { any ||= !n.hidden; n = n.nextElementSibling; } h.hidden = !any; }
  $('none').hidden = shown().length > 0;
}
$('find').addEventListener('input', findNow);
// The picker opens on an empty search, with the open card in view.
$('picker').addEventListener('toggle', e => {
  if (e.newState !== 'open') return;
  $('find').value = ''; findNow(); $('find').focus();
  $('strip').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
});
// Arrows walk the cards; Enter in the field opens the first match; a letter goes back to the field.
$('picker').addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const list = shown(), at = list.indexOf(document.activeElement), inField = e.target === $('find');
  if (inField && e.key === 'Enter') { if (list[0]) go(list[0].dataset.id); return; }
  if (inField && e.key === 'ArrowDown') { e.preventDefault(); (list.find(b => b.getAttribute('aria-current') === 'true') ?? list[0])?.focus(); return; }
  if (at < 0) return;
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const to = pickerStep(list.map(b => ({ left: b.offsetLeft, top: b.offsetTop })), at, e.key);
    (to < 0 ? $('find') : list[to]).focus();
  } else if (e.key.length === 1 && e.key !== ' ') $('find').focus();
});
$('home').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) go(b.dataset.id); });
$('head').addEventListener('click', e => {
  if (e.target.closest('#toHome')) { compareFrom = null; setMode('home'); return; }
  // A fact that is a link: a family or a system on the home, the Toys tab, or another card.
  const [kind, id] = (e.target.closest('[data-to]')?.dataset.to ?? '').split(':');
  if (kind === 'tab') setMode('bench', id);
  else if (kind === 'card') go(id);
  else if (kind) { compareFrom = null; setMode('home'); document.getElementById(`home-${kind}-${id}`)?.scrollIntoView({ block: 'start' }); }
});
// The page switches. A card's file reads the flags when it loads, so the page loads again.
for (const b of $('flags').querySelectorAll('[data-backend]')) b.setAttribute('aria-pressed', String((b.dataset.backend === 'webgl2') === GL));
$('devFlag').setAttribute('aria-pressed', String(DEV));
$('flags').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || (b.dataset.backend && b.getAttribute('aria-pressed') === 'true')) return;
  const next = flagsAfter(FLAGS, b.dataset.backend ? { backend: b.dataset.backend } : { dev: !DEV }, OWN_GL);
  BENCH[benchId]?.share?.(benchId, bval);
  location.search = [`m=${benchId}`, ...next].join('&');
});
const step = d => go(ORDER[(ORDER.indexOf(benchId) + d + ORDER.length) % ORDER.length]);
for (const b of document.querySelectorAll('[data-step]')) b.onclick = () => step(Number(b.dataset.step));
// Arrows step through modules on the bench; slash opens the picker. Inputs keep their keys.
addEventListener('keydown', e => {
  // The open picker keeps the arrows for its own list.
  if (e.target.closest?.('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey || $('picker').matches(':popover-open')) return;
  if (mode === 'bench' && e.key === 'ArrowLeft') step(-1);
  else if (mode === 'bench' && e.key === 'ArrowRight') step(1);
  else if (e.key === '/') { e.preventDefault(); $('picker').showPopover?.(); }
});
// Each module keeps its own values, so two modules may share a knob name.
const bval = Object.fromEntries(Object.keys(BENCH).map(id => [id, startValues(id, GL)]));
if (qm === 'explosion') {
  const kind = new URLSearchParams(location.search).get('kind'), { loads } = BENCH.explosion.picks[0];
  if (kind && Object.hasOwn(loads, kind)) Object.assign(bval.explosion, loads[kind], { kind });
}
// The sea's old address opens the sea.
if (qm === 'ocean') Object.assign(bval.water, BENCH.water.presets.sea, { call: 'sea' });
// The post cards switch each part of the chain on the picture.
const postOn = { glow: true, grade: true, output: true };
const postNow = (id, v) => (BENCH[id].chain ? Object.assign({}, POST, ...BENCH[id].chain.map(k => bval[k]), v, postOn) : { ...POST, ...BENCH[id].postK });
// Compare: each card keeps its two sides; a left of null is off.
const cmpOf = Object.fromEntries(Object.keys(BENCH).map(id => [id, { left: null, right: 'knobs' }]));
const cmpNow = () => cmpOf[benchId] ?? null;
const auditOf = id => TOYS[BENCH[id].file];
// A toy's name from any file's record.
const TOY_NAMES = new Map(Object.values(TOYS).flatMap(f => f.users.map(u => [u.id, u.name])));
const toyName = id => TOY_NAMES.get(id) ?? id;
const sideName = key => { const s = sidesOf(BENCH[benchId], auditOf(benchId), toyName); return [...s.plain, ...s.toys].find(x => x[0] === key)?.[1] ?? key; };
// The frame draws the open card; the panel shows its state.
/** @type {ReturnType<typeof cardPanel> | null} */
let panel = null;
const shared = sharedCard({ gl, view, bench: B, post: postNow, src, onDraw: () => panel?.update() });
const frame = cardFrame({
  view, base: cv, shared, post: postNow, reduced: matchMedia('(prefers-reduced-motion: reduce)'),
  onState: () => { panel?.update(); stateNow(); },
  // A drag on the picture moves knobs; a second copy must follow it.
  onView: p => {
    Object.assign(bval[benchId], p);
    // A choice draws its buttons again; a slider follows.
    if (Object.keys(p).some(k => k === 'sel' || BENCH[benchId].names?.[k])) benchPanel(); else panel?.follow(p);
    if (frame.pair) touch();
  },
  onFall: p => { Object.assign(bval[benchId], p); benchPanel(); touch(); },
});
// A bench knob carries the toys' value under its own name.
const benchCtx = id => {
  const card = BENCH[id], audit = auditOf(id);
  const load = patch => { Object.assign(bval[id], patch); benchPanel(); touch(); };
  return {
    arg: Object.fromEntries(card.knobs.map(([k]) => [k, [k, 1]])),
    load: site => load(sitePatch(card, site)),
    can: toy => !!toyPatch(card, toy, audit),
    // A wired card takes the toy's call; another card takes its values.
    // Either way the Tune tab opens on the result.
    pick: toy => {
      // The same numbers as Compare shows for this toy.
      Object.assign(bval[id], sideValues(card, `toy:${toy}`, bval[id], audit).values);
      setMode('bench', 'tune');
    },
    // The toy's own numbers in FX_PRESETS; an empty one runs the module's defaults.
    preset: toy => {
      const own = presetOf(card, toy), p = Object.entries(own ?? {});
      return own ? `<div class="v">Preset · ${p.length ? p.map(([k, x]) => `${esc(k)} ${num(x)}`).join(' · ') : 'module defaults'}</div>` : '';
    },
  };
};
// The state over the picture: a card that loads, cannot draw or did not load.
function stateNow() {
  const st = mode === 'bench' && benchId !== 'plain' ? frame.status : null, box = $('state');
  box.hidden = !st;
  if (!st) return;
  box.dataset.kind = st.kind;
  $('stateTitle').textContent = st.title;
  $('stateText').textContent = st.text;
  $('stateAct').hidden = !st.action;
  $('stateAct').textContent = st.action === 'reload' ? 'Reload the page' : 'Try again';
  $('stateAct').dataset.act = st.action ?? '';
}
$('stateAct').addEventListener('click', e => { if (e.currentTarget.dataset.act === 'reload') location.reload(); else frame.retry(); });
function drawBench() {
  dirty = false;
  // Plain modules have no picture.
  if (benchId === 'plain') { frame.hide(); shared.blank(); stateNow(); return; }
  const card = BENCH[benchId], cmp = cmpNow(), side = k => sideValues(card, k, bval[benchId], auditOf(benchId));
  frame.show(benchId, card, { right: side(cmp.right), left: cmp.left ? side(cmp.left) : null, split });
  panel?.update();
  stateNow();
}
// Plain modules: each export, how many toys import it, and who skips a common one.
function plainCard() {
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = '<div class="head"><span>Plain modules</span><small>no picture</small></div>';
  for (const [file, x] of Object.entries(DATA.plain ?? {})) {
    const n = x.users.length, via = x.users.filter(u => !u.calls.length), direct = n - via.length;
    const h = document.createElement('h2');
    h.textContent = `shared/${file} · ${n} toy${n === 1 ? '' : 's'}${via.length ? `, ${via.length} through another module` : ''}`;
    card.append(h);
    for (const e of x.exports) {
      const by = x.users.filter(u => u.calls.includes(e)), row = document.createElement('div');
      row.className = 'ex';
      row.innerHTML = `<code>${esc(e)}</code><div class="meter"><i style="width:${direct ? (by.length / direct) * 100 : 0}%"></i></div><output>${by.length}</output>`;
      row.title = by.map(u => u.name).join(', ') || 'No toy imports it.';
      card.append(row);
      // An export most toys import names the toys that skip it.
      const skip = x.users.filter(u => u.calls.length && !u.calls.includes(e));
      if (direct > 4 && by.length / direct >= 0.8 && skip.length) {
        const k = document.createElement('div'); k.className = 'skip'; k.textContent = `Skipped by: ${skip.map(u => u.name).join(', ')}`; card.append(k);
      }
    }
  }
  return card;
}
function benchList() {
  const plain = benchId === 'plain', box = document.createElement('div');
  box.className = 'toys';
  if (tab === 'wiring') {
    const w = wiringOf(benchId, BENCH);
    box.classList.add('wiring');
    box.innerHTML = wiringHtml(w);
    box.addEventListener('click', e => {
      const a = e.target.closest('[data-card]'), c = e.target.closest('[data-copy]');
      // A link opens the other card on its own Wiring tab.
      if (a) { e.preventDefault(); go(a.dataset.card); }
      if (c) navigator.clipboard?.writeText(c.closest('.cp').querySelector('pre').textContent).then(() => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy'; }, 1200); });
    });
  } else if (tab === 'copies') {
    const hand = plain ? DATA.plainHand ?? [] : TOYS[BENCH[benchId].file]?.hand ?? [];
    // A check runs a toy's copy beside the shared module.
    const checks = PRESETS.filter(p => cardAt(p.fx || 'flare') === benchId);
    box.innerHTML = (checks.length ? '<h3>Side-by-side checks</h3>' + checks.map(p => `<div class="u"><span>${esc(p.name)}</span><small>${esc(p.a)}</small><button class="w" type="button" data-cmp="${p.id}">Compare</button></div>`).join('') + '<h3>Own copies in toys</h3>' : '')
      + (hand.length ? copyHtml(hand) : '<p class="note">No toy has its own copy.</p>');
    box.addEventListener('click', e => { const b = e.target.closest('[data-cmp]'); if (b) compare(b.dataset.cmp); });
  } else if (plain) {
    box.innerHTML = Object.entries(DATA.plain ?? {}).map(([file, x]) => `<h3>shared/${esc(file)}</h3>` + x.users.map(u => `<div class="u">${nameHtml(u)}<small>${u.calls.length ? esc(u.calls.join(', ')) : 'through another module'}</small></div>`).join('')).join('');
  } else {
    const t = TOYS[BENCH[benchId].file], ctx = benchCtx(benchId);
    box.innerHTML = t ? toyHtml(t, ctx, BENCH[benchId].file) : '<p class="note">No toy uses it.</p>';
    // A toy with a bloom and no guard: the audit lists it as a skip.
    if (t?.skip?.length) box.insertAdjacentHTML('afterbegin', '<h3>Bloom with no guard</h3>' + t.skip.map(u => `<div class="u">${nameHtml(u)}<small>loads no flash guard</small></div>`).join('') + '<h3>Toys that load it</h3>');
    if (t) onPick(box, t, ctx);
  }
  return box;
}
function benchPanel() {
  bar();
  panel = null;
  // A sheet card's Tune tab wears the shell's Dev sheet.
  const sheet = tab === 'tune' && !!BENCH[benchId]?.sheet;
  $('pBench').classList.toggle('sg-ui', sheet);
  $('pBench').toggleAttribute('data-v5', sheet);
  $('benchCard').className = sheet ? 'sg-dev' : 'ctl';
  closeRows();
  if (tab !== 'tune' || benchId === 'plain') { $('benchCard').replaceChildren(tab === 'tune' ? plainCard() : benchList()); return; }
  const card = BENCH[benchId], ctx = benchCtx(benchId);
  panel = cardPanel({
    id: benchId, card, v: bval[benchId], frame, view, audit: auditOf(benchId), cmp: cmpOf[benchId], parts: postOn, nameOf: modName, toyName,
    // The curve is a list in Output, so its toys show as counts.
    under: (k, lo, hi) => ticksFor(card.file, k, lo, hi, ctx),
    extra: ROWS[benchId],
    change: () => { tags(); touch(); },
    rebuild: benchPanel, go,
  });
  $('benchCard').replaceChildren(...panel.els);
}

/* ---------- pointer ---------- */
function drag(el, move) {
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); move(e); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) move(e); });
}
const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
drag(cv, e => { const [x, y] = at(e); src[0] = x; src[1] = 1 - y; touch(); });
drag($('split'), e => { split = Math.min(0.98, Math.max(0.02, at(e)[0])); tags(); touch(); });
new ResizeObserver(touch).observe(view);

/* The bar is sticky; its height feeds --top-h, so the picker and More open under it, as on the desk. */
const topBar = document.querySelector('.top');
const setTopH = () => document.documentElement.style.setProperty('--top-h', `${topBar.offsetHeight}px`);
new ResizeObserver(setTopH).observe(topBar);
setTopH();

useFx('flare');
// An address with a card opens the card. With none, the bench opens on its home.
setMode(qm ? 'bench' : kept.mode === 'check' ? 'check' : 'home');
