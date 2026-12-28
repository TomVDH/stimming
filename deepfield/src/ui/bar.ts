// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the Object tray, Turn, the Performance settings and How to play.
import { initPage } from '../../../shared/stim.js';
import { OBJECTS, type Obj } from '../objects.ts';
import { CARD_STYLES } from '../../../shared/catalog/card.js';
import { filmRows, flareRows, type DevFilm } from '../../../shared/film-dev.js';
import type { LensLights } from '../../../shared/lenslights.js';
import { drawing, duo, hasDrawing } from '../drawings.ts';

// Turn: each object's base rate times these; real time stands nearly still.
export const RATES: [string, string, number][] = [['real', 'Real time', 0], ['x5', '×5', 5], ['x10', '×10', 10], ['x25', '×25', 25], ['x100', '×100', 100]];

// Small drawn tray glyphs, in the card's ink.
const GLYPH: Record<string, string> = {
  milkyway: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 12c0-2 2.6-3 4.3-1.6 2.3 1.9 1 6-2.3 7.1-4.6 1.6-8.6-2.3-7.6-6.6C7.5 6 13.6 3.6 18 6.4"/><path d="M12 12c0 2-2.6 3-4.3 1.6-2.3-1.9-1-6 2.3-7.1 4.6-1.6 8.6 2.3 7.6 6.6C16.5 18 10.4 20.4 6 17.6"/></g><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
  m31: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(52 12 12)"><ellipse cx="12" cy="12" rx="10.5" ry="3.2" fill="currentColor" opacity="0.35"/><ellipse cx="12" cy="12" rx="7" ry="2" fill="none" stroke="currentColor" stroke-width="1.3"/><ellipse cx="12" cy="12" rx="2.6" ry="1.6" fill="currentColor"/></g></svg>',
  m101: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M12 12c1.6-1.4 4.2-.6 4.8 1.6.8 3-2 6-5.6 6.2"/><path d="M12 12c-1.6 1.4-4.2.6-4.8-1.6-.8-3 2-6 5.6-6.2"/><path d="M12 12c1.4 1.6.6 4.2-1.6 4.8-3.2.9-6.8-1.4-7.6-4.6"/><path d="M12 12c-1.4-1.6-.6-4.2 1.6-4.8 3.4-.9 7.4 1.6 8 5.8"/></g><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  m87: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="12" r="7.5" fill="currentColor" opacity="0.25"/><circle cx="11" cy="12" r="4" fill="currentColor" opacity="0.55"/><circle cx="11" cy="12" r="1.6" fill="currentColor"/><path d="M12.5 11.3l8-3.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  ic1101: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><ellipse cx="12" cy="12" rx="11" ry="6" fill="currentColor" opacity="0.2"/><ellipse cx="12" cy="12" rx="7.5" ry="3.8" fill="currentColor" opacity="0.45"/><ellipse cx="12" cy="12" rx="3.6" ry="1.9" fill="currentColor"/></g></svg>',
  hoag: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.8"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>',
  cartwheel: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-30 12 12)"><ellipse cx="11.5" cy="12" rx="10" ry="8" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.8"/><g stroke="currentColor" stroke-width="1" opacity="0.5"><path d="M12 9.2V4.3M14.6 11h5M14.4 14l4.4 3M12 14.8v4.9M9.4 14l-4.6 3M9.4 11H3"/></g><ellipse cx="12" cy="12" rx="2.6" ry="2.1" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="1" fill="currentColor"/></g></svg>',
  sombrero: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="6" ry="4.4" fill="currentColor" opacity="0.55"/><ellipse cx="12" cy="12.3" rx="10.5" ry="2.1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  web: '<svg class="df-glyph sl-glyph" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.7"><path d="M4 6l6 5 8-4M10 11l-2 8M10 11l9 6M18 7l1 10M4 6l-1 9 5 4"/></g><g fill="currentColor"><circle cx="10" cy="11" r="1.8"/><circle cx="18" cy="7" r="1.3"/><circle cx="4" cy="6" r="1.1"/><circle cx="8" cy="19" r="1.2"/><circle cx="19" cy="17" r="1.4"/></g></svg>',
};
export const glyph = (id: string) => GLYPH[id] ?? '';
// The tray and the bar show each object's brut drawing (Tom, 2026-12-08); the line glyph is the fallback.
const icon = (id: string, size: number, cls?: string) => hasDrawing(id) ? drawing(id, size, cls) : glyph(id);

export function createBar(h: {
  objects: Obj[];
  get(): string;
  pick(id: string): void;
  rate(): string;
  cycleRate(): void;
  look: string;
  onLook(v: string): void;
  saver: boolean;
  onSaver(on: boolean): void;
  detail: string;
  onDetail(v: string): void;
  // Shared Film, once the view stands.
  film(): DevFilm | null;
  flares: LensLights;
  poke(): void;
  // The probe camera's and the filter's rows, from shared/probeui.js.
  probe: { settings: object[]; dev: object[]; bind(ui: unknown): void };
  info(): void;
  card(): void;
}) {
  const label = () => {
    const o = OBJECTS.find(x => x.id === h.get()) ?? OBJECTS[0];
    if (hasDrawing(o.id)) return icon(o.id, 18, 'df-glyph sl-glyph sl-bar-glyph df-draw') + `<span>${o.name}</span>`;
    return glyph(o.id).replace('class="df-glyph sl-glyph"', `class="df-glyph sl-glyph sl-bar-glyph" style="color: ${o.colour}"`) + `<span>${o.name}</span>`;
  };
  // The cosmic web keeps no time: it shows no Turn.
  const noTurn = () => h.objects.find(o => o.id === h.get())?.spec.kind === 'web';
  const rateLabel = () => `Turn ${RATES.find(r => r[0] === h.rate())?.[1] ?? '×10'}`;
  const ui = initPage({ id: 'deepfield', bar: {
    actions: [
      // The object tray is the shared Bar v3 ribbon.
      { verb: 'object', label: label(), key: 'O', onPress: () => ui.action('object')?.tray?.toggle(), tray: {
        ribbon: true, title: 'Object', closeKey: 'O', get: () => h.get(),
        options: h.objects.map(o => ({ value: o.id, label: o.name, group: o.group, colour: o.colour, preview: hasDrawing(o.id) ? duo(o.id, 72) : glyph(o.id), size: 0.6, aria: o.name })),
        onPick: (v: string) => { h.pick(v); document.getElementById('stage')?.focus?.({ preventScroll: true }); },
      } },
      { verb: 'turn', label: rateLabel(), key: 'T', onPress: () => { if (noTurn()) return; h.cycleRate(); ui.action('turn').label = rateLabel(); } },
      { verb: 'info', label: 'Info', key: 'I', onPress: () => h.info() },
    ],
    settings: [
      // Tom, 2026-12-07: optional darkening under the card and the article, with a blur.
      // It stands under Picture, as Star Chart's.
      { type: 'choice', id: 'cardShade', group: 'Picture', label: 'Card backdrop', hint: 'Dims and blurs the object behind the card and the article.', value: 'off', persist: true,
        options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'Dim + blur' }] },
      ...h.probe.settings,
    ],
    // Settings > Detail replaces the site's Quality row here.
    quality: false,
    // Tom, 2026-12-14: the space trio shares this Performance group.
    performance: [
      { type: 'choice', id: 'look', label: 'Look', hint: 'Film: 30 frames a second, a light blend, a touch of blur and a film finish.', value: h.look, persist: true,
        options: [{ value: 'lively', label: 'Lively' }, { value: 'film', label: 'Film' }], onPick: (v: string) => h.onLook(v) },
      { type: 'toggle', id: 'saver', label: 'Battery saver', hint: 'A slower drift, gentler motion, and 30 frames a second at most.', value: h.saver, persist: true,
        onToggle: (on: boolean) => h.onSaver(on) },
      { type: 'choice', id: 'detail', label: 'Detail', hint: 'How many pixels the sky draws with.', value: h.detail, persist: true,
        options: [{ value: 'low', label: 'Low' }, { value: 'std', label: 'Standard' }, { value: 'high', label: 'High' }], onPick: (v: string) => h.onDetail(v) },
    ],
    // Shared Film's rows; Copy FX gives them for fx-presets.js.
    dev: [...filmRows(() => h.film(), 'deepfield', () => h.poke()),
      ...flareRows(h.flares, { nova: 'Supernova' }, id => ui.setting(id), h.poke),
      // Card style stands under Dev, as Star Chart's.
      { type: 'choice', id: 'cardStyle', group: 'Card', label: 'Card style', hint: 'How the card looks when it plays.', value: 'intro', persist: true,
        options: CARD_STYLES.map(([value, label]) => ({ value, label })), onPick: () => h.card() },
      ...h.probe.dev],
    keys: [['scroll', 'zoom'], ['drag', 'tilt'], ['L', 'next stop'], ['[ ]', 'step objects'], ['I', 'card']],
    help: [['click', 'Start a supernova in a galaxy'], ['space', 'Start one at the centre'],
      ['scroll', 'Zoom in and out'], ['pinch', 'Zoom in and out'], ['drag', 'Tilt the object'], ['- =', 'Zoom out and in'],
      ['L', 'Glide to the next stop'], ['O', 'Pick an object'], ['[ ]', 'Step through objects'], ['T', 'Change the turn speed'], ['I', 'Card, then article']],
  } });
  h.probe.bind(ui);
  const refresh = () => {
    const a = ui.action('object'); if (a) a.label = label();
    const t = ui.action('turn'); if (t) t.hidden = noTurn();
  };
  refresh();
  return { ui, refresh };
}
