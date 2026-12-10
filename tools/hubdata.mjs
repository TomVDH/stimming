// Refreshes the desk's data: run it when a toy folder or a renderer changes.
// Writes accesslab/hub.json: toy folders toys.json lacks (unlisted), toys.json keys
// with no <id>/index.html (noPage) and keys with no shared/stills/<id>.webp (noStill),
// plus the tech tags in accesslab/access-data.js.
// Usage: node tools/hubdata.mjs. Bean stimming-9ex4.
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const toys = JSON.parse(readFileSync(join(ROOT, 'toys.json'), 'utf8'));
// Folders with an index.html that are pages, not toys.
const PAGES = new Set(['shared', 'icons', 'docs', 'tools', 'tests', 'lab', 'credits', 'overview', 'node_modules', 'dist']);

const unlisted = readdirSync(ROOT, { withFileTypes: true })
  .filter(d => d.isDirectory() && !d.name.startsWith('.') && !PAGES.has(d.name) && !/lab$/.test(d.name) && !toys[d.name])
  .map(d => [d.name, join(ROOT, d.name, 'index.html')])
  .filter(([, f]) => existsSync(f))
  .map(([id, f]) => [id, readFileSync(f, 'utf8').match(/<title>([^<]*)/)?.[1]?.trim() || id]);
// toys.json keys with no <id>/index.html: planned toys, or nested pages (stimming-e0qw).
const noPage = Object.keys(toys).filter(id => !existsSync(join(ROOT, id, 'index.html'))).sort();
// toys.json keys with no shared/stills/<id>.webp: the desk never probes for their still.
const noStill = Object.keys(toys).filter(id => !existsSync(join(ROOT, 'shared', 'stills', `${id}.webp`))).sort();
// The blog bundle links only real files: no share card and no loop mean no link (stimming-cs3k).
const noCard = Object.keys(toys).filter(id => !existsSync(join(ROOT, 'shared', 'cards', `${id}.jpg`))).sort();
const noLoop = Object.keys(toys).filter(id => !existsSync(join(ROOT, 'shared', 'loops', `${id}.mp4`))).sort();
writeFileSync(join(ROOT, 'accesslab', 'hub.json'), JSON.stringify({
  note: 'Written by tools/hubdata.mjs. unlisted: toy folders not in toys.json yet. noPage: toys.json keys with no <id>/index.html. noStill: keys with no shared/stills/<id>.webp. noCard: keys with no shared/cards/<id>.jpg. noLoop: keys with no shared/loops/<id>.mp4.',
  date: new Date().toISOString().slice(0, 10), unlisted, noPage, noStill, noCard, noLoop,
}, null, 2) + '\n');

// The tech tags come from tools/techtags.mjs, packed onto one line.
const tech = JSON.parse(execFileSync(process.execPath, [join(ROOT, 'tools', 'techtags.mjs')], { encoding: 'utf8' }));
const pack = Object.entries(tech).map(([k, v]) => `${k}: ${JSON.stringify((v ? v.tier : 'dom') + (v?.webgpu ? '+gpu' : ''))}`).join(', ');
const dataFile = join(ROOT, 'accesslab', 'access-data.js');
writeFileSync(dataFile, readFileSync(dataFile, 'utf8').replace(/const PACK = \{[^}]*\};/, `const PACK = { ${pack} };`));

console.log(`${unlisted.length} unlisted: ${unlisted.map(u => u[0]).join(', ')}; ${noPage.length} noPage: ${noPage.join(', ')}; ${Object.keys(tech).length} tech tags`);
