/* ---------- cards ---------- */
// The two cards, in Japanese with the English under it (Tom, 2026-11-29).
// パン設置: bread placed. パン切断: bread sliced.
import { S, tween } from '../util.ts';
import { vars } from '../state.ts';
export const CARD_PLACED: [string, string] = ['パン設置', 'Bread placed'], CARD_SLICED: [string, string] = ['パン切断', 'Bread sliced'], CARD_BAGGED: [string, string] = ['パン袋詰め', 'Bread bagged'];
// The western card is a wanted poster.
export const CARD_WANTED: [string, string] = ['Wanted', 'Sliced or whole · Reward 15 slices'];
// The 8-bit card is a score screen.
export const CARD_CLEAR: [string, string] = ['Stage clear', 'Score 001500 · Slices ×15'];
// The 8-bit bag's card.
export const CARD_BAGGET: [string, string] = ['Bag get', 'Bread ×1 · Slices ×15'];

// A card slams in over a frozen, hard-graded picture.
// style: '' for the stencil card, 'hud' for the mission readout.
export function showCard([name, line]: [string, string], style = '') {
  vars.cardEl.dataset.style = style;
  vars.cardEl.querySelector('b')!.lang = style ? 'en' : 'ja';
  vars.cardEl.querySelector('b')!.textContent = name;
  vars.cardEl.querySelector('i')!.textContent = line;
  vars.cardEl.classList.remove('on');
  // A read of the box restarts the slam.
  void vars.cardEl.offsetWidth;
  vars.cardEl.classList.add('on');
}
export function hideCard() { if (vars.cardEl) vars.cardEl.classList.remove('on'); }
// The freeze: the grade snaps on, the card shows, nothing in the scene moves.
// mono: 1 for the hard black-and-white grade, 0 to keep the picture as it is.
export async function freezeCard(words: [string, string], sec: number, ep: number, style = '', mono = 1) {
  S.freeze = true; S.mono = mono;
  showCard(words, style);
  await tween(sec, () => {});
  if (ep !== vars.epoch) return false;
  hideCard();
  S.freeze = false; S.mono = 0;
  return true;
}
