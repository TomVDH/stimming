// @ts-check
// The Wiring tab: what a card's module takes, what it gives and what it works with.
// Every fact comes from the module's front and its systems (docs/standards/shared-fx.md, How modules connect).
// Pure data and markup text: the page and the tests read it.
import { SIGNALS } from '../shared/signals.js';
import { SKYWEATHER } from '../shared/system-skyweather.js';
import { DAYTIME_FX } from '../shared/daytime-fx.js';
import { WEATHER_FX } from '../shared/weather-fx.js';
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { STORMBASE_FX } from '../shared/clouds-fx.js';
import { SEA_FX, WATER_FX } from '../shared/water-fx.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { GLASS_FX, WETGLASS_FX } from '../shared/glass-fx.js';
import { SMOKEFIRE } from '../shared/system-smokefire.js';
import { PICTURE } from '../shared/system-picture.js';
import { WETPANE } from '../shared/system-wetpane.js';
import { SEASTATE } from '../shared/system-seastate.js';
import { FILM_FX } from '../shared/film.js';
import { LENS_FX } from '../shared/lens-fx.js';
import { GRADE_FX } from '../shared/grade-fx.js';
import { GLOW_FX } from '../shared/glow-fx.js';
import { BOKEH_FX } from '../shared/bokeh-fx.js';
import { THREEPOST_FX } from '../shared/threepost-fx.js';
import { FIRE_FX } from '../shared/fire-fx.js';
import { JET_FX } from '../shared/jet-fx.js';
import { BILLOWS_FX } from '../shared/billows-fx.js';
import { EXPLOSION_FX } from '../shared/explosion-fx.js';
import { SURFACES_FX } from '../shared/surfaces-fx.js';
import { SURGE_FX } from '../shared/surge-fx.js';
import { WETGROUND_FX } from '../shared/wetground-fx.js';
import { FOG_FX } from '../shared/fog-fx.js';
import { CUTAWAY_FX } from '../shared/diorama/cut-fx.js';
import { SKIN_FX } from '../shared/diorama/skin-fx.js';
import { BLOCKLIGHT_FX } from '../shared/diorama/light-fx.js';
import { BLOCKSHADE_FX } from '../shared/diorama/shade-fx.js';
import { PUDDLEMIRROR_FX } from '../shared/diorama/puddle-fx.js';
import { BLOCKRAIN_FX } from '../shared/diorama/rain-fx.js';
import { FOUNTAIN_FX } from '../shared/diorama/fountain-fx.js';
import { BLOCKWATER_FX } from '../shared/diorama/water-fx.js';
import { FARRIDGE_FX } from '../shared/diorama/ridge-fx.js';
import { LAMPSHADE_FX } from '../shared/diorama/lampshade-fx.js';
import { BLOCKSCREEN_FX } from '../shared/diorama/screen-fx.js';
import { FOLK_FX } from '../shared/diorama/folk-fx.js';

/** Every system, in the order the bench lists them. */
export const SYSTEMS = [SKYWEATHER, SMOKEFIRE, PICTURE, WETPANE, SEASTATE];
// The diorama kit's fronts.
const BLOCK = [CUTAWAY_FX, SKIN_FX, BLOCKLIGHT_FX, BLOCKSHADE_FX, BLOCKSCREEN_FX, LAMPSHADE_FX, PUDDLEMIRROR_FX, BLOCKRAIN_FX, FOUNTAIN_FX, BLOCKWATER_FX, FARRIDGE_FX, FOLK_FX];
/** The fronts that say how they connect, by id. */
const FRONTS = /** @type {Record<string, any>} */ (Object.fromEntries([DAYTIME_FX, WEATHER_FX, CLOUDDECK_FX, STORMBASE_FX, SEA_FX, WATER_FX, PRECIP_FX, GLASS_FX, WETGLASS_FX, FIRE_FX, JET_FX, BILLOWS_FX, EXPLOSION_FX, SURFACES_FX, SURGE_FX, WETGROUND_FX, FOG_FX, FILM_FX, LENS_FX, GRADE_FX, GLOW_FX, BOKEH_FX, THREEPOST_FX, ...BLOCK].map(f => [f.id, f])));
const SIG = /** @type {Record<string, readonly [string, string]>} */ (SIGNALS);
const ROLES = { part: 'Part', effect: 'Effect', bundle: 'Bundle', driver: 'Driver', pass: 'Pass', runner: 'Runner' };
// What the diagram says of a module that takes no signal.
const READ = 'read by the system';
// The system gives the frame step itself.
const CLOCK = 'system';

/** The fronts a card shows, of those that say their wiring. @param {any} card */
// A front outside a system is the card's own.
const frontsOf = card => (card?.fx ? (card.fx.of ?? [card.fx.id]).map((/** @type {string} */ id) => FRONTS[id] ?? (card.fx.id === id && card.fx.role ? card.fx : null)).filter(Boolean) : []);
/** The card that shows a front. @param {Record<string, any>} bench @param {string} id */
const cardOf = (bench, id) => Object.keys(bench).find(c => bench[c].fx && (bench[c].fx.id === id || bench[c].fx.of?.includes(id))) ?? null;

/**
 * Every system for the home: its card, its drivers, its modules and the signals it adds.
 * @param {Record<string, any>} bench
 */
export function systemsMap(bench) {
  const ref = (/** @type {string} */ id) => ({ id, name: FRONTS[id]?.group ?? id, card: cardOf(bench, id) });
  return SYSTEMS.map(s => {
    const drivers = /** @type {string[]} */ ([...s.drivers]);
    return {
      id: s.id, name: s.name, card: Object.keys(bench).find(c => bench[c].file === `system-${s.id}.js`) ?? null,
      drivers: drivers.map(ref), modules: /** @type {string[]} */ ([...s.modules]).filter(m => !drivers.includes(m)).map(ref),
      gives: /** @type {string[]} */ ([.../** @type {any} */ (s).gives ?? []]),
    };
  });
}

/**
 * A card's wiring, or null when its front does not say it yet.
 * @param {string} cardId @param {Record<string, any>} bench
 */
export function wiringOf(cardId, bench) {
  const card = bench[cardId], fronts = frontsOf(card);
  const whole = SYSTEMS.find(s => card?.file === `system-${s.id}.js`);
  if (whole) return systemWiring(whole, card, bench);
  if (!fronts.length) return null;
  const ids = fronts.map((/** @type {any} */ f) => f.id), systems = SYSTEMS.filter(s => ids.some((/** @type {string} */ id) => /** @type {readonly string[]} */ (s.modules).includes(id)));
  // A system adds some signals itself.
  const own = (/** @type {string} */ signal) => systems.filter(s => /** @type {any} */ (s).gives?.includes(signal)).map(s => ({ id: s.id, name: s.name, card: null }));
  // Outside a system, the toy hands a signal on from any driver that gives it.
  const mates = (systems.length ? [...new Set(systems.flatMap(s => s.modules))] : Object.keys(FRONTS)).map(id => FRONTS[id]).filter(Boolean);
  // A signal that no system gives comes from any driver that gives it.
  const givers = (/** @type {string} */ signal) => { const near = mates.filter(m => m.gives?.includes(signal)); return near.length || own(signal).length ? near : Object.values(FRONTS).filter(m => m.role === 'driver' && m.gives?.includes(signal)); };
  /** @param {string} id */
  const ref = id => ({ id, name: id === CLOCK ? 'System clock' : FRONTS[id]?.group ?? bench[cardOf(bench, id) ?? '']?.name ?? id, card: id === CLOCK ? null : cardOf(bench, id) });
  const takes = fronts.flatMap((/** @type {any} */ f) => Object.entries(f.takes ?? {}).map(([signal, call]) => ({
    signal, call: String(call), meaning: SIG[signal][1], unit: SIG[signal][0],
    from: signal === 'dt' ? (systems.length ? [ref(CLOCK)] : []) : [...own(signal), ...givers(signal).map(m => ref(m.id))],
  })));
  const gives = fronts.flatMap((/** @type {any} */ f) => (f.gives ?? []).map((/** @type {string} */ signal) => ({
    signal, meaning: SIG[signal][1], unit: SIG[signal][0],
    to: mates.filter(m => m.takes?.[signal] !== undefined).map(m => ref(m.id)),
  })));
  const partners = [...new Set(fronts.flatMap((/** @type {any} */ f) => [...(f.partners ?? []), ...(f.needs ?? [])]))].filter(id => !ids.includes(id)).map(ref);
  const b = card.fx.backends, files = [...new Set([...(b ? [b.webgpu, b.webgl2] : []), card.file, ...(card.also ?? [])])];
  return {
    name: card.name, roles: [...new Set(fronts.map((/** @type {any} */ f) => ROLES[/** @type {keyof typeof ROLES} */ (f.role)]))], takes, gives, partners,
    examples: fronts.flatMap((/** @type {any} */ f) => f.example ? [f.example] : []),
    systems: systems.map(s => ({ id: s.id, name: s.name, file: `shared/system-${s.id}.ts`, code: codeFor(s, fronts.filter((/** @type {any} */ f) => /** @type {readonly string[]} */ (s.modules).includes(f.id))) })),
    files: files.map(f => ({ file: `shared/${f}`, backend: b ? (f === b.webgpu ? 'WebGPU' : f === b.webgl2 ? 'WebGL2' : '') : '' })),
  };
}

/**
 * A system card's wiring: its drivers give, the system hands on, its modules take.
 * @param {any} sys @param {any} card @param {Record<string, any>} bench
 */
function systemWiring(sys, card, bench) {
  /** @param {string} id */
  const ref = id => ({ id, name: id === CLOCK ? 'System clock' : FRONTS[id]?.group ?? id, card: id === CLOCK ? null : cardOf(bench, id) });
  const drivers = /** @type {string[]} */ (sys.drivers), fronts = /** @type {string[]} */ (sys.modules).map(id => FRONTS[id]).filter(Boolean);
  const takers = fronts.filter(f => !drivers.includes(f.id));
  // Only the signals that a module takes in this system. A module may take others in another one.
  const given = new Set(['dt', ...(sys.gives ?? []), ...drivers.flatMap(d => FRONTS[d].gives)]);
  const signals = [...new Set(takers.flatMap(f => Object.keys(f.takes ?? {})))].filter(s => given.has(s));
  const row = (/** @type {string} */ signal) => ({ signal, call: '', meaning: SIG[signal][1], unit: SIG[signal][0] });
  return {
    name: sys.name, roles: ['System'],
    takes: signals.map(s => ({ ...row(s), from: s === 'dt' ? [ref(CLOCK)] : sys.gives?.includes(s) ? [{ id: sys.id, name: sys.name, card: null }] : drivers.filter(d => FRONTS[d].gives.includes(s)).map(ref) })),
    gives: signals.map(s => ({ ...row(s), to: takers.filter(f => f.takes?.[s] !== undefined).map(f => ref(f.id)) })),
    partners: [], examples: card.fx?.example ? [card.fx.example] : [],
    // A module that takes no signal: the system reads its state.
    reads: takers.filter(f => !Object.keys(f.takes ?? {}).length).map(f => ref(f.id)),
    systems: [{ id: sys.id, name: sys.name, file: `shared/system-${sys.id}.ts`, code: codeFor(sys, fronts) }],
    files: [{ file: `shared/${card.file.replace(/\.js$/, '.ts')}`, backend: '' }],
  };
}

/**
 * The lines a toy writes to use these fronts in a system.
 * @param {any} sys @param {any[]} fronts
 */
function codeFor(sys, fronts) {
  const drivers = /** @type {string[]} */ (sys.drivers), mine = fronts.map(f => f.id);
  // A module needs the drivers that give its signals. A driver needs itself.
  const need = drivers.filter(d => mine.includes(d) || fronts.some(f => Object.keys(f.takes ?? {}).some(s => FRONTS[d].gives.includes(s))));
  const joins = fronts.filter(f => !drivers.includes(f.id)).flatMap(f => sys.use[f.id] ?? []);
  const read = fronts.filter(f => drivers.includes(f.id)).flatMap(f => f.gives.slice(0, 3));
  return [
    `import { ${MAKERS[sys.id]} } from '../shared/system-${sys.id}.js';`,
    ...need.map(d => sys.use[d][0]),
    '',
    `const env = ${MAKERS[sys.id]}(${need.length ? `{ ${need.map(d => sys.use[d][1]).join(', ')} }` : ''});`,
    ...joins,
    '// Each frame, before anything draws:',
    'env.to(seconds);',
    ...(read.length ? [`const { ${read.join(', ')} } = env.now;`] : []),
  ].join('\n');
}
/** Each system's maker, by id. */
const MAKERS = /** @type {Record<string, string>} */ ({ skyweather: 'makeSkyWeather', smokefire: 'makeSmokeFire', picture: 'makePicture', wetpane: 'makeWetPane', seastate: 'makeSea' });

const esc = (/** @type {unknown} */ t) => String(t).replace(/[&<>"]/g, c => (/** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }))[c]);

/**
 * The diagram: who gives, the module, who takes. Signals stand beside each line.
 * @param {NonNullable<ReturnType<typeof wiringOf>>} w
 */
export function wiringSvg(w) {
  /** @param {{ signal: string }[]} rows @param {(r: any) => { id: string, name: string }[]} ends */
  const group = (rows, ends) => {
    /** @type {Map<string, { name: string, signals: string[] }>} */
    const by = new Map();
    // A card with two fronts names a signal once.
    for (const r of rows) for (const e of ends(r)) by.set(e.id, { name: e.name, signals: [...new Set([...(by.get(e.id)?.signals ?? []), r.signal])] });
    return [...by.values()];
  };
  const above = group(w.takes, r => r.from), below = [...group(w.gives, r => r.to), ...(w.reads ?? []).map((/** @type {any} */ r) => ({ name: r.name, signals: [READ] }))];
  // One row per end: a trunk on the left, the box, then its signals.
  const W = 340, BOX = 28, LINE = 11, GAP = 8, TRUNK = 10, X = 26, BW = 172, WRAP = 22;
  // The letters of a name that fit in a box.
  const FIT = 20;
  /** @param {string[]} signals */
  const wrap = signals => signals.reduce((/** @type {string[]} */ lines, sg, k) => {
    const word = sg + (k < signals.length - 1 ? ',' : ''), last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + word).length <= WRAP) lines[lines.length - 1] = last + ' ' + word; else lines.push(word);
    return lines;
  }, []);
  let y = 0, out = '';
  /** @param {{ name: string, signals: string[] }[]} g @param {boolean} down */
  const rows = (g, down) => g.map(x => {
    const lines = wrap(x.signals), h = Math.max(BOX, lines.length * LINE + 6), mid = y + BOX / 2;
    const row = `<rect class="b" x="${X + 0.5}" y="${y + 0.5}" width="${BW - 1}" height="${BOX - 1}"/><text class="n" x="${X + 10}" y="${y + 18}">${x.name.length > FIT ? `<title>${esc(x.name)}</title>${esc(x.name.slice(0, FIT - 1))}\u2026` : esc(x.name)}</text>`
      + `<path class="l" d="M${TRUNK} ${mid}H${X - (down ? 6 : 0)}"/>${down ? `<path class="a" d="M${X - 7} ${mid - 4}v8l6 -4z"/>` : ''}`
      + lines.map((t, k) => `<text class="s" x="${X + BW + 10}" y="${y + 12 + k * LINE + (lines.length === 1 ? 6 : 0)}">${esc(t)}</text>`).join('');
    const at = { mid, row };
    y += h + GAP;
    return at;
  });
  const up = rows(above, false);
  const yM = y;
  y += BOX + GAP;
  const dn = rows(below, true);
  const H = y - GAP;
  out += up.map(r => r.row).join('');
  if (up.length) out += `<path class="l" d="M${TRUNK} ${up[0].mid}V${yM - 6}"/><path class="a" d="M${TRUNK - 4} ${yM - 7}h8l-4 6z"/>`;
  out += `<rect class="b m" x="0.5" y="${yM + 0.5}" width="${W - 1}" height="${BOX - 1}"/><text class="n m" x="10" y="${yM + 18}">${esc(w.name)}</text><text class="r" x="${W - 10}" y="${yM + 18}" text-anchor="end">${esc(w.roles.join(', '))}</text>`;
  if (dn.length) out += `<path class="l" d="M${TRUNK} ${yM + BOX}V${dn[dn.length - 1].mid}"/>`;
  out += dn.map(r => r.row).join('');
  const said = [above.length ? `takes signals from ${above.map(x => x.name).join(' and ')}` : '', below.length ? `gives signals to ${below.map(x => x.name).join(', ')}` : ''].filter(Boolean).join('; ');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${w.name}: ${said}`)}">${out}</svg>`;
}

/**
 * The tab's markup. A link opens another card: the page handles data-card.
 * @param {NonNullable<ReturnType<typeof wiringOf>>} w
 */
export function wiringHtml(w) {
  /** @param {{ name: string, card: string | null }} r */
  const link = r => (r.card ? `<a href="?m=${r.card}" data-card="${r.card}">${esc(r.name)}</a>` : esc(r.name));
  /** @param {{ name: string, card: string | null }[]} list */
  const links = list => list.map(link).join(', ');
  const sig = (/** @type {any} */ r, /** @type {string} */ tail) => `<div class="s"><code>${esc(r.signal)}</code><span>${esc(r.meaning)}</span><small>${esc(r.unit)}</small><div class="v">${tail}</div></div>`;
  return `<div class="wd">${wiringSvg(w)}</div>`
    + (w.takes.length ? `<h3>Takes</h3>${w.takes.map(r => sig(r, `From ${links(r.from) || 'the toy'}${r.call ? ` · <code>${esc(r.call)}</code>` : ''}`)).join('')}` : '')
    + (w.gives.length ? `<h3>Gives</h3>${w.gives.map(r => sig(r, r.to.length ? `To ${links(r.to)}` : 'To the toy\u2019s own shaders')).join('')}` : '')
    + (w.partners.length ? `<h3>Works with</h3><div class="s"><div class="v p">${links(w.partners)}</div></div>` : '')
    + `<h3>Files</h3>${w.files.map(f => `<div class="s"><code>${esc(f.file)}</code><span></span><small>${esc(f.backend)}</small></div>`).join('')}`
    + w.examples.map((/** @type {{ name:string, code:string }} */ e) => `<h3>${esc(e.name)}</h3><div class="cp"><pre>${esc(e.code)}</pre><button class="w" type="button" data-copy="example">Copy</button></div>`).join('')
    + w.systems.map(s => `<h3>System: ${esc(s.name)}</h3><div class="s"><code>${esc(s.file)}</code><span></span><small></small></div><div class="cp"><pre>${esc(s.code)}</pre><button class="w" type="button" data-copy="${esc(s.id)}">Copy</button></div>`).join('');
}
