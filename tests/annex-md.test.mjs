import test from 'node:test';
import assert from 'node:assert/strict';
import { annexToMarkdown, buildAnnexJson, countAnnexWords, parseAnnexMarkdown, renderAnnexHTML, renderAnnexInline } from '../accesslab/annex-md.js';

test('parses headings, paragraphs, images, quotes and lists into annex body blocks', () => {
  const md = [
    '## Why this exists',
    '',
    'First line of a paragraph',
    'that wraps cleanly.',
    '',
    '![Desk shot](annex/desk.webp "Studio desk")',
    '',
    '> One is none.',
    '> -- Tom',
    '',
    '- First note',
    '- Second note',
  ].join('\n');
  const blocks = parseAnnexMarkdown(md);
  assert.deepEqual(blocks, [
    { h: 'Why this exists' },
    { p: 'First line of a paragraph that wraps cleanly.' },
    { img: 'annex/desk.webp', alt: 'Desk shot', caption: 'Studio desk' },
    { quote: 'One is none.', by: 'Tom' },
    { p: '- First note\n- Second note' },
  ]);
  assert.equal(countAnnexWords(blocks), 21);
});

test('round-trips annex body blocks through Markdown cleanly', () => {
  const source = {
    body: [
      { h: 'Making of' },
      { p: 'Built with **WebGL2** and *soft* light.' },
      { img: 'annex/lamp.webp', alt: 'Warm lamp', caption: 'Test render' },
      { quote: 'Keep it quiet.', by: 'Notes' },
    ],
  };
  const md = annexToMarkdown(source);
  assert.deepEqual(parseAnnexMarkdown(md), source.body);
});

test('reads legacy idea and how arrays into editable Markdown', () => {
  const legacy = {
    idea: ['A sheet of bubble wrap.'],
    how: ['One grid of domes.', 'Sound stays off by default.'],
  };
  const md = annexToMarkdown(legacy);
  assert.match(md, /^## Idea\n\nA sheet of bubble wrap\.\n\n## How it works\n\nOne grid of domes\./);
});

test('escapes raw HTML and blocks unsafe URLs in inline and block rendering', () => {
  const inline = renderAnnexInline('<script>alert(1)</script> [bad](javascript:alert(1)) [ok](https://example.com) `<b>x</b>` **bold** *italic*');
  assert.doesNotMatch(inline, /<script>/);
  assert.doesNotMatch(inline, /javascript:/);
  assert.match(inline, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(inline, /<a href="https:\/\/example\.com"/);
  assert.match(inline, /<code>&lt;b&gt;x&lt;\/b&gt;<\/code>/);
  assert.match(inline, /<strong>bold<\/strong>/);
  assert.match(inline, /<em>italic<\/em>/);

  const html = renderAnnexHTML([
    { img: 'javascript:alert(1)', alt: 'xss' },
    { img: 'annex/a.webp', alt: 'Safe "alt"', caption: 'Cap' },
  ], '../pop/');
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /src="\.\.\/pop\/annex\/a\.webp"/);
  assert.match(html, /alt="Safe &quot;alt&quot;"/);
});

test('buildAnnexJson preserves pairing while updating parsed body blocks', () => {
  const existing = { pairing: { title: 'Heat Death', artist: 'Kodomo', apple: 'https://music.apple.com/a' }, idea: ['old'] };
  const built = buildAnnexJson(existing, '## Notes\n\nFresh text.');
  assert.deepEqual(built, {
    body: [{ h: 'Notes' }, { p: 'Fresh text.' }],
    pairing: existing.pairing,
  });
});

test('buildAnnexJson preserves legacy tech/credits/notes and applies column and pairing overrides', () => {
  const existing = {
    pairing: { title: 'Old Song', artist: 'Old Artist' },
    tech: ['three.js'],
    credits: [{ label: 'Terrain', text: 'Open Data' }],
    notes: [{ date: '2026-11-09', kind: 'change', title: 'Update', text: 'Refined.' }],
  };
  const updated = buildAnnexJson(existing, '## Story\n\nTwo columns.', {
    columns: 2,
    pairings: [
      { title: '  Track A  ', artist: '  Artist A ', apple: ' https://music.apple.com/x ', spotify: '' },
      { title: '', artist: 'Ignored' },
    ],
  });
  assert.deepEqual(updated, {
    body: [{ h: 'Story' }, { p: 'Two columns.' }],
    columns: 2,
    pairings: [{ title: 'Track A', artist: 'Artist A', apple: 'https://music.apple.com/x' }],
    tech: ['three.js'],
    credits: [{ label: 'Terrain', text: 'Open Data' }],
    notes: [{ date: '2026-11-09', kind: 'change', title: 'Update', text: 'Refined.' }],
  });

  const cleared = buildAnnexJson(existing, '## Story\n\nSingle column.', { columns: 1, pairings: [] });
  assert.deepEqual(cleared, {
    body: [{ h: 'Story' }, { p: 'Single column.' }],
    tech: ['three.js'],
    credits: [{ label: 'Terrain', text: 'Open Data' }],
    notes: [{ date: '2026-11-09', kind: 'change', title: 'Update', text: 'Refined.' }],
  });
});
