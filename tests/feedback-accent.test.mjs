import test from 'node:test';
import assert from 'node:assert/strict';
import { accentToHex, GRADIENT_SCHEMES, gradientFromAccent, hexToOklch, parseOklch, randomColour, randomGradient, schemeGradient } from '../accesslab/accent.js';

test('accent colour conversion handles black, white and sRGB red', () => {
  assert.equal(accentToHex('oklch(0 0 0)'), '#000000');
  assert.equal(accentToHex('oklch(1 0 0)'), '#ffffff');
  const red = parseOklch(hexToOklch('#ff0000'));
  assert.ok(Math.abs(red.l - 0.628) < 0.001);
  assert.ok(Math.abs(red.c - 0.258) < 0.001);
  assert.ok(Math.abs(red.h - 29.234) < 0.01);
});

test('accent conversion reads the first colour in a gradient', () => {
  assert.deepEqual(parseOklch('linear-gradient(135deg, oklch(0.8 0.15 80), oklch(0.6 0.1 120))'), { l: 0.8, c: 0.15, h: 80 });
  assert.equal(parseOklch('none'), null);
});

test('OKLCH randomizers produce valid solid colours and three-stop gradients', () => {
  const random = () => 0.5;
  assert.equal(randomColour(random), 'oklch(0.77 0.135 180)');
  const gradient = randomGradient(random);
  assert.match(gradient, /^linear-gradient\(135deg, /);
  assert.equal((gradient.match(/oklch\(/g) || []).length, 3);
  assert.doesNotMatch(gradient, /NaN|Infinity/);
});

test('accent-derived gradients retain the toy accent hue at their centre', () => {
  const gradient = gradientFromAccent('oklch(0.8 0.15 80)', () => 0.5);
  assert.match(gradient, /oklch\(0.8 0.15 80\) 52%/);
  assert.equal((gradient.match(/oklch\(/g) || []).length, 3);
});

test('every colour-theory scheme generates a valid gradient from the editable base', () => {
  for (const scheme of Object.keys(GRADIENT_SCHEMES)) {
    const gradient = schemeGradient('oklch(0.8 0.15 80)', scheme, () => 0.5);
    assert.match(gradient, /^linear-gradient\(135deg, /, scheme);
    assert.ok((gradient.match(/oklch\(/g) || []).length >= 2, scheme);
    assert.doesNotMatch(gradient, /NaN|Infinity/, scheme);
  }
});

test('complementary, triadic and four-colour schemes have the expected stop counts', () => {
  const base = 'oklch(0.8 0.15 80)';
  assert.equal((schemeGradient(base, 'complementary').match(/oklch\(/g) || []).length, 2);
  assert.equal((schemeGradient(base, 'triadic').match(/oklch\(/g) || []).length, 3);
  assert.equal((schemeGradient(base, 'tetradic').match(/oklch\(/g) || []).length, 4);
  assert.equal((schemeGradient(base, 'square').match(/oklch\(/g) || []).length, 4);
  assert.match(schemeGradient(base, 'complementary'), /oklch\(0.8 0.15 260\)/);
  assert.match(schemeGradient(base, 'negative'), /oklch\(0.2 0.15 260\)/);
});
