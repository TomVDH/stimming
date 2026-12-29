// Split plan: splits a toy's src/main.ts into modules from the table in its plan.
// Usage: node tools/splitplan.mjs <toy-id> [--src <folder>] [--keep] [--dry]
// The table is the ```split block in docs/plans/<toy-id>-split.md.
// Guide: docs/reference/split-tool.md.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';

const argv = process.argv.slice(2);
const opt = (f) => { const i = argv.indexOf(f); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const has = (f) => { const i = argv.indexOf(f); if (i < 0) return false; argv.splice(i, 1); return true; };
const srcOpt = opt('--src');
const keep = has('--keep');
const dry = has('--dry');
const [id] = argv;
if (!id) { console.error('usage: node tools/splitplan.mjs <toy-id> [--src <folder>] [--keep] [--dry]'); process.exit(1); }
const root = process.cwd();
const srcDir = srcOpt ? resolve(srcOpt) : join(root, id, 'src');
const srcArgs = srcOpt ? ['--src', srcDir] : [];
const node = (tool, args, quiet) => execFileSync(process.execPath, [join(root, 'tools', tool), id, ...args, ...srcArgs], { encoding: 'utf8', stdio: quiet ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'pipe', 'inherit'], maxBuffer: 64 << 20 });
const say = (s) => console.log(s);

// Reads the table: one "<section start> => <file.ts>" per line.
// "types => x.ts" takes every type; "name <name> => x.ts" sends one part.
const planDoc = join(root, 'docs', 'plans', `${id}-split.md`);
if (!existsSync(planDoc)) { console.error(`no plan: ${planDoc}`); process.exit(1); }
const block = readFileSync(planDoc, 'utf8').match(/```split\n([\s\S]*?)```/);
if (!block) { console.error(`no \`\`\`split block in ${planDoc}`); process.exit(1); }
const bySection = []; const byName = new Map(); let typesTo = null;
for (const raw of block[1].split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const m = line.match(/^(.*?)\s*=>\s*(\S+\.ts)$/);
  if (!m) { console.error(`plan line not understood: ${line}`); process.exit(1); }
  if (m[1] === 'types') typesTo = m[2];
  else if (m[1].startsWith('name ')) byName.set(m[1].slice(5).trim(), m[2]);
  else bySection.push([m[1], m[2]]);
}

// Stops before it changes a file that has changes of its own.
if (!srcOpt && !dry) {
  const dirty = execFileSync('git', ['status', '--porcelain', '--', `${id}/src`], { encoding: 'utf8' }).trim();
  if (dirty) { console.error(`${id}/src has changes that are not committed:\n${dirty}\nCommit them or put them back, then run again.`); process.exit(1); }
}
const restore = () => {
  if (keep || srcOpt) { say(keep ? 'The files stay as they are (--keep).' : 'The trial files stay as they are.'); return; }
  execFileSync('git', ['checkout', '--', `${id}/src`]);
  execFileSync('git', ['clean', '-fdq', '--', `${id}/src`]);
  say(`${id}/src is back as it was.`);
};
const stop = (msg) => { console.error('\nsplitplan: STOP. ' + msg); restore(); process.exit(1); };

// Gives each part its file from the table, from the map of the untouched main.ts.
const map = JSON.parse(node('splitmap.mjs', ['--json'], true));
const fileOf = new Map();
const unplaced = new Map();
const sectionFile = (sec) => { let best = null; for (const [k, f] of bySection) if (sec.startsWith(k) && (!best || k.length > best[0].length)) best = [k, f]; return best?.[1]; };
for (const it of map.items) {
  if (it.kind === 'import' || it.kind === 'run' || it.kind === 'let' || (it.kind === 'const' && !it.static)) continue;
  for (const n of it.names) {
    const f = byName.get(n) || (it.kind === 'type' && typesTo) || sectionFile(it.section);
    if (f) fileOf.set(n, f); else unplaced.set(it.section, (unplaced.get(it.section) || 0) + it.lines);
  }
}
// A value that one file reads at load from another goes to the leaf file, with all it reads.
// The leaf imports no other module file, so it always runs first.
const leafTo = bySection.find(([k]) => k === 'leaf')?.[1] || 'values.ts';
const fileOfItem = (it) => fileOf.get(it.names[0]);
const leaf = new Set(); const stuck = [];
const pull = (i) => {
  if (leaf.has(i)) return;
  const it = map.items[i];
  if (it.phase !== '1') { stuck.push(it.names[0]); return; }
  leaf.add(i); it.depIdx.forEach(pull);
};
for (const it of map.items) {
  if (!it.names.length || !fileOfItem(it)) continue;
  for (const d of it.loadIdx) { const t = map.items[d]; if (fileOfItem(t) && fileOfItem(t) !== fileOfItem(it)) pull(d); }
}
if (stuck.length) { console.error(`These parts are read at load across files but cannot go to ${leafTo}: ${[...new Set(stuck)].join(', ')}. Tell Claude.`); process.exit(1); }
for (const i of leaf) for (const n of map.items[i].names) if (fileOf.has(n) && !byName.has(n)) fileOf.set(n, leafTo);
if (leaf.size) say(`${leaf.size} parts go to ${leafTo}: other files read them at load.`);
if (unplaced.size) { console.error('These sections have no file in the table:'); for (const [s, l] of unplaced) console.error(`  ${s} (${l} lines)`); process.exit(1); }
say(`splitplan ${id}: ${fileOf.size} parts go to ${new Set(fileOf.values()).size} files.`);

// Moves every part that the map marks phase 1, file by file.
function moveReady(step, phases) {
  const m = JSON.parse(node('splitmap.mjs', ['--json'], true));
  const ready = m.items.filter(it => phases.includes(it.phase) && it.names.length && !it.writes.length && it.names.every(n => fileOf.has(n)));
  const groups = new Map();
  for (const it of ready) for (const n of it.names) { const f = fileOf.get(n); if (!f) continue; if (!groups.has(f)) groups.set(f, []); if (!groups.get(f).includes(n)) groups.get(f).push(n); }
  const moves = [...groups].map(([to, names]) => ({ to, names }));
  if (!moves.length) { say(`${step}: nothing to move.`); return m; }
  const planFile = join(tmpdir(), `splitplan-${id}-${process.pid}.json`);
  writeFileSync(planFile, JSON.stringify(moves));
  say(`${step}: ${ready.reduce((a, it) => a + it.names.length, 0)} parts to ${moves.length} files.`);
  if (dry) { for (const mv of moves) say(`  ${mv.to}: ${mv.names.join(' ')}`); return m; }
  try { node('splitmove.mjs', ['--plan', planFile], true); } catch (e) { stop(`${step} failed:\n${e.stderr || e.message}`); }
  return null;
}
function check(step) {
  if (dry) return;
  try { say(node('splitcmp.mjs', [], true).trim().split('\n').pop()); } catch (e) { stop(`splitcmp after ${step}:\n${e.stdout || ''}${e.stderr || ''}`); }
  const cfg = srcOpt ? join(dirname(srcDir), 'tsconfig.json') : join(root, id, 'tsconfig.json');
  try { execFileSync(join(root, 'node_modules', '.bin', 'tsc'), ['-p', cfg, '--noEmit'], { encoding: 'utf8' }); say('tsc: 0 errors'); } catch (e) { stop(`tsc after ${step}:\n${(e.stdout || '').split('\n').slice(0, 30).join('\n')}`); }
}

// Step 1 moves the parts that need nothing from main.ts.
moveReady('Step 1 (phase 1)', ['1']);
check('step 1');

// Step 2 puts on the state object each let that a part leaving main.ts writes.
// A value a module only reads stays in main.ts; the module imports it.
const m2 = JSON.parse(node('splitmap.mjs', ['--json'], true));
const need = new Set();
for (const it of m2.items) if (it.phase === '2' && it.names.some(n => fileOf.has(n))) it.writes.forEach(w => need.add(w));
say(`Step 2 (state): ${need.size} lets to the state object.`);
if (dry) say('  ' + [...need].join(' '));
else if (need.size) { try { node('splitmove.mjs', ['--state', ...need], true); } catch (e) { stop(`step 2 failed:\n${e.stderr || e.message}`); } }
check('step 2');

// Step 3 moves the rest: the parts that the state object set free.
if (!dry) {
  moveReady('Step 3 (phase 2)', ['1', '2']);
  check('step 3');
  const left = JSON.parse(node('splitmap.mjs', ['--json'], true)).items.filter(it => (it.phase === '1' || it.phase === '2') && it.names.some(n => fileOf.has(n)));
  if (left.length) stop(`these parts are still in main.ts: ${left.flatMap(it => it.names).join(', ')}. Add them to the table.`);
  say(`Done. Next: npm run build, then the checks in docs/reference/split-tool.md.`);
} else say('Step 3 (phase 2): runs after step 2 for real (not in --dry).');
