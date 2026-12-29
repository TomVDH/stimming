// The bench's home (shaderbench/home.js): the systems first, then a tile for each card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homeHtml, tileFacts, pickerGroups, pickerHtml, pickerMarks, pickerMatch, pickerStep, cardFacts, factsHtml, flagsAfter } from '../shaderbench/home.js';
import { SYSTEMS, systemsMap } from '../shaderbench/wiring.js';
import { BENCH, FAMILIES } from '../shaderbench/cards.js';

const TOYS = JSON.parse(readFileSync(new URL('../shaderbench/data.json', import.meta.url), 'utf8')).files;
const html = homeHtml(BENCH, FAMILIES, TOYS);
const ids = [...html.matchAll(/data-id="([\w-]+)"/g)].map(m => m[1]);

test('every button of the home opens a card that exists', () => {
  assert.ok(ids.length > 40);
  for (const id of ids) assert.ok(BENCH[id], `${id} is no card`);
});

test('every card has one tile, but a system card stands with its system', () => {
  const tiles = [...html.matchAll(/<button type="button" data-id="([\w-]+)"><b>/g)].map(m => m[1]);
  assert.deepEqual([...tiles].sort(), Object.keys(BENCH).filter(id => BENCH[id].family !== 'system').sort());
  for (const id of Object.keys(BENCH).filter(k => BENCH[k].family === 'system')) assert.ok(html.includes(`<h2><button type="button" data-id="${id}">`), `${id} heads no system`);
});

test('a system shows its own card\'s picture, or else its first module\'s picture', () => {
  const tiles = Object.keys(BENCH), page = homeHtml(BENCH, FAMILIES, {}, tiles);
  for (const s of systemsMap(BENCH)) {
    const want = s.card ?? s.modules.map(m => m.card).find(Boolean);
    const pic = page.split(`id="home-system-${s.id}"`)[1].split('</section>')[0].match(/class="pic" data-id="([\w-]+)"/)?.[1];
    assert.equal(pic, want ?? undefined, s.id);
  }
  // With no pictures at all, no system shows one.
  assert.equal(homeHtml(BENCH, FAMILIES, {}, []).includes('class="pic"'), false);
});

test('every system shows its drivers, its modules and the signals it adds', () => {
  const map = systemsMap(BENCH);
  assert.deepEqual(map.map(s => s.id), SYSTEMS.map(s => s.id));
  for (const [i, s] of SYSTEMS.entries()) {
    const m = map[i];
    assert.deepEqual(m.drivers.map(d => d.id), [...s.drivers]);
    assert.deepEqual(m.modules.map(d => d.id), s.modules.filter(x => !s.drivers.includes(x)));
    assert.deepEqual(m.gives, [...s.gives ?? []]);
    assert.ok(html.includes(`>${s.name}<`), s.name);
    for (const g of m.gives) assert.ok(html.includes(`<span>${g}</span>`), g);
    // A module with a card is a button; one with none is plain text.
    for (const p of [...m.drivers, ...m.modules]) assert.ok(p.card ? BENCH[p.card] : html.includes(`<span>${p.name}</span>`), `${s.id}: ${p.id}`);
  }
});

test('a tile says the role, the backends and the toys, and leaves out what it does not know', () => {
  assert.deepEqual(tileFacts('weather', BENCH, { 'weather.js': { users: [{}, {}] } }).slice(0, 2), ['Driver', 'WebGPU, WebGL2']);
  assert.equal(tileFacts('weather', BENCH, {}).some(f => /toy/.test(f)), false);
  assert.equal(tileFacts('weather', BENCH, { [BENCH.weather.file]: { users: [{}] } }).at(-1), '1 toy');
});

test('the picker has Systems first, every card once, and Plain last', () => {
  const groups = pickerGroups(BENCH, FAMILIES);
  assert.equal(groups[0][0], 'Systems');
  assert.deepEqual(groups.at(-1), ['Plain', ['plain']]);
  assert.deepEqual(groups.slice(0, -1).flatMap(g => g[1]).sort(), Object.keys(BENCH).sort());
});

test('a picker button shows the role and backends, and marks the open card', () => {
  const list = pickerHtml(pickerGroups(BENCH, FAMILIES), BENCH, 'weather');
  assert.ok(list.includes('data-id="weather" data-family="Sky and weather" aria-current="true"><span><b>Weather</b><small>Driver · WebGPU, WebGL2</small></span>'));
  assert.equal((list.match(/aria-current="true"/g) ?? []).length, 1);
  assert.ok(list.includes('<b>Plain</b></span></button>'));
  assert.deepEqual(pickerMarks('plain', BENCH), []);
});

test('the search matches a name, a family, a role or a backend, every word', () => {
  assert.ok(pickerMatch('', 'weather', 'Sky and weather', BENCH));
  assert.ok(pickerMatch('WEATH', 'weather', 'Sky and weather', BENCH));
  assert.ok(pickerMatch('driver webgpu', 'weather', 'Sky and weather', BENCH));
  assert.ok(pickerMatch('sky', 'daytime', 'Sky and weather', BENCH));
  assert.equal(pickerMatch('driver glass', 'weather', 'Sky and weather', BENCH), false);
  assert.ok(pickerMatch('pla', 'plain', 'Plain', BENCH));
});

test('arrow keys walk a grid of cards by their boxes', () => {
  // Three columns; the second row has two cards, the third has one.
  const b = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 3]].map(([x, y]) => ({ left: x * 200, top: y * 50 }));
  assert.equal(pickerStep(b, 0, 'ArrowRight'), 1);
  assert.equal(pickerStep(b, 5, 'ArrowRight'), 5);
  assert.equal(pickerStep(b, 0, 'ArrowLeft'), 0);
  assert.equal(pickerStep(b, 1, 'ArrowDown'), 4);
  assert.equal(pickerStep(b, 2, 'ArrowDown'), 4);
  assert.equal(pickerStep(b, 4, 'ArrowDown'), 5);
  assert.equal(pickerStep(b, 5, 'ArrowDown'), 5);
  assert.equal(pickerStep(b, 5, 'ArrowUp'), 3);
  assert.equal(pickerStep(b, 1, 'ArrowUp'), -1);
});

test('a card\'s facts: role, family, systems, backends, toys; the links name a place that the home has', () => {
  const fog = cardFacts('fog', BENCH, FAMILIES, TOYS);
  assert.deepEqual(fog.slice(0, 4), [{ text: '', strong: 'Effect' }, { text: 'Sky and weather', to: 'family:sky' }, { text: 'Sky and weather system', to: 'system:skyweather' }, { text: 'WebGPU, WebGL2' }]);
  assert.deepEqual(fog.slice(4).map(f => [f.text, f.to]), [['toys', 'tab:toys'], ['main shelf', 'tab:toys']]);
  // A module in many systems shows their count.
  assert.ok(cardFacts('weather', BENCH, FAMILIES, TOYS).some(f => f.text === 'systems' && f.strong === String(SYSTEMS.length) && f.to === 'family:system'));
  // A system card does not name itself as its system.
  assert.equal(cardFacts('wetpane', BENCH, FAMILIES, TOYS).some(f => f.to?.startsWith('system:')), false);
  for (const id of Object.keys(BENCH)) for (const f of cardFacts(id, BENCH, FAMILIES, TOYS)) {
    const [kind, to] = (f.to ?? '').split(':');
    if (kind === 'family' || kind === 'system') assert.ok(html.includes(`id="home-${kind}-${to}"`), `${id}: ${f.to}`);
  }
});

test('a fact with a link is a button; text is escaped', () => {
  assert.equal(factsHtml([{ text: 'a<b', strong: '2', to: 'tab:toys' }, { text: 'x' }]), '<button type="button" data-to="tab:toys"><b>2</b> a&lt;b</button><span>x</span>');
});

test('the switches change only their own flag', () => {
  assert.deepEqual(flagsAfter([], { backend: 'webgl2' }), ['gl']);
  assert.deepEqual(flagsAfter(['dev', 'gl'], { backend: 'webgpu' }), ['dev']);
  assert.deepEqual(flagsAfter(['gpu', 'dev'], { backend: 'webgl2' }), ['dev', 'gl']);
  assert.deepEqual(flagsAfter(['gpu'], { backend: 'webgpu' }), ['gpu']);
  assert.deepEqual(flagsAfter(['gl'], { dev: true }), ['gl', 'dev']);
  // A browser that takes WebGL2 by itself needs the flag to leave it.
  assert.deepEqual(flagsAfter(['dev'], { backend: 'webgpu' }, true), ['dev', 'gpu']);
  assert.deepEqual(flagsAfter(['gpu'], { backend: 'webgpu' }, true), ['gpu']);
  assert.deepEqual(flagsAfter(['dev', 'gl', 'junk'], { dev: false }), ['gl']);
});

test('a frame asked for before the home opens draws nothing', () => {
  const page = readFileSync(new URL('../shaderbench/page.js', import.meta.url), 'utf8');
  assert.match(page, /requestAnimationFrame\(\(\) => \{\s+if \(mode === 'home'\) dirty = false;/);
});

test('More links to docs and benches that exist', () => {
  const page = readFileSync(new URL('../shaderbench/index.html', import.meta.url), 'utf8');
  const more = page.slice(page.indexOf('id="more"'), page.indexOf('id="home"'));
  const links = [...more.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  const docs = links.filter(h => h.startsWith('https://github.com/TomVDH/stimming/blob/main/')).map(h => h.split('/blob/main/')[1]);
  assert.ok(docs.includes('docs/reference/shader-bench.md') && docs.includes('docs/reference/modules.md') && docs.includes('docs/standards/shared-fx.md'));
  for (const f of docs) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  const benches = links.filter(h => h.startsWith('../'));
  assert.ok(benches.length >= 2);
  for (const b of benches) assert.ok(existsSync(new URL(`../shaderbench/${b}index.html`, import.meta.url)), b);
  assert.equal(docs.length + benches.length, links.length);
});

test('a card with a tile shows its picture on the home and in the picker; a card with none shows none', () => {
  const home = homeHtml(BENCH, FAMILIES, TOYS, ['fog', 'skyweather']);
  assert.ok(home.includes('data-id="fog"><img src="tiles/fog.webp" width="448" height="252" alt="" loading="lazy" decoding="async"><b>Fog</b>'));
  assert.ok(home.includes('class="pic" data-id="skyweather" tabindex="-1" aria-hidden="true"><img src="tiles/skyweather.webp"'));
  assert.equal((home.match(/<img /g) ?? []).length, 2);
  assert.equal(html.includes('<img'), false);
  const list = pickerHtml(pickerGroups(BENCH, FAMILIES), BENCH, null, ['fog']);
  assert.ok(list.includes('data-id="fog" data-family="Sky and weather" aria-current="false"><img src="tiles/fog.webp"'));
  // The other cards of that group keep an empty place; another group has none.
  assert.ok(list.includes('data-id="weather" data-family="Sky and weather" aria-current="false"><i class="nopic"></i>'));
  assert.ok(list.includes('data-id="fire" data-family="Fire and smoke" aria-current="false"><span>'));
});

test('the tile list names the pictures that exist, and each is a card', async () => {
  const { tileIds } = await import('../tools/benchtiles.mjs');
  const dir = new URL('../shaderbench/tiles/', import.meta.url), ids = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8'));
  assert.deepEqual(ids, tileIds(dir.pathname.replace(/%20/g, ' ')));
  for (const id of ids) assert.ok(BENCH[id], `${id} is no card`);
});

test('Operator camera shows its own knobs and links to the Lens and Film cards', async () => {
  const { LENS_FX } = await import('../shared/lens-fx.js'), { FILM_FX } = await import('../shared/film.js'), { OPERATOR_FX } = await import('../shared/operatorcam.js');
  const card = BENCH.operator, shown = card.knobs.map(k => k[0]).filter(k => !card.hide(k, {}));
  for (const k of [...Object.keys(LENS_FX.defaults), ...Object.keys(FILM_FX.defaults)]) assert.equal(shown.includes(k), false, k);
  for (const r of OPERATOR_FX.rows) assert.ok(shown.includes(r[0]), r[0]);
  const facts = cardFacts('operator', BENCH, FAMILIES, TOYS);
  assert.deepEqual(facts.filter(f => f.to?.startsWith('card:')), [{ text: 'Lens knobs', to: 'card:lens' }, { text: 'Film knobs', to: 'card:film' }]);
});
