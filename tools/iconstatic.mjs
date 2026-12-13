#!/usr/bin/env node
// Saves every menu icon at rest as a static SVG, for pages that paint before the live icon loads.
// Output: shared/menu/icons/static/<id>.svg, one file per icon module, and index.json, the ids.
// Each file carries the defs it paints with, so it draws alone, inline or as an image.
//
// Run from the repo root, with the dev server up (npm run dev, or python3 -m http.server 8000):
//
//   npx -y -p playwright@1.63.0 node tools/iconstatic.mjs
//
// Run it again after an icon module changes.
//
// Environment:
//   ICONS_BASE  page root (default: this checkout under http://localhost:8000)
//   ICONS_GSAP  a local folder with the GSAP files, where the CDN cannot be reached

import { mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, base, playwright } from './capture.mjs';

const OUT = join(ROOT, 'shared', 'menu', 'icons', 'static');
// The page colour, for var(--bg) where no page sets it.
const BG = 'oklch(0.16 0.012 275)';
const BASE = base(process.env.ICONS_BASE);
const GSAP = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/';
// The icon list is all.js, read as text, as the series page reads it.
const ids = [...readFileSync(join(ROOT, 'shared', 'menu', 'icons', 'all.js'), 'utf8').matchAll(/from '\.\/([\w-]+)\.js'/g)].map(m => m[1]);

// A blank page under the site root, so the icon modules import by their own paths.
const HARNESS = `${BASE}/shared/menu/icons/__static.html`;
const PAGE = `<!doctype html><meta charset="utf-8"><body>
<script src="${GSAP}gsap.min.js"></script><script src="${GSAP}MorphSVGPlugin.min.js"></script>
<script type="module">
import { mountIcon } from './mount.js';
// Every icon mounts at once, then all settle together, then each is read at rest.
window.snap = async ids => {
  const boxes = {}, failed = {};
  await Promise.all(ids.map(async id => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const box = document.createElement('div');
    box.className = 'toy';
    box.id = id;
    box.style.cssText = 'width: 128px; height: 128px; display: inline-block';
    box.append(svg);
    document.body.append(box);
    try { await mountIcon(svg, id); boxes[id] = svg; } catch (e) { failed[id] = String(e.message || e); }
  }));
  // A second lets any first tween reach its rest.
  await new Promise(r => setTimeout(r, 1500));
  const out = {};
  for (const [id, svg] of Object.entries(boxes)) {
    // Each url(#x) or href="#x" the icon does not hold itself comes from the page defs.
    const own = new Set([...svg.querySelectorAll('[id]')].map(n => n.id));
    const need = new Set();
    const walk = html => { for (const m of html.matchAll(/(?:url\\(#|href="#)([\\w-]+)/g)) if (!own.has(m[1]) && !need.has(m[1])) { need.add(m[1]); const n = document.getElementById(m[1]); if (n) walk(n.outerHTML); } };
    walk(svg.innerHTML);
    const defs = [...need].map(k => document.getElementById(k)?.outerHTML).filter(Boolean).join('');
    out[id] = { viewBox: svg.getAttribute('viewBox') || '0 0 128 128', markup: (defs ? '<defs>' + defs + '</defs>' : '') + svg.innerHTML };
  }
  return { out, failed };
};
window.ready = true;
</script>`;

const { chromium } = await playwright('iconstatic');
const browser = await chromium.launch();
const page = await browser.newPage({ colorScheme: 'dark' });
if (process.env.ICONS_GSAP) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/gsap\/3\.13\.0\/(.+)$/, r => r.fulfill({ path: join(process.env.ICONS_GSAP, r.request().url().split('/').pop()), contentType: 'application/javascript' }));
await page.route(HARNESS, r => r.fulfill({ body: PAGE, contentType: 'text/html' }));
await page.goto(HARNESS);
await page.waitForFunction(() => window.ready);

const { out, failed: why } = await page.evaluate(ids => window.snap(ids), ids);
const failed = Object.entries(why).map(([id, m]) => `${id}: ${m}`);
await browser.close();
mkdirSync(OUT, { recursive: true });
// A file whose icon module is gone is removed.
for (const f of readdirSync(OUT)) if (f.endsWith('.svg') && !(f.slice(0, -4) in out)) unlinkSync(join(OUT, f));
let bytes = 0;
for (const [id, { viewBox, markup }] of Object.entries(out)) {
  // Two decimals are finer than a pixel and a visible colour step; comments and whitespace between tags go.
  const body = markup.replace(/(\d+\.\d\d)\d+/g, '$1').replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim().replaceAll('var(--bg)', `var(--bg, ${BG})`);
  const file = join(OUT, `${id}.svg`);
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" overflow="visible">${body}</svg>\n`);
  bytes += statSync(file).size;
}
// index.json lists every id with a static icon, so pages ask only for files that exist.
writeFileSync(join(OUT, 'index.json'), JSON.stringify(Object.keys(out).sort()) + '\n');
console.log(`iconstatic: ${Object.keys(out).length} icons, ${Math.round(bytes / 1024)} KB -> ${relative(ROOT, OUT)}/`);
if (failed.length) { console.log(`iconstatic: ${failed.length} failed`); failed.forEach(f => console.log('  ' + f)); process.exitCode = 1; }
