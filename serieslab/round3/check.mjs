// Checks one series file of round 3: every shot draws, with no NaN or
// undefined, and the SVG is well-formed XML. Usage: node serieslab/round3/check.mjs <key>
import { shotIcon, SHOTS } from '../../shared/series/shots.js';
import { execFileSync } from 'child_process';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
const key = process.argv[2];
const list = (await import(`./${key}.js`)).default;
SHOTS[key] = list;
const names = list.map(([m]) => m);
if (new Set(names).size !== names.length) throw new Error('duplicate names');
let html = '<root>';
for (const [m] of list) {
  const svg = shotIcon(key, m, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: 'red' });
  if (/NaN|undefined|Infinity/.test(svg)) throw new Error(`${m}: NaN or undefined in the SVG`);
  html += svg;
}
const f = `${tmpdir()}/round3-${key}.xml`;
writeFileSync(f, html + '</root>');
execFileSync('python3', ['-c', `import xml.dom.minidom as m; m.parse(${JSON.stringify(f)})`]);
console.log(`${key}: ${list.length} shots OK: ${names.join(', ')}`);
