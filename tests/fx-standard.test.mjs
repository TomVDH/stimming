// The shared-effects standard (docs/plans/fx-front.md), held by a test.
// OWED lists what does not meet it yet. An entry that is met fails too, so the list only shrinks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BENCH, FAMILIES } from '../shaderbench/cards.js';
import { DEV_ROWS } from '../shared/devrows.js';
import { neutralValues, sidesOf } from '../shaderbench/values.js';
import { SIGNALS } from '../shared/signals.js';
import { SKYWEATHER } from '../shared/system-skyweather.js';
import { SMOKEFIRE } from '../shared/system-smokefire.js';
import { PICTURE } from '../shared/system-picture.js';
import { WETPANE } from '../shared/system-wetpane.js';
import { SEASTATE } from '../shared/system-seastate.js';

const ROOT = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');
const AUDIT = JSON.parse(read('shaderbench/data.json')).files;
const cards = Object.entries(BENCH);

const OWED = {
  // The module exports no front (<NAME>_FX) yet.
  front: [],
  // Two cards show one effect; they merge.
  merge: [],
  // Module knobs written on the card, apart from the module's own rows.
  knobs: [],
  // No second side for Compare.
  compare: [],
  // The panel does not wear the shell's Dev sheet yet (Tom, 2026-12-19: "card per card as we continue").
  sheet: [],
  // No toy loads the module yet.
  // picture: no toy joins the Picture chain system yet (stimming-2vcd).
  // wetpane: no toy joins the Wet pane system yet (stimming-6i62).
  toys: ['bokeh', 'operator', 'picture', 'wetpane'],
  // A tip runs past 100 characters (docs/standards/shared-fx.md, Controls).
  tipLength: ['vehicles'],
  // A tip names a file or a function.
  tipCode: [],
  // A label holds its unit.
  labelUnit: ['vehicles'],
  // A module knob's unit stands on the card, so no Dev sheet shows it. It moves to the front (units).
  // Cloud light's lengths are in the toy's units; the card shows them in km.
  cardUnits: ['clouds'],
  // The Shared vehicles chat owns the vehicles front.
  role: ['vehicles'],
};
/** Fails on a card that breaks a rule, and on an exception that is no longer one. */
function holds(rule, broken) {
  const now = cards.filter(([id, c]) => broken(id, c)).map(([id]) => id), owed = OWED[rule];
  assert.deepEqual(now.filter(id => !owed.includes(id)), [], `${rule}: these cards break the standard`);
  assert.deepEqual(owed.filter(id => !now.includes(id)), [], `${rule}: these cards meet the standard; take them off the list`);
}

test('every card has a family, a scene and a module file', () => {
  const families = new Set(FAMILIES.map(f => f[0]));
  for (const [id, c] of cards) {
    assert.ok(families.has(c.family), `${id}: family ${c.family}`);
    assert.ok(c.scene && typeof c.scene === 'string', `${id}: scene`);
    assert.ok(existsSync(new URL(`shared/${c.file}`, ROOT)) || existsSync(new URL(`shared/${c.file.replace(/\.js$/, '.ts')}`, ROOT)), `${id}: shared/${c.file}`);
  }
});

test('a card holds known fields only, so no flag comes back', () => {
  const known = new Set(['name', 'file', 'also', 'family', 'fx', 'scene', 'load', 'loadFor', 'stage', 'fallback', 'fallbackName', 'key', 'needs', 'knobs', 'lab', 'dev', 'devKeys', 'wires', 'calls', 'callLabel', 'callTips', 'picks', 'presets', 'loads',
    'chips', 'edit', 'ownKeys', 'start', 'off', 'looks', 'run', 'autoplay', 'read', 'chain', 'postK', 'dragsKnobs', 'marks', 'names', 'units', 'fmt', 'sheet', 'nameTips', 'nameGroups', 'figs', 'pinned', 'modes', 'checks', 'hide', 'rehide', 'groups', 'groupTips', 'tips', 'share', 'gallery', 'model', 'more', 'tuning']);
  for (const [id, c] of cards) for (const k of Object.keys(c)) assert.ok(known.has(k), `${id}.${k} is not a card field`);
});

test('lab, off, dev and run point at things the card has', () => {
  for (const [id, c] of cards) {
    const keys = new Set([...c.knobs.map(k => k[0]), ...(c.picks ?? []).map(p => p.key), ...(c.calls ? ['call'] : [])]);
    for (const k of [...(c.lab ?? []), ...(c.devKeys ?? []), ...Object.keys(c.off === true ? {} : c.off ?? {})]) assert.ok(keys.has(k), `${id}: ${k} is no knob`);
    for (const m of [c.dev ?? []].flat()) assert.ok(DEV_ROWS[m], `${id}.dev: ${m} is no group of DEV_ROWS`);
    for (const r of c.run ?? []) assert.ok(['play', 'step', 'clear', 'gust', 'again', 'copy'].includes(r), `${id}.run: ${r}`);
  }
});

test('a card file exports make() and leaves its canvas to the frame', () => {
  for (const [id, c] of cards) {
    if (!c.load) continue;
    const files = [...String(c.load).matchAll(/import\('\.\/(\w+\.js)'\)/g)].map(m => m[1]);
    assert.ok(files.length, `${id}: load imports no file`);
    for (const file of files) {
      const code = read(`shaderbench/${file}`);
      // albedobench.js gives one { make } for each effect.
      assert.match(code, /export (async )?function make\(|\{ make: \(/, `${id}: shaderbench/${file} has no make()`);
      assert.doesNotMatch(code, /canvas\.style\.display/, `${id}: the frame shows and hides the canvas`);
    }
  }
});

test('a card with a stage of its own can fall back to its plain scene', () => {
  for (const [id, c] of cards) {
    if (!c.stage) continue;
    const start = { ...Object.fromEntries(c.knobs.map(k => [k[0], k[5]])), ...c.start };
    assert.equal(c.stage(start) || c.names.scene[start.scene], c.scene, `${id}: it opens on its named scene`);
    assert.ok(c.fallback && c.fallbackName, `${id}: fallback`);
    assert.equal(c.stage({ ...start, ...c.fallback }), '', `${id}: the fallback is a plain scene`);
    for (const k of Object.keys(c.fallback)) assert.ok(c.knobs.some(x => x[0] === k), `${id}.fallback: ${k} is no knob`);
  }
});

test('the page has no code for one card', () => {
  const page = read('shaderbench/index.html') + read('shaderbench/page.js');
  assert.doesNotMatch(page, /import\('\.\/\w+bench\.js'\)|from '\.\/(?!bench\.js)\w+bench\.js'/, 'a card loads through its data');
  for (const [id] of cards) assert.ok(!new RegExp(`benchId === '${id}'`).test(page), `page.js asks for ${id}`);
});

test('each effect has a front', () => holds('front', (_id, c) => !c.fx));

test('a front writes each default once, and a pair names two module files', () => {
  for (const [id, { fx, knobs, lab }] of cards) {
    if (!fx) continue;
    assert.deepEqual(fx.rows.map(r => r[0]).sort(), Object.keys(fx.defaults).sort(), `${id}: rows and defaults`);
    for (const r of fx.rows) assert.equal(r[5], fx.defaults[r[0]], `${id}.${r[0]}: the row's default`);
    for (const k of fx.rows) assert.ok(knobs.some(x => x[0] === k[0]) && !lab?.includes(k[0]), `${id}: ${k[0]} is no module knob on the card`);
    for (const f of Object.values(fx.backends ?? {})) assert.ok(existsSync(new URL(`shared/${f.replace(/\.js$/, '.ts')}`, ROOT)) || existsSync(new URL(`shared/${f}`, ROOT)), `${id}: shared/${f}`);
  }
});

test('each effect has one card', () => holds('merge', (id, c) =>
  cards.some(([o, x]) => o !== id && (x.file === c.file || [x.dev ?? []].flat().some(m => [c.dev ?? []].flat().includes(m))))));

const ROWS = new Set(Object.values(DEV_ROWS).flatMap(m => m.rows.map(r => JSON.stringify(r.slice(0, 6)))));
test('a card takes its module knobs from the module', () => holds('knobs', (_id, c) => { const own = new Set(c.fx?.rows.map(r => JSON.stringify(r.slice(0, 6)))); return c.knobs.some(k => !ROWS.has(JSON.stringify(k.slice(0, 6))) && !own.has(JSON.stringify(k.slice(0, 6))) && !c.lab?.includes(k[0])); }));

test('each card wears the Dev sheet', () => holds('sheet', (_id, c) => !c.sheet));

// Tom, 2026-12-19: "allow all settings groups to be reset to a neutral default here -- this is a new standard going forward".
test('each group of a Dev-style card resets to neutral', () => {
  for (const [id, c] of cards) {
    if (!c.sheet || !c.fx) continue;
    for (const [k, x] of Object.entries(c.fx.neutral ?? {})) {
      const row = c.fx.rows.find(r => r[0] === k);
      assert.ok(row, `${id}.neutral: ${k} is no knob`);
      assert.ok(x >= row[2] && x <= row[3] && x !== row[5], `${id}.neutral: ${k} is out of range, or is the default`);
    }
    const all = neutralValues(c, c.fx.sections.flatMap(s => s[1]));
    assert.deepEqual(Object.keys(all).sort(), Object.keys(c.fx.defaults).sort(), `${id}: a knob stands in no group`);
  }
});

test('a card keeps the choice names it writes', () => {
  // fromFront() writes names, so a card's own names stand after it.
  for (const block of read('shaderbench/cards.js').split(/^  (?=\w+: )/m)) {
    const own = block.search(/^    names: /m), front = block.search(/\.\.\.fromFront\(/);
    if (own >= 0 && front >= 0) assert.ok(own > front, `${block.slice(0, block.indexOf(':'))}: names stand before fromFront()`);
  }
  for (const [id, c] of cards) if (c.pinned) assert.ok(c.names?.[c.pinned.k]?.length, `${id}: the pinned pick ${c.pinned.k} has no names`);
});

test('figures, modes and named knobs point at the card\u2019s own knobs, and every figure draws', () => {
  for (const [id, c] of cards) {
    const keys = new Set(c.knobs.map(k => k[0]));
    for (const m of c.modes ?? []) assert.ok(keys.has(m.by), `${id}: mode ${m.by}`);
    for (const k of Object.keys(c.names ?? {})) assert.ok(keys.has(k) || c.picks?.some(p => p.key === k), `${id}.names: ${k}`);
    for (const [part, list] of Object.entries(c.figs ?? {})) {
      assert.ok(c.fx.sections.some(([n]) => n === part), `${id}: no section ${part}`);
      const base = Object.fromEntries(c.knobs.map(k => [k[0], k[5]]));
      // The low end, the default and the high end of every knob that the figures may read.
      const sets = [base, ...c.knobs.flatMap(([k, , lo, hi]) => [{ ...base, body: 1, lens: 1, [k]: lo }, { ...base, body: 2, lens: 4, [k]: hi }])];
      for (const f of list) for (const v of sets) {
        if (f.hide?.(v)) continue;
        const [svg, reading] = f.draw(v);
        assert.doesNotMatch(svg + reading, /NaN|undefined|Infinity/, `${id}: ${f.name}`);
      }
    }
  }
});

test('each card has two sides to compare', () => holds('compare', (_id, c) => {
  const s = sidesOf(c, AUDIT[c.file]);
  return !c.off && !c.looks && !s.toys.length;
}));

test('each card\'s file is in the toy audit', () => {
  for (const [id, c] of cards) assert.ok(AUDIT[c.file], `${id}: add ${c.file} to FX in tools/stackaudit.mjs, then run it with --write`);
});

test('each card\'s Toys tab has a toy', () => holds('toys', (_id, c) => !AUDIT[c.file]?.users.length));

// Tom, 2026-12-24: "how do they click together? What is their interoperability? How to keep things optional".
const tipsOf = c => Object.values(c.tips ?? {}).filter(t => typeof t === 'string');
test('a tip is 100 characters or fewer', () => holds('tipLength', (_id, c) => tipsOf(c).some(t => t.length > 100)));
test('a tip names no file and no function', () => holds('tipCode', (_id, c) => tipsOf(c).some(t => /shared\/|\.(ts|js)\b|\(\)/.test(t))));
test('a label holds no unit', () => holds('labelUnit', (_id, c) => c.knobs.some(k => /\((m|m\/s|s|km)\)|, (s|x|1\/m)$/.test(k[1]))));

test('a module knob\'s unit stands in the front', () => holds('cardUnits', (_id, c) => { const rows = new Set(c.fx?.rows.map(r => r[0])); return Object.keys(c.units ?? {}).some(k => rows.has(k) && !c.lab?.includes(k)); }));

test('each front says its role', () => holds('role', (_id, c) => !c.fx?.role));

test('a front\'s wiring names signals and fronts that exist', () => {
  const fronts = new Set([...cards.map(([, c]) => c.fx?.id), ...Object.keys(DEV_ROWS), ...SYSTEMS.flatMap(x => x.modules)]);
  for (const [id, { fx }] of cards) {
    if (!fx) continue;
    if (fx.role) assert.ok(['part', 'effect', 'bundle', 'driver', 'pass', 'runner'].includes(fx.role), `${id}.role: ${fx.role}`);
    for (const k of [...Object.keys(fx.takes ?? {}), ...(fx.gives ?? [])]) assert.ok(SIGNALS[k], `${id}: ${k} is no signal of shared/signals.ts`);
    for (const m of [...(fx.partners ?? []), ...(fx.needs ?? [])]) assert.ok(fronts.has(m), `${id}: ${m} is no front`);
    assert.ok(!fx.gives || fx.role === 'driver', `${id}: only a driver gives signals`);
  }
});

// A system that imports an effect would load it in every toy: the modules stay optional.
const SYSTEMS = [SKYWEATHER, SMOKEFIRE, PICTURE, WETPANE, SEASTATE];
test('a system file imports no effect', () => {
  for (const sys of SYSTEMS) {
    const code = read(`shared/system-${sys.id}.ts`);
    const from = [...code.matchAll(/^import (type )?.*from '\.\/([\w-]+)\.js';$/gm)];
    assert.ok(from.length, `${sys.id}: imports`);
    for (const [, type, file] of from) assert.ok(type || ['fxrows', 'system'].includes(file), `system-${sys.id}.ts imports ${file}.js; only types, system.js and fxrows.js may load`);
    for (const id of sys.drivers) assert.ok(sys.modules.includes(id), `${sys.id}: the driver ${id} stands in modules`);
    for (const s of sys.gives ?? []) assert.ok(SIGNALS[s], `${sys.id}: ${s} is no signal of shared/signals.ts`);
    // post3 has no card: Tom retired it, 2026-12-26 (stimming-ncdu). Its front stays.
    const known = new Set([...cards.map(([, c]) => c.fx?.id), 'post3']);
    for (const id of sys.order ?? []) assert.ok(known.has(id), `${sys.id}: ${id} in order is no front of a card`);
  }
  // The core that every system loads.
  for (const [, type, file] of read('shared/system.ts').matchAll(/^import (type )?.*from '\.\/([\w-]+)\.js';$/gm)) assert.ok(type || file === 'fxrows', `system.ts imports ${file}.js`);
});

// A toy's Dev sheet loads devrows.js. It must bring fronts, and no shader.
const ROWS_MAY = ['fxrows.js', 'fx-presets.js', 'fx-spec.js', 'signals.js', 'film.js', 'operatorcam.js', 'weather.js', 'vehicles/springs.js'];
test('the Dev rows file reaches fronts and small maths only', () => {
  const seen = new Map();
  const source = f => (existsSync(new URL(`shared/${f.replace(/\.js$/, '.ts')}`, ROOT)) ? f.replace(/\.js$/, '.ts') : f);
  const walk = (f, via) => {
    if (seen.has(f)) return;
    seen.set(f, via);
    const text = readFileSync(new URL(`shared/${source(f)}`, ROOT), 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\s+(type\s+)?[^'"]*?from\s+['"](\.{1,2}\/[^'"]+)['"]/gm)) {
      if (!m[1]) walk(new URL(m[2], `file:///${f}`).pathname.slice(1), f);
    }
  };
  walk('devrows.js', '');
  const wrong = [...seen].filter(([f]) => f !== 'devrows.js' && !/-fx\.js$/.test(f) && !ROWS_MAY.includes(f)).map(([f, via]) => `${f} (from ${via})`);
  assert.deepEqual(wrong, []);
});
