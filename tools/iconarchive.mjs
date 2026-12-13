// Writes icons/archive/unchosen.json: every icon a picked toy did not choose, in one flat list.
// Run from the repo root, with the dev server up:
//   npx -y -p playwright@1.63.0 node tools/iconarchive.mjs
// A toy with no pick keeps its rounds and stays out of the list (Tom, 2026-12-12).
// The gallery cards come from script, so a browser reads them, as the desk's Icon tab does.
//
// Env:
//   ARCHIVE_BASE  page root (default: this checkout under http://localhost:8000)
//   PLAYWRIGHT    a playwright folder, when npx does not resolve it (Windows)

import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT, base, playwright } from './capture.mjs';

const BASE = base(process.env.ARCHIVE_BASE);
const { chromium } = process.env.PLAYWRIGHT ? createRequire(import.meta.url)(process.env.PLAYWRIGHT) : await playwright('iconarchive.mjs');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/icons/rounds.json`);

const list = await page.evaluate(async () => {
  const IC = new URL('./', location.href).href;
  const get = (u, as) => fetch(IC + u, { cache: 'no-store' }).then(r => (r.ok ? r[as]() : null)).catch(() => null);
  const [sheet, rounds, picks, menu, lab, toys] = await Promise.all([
    get('sheet.html', 'text'), get('rounds.json', 'json'), get('picks.json', 'json'),
    get('history/menu.json', 'json'), get('index.html', 'text'), fetch(new URL('../toys.json', IC)).then(r => r.json()),
  ]);
  // The sheet's GALLERY literal ends at the first "\n};".
  let gallery = {};
  try { gallery = Function(`return ${sheet.match(/const GALLERY = (\{[\s\S]*?\n\});/)[1]}`)(); } catch { gallery = {}; }
  const ALIAS = { vent: 'deepvent' };
  const P = picks.toys;
  const roundsOf = id => [...new Set([...(rounds.rounds[id] || []), ...[gallery[id] ?? []].flat()].map(String))];
  // Star Chart's spike page has no cards; its pick stays as it is.
  const ids = [...new Set([...Object.keys(rounds.rounds), ...Object.keys(gallery)])]
    .filter(id => toys[id] && id !== 'starchart' && roundsOf(id).length && P[id]?.pick);
  const nm = id => toys[id]?.name || id;

  // The Icon tab's card finder, word for word: accesslab/panels/icons.js, cardsIn.
  const cardsIn = (doc, id, r) => {
    const toyOf = sec => { const first = sec.querySelector('.dir'); const t = sec.id?.replace(/^row-/, '') || (first?.id || first?.dataset.key || '').split('-')[0]; return ALIAS[t] || t; };
    const secs = [...doc.querySelectorAll('section')].filter(sec => sec.querySelector('.dir') && toyOf(sec) === id);
    if (secs.length) return secs.flatMap(sec => [...sec.querySelectorAll('.dir')]);
    if (String(r).replace(/-\d+$/, '') !== id && ALIAS[String(r).replace(/-\d+$/, '')] !== id) return [];
    const dirs = [...doc.querySelectorAll('.dir')];
    return dirs.length ? dirs : [...doc.querySelectorAll('#sheet .r')];
  };
  const docs = {};
  const open = async r => {
    const src = await get(`spike-${r}.html`, 'text');
    if (!src) return null;
    const f = document.createElement('iframe');
    f.style.cssText = 'position: fixed; left: -3000px; width: 1280px; height: 800px';
    f.srcdoc = src.replace(/<head>/i, `<head><base href="${IC}">`);
    document.body.append(f);
    await new Promise(res => {
      const t0 = performance.now();
      const poll = setInterval(() => {
        if (!f.contentDocument?.querySelector('.t128 svg, .s128 svg') && performance.now() - t0 < 8000) return;
        clearInterval(poll);
        setTimeout(res, 300);
      }, 80);
    });
    return f.contentDocument;
  };
  const all = [...new Set(ids.flatMap(roundsOf))];
  for (let i = 0; i < all.length; i += 6) await Promise.all(all.slice(i, i + 6).map(async r => { docs[r] = await open(r); }));

  const out = [];
  for (const id of ids) {
    const p = P[id];
    // A pick with no spike sits in the newest round, as on the desk's Icon tab.
    const at = String(p.spike ?? roundsOf(id).at(-1));
    for (const r of roundsOf(id)) {
      const doc = docs[r];
      if (!doc) continue;
      for (const card of cardsIn(doc, id, r)) {
        const l = (card.querySelector('b')?.textContent || card.querySelector('.lab, i, span')?.textContent || '').trim();
        if (!card.querySelector('.t128, .s128') || !l || /^current$/i.test(l)) continue;
        if (p.pick !== 'Current' && p.pick.toLowerCase() === l.toLowerCase() && r === at) continue;
        const name = [...card.querySelectorAll('header span, header i, .lab span')].map(n => n.textContent).join(' ').replace(/^[\s·]+/, '').trim();
        out.push({ key: `${id}-${l.toLowerCase()}@${r}`, toy: id, kind: 'round', round: r, label: l, name: `${nm(id)} · ${/^\d+$/.test(r) ? `spike ${r}` : r} · ${l}${name ? ` · ${name}` : ''}` });
      }
    }
    (menu.tiles[id] || []).forEach((t, i) => {
      const d = new Date(`${t.from}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      out.push({ key: `${id}-menu${i + 1}@menu`, toy: id, kind: 'menu', file: t.file, page: t.page || '', name: `${nm(id)} · Menu ${i + 1} · ${d}` });
    });
  }
  // The icon lab page holds the first directions; each figure names its toy.
  const labDoc = new DOMParser().parseFromString(lab || '', 'text/html');
  for (const sec of labDoc.querySelectorAll('section')) {
    const set = sec.querySelector('h2')?.textContent?.trim();
    for (const fig of sec.querySelectorAll('figure')) {
      const cap = fig.querySelector('figcaption')?.textContent?.trim() || '';
      const id = ({ 'Domino run': 'domino' })[cap] || Object.entries(toys).find(([, t]) => t.name === cap)?.[0] || cap.toLowerCase();
      if (set && fig.querySelector('svg') && ids.includes(id)) out.push({ key: `${id}-${set.toLowerCase().replace(/\W+/g, '-')}@lab`, toy: id, kind: 'lab', set, cap, name: `${nm(id)} · Icon lab · ${set}` });
    }
  }
  return { toys: ids, out };
});
await browser.close();

const file = join(ROOT, 'icons', 'archive', 'unchosen.json');
const doc = {
  date: new Date().toISOString().slice(0, 10),
  by: 'Tom',
  note: 'Every icon a picked toy did not choose, one flat list. Each keeps its name. A toy with no pick keeps its rounds. Write it with tools/iconarchive.mjs.',
  toys: list.toys,
  icons: list.out,
};
writeFileSync(file, `${JSON.stringify(doc, null, 1)}\n`);
console.log(`iconarchive: ${list.out.length} icons of ${list.toys.length} toys -> icons/archive/unchosen.json`);
