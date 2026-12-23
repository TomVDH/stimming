import type * as THREE_NS from 'three';
import type { RoomEnvironment as RoomEnvironmentT } from 'three/addons/environments/RoomEnvironment.js';
import type { RoundedBoxGeometry as RoundedBoxGeometryT } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { EffectComposer as EffectComposerT } from 'three/addons/postprocessing/EffectComposer.js';
import type { RenderPass as RenderPassT } from 'three/addons/postprocessing/RenderPass.js';
import type { UnrealBloomPass as UnrealBloomPassT } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { OutputPass as OutputPassT } from 'three/addons/postprocessing/OutputPass.js';
import type * as ToneNS from 'tone';
import { initPage, audioKit, linFit, onQuality, pixelRatio, stage, idle } from '../../shared/stim.js';
import { KINDS } from './util.ts';
import { clamp, ico, TOOL_KEYS, toolPreview } from './ui/bar.ts';
import { type Contact, type GlassKind, type ToolKind, type UseState } from './types.ts';
import { setTool } from './tools.ts';
import { game } from './state.ts';
import { failed, start } from './start.ts';
import { GESTURE_KEYS } from './sound.ts';
import { changeView } from './render/views.ts';
import { BWF, BWM, BWN, f5, NBF, NBM, NBN, ROW, XS } from './render/shaders.ts';
import { BEAD } from './render/rendering.ts';
import { aim, applyLook, heal, rewind, setGlass } from './pane.ts';
import { draw, stir } from './loop.ts';
import { ARROWS, cur, lift, toPane } from './input.ts';
import { beginUse, endUse, moveUse } from './crack/score.ts';
import { freeze, seek } from './crack/replay.ts';
import { FB, FH } from './crack/cracks.ts';
import { BOTPX, TOPPX } from './city.ts';

stage('libs');
try { const v = localStorage.getItem('stimming.glass.kind'); if (KINDS.includes(v as GlassKind)) game.glass = v as GlassKind; } catch (err) { /* storage is optional */ }
export const panel = document.getElementById('stage')!;

export let slowMotion = false;
export let bullet = false, layers = 1, backdrop = 'city';
try {
  const saved = localStorage.getItem('stimming.glass.tool') as ToolKind;
  if (TOOL_KEYS.includes(saved)) game.tool = saved;
} catch { /* Storage is optional. */ }
export const toolOptions = [
  { value: 'hammer', label: 'Hammer', preview: toolPreview('<path d="M20 12L30 4L44 18L36 26L20 12ZM25 18L5 38L10 43L30 23Z"/>') },
  { value: 'gun', label: 'Gun', preview: toolPreview('<path d="M5 11H43V21H22L16 38H6L12 21H5ZM22 21H30Q30 30 19 30M9 15H16"/>') },
  { value: 'brick', label: 'Brick', preview: toolPreview('<path d="M4 24L30 10L44 17V28L18 42L4 35ZM4 24L18 31L44 17M18 31V42"/><path d="M15 23L18 22M22 19L25 18M29 15L32 14"/>') },
  { value: 'fork', label: 'Tuning fork', preview: toolPreview('<path d="M15 5V23a9 9 0 0 0 18 0V5M24 32V44M8 10V20M40 10V20"/>') },
  { value: 'ball', label: 'Wrecking ball', preview: toolPreview('<circle cx="20" cy="30" r="13"/><path d="M26 18L34 4M14 29Q14 25 19 24"/>') },
  { value: 'trace', label: 'Chain crack', preview: toolPreview('<path d="M4 38L17 29L14 22L30 16L42 5M17 29L29 32L37 41M30 16L32 24L43 22M14 22L9 10"/>') },
  { value: 'cut', label: 'Cutter', preview: toolPreview('<path d="M9 35L13 26L34 5L42 13L21 34L9 35ZM13 26L21 34M6 42H16M22 42H29M35 42H42"/>') },
  { value: 'magnet', label: 'Magnet', preview: toolPreview('<path d="M8 7V26A16 16 0 0 0 40 26V7H31V26A7 7 0 0 1 17 26V7ZM8 16H17M31 16H40"/>') },
  { value: 'brush', label: 'Brush', preview: toolPreview('<path d="M21 22L34 6Q40 3 41 10L27 26M13 18L33 30L27 43L4 30ZM10 24L30 36M15 28L11 34M21 31L17 37"/>') },
];
const GLASSES = [
  { value: 'annealed', label: 'Window', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M5.2 9.6l4.4-4.4"/>') },
  { value: 'tempered', label: 'Tempered', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><circle class="solid" cx="5.8" cy="5.8" r="1"/><circle class="solid" cx="10.2" cy="5.8" r="1"/><circle class="solid" cx="5.8" cy="10.2" r="1"/><circle class="solid" cx="10.2" cy="10.2" r="1"/>') },
  { value: 'laminated', label: 'Laminated', icon: ico('<rect x="2.5" y="3" width="11" height="4.2"/><rect x="2.5" y="8.8" width="11" height="4.2"/>') },
  { value: 'armored', label: 'Armored', icon: ico('<rect x="1.8" y="1.8" width="12.4" height="12.4"/><rect x="4.6" y="4.6" width="6.8" height="6.8"/>') },
  { value: 'reeded', label: 'Ribbed', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path d="M5.3 2.5v11M8 2.5v11M10.7 2.5v11"/>') },
  { value: 'shuttle', label: 'Shuttle', icon: ico('<path d="M2.2 5h11.6l-1.8 6.5H4z"/><path d="M5.2 7.2h5.6"/>') },
  { value: 'stained', label: 'Stained', icon: ico('<circle cx="8" cy="8" r="5.8"/><path d="M8 2.2v11.6M2.2 8h11.6M3.9 3.9l8.2 8.2"/>') },
  { value: 'rice', label: 'Sugar', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path class="solid" d="M5 5.5l1.8 1-0.6 0.9-1.8-1zM9.6 9l1.8 1-0.6 0.9-1.8-1zM9.4 4.6l1 1.6-0.9 0.5-1-1.6z"/>') },
  { value: 'dichroic', label: 'Rainbow', icon: ico('<rect x="2.5" y="2.5" width="11" height="11"/><path class="solid" d="M2.5 13.5L13.5 2.5v11z"/>') },
];
for (const [i,label] of ['Ice','Obsidian','Mirror','Molten','Crystal','Kintsugi'].entries()) {
  GLASSES.push({value: KINDS[9+i], label, icon: ico([
    '<path d="M8 1V15M2 4L14 12M2 12L14 4"/>','<path class="solid" d="M2 13L6 3L13 2L14 12L8 15Z"/>',
    '<ellipse cx="8" cy="8" rx="5" ry="7"/><path d="M6 8L9 5"/>','<path d="M8 1Q19 15 8 15Q-3 15 8 1Z"/>',
    '<path d="M1 6L5 2H11L15 6L8 15ZM1 6H15M5 6L8 15L11 6"/>','<path d="M2 2H14V14H2ZM9 2L6 7L10 10L8 14M6 7L2 9"/>',
  ][i]) });
}
export const ui = initPage({
  id: 'glass',
  bar: {
    choice: { label: 'Glass', display: 'tray', ribbon: true, value: game.glass, options: GLASSES.map(o=>({...o,preview:o.icon})), onPick: v => { setGlass(v); stir(); } },
    actions: [
      { verb: 'tool', label: toolOptions[TOOL_KEYS.indexOf(game.tool)].label, key: 'T', tray: {
        ribbon: true, title: 'Tool', closeKey: 'T', options: toolOptions, get: () => game.tool, onPick: setTool,
      } },
      { verb: 'slow', label: 'Slow motion', rail: false, key: 'L', onPress: () => {
        slowMotion = !slowMotion;
        ui.action('slow').pressed = slowMotion;
        if (slowMotion) { bullet = false; ui.action('bullet').pressed = false; }
      } },
      { verb: 'bullet', label: 'Bullet time', rail: false, key: 'B', onPress: () => {
        bullet = !bullet;
        ui.action('bullet').pressed = bullet;
        if (bullet) { slowMotion = false; ui.action('slow').pressed = false; }
      } },
      { verb: 'freeze', label: 'Freeze', rail: false, key: 'F', onPress: () => freeze(!game.frozen) },
      { verb: 'rewind', label: 'Rewind', key: 'R', onPress: () => { rewind(); stir(); } },
    ],
    settings: [
      {type:'choice',id:'view',label:'Backdrop',value:'city',options:[
        {value:'city',label:'Night city'}, {value:'tokyo',label:'Tokyo'}, {value:'aquarium',label:'Aquarium'},
        {value:'cathedral',label:'Cathedral'}, {value:'space',label:'Deep space'},
      ],onPick: v=>{ backdrop=v; if (game.ready) changeView(); }},
      {type:'choice',id:'layers',label:'Panes',value:'1',options:['1','2','3'].map(value=>({value,label:value})),
        onPick: v=>{layers=Number(v); if (game.ready) { endUse(); heal(); stir(); } }},
    ],
    quality: true,
    keys: [['click', 'use the tool'], ['hold', 'hit the pane hard'], ['1–9', 'select a tool'], ['arrows', 'move the aim']],
    help: [['click', 'Use the tool'], ['hold', 'Hit harder with the hammer'], ['hold + drag', 'Move the aim'], ['click shard', 'Flick a hanging shard loose'],
      ['1–9', 'Select a tool'], ['← → ↑ ↓', 'Move the aim'], ['space', 'Use the tool'],
      ['L', 'Toggle quarter speed'], ['B','Slow the impact'], ['F','Freeze and scrub the replay'],
      ['click','Tap with the tuning fork to hear the glass'], ['hold','Ring the tuning fork until the pane breaks'], ['drag','Pull the wrecking ball back, then release'],
      ['drag','Draw a chain crack or trace a cutout. Tap the cutout to punch it out.'],
      ['drag','Gather and throw shards with the magnet, or sweep with the brush'], ['R', 'Rewind the pane']],
  },
});
ui.action('slow').pressed = false;
ui.action('bullet').pressed = false;
ui.action('freeze').pressed = false;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
export let reduce = RM.matches;
RM.addEventListener?.('change', e => { reduce = e.matches; });

export const kit = audioKit({ keys: GESTURE_KEYS });
// The first sound waits one frame, so the crack draws first.
export const afterPaint = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));

// A soft clipper gives the synthesised shot its punch.
export const drive = new Float32Array(1024).map((_, i) => Math.tanh(((i / 1023) * 2 - 1) * 3.2) / Math.tanh(3.2));

game.PW = game.FW - 2 * FB;
game.PH = FH - 2 * FB;
game.S = game.PH;

// A pool of contacts, refilled for each body each step.
export const CT: Contact[] = Array.from({ length: 96 }, () => ({ rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, d: 0, kn: 1, kt: 1, tgt: 0, jn: 0, jx: 0, jy: 0, jz: 0 }));

export const WALL_FS = `
uniform sampler2D tView;
uniform vec2 uViewSize;
uniform vec3 uSkyTop, uSkyLow, uHaze, uFar, uMid, uNear, uWinA, uWinB, uWinC;
uniform float uFarR[${NBF}], uMidR[${NBM}], uNearR[${NBN}];
varying vec3 vW;
float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
// One tower: a soft box. Some towers step in near the roof.
float tower(vec2 p, float l, float bw, float h, float blur, float seed) {
  float set = step(0.55, h21(vec2(seed, 7.0)));
  float cut = h - set * (0.07 + 0.16 * h21(vec2(seed, 3.0)));
  float ins = set * bw * (0.14 + 0.14 * h21(vec2(seed, 5.0)));
  float base = smoothstep(-blur, blur, p.x - l) * smoothstep(-blur, blur, l + bw - p.x);
  float crown = smoothstep(-blur, blur, p.x - l - ins) * smoothstep(-blur, blur, l + bw - ins - p.x);
  return mix(crown, base, smoothstep(cut + blur, cut - blur, p.y)) * smoothstep(h + blur, h - blur, p.y);
}
${ROW('rowF', 'uFarR', NBF, BWF, 0.075, 0)}
${ROW('rowM', 'uMidR', NBM, BWM, 0.06, 100)}
${ROW('rowN', 'uNearR', NBN, BWN, 0.045, 200)}
// Homes light single windows; offices light whole floors.
vec3 windows(vec2 p, vec2 cell, float seed, float bw) {
  float tw = floor((p.x + ${f5(XS)}) / bw);
  vec2 g = p / cell, id = floor(g), q = abs(fract(g) - 0.5);
  float office = step(0.62, h21(vec2(tw, seed + 2.0)));
  float home = step(0.72, h21(id + seed)) * (1.0 - smoothstep(-0.3, 0.3, max(q.x - 0.24, q.y - 0.28)));
  float flr = step(0.55, h21(vec2(tw, id.y) + seed)) * (1.0 - smoothstep(-0.26, 0.26, q.y - 0.2));
  float on = mix(home, flr * 0.7, office) * (0.4 + 0.6 * h21(id.yx + seed * 1.7));
  float k = h21(vec2(tw, seed));
  return (k < 0.55 ? uWinA : k < 0.86 ? uWinB : uWinC) * on;
}
void main() {
  float x = vW.x, y = vW.y;
  if (uViewSize.x > 0.) {
    vec2 uv = vec2(x,y-.94)/uViewSize+.5;
    gl_FragColor = vec4(texture2D(tView,uv).rgb*.49,1.);
    return;
  }
  // Sky: deep at the top, a sodium haze over the rooftops.
  vec3 col = mix(uSkyLow, uSkyTop, smoothstep(0.5, 3.4, y));
  // A low cloud deck catches the city's glow from below.
  float deck = smoothstep(0.48, 0.8, fbm(vec2(x * 0.42 + 3.1, y * 1.4))) * smoothstep(3.6, 1.7, y) * smoothstep(0.9, 1.9, y);
  col += uHaze * (0.85 * exp(-max(y - 0.35, 0.0) * 1.6) + 0.2 * deck);
  // Far towers sink into the haze; each nearer row is darker and sharper.
  col = mix(col, mix(uFar, col, 0.3) + windows(vec2(x, y), vec2(0.055, 0.065), 3.0, ${f5(BWF)}) * 0.28, rowF(vW.xy));
  col += uHaze * 0.22 * exp(-max(y - 0.15, 0.0) * 2.6);
  col = mix(col, uMid + windows(vec2(x + 0.013, y), vec2(0.07, 0.082), 7.0, ${f5(BWM)}) * 0.5, rowM(vW.xy));
  col += uHaze * 0.1 * exp(-max(y, 0.0) * 4.0);
  col = mix(col, uNear + windows(vec2(x + 0.02, y), vec2(0.09, 0.105), 11.0, ${f5(BWN)}) * 0.8 * smoothstep(0.08, 0.3, y), rowN(vW.xy));
  // Street glow rises off the road.
  col += uHaze * 0.32 * exp(-max(y, 0.0) * 6.0);
  gl_FragColor = vec4(col, 1.0);
}`;
// Bokeh: each light is a hexagonal aperture with an onion-ring cut.
export const BOKEH_VS = `
attribute vec4 aA;
attribute vec4 aB;
attribute float aTw;
uniform float uT;
varying vec2 vQ, vEye;
varying vec3 vCol;
void main() {
  float x = aA.x;
  // Moving lights wrap around beyond the city's edges.
  if (aB.w != 0.0) x = mod(aA.x + aB.w * uT + ${XS.toFixed(2)}, ${(2 * XS).toFixed(2)}) - ${XS.toFixed(2)};
  float tw = 1.0 + aTw * (0.55 * sin(uT * 0.8 + aA.w) + 0.45 * sin(uT * 2.1 + aA.w * 2.7));
  vCol = aB.rgb * max(tw, 0.0);
  vQ = position.xy;
  vec4 c = projectionMatrix * viewMatrix * vec4(x, aA.y, ${(-1.5 + 0.02).toFixed(2)}, 1.0);
  vEye = c.xy / c.w;
  vec3 p = vec3(x + position.x * aA.z, aA.y + position.y * aA.z, ${(-1.5 + 0.02).toFixed(2)});
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

// The two strips of the last fit, in stage pixels.
game.topPx = TOPPX;
game.botPx = BOTPX;

export let kbd = false;
// Dents in the laminate: place, depth now, depth wanted, radius.
export const dents = Array.from({ length: 8 }, () => ({ x: 0, y: 0, sink: 0, goal: 0, r: 1 }));

export const goldCanvas=document.createElement('canvas');
goldCanvas.width=1536;
goldCanvas.height=1024;

/* ---------- freeze and recorded playback ---------- */
export const replay=document.querySelector<HTMLElement>('#replay')!, scrub=replay.querySelector('input')!;
scrub.oninput=()=>{
  if (!game.frozen) return;
  game.playhead=scrub.valueAsNumber/1000;
  if (game.frames.length) seek(game.playhead);
  else game.cClock=game.liveClock*game.playhead;
  draw();
};

// A longer wind-up throws harder.
export const windPower = (u: UseState) => 0.35 + 0.65 * clamp((performance.now() - u.t0) / 900);

/* ---------- one loop, only while something moves ---------- */
export let onScreen = true;

/* ---------- input ---------- */
let downX = 0, downY = 0, spaceDown = false;
panel.addEventListener('pointerdown', e => {
  if (!game.ready || game.ptr >= 0 || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (game.frozen || replay.contains(e.target as Node)) return;
  kbd = false;
  const p = toPane(e);
  if (!p) return;
  game.ptr = e.pointerId;
  downX = e.clientX;
  downY = e.clientY;
  try { panel.setPointerCapture(e.pointerId); } catch (err) { /* capture is optional */ }
  aim.x = cur.x = p.x;
  aim.y = cur.y = p.y;
  beginUse(cur, e.pointerType === 'pen' && e.pressure > 0.85);
  stir();
});
panel.addEventListener('pointermove', e => {
  if (e.pointerId !== game.ptr) return;
  if (game.frozen) return;
  const p = toPane(e);
  if (p) { cur.x = p.x; cur.y = p.y; moveUse(p.x,p.y); }
  // A hammer that drags is no longer a hold.
  if (game.tool === 'hammer' && Math.hypot(e.clientX - downX, e.clientY - downY) > 14) clearTimeout(game.holdT2);
});
(['pointerup', 'pointercancel', 'lostpointercapture'] as const).forEach(t => panel.addEventListener(t, lift));
// The aim ring shows only for keyboard use.
panel.addEventListener('focus', () => { kbd = panel.matches(':focus-visible'); if (game.ready) draw(); });
panel.addEventListener('blur', () => { kbd = false; if (game.ready) draw(); });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key;
  if (/^[1-9]$/.test(k)) setTool(TOOL_KEYS[+k - 1]);
  else if (k === ' ') {
    if ((e.target as Element).closest?.('button, a')) return;
    e.preventDefault();
    if (e.repeat || !game.ready || spaceDown) return;
    kbd = spaceDown = true;
    beginUse(aim, false);
    stir();
    draw();
  } else if (ARROWS[k]) {
    e.preventDefault();
    if (!game.ready) return;
    kbd = true;
    const st = game.S * 0.06;
    aim.x = clamp(aim.x + ARROWS[k][0] * st, -game.PW / 2 + BEAD, game.PW / 2 - BEAD);
    aim.y = clamp(aim.y + ARROWS[k][1] * st, -game.PH / 2 + BEAD, game.PH / 2 - BEAD);
    draw();
  }
});
addEventListener('keyup', e => { if (e.key === ' ' && spaceDown) { spaceDown = false; endUse(); } });
applyLook();
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) stir(); }).observe(panel);
document.addEventListener('visibilitychange', () => { if (!document.hidden) stir(); });

start().catch(err => { console.error(err); failed(); });
