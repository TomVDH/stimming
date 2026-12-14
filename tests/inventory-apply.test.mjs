import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toYAML, parseYAML } from '../accesslab/yaml.js';
import { diffMeta, normalizeMetaFromToy } from '../accesslab/inventory-model.js';
import { collateInventory, validateRecord } from '../tools/inventory.mjs';
import { applyInventory } from '../tools/apply-inventory.mjs';

function makeToyFixture() {
  return {
    name: 'Pop field',
    nl: 'Bubbelplastiek',
    ipa: 'ˈbʏbəlplɑstik',
    tag: 'One is none.',
    tagNl: 'Eentje is geentje.',
    helpQuip: 'Click to pop a dome.',
    number: 2,
    series: 'poke',
    tier: 'S',
    stage: null,
    version: '1.5',
    emblem: 'shared/emblems/pop.svg',
    accent: 'oklch(0.8 0.12 240)',
    sound: true,
    access: {
      flash: 'none',
      flashOn: 'input',
      motor: ['hold'],
      colour: 'none',
      sound: 'extra',
      motion: 'calm',
      calm: true,
      checked: false,
    },
    tech: { tier: 'three', webgpu: false },
    sub: null,
  };
}

function makeBaseRecord(toy) {
  return {
    schema: 3,
    id: 'pop',
    date: '2026-12-02',
    build: 'fresh',
    snapshot: { ...toy, shelf: 'main', slate: false, archive: false, done: true },
    stack: null,
    verdict: 'polish',
    summary: 'Needs minor tweaks.',
    meta: normalizeMetaFromToy(toy),
    areas: {
      icon: { ok: true, notes: '' },
      intro: { ok: true, notes: '' },
      bar: { ok: true, notes: '' },
      controls: { ok: true, notes: '' },
      graphics: { ok: true, notes: '' },
      sound: { ok: true, notes: '' },
      perf: { ok: true, notes: '' },
    },
    access: { ...toy.access, notes: 'review note' },
    triage: { priority: 'next', effort: 'S', risk: 'low', heavy: false, tags: '' },
    modular: { toTypeScript: false, bar: 'none', dropLegacy: false, adopt: [], extract: '', notes: '' },
    controls: {
      observed: { source: 'signal', captured: '2026-12-02', index: [], panel: { helpQuip: toy.helpQuip, entries: [] } },
      edits: { index: null, panel: { helpQuip: null, entries: null } },
    },
    annex: null,
    findings: [],
    expansions: [],
    shelfMove: 'none',
  };
}

test('toYAML and parseYAML round-trip objects, arrays, multiline strings, and null clears inside edits', () => {
  const input = {
    id: 'pop',
    name: 'Pop: field',
    group: 'main',
    feedback: {
      state: 'saved',
      verdict: 'polish',
      summary: 'Line one\n\nLine two with: colon',
      emptyRemoved: null,
      blankRemoved: '',
      meta: {
        edits: {
          stage: null,
          tier: 'A',
          tag: null,
          slate: true,
          archive: false,
          tech: { tier: 'webgl2', webgpu: true, also: ['tone'] },
        },
        shelfMove: 'to-slate',
      },
      controls: {
        edits: {
          panel: { helpQuip: '' },
          index: [{ kind: 'action', id: 'reset', location: 'bar', label: 'Clear dome' }],
        },
      },
      annex: {
        markdown: '## Idea\n\nParagraph text.',
        body: [{ h: 'Idea' }, { p: 'Paragraph text.' }],
        columns: 2,
        pairings: [{ title: 'Heat Death', artist: 'Kodomo' }],
      },
    },
  };

  const yamlText = toYAML(input);
  assert.doesNotMatch(yamlText, /emptyRemoved/);
  assert.doesNotMatch(yamlText, /blankRemoved/);
  assert.match(yamlText, /stage: null/);
  assert.match(yamlText, /tag: null/);
  assert.match(yamlText, /helpQuip: ""/);

  const parsed = parseYAML(yamlText);
  assert.deepEqual(parsed.feedback.meta, input.feedback.meta);
  assert.deepEqual(parsed.feedback.controls, input.feedback.controls);
  assert.deepEqual(parsed.feedback.annex, input.feedback.annex);
  assert.equal(parsed.feedback.summary, input.feedback.summary);
});

test('inventory validator accepts to-slate and diffs all editable metadata fields', () => {
  const toy = makeToyFixture();
  const rec = makeBaseRecord(toy);
  rec.shelfMove = 'to-slate';
  rec.meta.tier = 'A';
  rec.meta.stage = 'beta';
  rec.meta.number = 12;
  rec.meta.version = '2.0';
  rec.meta.sub = 'Stimmings Lab';
  rec.meta.emblem = 'shared/emblems/pop-v2.svg';
  rec.meta.sound = false;
  rec.meta.slate = true;
  rec.meta.archive = true;
  rec.meta.tech = { tier: 'webgl2', webgpu: true, also: ['tone'] };

  const errs = [];
  validateRecord(rec, 'pop.json', (id, msg) => errs.push(`${id}: ${msg}`));
  assert.deepEqual(errs, []);
  assert.deepEqual(Object.keys(rec.metaEdits).sort(), [
    'archive', 'emblem', 'number', 'slate', 'sound', 'stage', 'sub', 'tech', 'tier', 'version',
  ]);
});

test('collateInventory validates a fixture folder with to-slate and annex edits', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-inv-'));
  try {
    const toy = makeToyFixture();
    const rec = makeBaseRecord(toy);
    rec.shelfMove = 'to-slate';
    rec.annex = { markdown: '## Notes\n\nHi.', body: [{ h: 'Notes' }, { p: 'Hi.' }], columns: 2, pairings: [] };
    mkdirSync(join(dir, 'inv'), { recursive: true });
    writeFileSync(join(dir, 'inv', 'pop.json'), JSON.stringify(rec, null, 2));
    const collated = collateInventory({ dir: join(dir, 'inv'), out: join(dir, 'out.json'), write: true });
    assert.equal(collated.toys.length, 1);
    assert.equal(collated.count['annex edits'], 1);
    assert.equal(existsSync(join(dir, 'out.json')), true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('applyInventory populates all 19 toys.json fields and merges annex.json from JSON and YAML', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-apply-'));
  try {
    const toy = makeToyFixture();
    mkdirSync(join(dir, 'pop'), { recursive: true });
    mkdirSync(join(dir, 'docs', 'inventory'), { recursive: true });
    writeFileSync(join(dir, 'toys.json'), JSON.stringify({ pop: toy }, null, 2) + '\n');
    writeFileSync(join(dir, 'pop', 'annex.json'), JSON.stringify({
      pairing: { title: 'Old Track', artist: 'Old Artist' },
      tech: ['three.js'],
      credits: [{ label: 'Sound', text: 'Custom synth' }],
      notes: [{ date: '2026-11-09', kind: 'change', title: 'Old', text: 'Kept.' }],
    }, null, 2) + '\n');

    const rec = makeBaseRecord(toy);
    rec.meta.name = 'Pop bubble';
    rec.meta.nl = 'Bubbels';
    rec.meta.ipa = 'ˈbʏbəls';
    rec.meta.tag = 'Pop them all.';
    rec.meta.tagNl = 'Prik ze allemaal.';
    rec.meta.accent = 'oklch(0.75 0.16 140)';
    rec.meta.accentBase = 'oklch(0.75 0.16 140)';
    rec.meta.notes = 'Should never land in toys.json';
    rec.meta.series = 'zen';
    rec.meta.tier = 'A';
    rec.meta.stage = 'beta';
    rec.meta.number = 42;
    rec.meta.version = '2.0';
    rec.meta.sub = 'Stimmings Lab';
    rec.meta.emblem = 'shared/emblems/pop-new.svg';
    rec.meta.sound = false;
    rec.meta.slate = true;
    rec.meta.archive = true;
    rec.meta.tech = { tier: 'webgl2', webgpu: true, also: ['tone'] };
    rec.access.flash = 'soft';
    rec.access.notes = 'Do not write to toys.json';
    rec.controls.edits.panel.helpQuip = 'Tap any dome.';
    rec.controls.edits.panel.entries = [{ input: 'click', label: 'Pop a dome' }];
    rec.findings = [{ area: 'bar', kind: 'bug', severity: 'minor', text: 'Fix spacing' }];
    rec.shelfMove = 'to-slate';
    rec.annex = {
      markdown: '## Why\n\nUpdated annex copy.',
      body: [{ h: 'Why' }, { p: 'Updated annex copy.' }],
      columns: 3,
      pairings: [{ title: 'New Song', artist: 'New Artist', apple: 'https://music.apple.com/y' }],
    };

    writeFileSync(join(dir, 'docs', 'inventory', 'pop.json'), JSON.stringify(rec, null, 2) + '\n');

    // Dry run must leave files untouched.
    const dryRes = applyInventory({ root: dir, dry: true });
    assert.deepEqual(dryRes.updatedToys, ['pop']);
    assert.deepEqual(dryRes.updatedAnnexes, ['pop']);
    assert.equal(JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop.name, 'Pop field');

    const res = applyInventory({ root: dir });
    assert.deepEqual(res.updatedToys, ['pop']);
    assert.deepEqual(res.updatedAnnexes, ['pop']);
    assert.equal(res.codeBriefs.length, 1);
    assert.equal(res.codeBriefs[0].controls, true);
    assert.equal(res.codeBriefs[0].findings, 1);
    assert.equal(res.codeBriefs[0].shelfMove, 'to-slate');

    const nextToy = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.equal(nextToy.name, 'Pop bubble');
    assert.equal(nextToy.nl, 'Bubbels');
    assert.equal(nextToy.ipa, 'ˈbʏbəls');
    assert.equal(nextToy.tag, 'Pop them all.');
    assert.equal(nextToy.tagNl, 'Prik ze allemaal.');
    assert.equal(nextToy.accent, 'oklch(0.75 0.16 140)');
    assert.equal(nextToy.helpQuip, 'Tap any dome.');
    assert.equal(nextToy.series, 'zen');
    assert.equal(nextToy.tier, 'A');
    assert.equal(nextToy.stage, 'beta');
    assert.equal(nextToy.number, 42);
    assert.equal(nextToy.version, '2.0');
    assert.equal(nextToy.sub, 'Stimmings Lab');
    assert.equal(nextToy.emblem, 'shared/emblems/pop-new.svg');
    assert.equal(nextToy.sound, false);
    assert.equal(nextToy.slate, true);
    assert.equal(nextToy.archive, true);
    assert.deepEqual(nextToy.tech, { tier: 'webgl2', webgpu: true, also: ['tone'] });
    assert.equal(nextToy.access.flash, 'soft');
    assert.equal(nextToy.access.checked, true);
    assert.equal('notes' in nextToy.access, false);
    assert.equal('accentBase' in nextToy, false);
    assert.equal('notes' in nextToy, false);

    const nextAnnex = JSON.parse(readFileSync(join(dir, 'pop', 'annex.json'), 'utf8'));
    assert.deepEqual(nextAnnex, {
      body: [{ h: 'Why' }, { p: 'Updated annex copy.' }],
      columns: 3,
      pairings: [{ title: 'New Song', artist: 'New Artist', apple: 'https://music.apple.com/y' }],
      tech: ['three.js'],
      credits: [{ label: 'Sound', text: 'Custom synth' }],
      notes: [{ date: '2026-11-09', kind: 'change', title: 'Old', text: 'Kept.' }],
    });

    // Exported desk YAML clears fields explicitly with null and omits slate/archive when set to false.
    const deskYaml = toYAML({
      project: 'Stimmings',
      date: '2026-12-02',
      items: [{
        id: 'pop',
        name: 'Pop bubble',
        group: 'main',
        feedback: {
          meta: {
            edits: {
              tier: null,
              stage: null,
              number: null,
              slate: false,
              archive: false,
            },
          },
          controls: { edits: { panel: { helpQuip: '' } } },
          annex: { markdown: '## Back\n\nSingle col.', body: [{ h: 'Back' }, { p: 'Single col.' }], columns: 1, pairings: [] },
        },
      }],
    });
    const yamlPath = join(dir, 'legacy-items.yaml');
    writeFileSync(yamlPath, deskYaml);

    const yamlRes = applyInventory({ root: dir, inputs: [yamlPath] });
    assert.deepEqual(yamlRes.updatedToys, ['pop']);
    assert.deepEqual(yamlRes.updatedAnnexes, ['pop']);

    const clearedToy = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.equal(clearedToy.tier, null);
    assert.equal(clearedToy.stage, null);
    assert.equal(clearedToy.number, null);
    assert.equal(clearedToy.helpQuip, null);
    assert.equal('slate' in clearedToy, false);
    assert.equal('archive' in clearedToy, false);

    const clearedAnnex = JSON.parse(readFileSync(join(dir, 'pop', 'annex.json'), 'utf8'));
    assert.deepEqual(clearedAnnex, {
      body: [{ h: 'Back' }, { p: 'Single col.' }],
      tech: ['three.js'],
      credits: [{ label: 'Sound', text: 'Custom synth' }],
      notes: [{ date: '2026-11-09', kind: 'change', title: 'Old', text: 'Kept.' }],
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("applyInventory reads the desk's one Export all: a YAML bundle with a toys list", () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-bundle-'));
  try {
    const toy = makeToyFixture();
    writeFileSync(join(dir, 'toys.json'), JSON.stringify({ pop: toy }, null, 2) + '\n');
    const record = makeBaseRecord(toy);
    record.meta.tier = 'A';
    record.meta.number = null;
    record.controls.edits.panel.helpQuip = '';
    const yamlPath = join(dir, 'stimmings-inventory.yaml');
    const bundle = toYAML({ project: 'Stimmings', date: '2026-12-08', toys: [record] }, { keepNull: true });
    // A full record keeps a cleared field as null, which is what applies the clear.
    assert.match(bundle, /number: null/);
    assert.match(bundle, /tier: A/);
    writeFileSync(yamlPath, bundle);

    const res = applyInventory({ root: dir, inputs: [yamlPath] });
    assert.deepEqual(res.updatedToys, ['pop']);

    const updated = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.equal(updated.tier, 'A');
    assert.equal(updated.number, null);
    assert.equal(updated.helpQuip, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('applyInventory rejects unknown toys and invalid metadata without mutating files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-reject-'));
  try {
    const toy = makeToyFixture();
    const origToys = JSON.stringify({ pop: toy }, null, 2) + '\n';
    writeFileSync(join(dir, 'toys.json'), origToys);
    writeFileSync(join(dir, 'bad.json'), JSON.stringify({
      schema: 3,
      id: 'pop',
      meta: { tier: 'Z', number: -5 },
    }));
    assert.throws(() => applyInventory({ root: dir, inputs: ['bad.json'] }), /meta\.tier|meta\.number/);
    assert.equal(readFileSync(join(dir, 'toys.json'), 'utf8'), origToys);

    writeFileSync(join(dir, 'missing.json'), JSON.stringify({ schema: 3, id: 'nope' }));
    assert.throws(() => applyInventory({ root: dir, inputs: ['missing.json'] }), /unknown toy id/);
    assert.equal(readFileSync(join(dir, 'toys.json'), 'utf8'), origToys);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('diffMeta handles legacy records with partial meta keys cleanly', () => {
  const toy = makeToyFixture();
  const legacyMeta = { name: toy.name, nl: toy.nl, ipa: toy.ipa, tag: toy.tag, tagNl: toy.tagNl, accent: toy.accent, series: toy.series };
  assert.deepEqual(diffMeta(legacyMeta, toy), {});
});

test('applyInventory round-trips the access gate and hands, and omits defaults', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-acc-'));
  try {
    const toy = makeToyFixture();
    mkdirSync(join(dir, 'docs', 'inventory'), { recursive: true });
    writeFileSync(join(dir, 'toys.json'), JSON.stringify({ pop: toy }, null, 2) + '\n');

    const rec = makeBaseRecord(toy);
    rec.access.gate = 'on';
    rec.access.motor = ['drag', 'keys'];
    rec.access.notes = 'Private review note';
    writeFileSync(join(dir, 'docs', 'inventory', 'pop.json'), JSON.stringify(rec, null, 2) + '\n');

    const res = applyInventory({ root: dir });
    assert.deepEqual(res.updatedToys, ['pop']);
    const next = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.equal(next.access.gate, 'on');
    assert.deepEqual(next.access.motor, ['drag', 'keys']);
    assert.equal(next.access.checked, true);
    assert.equal('notes' in next.access, false);

    // Resetting back to defaults via YAML omits optional non-default keys.
    const yamlPath = join(dir, 'pop.yaml');
    writeFileSync(yamlPath, toYAML({
      id: 'pop',
      name: 'Pop field',
      group: 'main',
      feedback: {
        access: {
          gate: 'auto',
          flash: 'none',
          flashOn: 'input',
          motion: 'calm',
          colour: 'none',
          sound: 'extra',
          motor: ['hold'],
          calm: true,
        },
      },
    }));
    const resetRes = applyInventory({ root: dir, inputs: [yamlPath] });
    assert.deepEqual(resetRes.updatedToys, ['pop']);
    const cleared = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.equal('gate' in cleared.access, false);
    assert.equal(cleared.access.checked, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('applyInventory writes a nudge edit to toys.json, four lines at most, and an empty list drops it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stim-nudge-'));
  try {
    const toy = makeToyFixture();
    mkdirSync(join(dir, 'docs', 'inventory'), { recursive: true });
    writeFileSync(join(dir, 'toys.json'), JSON.stringify({ pop: toy }, null, 2) + '\n');
    const rec = makeBaseRecord(toy);
    rec.controls = { edits: { panel: { nudge: [{ input: ' space ', text: 'Space pops a row' }, { input: 'drag', text: '' }] } } };
    writeFileSync(join(dir, 'docs', 'inventory', 'pop.json'), JSON.stringify(rec, null, 2) + '\n');
    applyInventory({ root: dir });
    const next = JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop;
    assert.deepEqual(next.nudge, [{ input: 'space', text: 'Space pops a row' }]);
    rec.controls.edits.panel.nudge = [];
    writeFileSync(join(dir, 'docs', 'inventory', 'pop.json'), JSON.stringify(rec, null, 2) + '\n');
    applyInventory({ root: dir });
    assert.equal('nudge' in JSON.parse(readFileSync(join(dir, 'toys.json'), 'utf8')).pop, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
