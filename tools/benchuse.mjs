// Writes docs/reference/shader-use.md: which toys use which Shader bench card.
// Run `node tools/stackaudit.mjs --write` first: this reads shaderbench/data.json.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BENCH } from '../shaderbench/cards.js';
import { SYSTEMS, wiringOf } from '../shaderbench/wiring.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const data = JSON.parse(fs.readFileSync(`${root}shaderbench/data.json`, 'utf8'));
const toys = JSON.parse(fs.readFileSync(`${root}toys.json`, 'utf8'));
const list = Object.entries(toys).map(([id, t]) => ({ id, ...t }));
const main = new Set(list.filter(t => t.version && !t.archived).map(t => t.id));
const nameOf = new Map(list.map(t => [t.id, t.name]));
const uniq = a => [...new Set(a)];
const names = ids => ids.map(id => nameOf.get(id) ?? id).sort().join(', ') || 'none';

// One row per card: every file of the card counts.
const rows = Object.entries(BENCH).map(([id, c]) => {
  const files = [c.file, ...(c.also ?? [])].map(f => data.files[f]).filter(Boolean);
  const loads = uniq(files.flatMap(f => f.users.map(u => u.id)));
  const calls = uniq(files.flatMap(f => f.sites.map(s => s.id)));
  const copies = uniq(files.flatMap(f => f.hand.map(h => h.id)));
  // The audit knows the call pattern of some modules only.
  return { id, c, loads, calls, copies, tracked: files.length > 0, sited: files.some(f => f.sites.length > 0) };
});
const onMain = ids => ids.filter(id => main.has(id));

// Toys with shader code of their own, by a plain text count.
const grep = pat => {
  try { return execFileSync('git', ['grep', '-c', '-E', pat, '--', '*.ts', '*.js', '*.html', ':!shared', ':!shaderbench', ':!tools', ':!tests', ':!docs', ':!*lab/*', ':!icons'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }); } catch { return ''; }
};
const own = new Map();
for (const line of grep('new THREE\\.ShaderMaterial|new ShaderMaterial|RawShaderMaterial|onBeforeCompile|gl\\.createShader|createShader\\(').split('\n')) {
  const m = line.match(/^([^/]+)\/.*:(\d+)$/);
  // A built .js beside its .ts source would count twice.
  if (m && !(line.includes('/src/') === false && fs.existsSync(`${root}${m[1]}/src`))) own.set(m[1], (own.get(m[1]) ?? 0) + +m[2]);
}
const ownMain = [...own].filter(([id]) => main.has(id)).sort((a, b) => b[1] - a[1]);

const out = [];
out.push('# Shader use: which toys use which card', '');
out.push(`Written by \`node tools/benchuse.mjs\` from \`shaderbench/data.json\` (${data.date}). Do not edit by hand.`);
out.push('Main shelf: a toy with a version that is not archived. The counts come from a text audit; treat them as leads.', '');
out.push('- **Calls it**: the toy calls the module in its own code. The audit knows the call pattern of some modules only; a dash means it cannot tell.');
out.push('- **Loads it**: the toy loads the file, directly or through another shared file. This number is always the larger one.');
out.push('- **Own copy**: the toy holds code that looks like this module\'s, written by hand. Debt to remove.', '');
out.push('## Cards by use', '');
out.push('| Card | Family | Calls it, main shelf | Calls it, all | Loads it, main shelf | Own copies |', '|---|---|---|---|---|---|');
for (const r of [...rows].sort((a, b) => onMain(b.loads).length - onMain(a.loads).length || b.loads.length - a.loads.length))
  out.push(`| [${r.c.name}](../../shaderbench/?m=${r.id}) | ${r.c.family} | ${r.sited ? onMain(r.calls).length : '\u2013'} | ${r.sited ? r.calls.length : '\u2013'} | ${r.tracked ? onMain(r.loads).length : 'not audited'} | ${r.copies.length} |`);
out.push('', '## Cards that few toys use', '', 'A card that two or fewer main-shelf toys load, or call where the audit can tell. Each needs a reason to stay: a toy that will use it, or a system it is part of.', '');
out.push('| Card | Main-shelf toys | Other toys | Part of |', '|---|---|---|---|');
for (const r of rows.filter(r => (r.sited ? onMain(r.calls) : onMain(r.loads)).length <= 2)) {
  const w = wiringOf(r.id, BENCH), ids = r.sited ? r.calls : r.loads;
  out.push(`| ${r.c.name} | ${names(onMain(ids))} | ${names(ids.filter(id => !main.has(id)))} | ${w?.systems.map(x => x.name).join(', ') || 'no system'} |`);
}
out.push('', '## Own copies still in toys', '', 'A toy named here draws a shared effect with its own code. Main-shelf toys only.', 'Clouds, Smoke and Fire share one search pattern, so their lists are the same: read them as one lead.', '');
out.push('| Card | Toys with an own copy |', '|---|---|');
for (const r of rows.filter(r => onMain(r.copies).length)) out.push(`| ${r.c.name} | ${names(onMain(r.copies))} |`);
out.push('', '## Toys with shader code of their own', '', 'Main-shelf toys by the count of hand-written shader materials and compiles in their folder. A high count is a lead for an effect that could move to `shared/`; it is not a verdict.', '');
out.push('| Toy | Count |', '|---|---|');
for (const [id, n] of ownMain.slice(0, 40)) out.push(`| ${nameOf.get(id) ?? id} | ${n} |`);
out.push('', '## How cards combine', '', 'A system is a named set of modules that work as one effect. A toy joins the modules it uses; the rest cost nothing.', '');
for (const s of SYSTEMS) {
  out.push(`### ${s.name} (\`shared/system-${s.id}.ts\`)`, '', `Drivers: ${s.drivers.join(', ')}. Modules: ${s.modules.join(', ')}.`, '');
  out.push('| Module | Takes | Gives |', '|---|---|---|');
  for (const [id, c] of Object.entries(BENCH)) {
    const w = wiringOf(id, BENCH);
    if (w?.systems.some(x => x.id === s.id)) out.push(`| ${c.name} | ${w.takes.map(t => t.signal).join(', ') || 'nothing'} | ${w.gives.map(g => g.signal).join(', ') || 'nothing'} |`);
  }
  out.push('');
}
out.push('### Cards outside a system', '', 'No system joins these yet. The table holds what each front states: its role, the scene values it takes, and the modules it works with.', '');
out.push('| Card | Role | Takes | Works with |', '|---|---|---|---|');
for (const r of rows) {
  const w = wiringOf(r.id, BENCH);
  if (w && !w.systems.length) out.push(`| ${r.c.name} | ${w.roles.join(', ')} | ${w.takes.map(t => t.signal).join(', ') || 'nothing'} | ${w.partners.map(p => p.name).join(', ') || 'no other module'} |`);
}
const loose = rows.filter(r => !wiringOf(r.id, BENCH)).map(r => r.c.name);
out.push('', loose.length ? `No wiring yet: ${loose.join(', ')}.` : 'Every card states its wiring.', '');
out.push('Planned systems, each on Tom\'s yes: Smoke, gas and fire (explosions); Picture chain; Wet pane; Sea.', '');
fs.mkdirSync(`${root}docs/reference`, { recursive: true });
fs.writeFileSync(`${root}docs/reference/shader-use.md`, out.join('\n'));
console.log(`docs/reference/shader-use.md: ${rows.length} cards`);
