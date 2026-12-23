import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { saveAnnex } from '../tools/annex-save.mjs';

const FILE = {
  pairing: { title: 'Soda Popinski', artist: 'Javelin', apple: 'https://music.apple.com/a' },
  idea: ['Old idea.'],
  tech: ['three'],
  credits: [{ label: 'Pop', text: 'Recorded shot' }],
  notes: [{ date: '2026-11-09', kind: 'change', title: 'Moved', text: 'Top left.' }],
  dummy: true,
};
const TOYS = '{ "pop": { "name": "Pop field" }, "whip": { "name": "Whip" }, "glass": { "name": "Glass" } }\n';

/** Runs fn in a temp site: pop has an annex, glass has none, whip has no page. */
function site(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'stim-annex-'));
  try {
    writeFileSync(join(dir, 'toys.json'), TOYS);
    for (const id of ['pop', 'glass', 'shared']) {
      mkdirSync(join(dir, id));
      writeFileSync(join(dir, id, 'index.html'), '');
    }
    writeFileSync(join(dir, 'pop', 'annex.json'), JSON.stringify(FILE, null, 2) + '\n');
    fn(dir, id => JSON.parse(readFileSync(join(dir, id, 'annex.json'), 'utf8')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const refused = status => error => error.status === status;

test('saveAnnex writes the body and keeps the fields the editor does not own', () => site((dir, read) => {
  const out = saveAnnex(dir, 'pop', { base: FILE, markdown: '## Why\n\nFresh copy.', columns: 2 });
  const { pairing, tech, credits, notes, dummy } = FILE;
  const next = { body: [{ h: 'Why' }, { p: 'Fresh copy.' }], columns: 2, pairing, tech, credits, notes, dummy };
  assert.deepEqual(read('pop'), next);
  assert.deepEqual(out, { file: 'pop/annex.json', annex: next });
  assert.deepEqual(readdirSync(join(dir, 'pop')).sort(), ['annex.json', 'index.html']);
  assert.equal(readFileSync(join(dir, 'toys.json'), 'utf8'), TOYS);
}));

test('saveAnnex takes new songs, and ignores fields the editor does not own', () => site((dir, read) => {
  const pairings = [{ title: 'Heat Death', artist: 'Kodomo' }];
  saveAnnex(dir, 'pop', { base: FILE, markdown: 'Hi.', columns: 1, pairings, notes: [], tech: ['x'], meta: { name: 'No' } });
  const next = read('pop');
  assert.deepEqual(next.pairings, pairings);
  assert.equal(next.pairing, undefined);
  assert.deepEqual(next.notes, FILE.notes);
  assert.deepEqual(next.tech, FILE.tech);
  assert.equal(next.meta, undefined);
}));

test('saveAnnex creates the file for a toy that has none', () => site((dir, read) => {
  saveAnnex(dir, 'glass', { base: null, markdown: 'First words.' });
  assert.deepEqual(read('glass'), { body: [{ p: 'First words.' }] });
}));

test('saveAnnex refuses an unknown id and a toy with no page', () => site(dir => {
  for (const id of ['nope', 'shared', '../pop', '__proto__', 'constructor', '', 'whip']) {
    assert.throws(() => saveAnnex(dir, id, { base: null, markdown: 'x' }), refused(404), id);
  }
  assert.equal(existsSync(join(dir, 'shared', 'annex.json')), false);
}));

test('saveAnnex refuses a bad payload and leaves the file alone', () => site((dir, read) => {
  for (const bad of [null, [], {}, { markdown: 4 }, { markdown: 'x', columns: 9 }, { markdown: 'x', pairings: [{ title: 'No artist' }] }]) {
    assert.throws(() => saveAnnex(dir, 'pop', bad && !Array.isArray(bad) ? { base: FILE, ...bad } : bad), refused(400));
  }
  assert.deepEqual(read('pop'), FILE);
}));

test('saveAnnex refuses a save over a file that changed after the desk read it', () => site((dir, read) => {
  assert.throws(() => saveAnnex(dir, 'pop', { base: { ...FILE, idea: ['Older.'] }, markdown: 'x' }), refused(409));
  assert.throws(() => saveAnnex(dir, 'pop', { markdown: 'x' }), refused(409));
  assert.deepEqual(read('pop'), FILE);
}));
