import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAnnexMarkdown, renderAnnexHTML } from '../shared/annex-content.js';

test('annex Markdown renders headings, paragraphs, images, quotes and lists', () => {
  const blocks = parseAnnexMarkdown('## Idea\n\nA **small** paragraph.\n\n![Toy still](still "A caption")\n\n> A quote\n> -- Tom\n\n- One\n- Two');
  const html = renderAnnexHTML(blocks, '/pop/', '/shared/stills/pop.webp');
  assert.match(html, /<h3>Idea<\/h3>/);
  assert.match(html, /<strong>small<\/strong>/);
  assert.match(html, /<img src="\/shared\/stills\/pop.webp" alt="Toy still"/);
  assert.match(html, /<figcaption>A caption<\/figcaption>/);
  assert.match(html, /<footer>Tom<\/footer>/);
  assert.equal((html.match(/<li>/g) || []).length, 2);
});

test('annex column blocks render each column recursively', () => {
  const html = renderAnnexHTML([{ columns: [[{ h: 'Left' }, { p: 'One' }], [{ p: 'Two' }]] }]);
  assert.match(html, /class="ax-columns"/);
  assert.match(html, /<div><h3>Left<\/h3>/);
  assert.match(html, /<div><p>Two<\/p><\/div>/);
});

test('annex rendering escapes markup and blocks unsafe URLs', () => {
  const blocks = parseAnnexMarkdown('<script>alert(1)</script>\n\n![Bad](javascript:alert(1))\n\n[Bad](javascript:alert(1))');
  const html = renderAnnexHTML(blocks);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /&lt;script&gt;/);
});
