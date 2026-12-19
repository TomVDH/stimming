// The load report: states, causes and regressions for a run.
// Usage: node tools/loadreport.mjs <run.tsv> [--base <run.tsv>] [--write]
// Plan: docs/plans/fast/bench.md, Task A3.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadScope } from '../loadbench/scope.js';

const TARGET = 3000, PASS = 5000;
const GROWTH = 1.25, MIN_STEP = 1000, BUSY_SHARE = 0.05;
const STATES = ['target', 'pass', 'slow', 'noisy', 'unmarked', 'failed'];

// A row is cut when a cell is not a number, or the producer's noisy flag is empty.
function readRow(columns, cells) {
  const row = {};
  for (let i = 0; i < columns.length; i++) {
    const k = columns[i], c = cells[i];
    if (k === 'id') { row.id = c; continue; }
    if (c === '') { if (k === 'noisy') return null; row[k] = null; continue; }
    const v = Number(c);
    if (!Number.isFinite(v)) return null;
    row[k] = v;
  }
  return row;
}

export function parseRun(text) {
  const meta = {}, rows = new Map();
  let columns = null;
  for (const raw of text.split('\n')) {
    const ln = raw.replace(/\r$/, '');
    if (!ln) continue;
    if (ln.startsWith('#')) {
      if (Object.keys(meta).length) continue;
      const [head, gpu] = ln.slice(1).split(/ gpu=(.*)/s);
      for (const m of head.matchAll(/(\w+)=(\S*)/g)) meta[m[1]] = m[2];
      if (gpu !== undefined) meta.gpu = gpu;
      continue;
    }
    const cells = ln.split('\t');
    if (!columns) { if (cells[0] === 'id') columns = cells; continue; }
    if (cells[0] === 'id') continue;
    const row = cells.length === columns.length ? readRow(columns, cells) : null;
    if (row) rows.set(row.id, row);
    else rows.delete(cells[0]);
  }
  return { meta, rows };
}

export function stateOf(r) {
  if (r.fail) return 'failed';
  if (r.ff == null) return 'unmarked';
  if (r.ff <= TARGET) return 'target';
  if (r.noisy) return 'noisy';
  return r.ff <= PASS ? 'pass' : 'slow';
}

// Time in a part counts when it fills over half of ff.
// A toy that never asks for link status has no linkEnd: its link time stands in.
// Driver calls block the main thread, so cpu is block without them.
export function causeOf(r) {
  if (r.ff == null) return null;
  if (r.ff <= TARGET) return 'ok';
  const big = ms => (ms ?? 0) > r.ff / 2;
  if (big((r.linkEnd ?? 0) - (r.linkStart ?? 0)) || big(r.link)) return 'shader';
  if (big((r.draw ?? 0) + (r.read ?? 0))) return 'driver';
  if (big((r.block ?? 0) - (r.link ?? 0) - (r.draw ?? 0) - (r.read ?? 0) - (r.tex ?? 0))) return 'cpu';
  if (big(r.assetEnd)) return 'assets';
  return 'network';
}

export function regressions(base, next) {
  const out = [];
  for (const [id, n] of next) {
    const b = base.get(id);
    if (!b || b.ff == null || b.fail || n.noisy) continue;
    const to = n.fail ? null : n.ff;
    if (to == null) out.push({ id, from: b.ff, to: null });
    else if (to > b.ff * GROWTH && to - b.ff > MIN_STEP) out.push({ id, from: b.ff, to });
  }
  return out;
}

const pct = (n, total) => (total ? Math.floor((100 * n) / total) : 0);
const rank = s => (s === 'failed' ? 0 : s === 'unmarked' ? 1 : 2);

export function scoreboard(meta, rows, scope, beans = {}) {
  const items = scope.map(t => {
    const r = rows.get(t.id);
    const state = r ? stateOf(r) : 'missing';
    return { ...t, r, state, cause: (r && state !== 'failed' && causeOf(r)) || '-' };
  });
  const states = items.some(i => i.state === 'missing') ? [...STATES, 'missing'] : STATES;
  const count = (state, shelf) => items.filter(i => i.state === state && i.shelf === shelf).length;
  const n = state => items.filter(i => i.state === state).length;
  const out = ['# Load scoreboard', ''];
  out.push(`Run: mode=${meta.mode} date=${meta.date} commit=${meta.commit} cap=${meta.cap}`);
  out.push(`GPU: ${meta.gpu ?? ''}`, '');
  out.push('| State | Main | Slate |', '|---|---|---|');
  for (const s of states) out.push(`| ${s} | ${count(s, 'main')} | ${count(s, 'slate')} |`);
  out.push('');
  out.push(`Pass at 5 s: ${pct(n('target') + n('pass'), items.length)}%`);
  out.push(`Target at 3 s: ${pct(n('target'), items.length)}%`);
  out.push('');
  out.push('Percents count every toy in scope. Noisy, unmarked and failed toys count as not passing.', '');
  out.push('| Toy | Tier | Shelf | ms | State | Cause | Bean |', '|---|---|---|---|---|---|---|');
  items.sort((a, b) => rank(a.state) - rank(b.state) || (b.r?.ff ?? 0) - (a.r?.ff ?? 0) || (a.id < b.id ? -1 : 1));
  for (const i of items) {
    out.push(`| ${i.id} | ${i.tier ?? '-'} | ${i.shelf} | ${i.r?.ff ?? '-'} | ${i.state} | ${i.cause} | ${beans[i.id] ?? '-'} |`);
  }
  return out.join('\n') + '\n';
}

export function main(argv) {
  const files = [];
  let base = null, write = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--write') write = true;
    else if (a === '--base') { base = argv[++i]; if (!base) return usage('--base needs a file'); }
    else if (a.startsWith('--')) return usage(`unknown option ${a}`);
    else files.push(a);
  }
  if (files.length !== 1) return usage('give one run file');
  const root = new URL('../', import.meta.url);
  let run, old = null;
  try {
    run = parseRun(readFileSync(files[0], 'utf8'));
    if (base) old = parseRun(readFileSync(base, 'utf8'));
  } catch (e) { return usage(e.message); }
  const toys = JSON.parse(readFileSync(new URL('toys.json', root), 'utf8'));
  const scope = loadScope(toys, id => existsSync(new URL(`${id}/index.html`, root)));
  const problems = [];
  if (!run.meta.mode) problems.push('the run has no mode in its header');
  if (old && !old.rows.size) problems.push('the base file has no rows');
  const missing = scope.filter(t => !run.rows.has(t.id)).map(t => t.id);
  if (missing.length) problems.push(`missing ${missing.length} toys: ${missing.join(' ')}`);
  if (old && old.rows.size && old.meta.mode !== run.meta.mode) problems.push(`mode mismatch: base is ${old.meta.mode}, run is ${run.meta.mode}`);
  else if (old && old.rows.size) {
    for (const g of regressions(old.rows, run.rows)) problems.push(`regression ${g.id}: ${g.from} to ${g.to ?? 'none'}`);
  }
  const busy = [...run.rows.values()].filter(r => r.noisy).map(r => r.id);
  if (write && busy.length > run.rows.size * BUSY_SHARE) problems.push(`busy PC: ${busy.length} of ${run.rows.size} rows noisy: ${busy.join(' ')}`);
  if (problems.length) { console.error(problems.join('\n')); return 1; }
  const beansFile = new URL('docs/perf/beans.json', root);
  const beans = existsSync(beansFile) ? JSON.parse(readFileSync(beansFile, 'utf8')) : {};
  const text = scoreboard(run.meta, run.rows, scope, beans);
  if (write) {
    mkdirSync(new URL('docs/perf/', root), { recursive: true });
    writeFileSync(new URL('docs/perf/SCOREBOARD.md', root), text);
  } else console.log(text);
  return 0;
}

function usage(why) {
  console.error(`${why}\nUsage: node tools/loadreport.mjs <run.tsv> [--base <run.tsv>] [--write]`);
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
