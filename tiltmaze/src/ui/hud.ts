// The readout on the stage: the time, the best and one word.
import { clock } from '../score.ts';
import { stage } from '../setup.ts';

const hud = document.createElement('div');
hud.className = 'hud';
const time = document.createElement('div');
const best = document.createElement('div');
hud.append(time, best);
const word = document.createElement('div');
word.className = 'call';
word.setAttribute('role', 'status');
stage.append(hud, word);

export function showTime(s: number) {
  const text = clock(s);
  if (time.textContent !== text) time.textContent = text;
}
export function showBest(s: number | null) {
  best.textContent = `Best ${s === null ? '–' : clock(s)}`;
}
export function call(text: string) {
  word.textContent = text;
  // A reflow restarts the fade.
  word.classList.remove('say');
  void word.offsetWidth;
  word.classList.add('say');
}
export function hush() { word.classList.remove('say'); }
