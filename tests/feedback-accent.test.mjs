import test from 'node:test';
import assert from 'node:assert/strict';
import { accentToHex, gradientFromAccent, hexToOklch, parseOklch, randomColour, randomGradient } from '../accesslab/accent.js';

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
