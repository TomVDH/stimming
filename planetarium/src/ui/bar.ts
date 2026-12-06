// The bar: World (the tray), Turn, Info, Settings, How to play, and the card rows under Dev.
import { initPage } from '../../../shared/stim.js';
import { TOY, save } from '../setup.ts';
import { state } from '../state.ts';
import { ORDER, WORLDS, type WorldId } from '../world/bodies.ts';
import { RATES } from '../turn.ts';
import { glyph } from './glyphs.ts';
import { CARD_STYLES } from '../../../shared/catalog/card.js';

// A world's size in the tray, on a log scale of its radius.
const sizeOf = (rKm: number) => Math.min(1, Math.max(0, 0.25 + 0.75 * (Math.log10(rKm / 6378) + 1.15) / 2.2));

const TRAY = ORDER.map(id => {
  const w = WORLDS[id];
  return { value: id, label: w.name, group: w.group, colour: w.colour, size: sizeOf(w.rKm), preview: glyph(id), aria: w.name };
});

const TURN_ICON = '<svg class="pl-turn" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 3.8v3.4h-3.4"/></svg>';
const rateLabel = () => `${TURN_ICON}<span>${RATES.find(r => r[0] === state.rate)?.[1] ?? ''}</span>`;
const worldLabel = () => {
  const w = WORLDS[state.world];
  return glyph(w.id, 'pl-glyph pl-bar-glyph').replace('<svg ', `<svg style="color: color-mix(in oklch, ${w.colour}, white 25%)" `) + `<span>${w.name}</span>`;
};

// The scene binds these once it stands.
export const H = { world(_id: WorldId) {}, rate() {}, info() {}, card() {}, tray(_on: boolean) {}, escape() { return false; } };

export const ui = initPage({ id: TOY, bar: {
  actions: [
    { verb: 'world', label: worldLabel(), onPress: () => tray()?.toggle(), tray: {
      ribbon: true, title: 'World', options: TRAY, closeKey: 'W', get: () => state.world, onPick: (v: string) => pickWorld(v as WorldId),
      onOpen: (on: boolean) => H.tray(on),
    } },
    { verb: 'turn', label: rateLabel(), key: 'T', onPress: () => cycleRate() },
    { verb: 'info', label: 'Info', key: 'I', onPress: () => H.info() },
  ],
  quality: true,
  dev: [
    { type: 'choice', id: 'cardStyle', group: 'Card', label: 'Card style', hint: 'How the card looks when it plays.', value: 'intro', persist: true,
      options: CARD_STYLES.map(([value, label]) => ({ value, label })), onPick: () => H.card() },
    { type: 'button', id: 'cardShow', group: 'Card', label: 'Card', hint: 'Plays the card now.', text: 'Show', onClick: () => H.card() },
  ],
  help: [
    ['W', 'World'],
    ['[', 'Previous or next world, [ and ]'],
    ['T', 'Turn speed'],
    ['I', 'Card; again for the article'],
  ],
} });

type Tray = { open(on?: boolean): void; toggle(): void; sync(): void; readonly isOpen: boolean };
// The tray's handle comes with the Signal bar; before then there is none.
export function tray(): Tray | null {
  try { return (ui.action('world')?.tray ?? null) as Tray | null; } catch { return null; }
}
const setLabel = (verb: string, html: string) => { const a = ui.action(verb); if (a) a.label = html; };

export function pickWorld(id: WorldId) {
  if (id === state.world) return;
  state.world = id;
  save('world', id);
  setLabel('world', worldLabel());
  tray()?.sync();
  H.world(id);
}

function cycleRate() {
  const i = RATES.findIndex(r => r[0] === state.rate);
  state.rate = RATES[(i + 1) % RATES.length][0];
  save('rate', state.rate);
  setLabel('turn', rateLabel());
  H.rate();
}

// W opens the world tray; [ and ] step through the worlds; Escape shuts the article.
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented || tray()?.isOpen) return;
  if ((e.target as Element | null)?.closest?.('input, textarea, select, .sg-sheet')) return;
  const step = e.key === ']' ? 1 : e.key === '[' ? -1 : 0;
  if (e.key === 'w' || e.key === 'W') tray()?.open(true);
  else if (e.key === 'Escape' && H.escape()) { /* The article shut. */ }
  else if (step) pickWorld(ORDER[(ORDER.indexOf(state.world) + step + ORDER.length) % ORDER.length]);
  else return;
  e.preventDefault();
});
