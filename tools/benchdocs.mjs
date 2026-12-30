// Writes docs/reference/modules.md: every Shader bench card, from its front and the systems.
// Run it after a front, a card or a system changes. --check fails when the file is out of date.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BENCH, FAMILIES } from '../shaderbench/cards.js';
import { SYSTEMS, wiringOf } from '../shaderbench/wiring.js';

const root = fileURLToPath(new URL('..', import.meta.url)), file = `${root}docs/reference/modules.md`;
// A table cell holds no bar and no line break.
const cell = t => String(t).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
const list = a => a.join(', ') || 'none';
// A row's range and default, in the unit the card shows.
const shown = (card, k, v) => {
  const names = card.names?.[k], u = card.units?.[k] ?? card.fx?.units?.[k];
  if (names && Number.isInteger(v) && names[v] !== undefined) return names[v];
  if (typeof v !== 'number') return String(v);
  return u ? `${+(v * u[0]).toFixed(u[2] ?? 2)}${u[1]}` : String(+v.toFixed(4));
};

/** The text of the reference. */
export function benchDocs() {
  const out = ['# Shader bench modules', ''];
  out.push('Written by `node tools/benchdocs.mjs` from the fronts (`shared/*-fx.ts`), the cards (`shaderbench/cards.js`) and the systems. Do not edit by hand.');
  out.push('How to use a module, with code: `docs/reference/shader-bench.md`. Who uses it: `docs/reference/shader-use.md`.', '');
  out.push('## Systems', '');
  for (const s of SYSTEMS) {
    out.push(`### ${s.name}`, '', `File: \`shared/system-${s.id}.ts\`. Roots: ${list(s.roots.map(r => `\`${r}\``))}.`, '');
    if (s.order) out.push(`Pass order, from the scene to the screen: ${s.order.join(', ')}.`, '');
    if (s.gives) out.push(`The system adds: ${list(s.gives.map(g => `\`${g}\``))}.`, '');
    out.push('| Module | Role in the system | Line to join it |', '|---|---|---|');
    for (const id of s.modules) out.push(`| ${id} | ${s.drivers.includes(id) ? 'driver' : 'module'} | ${cell((s.use[id] ?? []).map(l => `\`${l}\``).join(' '))} |`);
    out.push('');
  }
  for (const [fam, name] of [...FAMILIES, ['', 'Other']]) {
    const cards = Object.entries(BENCH).filter(([, c]) => (FAMILIES.some(f => f[0] === c.family) ? c.family : '') === fam);
    if (!cards.length) continue;
    out.push(`## ${name}`, '');
    for (const [id, c] of cards) {
      const w = wiringOf(id, BENCH), b = c.fx?.backends;
      out.push(`### ${c.name}`, '');
      out.push(`Card: [\`shaderbench/?m=${id}\`](../../shaderbench/?m=${id}). Files: ${list([...new Set([...(b ? [b.webgpu, b.webgl2] : []), c.file, ...(c.also ?? [])])].map(f => `\`shared/${f}\``))}.`);
      if (b) out.push(`Backends: WebGPU \`${b.webgpu}\`, WebGL2 \`${b.webgl2}\`.`);
      if (c.scene) out.push(`Scene: ${c.scene}.`);
      if (w) {
        out.push(`Role: ${list(w.roles)}. Systems: ${list(w.systems.map(s => s.name))}.`);
        if (w.takes.length) out.push(`Takes: ${list(w.takes.map(t => `\`${t.signal}\``))}.`);
        if (w.gives.length) out.push(`Gives: ${list(w.gives.map(g => `\`${g.signal}\``))}.`);
        if (w.partners.length) out.push(`Works with: ${list(w.partners.map(p => p.name))}.`);
      }
      out.push('');
      // The module's own knobs are the front's rows; the card may add scene knobs.
      const rows = c.fx?.rows ?? [];
      if (rows.length) {
        out.push('| Knob | Key | Low | High | Default | Tip |', '|---|---|---|---|---|---|');
        for (const [k, label, lo, hi, , def, tip] of rows) out.push(`| ${cell(label)} | \`${k}\` | ${cell(shown(c, k, lo))} | ${cell(shown(c, k, hi))} | ${cell(shown(c, k, def))} | ${cell(tip ?? '')} |`);
        out.push('');
      }
    }
  }
  return out.join('\n').replace(/\n+$/, '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = benchDocs();
  if (process.argv.includes('--check')) {
    if ((fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '') !== text) { console.error('docs/reference/modules.md is out of date: run node tools/benchdocs.mjs'); process.exit(1); }
  } else { fs.writeFileSync(file, text); console.log(`wrote docs/reference/modules.md (${text.split('\n').length} lines)`); }
}
