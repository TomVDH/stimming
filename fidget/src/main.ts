import { initPage, stage, pageReady } from '../../shared/stim.js';
stage('libs');
import { intro as playIntro } from '../../shared/intro.js';
import { snd, reduce, board } from './kit.js';
import type { MountedPart } from './kit.js';
import PARTS from './parts/index.js';
// The intro holds for the page, the font and the board.
playIntro({ ready: pageReady() });
// The sweeps bind once the parts have mounted.
// A click on the joystick shuffles the board; S is its key.
const act = { shuffle() {}, reset() {} };
const ui = initPage({ id: 'fidget', bar: {
  // Shuffle sits on the bar; the shell binds its S key.
  actions: [{ verb: 'shuffle', label: 'Shuffle', key: 'S', onPress: () => act.shuffle() }],
  // Reset sits in Settings; the toy binds its R key.
  reset: () => act.reset(),
  keys: [['drag', 'turn the dial'], ['click', 'flip a switch'], ['click joystick', 'shuffle the board'], ['s', 'shuffle the board']],
  // Bar v3 lists every input in How to play: one instruction per row.
  help: [['drag', 'Turn the dial'], ['drag fast', 'Spin the dial'], ['click', 'Flip a switch'], ['drag', 'Flip a switch'],
    ['drag', 'Move the joystick'], ['click joystick', 'Shuffle the board'], ['click', 'Press a key'], ['click', 'Lock the mint key'],
    ['drag', 'Move the slider'], ['click', 'Move the slider to a notch'],
    ['tab', 'Select the next control'], ['S', 'Shuffle the board'], ['R', 'Reset the toy']],
} });
// R follows the shell's key rules: no modifiers, no text fields, no sheets.
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k !== 'r' || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented) return;
  if ((e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
  e.preventDefault();
  act.reset();
});

/* ---------- keep clear of the bar ---------- */
// The board's padding reads the two strips from the stage.
const stageEl = document.querySelector<HTMLElement>('.stage--fidget')!;
function keepClear() {
  const c = ui.cover();
  // Bar v3 mounts late; until then the CSS fallback holds.
  if (!c.rects.length) {
    stageEl.style.removeProperty('--cover-top');
    stageEl.style.removeProperty('--cover-bottom');
    return;
  }
  stageEl.style.setProperty('--cover-top', `${Math.ceil(c.top)}px`);
  stageEl.style.setProperty('--cover-bottom', `${Math.ceil(c.bottom)}px`);
}
keepClear();
ui.onCover(keepClear);

/* ---------- the board: one cell per part ---------- */
// The registry in parts/ holds every part; the board mounts these five.
// Add a part here and give its cell a grid area to grow the board.
const BOARD = ['dial', 'tog', 'joy', 'keys', 'fader'];
const boardEl = document.getElementById('board')!;
const byId = new Map(PARTS.map(p => [p.id, p]));
const mounted: MountedPart[] = [];
stage('build');
// Modules load one at a time; a small local server drops bursts.
for (const id of BOARD) {
  const entry = byId.get(id);
  if (!entry) throw new Error(`Unknown part: ${id}`);
  const part = (await entry.load()).default;
  const cell = document.createElement('div');
  cell.className = `cell s-${id} p-${id}`;
  boardEl.append(cell);
  // A part's own styles load once, with the part.
  if (part.css) {
    const st = document.createElement('style');
    st.textContent = part.css;
    document.head.append(st);
  }
  const inst = part.mount(cell);
  inst.bodies.forEach(b => b.draw());
  mounted.push(inst);
}
stage('first-frame');
const allMoves = () => mounted.flatMap(m => m.moves);

/* ---------- shuffle and reset ---------- */
// Reset runs in a wave from left to right across the board.
// Shuffle runs outward from the stick.
let wave: number[] = [];
const centre = (el: Element): [number, number] => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function sweep(kind: 'shuffle' | 'reset', from?: Element | null) {
  wave.forEach(clearTimeout);
  const o = from && centre(from);
  const list = allMoves().filter(m => m[kind]).map(m => {
    const [x, y] = centre(m.el);
    return { m, at: o ? Math.hypot(x - o[0], y - o[1]) : x + 0.35 * y };
  }).sort((a, b) => a.at - b.at);
  const gap = reduce ? 25 : 55;
  wave = list.map(({ m }, i) => setTimeout(() => m[kind]?.(), i * gap));
}
const stick = document.getElementById('joy')!;
act.shuffle = () => sweep('shuffle', stick);
act.reset = () => sweep('reset');
board.shuffle = act.shuffle;

// Hidden, the loop pauses, so any scrape stops with it.
document.addEventListener('visibilitychange', () => { if (document.hidden) snd.hush(); });
