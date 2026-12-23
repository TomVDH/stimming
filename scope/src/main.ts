import { initPage, sound, audioKit, whenVisible, reduced, onReducedChange, fitCanvas, onQuality, oklchLinear, stage as mark } from '../../shared/stim.js';
import { FLASHGUARD } from '../../shared/flashguard.js';
import { layout } from './view/layout.ts';
import { act, clamp, fail, fromHz, PHOS_KEY, TAU, toHz } from './util.ts';
import { powerOn } from './ui/power.ts';
import { clear, hintEgg, nextPhosphor, resetAll, scheduleEgg, setPhosphor, setPitch, shuffle, stepPitch, toggleSpin } from './ui/controls.ts';
import { type Shape } from './types.ts';
import { hearTape, MINI_R, muteTape, partLevel, R12, SONGS, startTape, stopTape, toggleWave, WAVE_KEY } from './tape/tape.ts';
import { toggleFull } from './tape/mix.ts';
import { game } from './state.ts';
import { silence, sync } from './sound/sound.ts';
import { flatStroke, PRESETS } from './signal/shapes.ts';
import { changed } from './signal/beam.ts';
import { poke } from './loop.ts';
import { stir } from './sound/duck.ts';
import { lift, pick, stepGrid, toDiv, wheelStep } from './input.ts';
import { paintHud } from './hud.ts';
import { BEAM_FS, BEAM_VS, BLUR, DECAY, DOWN, GHOST, GLASS, inst, program, QUAD_VS, SCREEN, SCREEN_VS } from './crt/shaders.ts';
import { lin } from './crt/phosphors.ts';
mark('libs');

// The screen draws its own legend, so the key strip stays off.
export const ui = initPage({ id: 'scope', bar: {
  choice: { label: 'Mode', value: 'knot', options: [{ value: 'knot', label: 'Knot' }, { value: 'pen', label: 'Pen' }], onPick: v => act.mode(v) },
  slider: { label: 'Pitch', min: 0, max: 1000, step: 1, value: fromHz(110), onInput: v => act.pitch(v) },
  actions: [
    { verb: 'shuffle', key: 'S', afterSlider: true, onPress: () => act.shuffle() },
    { verb: 'clear', key: 'C', afterSlider: true, onPress: () => act.clear() },
    // No R key: typing a song's codeword would press it.
    { verb: 'reset', afterSlider: true, onPress: () => act.reset() },
  ],
  // The phosphor lives in Settings; it shares its stored key with the P shortcut.
  settings: [{ type: 'choice', id: 'phosphor', label: 'Phosphor', persist: true, onPick: v => act.phos(v),
    value: (() => { try { return localStorage.getItem('stimming.scope.phosphor') ?? '5'; } catch { return '5'; } })(),
    options: ['P31 Green', 'P7 Radar', 'P3 Amber', 'P4 White', 'P1 Green', 'P2 Teal', 'P11 Blue', 'P19 Orange', 'P22 Red', 'P39 Long'].map((label, i) => ({ value: String(i), label })) }],
  // Dev: idle minis can hide after QUIET seconds; off keeps every mini up.
  dev: [{ type: 'toggle', id: 'autohide', label: 'Hide idle minis', value: false, persist: true, onToggle: () => act.look() }],
  reset: () => act.reset(),
  quality: true,
  keys: false as unknown as [],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Tie a knot'], ['click', 'Tie a knot'], ['drag', 'Draw a shape'], ['↑ ↓', 'Change the pitch'],
    ['space', 'Switch the spin on and off'], ['P', 'Change the phosphor'], ['S', 'Shuffle the shape'], ['C', 'Clear the screen']],
} });

export const now = () => performance.now() / 1000;

mark('build');
export const stage = document.getElementById('stage')!, canvas = stage.querySelector('canvas')!;
export const sndTag = document.getElementById('snd-tag')!;
export const spinTag = document.getElementById('spin-tag')!, phosTag = document.getElementById('phos-tag')!, fullTag = document.getElementById('full-tag')!, waveTag = document.getElementById('wave-tag')!, stopTag = document.getElementById('stop-tag')!;
export const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' })!;
if (!gl) fail();
// Half floats keep the afterglow smooth; bytes are the fallback.
export const FLOAT = !!gl.getExtension('EXT_color_buffer_float');

/* ---------- spin and projection ---------- */
game.spinOn = !reduced();
game.thetaT0 = now();

export const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage is off */ } } };
game.pen = PRESETS[0]();

/* ---------- sound ---------- */
// The master gain and the level gain land near 0.2 overall.
export const kit = audioKit({ gain: 0.55, noiseSeconds: 0 });
export let visible = true;
sound.onChange(on => { if (on) { game.dirty = true; sync(); } else silence(); paintHud(); });
sndTag.addEventListener('click', () => sound.set(true));
// The first gesture wakes the context; the voice joins once it runs.
['pointerup', 'keydown'].forEach(type => addEventListener(type, () => setTimeout(sync, 0), { passive: true }));
['pointerdown', 'pointermove', 'wheel', 'keydown', 'input'].forEach(type => addEventListener(type, stir, { capture: true, passive: true }));

// FUGUE: the Toccata song from the fugue's first entry, at 153.75 s.
SONGS.fugue = { ...SONGS.toccata, from: 153.6, title: 'Fugue in D minor, BWV 565' };
// CIAO: one piano; the top line on the main scope, eight minis by register.
// Every note has velocity 31, so velDiv lifts it to the other songs' level.
SONGS.ciao = {
  url: 'ciao.mid', kit: 'ciao-kit', velDiv: 40, off: 24, octUp: 12,
  title: 'Bella ciao', artist: 'Manu Pilas · arr. PianoMasterBRO', year: 2018, label: 'trad. Italian folk song',
  main: { tracks: ['Grand Piano (Classic)'], tone: 'soft', env: 'pad' },
  pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
  parts: [
    { tracks: ['Grand Piano (Classic)'], range: [84, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [77, 83], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [72, 76], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [67, 71], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [60, 66], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
    { tracks: ['Grand Piano (Classic)'], range: [52, 59], tone: 'warm', env: 'pluck', decay: 1 },
    { tracks: ['Grand Piano (Classic)'], range: [45, 51], tone: 'warm', env: 'pad', lv: 1.2 },
    { tracks: ['Grand Piano (Classic)'], range: [0, 44], tone: 'bass', env: 'pad', lv: 1.6 },
  ],
  full: { 'Grand Piano (Classic)': ['sample', 0, 8, 0] },
};
// ZOMBIES: the pianos carry the tune on the main scope; twelve minis hold the band.
// The two basses double each other, so one part holds both, split by register.
SONGS.zombies = {
  url: 'zombies.mid', kit: 'zombies-kit', off: 24, octUp: 12,
  title: 'Graze the Roof', artist: 'Laura Shigihara · arr. Woods', year: 2009, label: 'PopCap Games',
  main: { tracks: ['Grand Piano (Classic)', 'Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
  pos: R12,
  parts: [
    { tracks: ['Flute (Classic)'], tone: 'warm', env: 'pad', lv: 0.8 },
    { tracks: ['8-Bit Sine'], range: [60, 127], tone: 'tri', env: 'pad', lv: 0.6 },
    { tracks: ['8-Bit Sine'], range: [0, 59], tone: 'tri', env: 'pad', lv: 0.7 },
    { tracks: ['Muted E-Guitar'], range: [63, 127], tone: 'warm', env: 'pluck', decay: 0.4 },
    { tracks: ['Muted E-Guitar'], range: [0, 62], tone: 'warm', env: 'pluck', decay: 0.4 },
    { tracks: ['8-Bit Square'], tone: 'saw', env: 'pad', lv: 0.5 },
    { tracks: ['Vibraphone', 'Music Box', 'Grand Piano'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
    { tracks: ['Electric Drum Kit'], keys: [42, 44, 46], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
    { tracks: ['Electric Drum Kit'], keys: [30, 39], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
    { tracks: ['Electric Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
    { tracks: ['Bass Guitar (Classic)', 'Slap Bass'], range: [41, 127], tone: 'bass', env: 'pad', lv: 1.4 },
    { tracks: ['Bass Guitar (Classic)', 'Slap Bass'], range: [0, 40], tone: 'bass', env: 'pad', lv: 1.6 },
  ],
  full: {
    'Grand Piano (Classic)': ['sample', 0, 8, 0], 'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Flute (Classic)': ['sample', -0.1, 23, 0],
    'Muted E-Guitar': ['sample', 0.25, 35, 0], 'Vibraphone': ['sample', 0.3, 34, 0], 'Music Box': ['sample', 0.3, 26, 0], 'Grand Piano': ['sample', 0.15, 41, 0],
    'Electric Drum Kit': ['sample', 0, 31, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Slap Bass': ['sample', 0, 29, 0],
    '8-Bit Sine': ['sine8', 0.1], '8-Bit Square': ['square', -0.2],
  },
};
// A sine table with linear steps is cheaper than Math.sin per sample.
export const SIN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(TAU * i / 4096));
export const HZ = Array.from({ length: 128 }, (_, k) => 440 * 2 ** ((k - 69) / 12));
let typed = '';
// The codewords are the song keys.
export const WORDS = Object.keys(SONGS);
sound.onChange(on => {
  // A change made by hand during a song is the listener's choice; the song keeps it.
  if (game.tape && !game.autoSound) game.tape.wasMuted = null;
  if (on) hearTape(); else muteTape();
});

game.miniWave = store.get(WAVE_KEY) === '1';

// ghost is the share of the last frame that lingers.
// No slow tail outlasts P2 TEAL's.
export const PHOS = [
  { name: 'P31 GREEN', flash: lin([0.9, 0.21, 145]), glow: lin([0.6, 0.17, 150]), tf: 0.045, ts: 0.4, slow: 0.12, ghost: 0.35, gain: [1, 0.9, 0.34] },
  { name: 'P7 RADAR', flash: lin([0.88, 0.1, 250]), glow: lin([0.8, 0.17, 105]), tf: 0.03, ts: 0.9, slow: 0.05, ghost: 0.2, gain: [0.9, 0.7, 0.3] },
  { name: 'P3 AMBER', flash: lin([0.86, 0.15, 72]), glow: lin([0.6, 0.17, 52]), tf: 0.05, ts: 0.35, slow: 0.12, ghost: 0.35, gain: [1, 0.9, 0.34] },
  { name: 'P4 WHITE', flash: lin([0.95, 0.03, 240]), glow: lin([0.62, 0.09, 258]), tf: 0.05, ts: 0.28, slow: 0.1, ghost: 0.35, gain: [1, 0.9, 0.3] },
  // Six more classic phosphors: colour from the tube type, decay from its persistence.
  { name: 'P1 GREEN', flash: lin([0.88, 0.2, 135]), glow: lin([0.62, 0.17, 140]), tf: 0.05, ts: 0.6, slow: 0.15, ghost: 0.35, gain: [1, 0.9, 0.34] },
  { name: 'P2 TEAL', flash: lin([0.9, 0.14, 175]), glow: lin([0.65, 0.13, 170]), tf: 0.06, ts: 1.2, slow: 0.2, ghost: 0.35, gain: [1, 0.9, 0.34] },
  { name: 'P11 BLUE', flash: lin([0.82, 0.15, 255]), glow: lin([0.5, 0.17, 262]), tf: 0.03, ts: 0.2, slow: 0.08, ghost: 0.35, gain: [1, 0.9, 0.3] },
  { name: 'P19 ORANGE', flash: lin([0.85, 0.16, 60]), glow: lin([0.6, 0.16, 45]), tf: 0.06, ts: 1, slow: 0.16, ghost: 0.2, gain: [1, 0.9, 0.34] },
  { name: 'P22 RED', flash: lin([0.75, 0.2, 28]), glow: lin([0.5, 0.18, 25]), tf: 0.04, ts: 0.3, slow: 0.1, ghost: 0.35, gain: [1, 0.9, 0.34] },
  { name: 'P39 LONG', flash: lin([0.9, 0.18, 140]), glow: lin([0.7, 0.16, 140]), tf: 0.08, ts: 1.2, slow: 0.18, ghost: 0.25, gain: [1, 0.9, 0.34] },
];
// P2 TEAL is the scope's standard colour.
export const PHOS_DEFAULT = PHOS.findIndex(p => p.name === 'P2 TEAL');
const savedPhos = store.get(PHOS_KEY);
game.phos = savedPhos === null ? PHOS_DEFAULT : clamp(Math.floor(Number(savedPhos) || 0), 0, PHOS.length - 1);

// The bloom kernel: sigma 3.9 bloom texels, out to four sigma.
// Each bilinear tap merges two texels, so 17 taps cover 33 texels.
export const BLOOM_TAPS = (() => {
  const S = 3.9, w = (i: number) => Math.exp(-i * i / (2 * S * S)), t = [0, w(0)];
  for (let i = 1; i < 16; i += 2) { const a = w(i), b = w(i + 1); t.push(i + b / (a + b), a + b); }
  let sum = t[1];
  for (let i = 3; i < t.length; i += 2) sum += 2 * t[i];
  return new Float32Array(t.map((v, i) => (i % 2 ? v / sum : v)));
})();

export const P = {
  decay: program(QUAD_VS, DECAY, ['aPos']),
  ghost: program(QUAD_VS, GHOST, ['aPos']),
  beam: program(BEAM_VS, BEAM_FS, ['aCorner', 'aSeg', 'aE']),
  down: program(QUAD_VS, DOWN, ['aPos']),
  blur: program(QUAD_VS, BLUR, ['aPos']),
  screen: program(SCREEN_VS, SCREEN, ['aPos']),
  glass: program(SCREEN_VS, GLASS, ['aPos']),
};

export const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

export const beamVao = gl.createVertexArray();
gl.bindVertexArray(beamVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
export const instBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(1);
gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
gl.vertexAttribDivisor(1, 1);
gl.enableVertexAttribArray(2);
gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
gl.vertexAttribDivisor(2, 1);
gl.bindVertexArray(null);

// A 2D canvas holds grey levels; the screen shader turns them into light.
export const hud = document.createElement('canvas'), hctx = hud.getContext('2d')!;
export const hudTex = gl.createTexture();
export const FINE = matchMedia('(pointer: fine)');

whenVisible(stage, v => {
  visible = v;
  if (v) { if (kit.ac) kit.wake(); game.dirty = true; sync(); poke(); }
  else { cancelAnimationFrame(game.raf); game.raf = 0; if (game.tape) changed(); silence(); kit.ac?.suspend()?.catch(() => {}); }
});

game.KC = 10 / game.KG;
export let strokeLen = 0, lastBuild = 0, before: Shape | null = null;
// Hovering a mini lights a faint ring round it, to show it answers the pointer.
canvas.addEventListener('pointermove', e => {
  if (!game.tape?.t0 || e.buttons) return;
  const p = toDiv(e), m = game.tape.song!.pos.findIndex(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= MINI_R * 1.1);
  const h = m >= 0 && m < game.tape.parts!.length ? m : -1;
  if (h !== game.tape.hover) { game.tape.hover = h; paintHud(); poke(); }
});
canvas.addEventListener('pointerleave', () => { if (game.tape && game.tape.hover !== -1) { game.tape.hover = -1; paintHud(); poke(); } });
// Scrolling on a mini sets its volume, 0 to 1; the arc and a dB readout show it.
// Without a song, scrolling in Knot mode steps the pitch a semitone per notch.
// Scrolling sideways steps the picker's grid.
let wheelAcc = 0, wheelAccX = 0;
canvas.addEventListener('wheel', e => {
  if (!game.tape && game.mode === 'knot' && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    e.preventDefault();
    wheelAccX += e.deltaMode ? e.deltaX * 33 : e.deltaX;
    while (Math.abs(wheelAccX) >= 100) { stepGrid(wheelAccX > 0 ? 1 : -1); wheelAccX -= Math.sign(wheelAccX) * 100; }
    return;
  }
  if (!game.tape && game.mode === 'knot') {
    e.preventDefault();
    // A mouse notch reports about 100 px or 3 lines: one semitone.
    wheelAcc += e.deltaMode ? e.deltaY * 33 : e.deltaY;
    while (Math.abs(wheelAcc) >= 100) { stepPitch(wheelAcc < 0 ? 1 : -1); wheelAcc -= Math.sign(wheelAcc) * 100; }
    return;
  }
  if (!game.tape?.t0) return;
  const p = toDiv(e), m = game.tape.song!.pos.findIndex(([x, y]) => Math.hypot(p[0] - x, p[1] - y) <= MINI_R * 1.1);
  // The main scope's area, inside the ring, sets the main voice's volume.
  if (m < 0 && Math.abs(p[0]) <= 2.9 && Math.abs(p[1]) <= 2.9) {
    e.preventDefault();
    game.tape.mainVol = clamp((game.tape.mainVol ?? 1) - wheelStep(e)); game.tape.mainVolT = now();
    game.tape.mg0?.gain.setTargetAtTime(game.tape.mainVol, game.tape.mg0.context.currentTime, 0.03);
    paintHud(); poke();
    clearTimeout(game.tape.volTimer); game.tape.volTimer = setTimeout(() => { paintHud(); poke(); }, 1600);
    return;
  }
  if (m < 0 || m >= game.tape.parts!.length) return;
  e.preventDefault();
  // A mini's volume runs from mute to 150 %.
  const v = clamp((game.tape.vol[m] ?? 1) - wheelStep(e), 0, 1.5);
  game.tape.vol[m] = v; game.tape.volT[m] = now();
  const g = game.tape.pg?.[m];
  if (g) g.gain.setTargetAtTime(partLevel(m), g.context.currentTime, 0.03);
  paintHud(); poke();
  clearTimeout(game.tape.volTimer); game.tape.volTimer = setTimeout(() => { paintHud(); poke(); }, 1600);
}, { passive: false });
canvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  canvas.setPointerCapture(e.pointerId);
  // A press during a song does nothing; the STOP tag or X ends it.
  if (game.tape) return;
  const p = toDiv(e);
  if (game.mode === 'pen') { before = game.pen; game.stroke = [p]; strokeLen = 0; lastBuild = 0; }
  else { game.picking = true; pick(p); }
  poke();
});
canvas.addEventListener('pointermove', e => {
  if (game.picking) { pick(toDiv(e)); poke(); return; }
  if (!game.stroke) return;
  for (const ev of e.getCoalescedEvents?.() || [e]) {
    const p = toDiv(ev), q = game.stroke[game.stroke.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 0.04) continue;
    game.stroke.push(p); strokeLen += d;
  }
  // While the pen moves, the open stroke plays out and back.
  const t = now();
  if (strokeLen > 0.3 && t - lastBuild > 0.05) { lastBuild = t; game.pen = flatStroke(game.stroke.slice()); changed(); }
  poke();
});
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

act.pitch = v => setPitch(toHz(v));
act.mode = v => {
  if (v === game.mode) return;
  game.mode = v;
  changed();
};
act.phos = setPhosphor;
spinTag.addEventListener('click', toggleSpin);
fullTag.addEventListener('click', toggleFull);
stopTag.addEventListener('click', () => stopTape());
waveTag.addEventListener('click', toggleWave);
export const egg = { t0: -1, n: Math.floor(Math.random() * 5), word: 'stars', all: true };
scheduleEgg(2500);
phosTag.addEventListener('click', nextPhosphor);
Object.assign(act, { shuffle, clear, reset: resetAll, look: () => { paintHud(); poke(); } });
// The shell binds S and C; the page binds the arrows, Space and P.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat && !e.key.startsWith('Arrow')) return;
  // Text fields keep their keys; a focused slider or button does not.
  if ((e.target as Element).closest?.('input:not([type=range], [type=checkbox], [type=radio], [type=button]), textarea, select')) return;
  const k = e.key.toLowerCase();
  // Typing a song's codeword plays it; the same word or Escape stops it.
  if (k.length === 1) typed = (typed + k).slice(-16);
  const word = WORDS.find(w => typed.endsWith(w)) || '';
  if (word) { typed = ''; const was = game.tape?.id; if (game.tape) changed(); if (was !== word) startTape(word); return; }
  if (typed.endsWith('hint')) { typed = ''; hintEgg(); return; }
  if (k === 'escape' && game.tape) { changed(); return; }
  // O fades between the scope voice and the full mix while the song plays.
  if (k === 'o' && game.tape) { toggleFull(); return; }
  // X stops the song.
  if (k === 'x' && game.tape?.t0) { stopTape(); return; }
  // W switches the minis between curves and waves.
  if (k === 'w' && game.tape) { toggleWave(); return; }
  if ((k === 'arrowup' || k === 'arrowdown') && document.activeElement === stage) { e.preventDefault(); stepPitch(k === 'arrowup' ? 1 : -1); }
  else if (k === 'p') nextPhosphor();
  else if (k === ' ' && !(e.target as Element).closest?.('button, a')) { e.preventDefault(); toggleSpin(); }
});
onReducedChange(() => { if (reduced()) game.spinOn = false; changed(); });

if (reduced() || !document.querySelector('.intro')) game.powerT0 = -1e9;
else {
  const mo = new MutationObserver(() => { if (!document.querySelector('.intro')) { mo.disconnect(); powerOn(); } });
  mo.observe(document.body, { childList: true });
  setTimeout(powerOn, 8000);
}

/* ---------- start ---------- */
// The scope always opens on the cube with sound off; the HUD reminder invites it on.
if (sound.on) sound.set(false);
document.fonts.ready.then(paintHud);
FINE.addEventListener?.('change', paintHud);
new ResizeObserver(layout).observe(stage);
// A bar that arrives, wraps or moves refits the face.
ui.onCover(() => {
  const cov = ui.cover();
  // A plain resize already has its layout from the stage observer.
  if (cov.top !== game.barTop || cov.bottom !== game.barBot) layout();
});
onQuality(layout);
layout();
changed({ first: true });

/* ---------- the vignette figure ---------- */
// Box centre 250,112; one division is 24 units.
(function figure() {
  const svg = document.getElementById('figure')!, f = (n: number) => n.toFixed(1);
  let grid = '', path = '', left = '', below = '';
  for (let i = 1; i < 10; i++) grid += `M${130 + i * 24} 16V208`;
  for (let i = 1; i < 8; i++) grid += `M130 ${16 + i * 24}H370`;
  for (let i = 0; i <= 160; i++) {
    const u = TAU * i / 160, x = Math.sin(3 * u + 0.5), y = Math.sin(2 * u), c = i ? 'L' : 'M';
    path += `${c}${f(250 + x * 96)} ${f(112 - y * 80)}`;
    left += `${c}${f(112 - (i / 160) * 92)} ${f(112 - y * 80)}`;
    below += `${c}${f(250 + x * 96)} ${f(224 + (i / 160) * 66)}`;
  }
  svg.innerHTML = `<path class="grid" d="${grid}"/><path class="axis" d="M130 112H370M250 16V208"/>`
    + `<path class="wave" d="${left}"/><path class="wave" d="${below}"/><path class="trace" d="${path}"/>`
    + `<text x="20" y="226">R</text><text x="378" y="292">L</text>`;
})();
