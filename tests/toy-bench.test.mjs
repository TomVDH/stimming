import test from 'node:test';
import assert from 'node:assert/strict';
import { projectDraftToy, validateAccess } from '../accesslab/inventory-model.js';
import { flags, flagsHTML, gateHTML, gateItems, hasAccess, shouldGate, techHTML } from '../accesslab/access-data.js';

function makeSampleToy() {
  return {
    name: 'Kintsugi',
    nl: 'Goudlijm',
    ipa: 'ˈɣʌutlɛim',
    tag: 'Broken gets brighter.',
    tagNl: 'Gebroken wordt mooier.',
    helpQuip: 'Drag to mend the seam.',
    number: 57,
    series: 'matter',
    tier: 'A',
    stage: null,
    version: '1.5',
    emblem: 'shared/emblems/kintsugi.svg',
    accent: 'oklch(0.8 0.14 80)',
    sound: true,
    access: {
      flash: 'none',
      flashOn: 'input',
      motor: ['drag'],
      colour: 'none',
      sound: 'extra',
      motion: 'calm',
      calm: true,
      checked: true,
    },
    tech: { tier: 'webgl2', webgpu: false },
    sub: null,
  };
}

test('projectDraftToy merges unsaved Feedback edits without mutating the source toy', () => {
  const base = makeSampleToy();
  const none = projectDraftToy(base, null);
  assert.equal(none.hasEdits, false);
  assert.deepEqual(none.toy, base);

  const untouchedDraft = {
    schema: 3,
    id: 'kintsugi',
    snapshot: { ...base, slate: false, archive: false },
    meta: {
      name: base.name,
      nl: base.nl,
      ipa: base.ipa,
      tag: base.tag,
      tagNl: base.tagNl,
      accent: base.accent,
      accentBase: 'oklch(0.8 0.14 80)',
      series: base.series,
      tier: base.tier,
      stage: base.stage,
      number: base.number,
      version: base.version,
      sub: base.sub,
      emblem: base.emblem,
      sound: base.sound,
      slate: false,
      archive: false,
      tech: { ...base.tech },
      notes: 'Only review notes here',
    },
    access: { ...base.access, notes: 'Review-only access note' },
    controls: { edits: { index: null, panel: { helpQuip: null, entries: null } } },
  };
  assert.equal(projectDraftToy(base, untouchedDraft).hasEdits, false);

  const editedDraft = {
    schema: 3,
    id: 'kintsugi',
    snapshot: { ...base, slate: true, archive: false },
    meta: {
      ...untouchedDraft.meta,
      name: 'Gold seam',
      emblem: 'shared/emblems/gold-seam.svg',
      sub: 'Stimmings Lab',
      slate: false,
      archive: true,
      tech: { tier: 'three', webgpu: true, also: ['tone'] },
    },
    access: { ...base.access, flash: 'strobe', motor: ['drag', 'keys'], notes: 'Strip me' },
    controls: { edits: { index: null, panel: { helpQuip: 'Hold to mend.', entries: null } } },
  };

  const baseSlate = { ...base, slate: true };
  const projected = projectDraftToy(baseSlate, editedDraft);
  assert.equal(projected.hasEdits, true);
  assert.equal(projected.toy.name, 'Gold seam');
  assert.equal(projected.toy.emblem, 'shared/emblems/gold-seam.svg');
  assert.equal(projected.toy.sub, 'Stimmings Lab');
  assert.equal(projected.toy.helpQuip, 'Hold to mend.');
  assert.equal('slate' in projected.toy, false);
  assert.equal(projected.toy.archive, true);
  assert.deepEqual(projected.toy.tech, { tier: 'three', webgpu: true, also: ['tone'] });
  assert.equal(projected.toy.access.flash, 'strobe');
  assert.deepEqual(projected.toy.access.motor, ['drag', 'keys']);
  assert.equal('notes' in projected.toy.access, false);
  assert.equal(baseSlate.name, 'Kintsugi');
});

test('access-data reads live toy.access and toy.tech before falling back to static tables', () => {
  const customToy = {
    accent: 'oklch(0.75 0.16 140)',
    access: {
      flash: 'strobe',
      flashOn: 'input',
      motor: ['hold', 'keys'],
      colour: 'needed',
      sound: 'extra',
      motion: 'strong',
      calm: false,
    },
    tech: { tier: 'three', webgpu: true },
  };

  assert.equal(hasAccess('unlisted_toy_id', customToy), true);
  assert.equal(hasAccess('unlisted_toy_id', {}), false);

  const list = flags('unlisted_toy_id', customToy);
  assert.deepEqual(list.map(x => x[0]), ['light', 'motion', 'hands', 'colour']);
  assert.deepEqual(list[3][1], ['G']);

  const html = flagsHTML('unlisted_toy_id', customToy);
  assert.match(html, />Hands</);
  assert.match(html, />Light</);
  assert.match(html, /#g-hold/);

  const tech = techHTML('unlisted_toy_id', false, customToy);
  assert.match(tech, />3D</);
  assert.match(tech, />GPU</);

  const fallbackTech = techHTML('morpher');
  assert.match(fallbackTech, />3D</);
});

test('shouldGate and gateHTML handle auto/on/off policies and the five categories', () => {
  assert.equal(shouldGate('safe', { access: { gate: 'auto', flash: 'none', motion: 'calm' } }), false);
  assert.equal(shouldGate('strobe', { access: { gate: 'auto', flash: 'strobe', motion: 'calm' } }), true);
  assert.equal(shouldGate('motion', { access: { gate: 'auto', flash: 'none', motion: 'strong' } }), true);
  assert.equal(shouldGate('notes', { access: { gate: 'auto', motor: ['drag'], colour: 'needed', sound: 'needed' } }), false);
  assert.equal(shouldGate('forced', { access: { gate: 'on', flash: 'none', motion: 'calm' } }), true);
  assert.equal(shouldGate('suppressed', { access: { gate: 'off', flash: 'strobe', motion: 'strong' } }), false);

  const richToy = {
    accent: 'oklch(0.75 0.16 140)',
    access: { gate: 'on', flash: 'strobe', flashOn: 'auto', motion: 'strong', colour: 'needed', sound: 'needed', motor: ['hold', 'drag'], calm: true },
  };
  const items = gateItems('rich', richToy);
  assert.deepEqual(items.map(i => i.key), ['light', 'motion', 'hands', 'colour', 'sound']);
  assert.deepEqual(items.find(i => i.key === 'colour')?.marks, ['G']);
  const html = gateHTML('rich', richToy);
  assert.match(html, /Always gated/);
  assert.match(html, /Flashes come on their own/);
  assert.match(html, /Hold a button or key; Drag or aim with care/);
  assert.match(html, /Calm mode softens/);
});

test('validateAccess rejects invalid gate, motion and hands values', () => {
  const errs = [];
  validateAccess('test', {
    gate: 'sometimes',
    motion: 'wild',
    motor: ['voice', 'tilt'],
  }, (id, msg) => errs.push(`${id}: ${msg}`));
  assert.equal(errs.length, 4);
});
