// @ts-check
// Annex panel: the content zone under any toy, ported from annexlab/round2.html into the desk.
// One driver value, --p, runs from 0 (the toy) to 1 (the content zone) inside the scrollable frame.
import { inkOf, flagsHTML, techHTML, REC } from '../access-data.js';

const ROOT = new URL('../../', import.meta.url).href;

const STYLE = `
.ax-wrap { display: grid; gap: 10px; }
/* Controls: one group; each row is a label column and a Bar v3 word row. */
.ax-wrap { --ax-chrome: 220px; --ax-h: max(480px, calc(100svh - 48px - var(--ax-chrome))); }
.ax-ctl { display: grid; }
.ax-row { display: grid; grid-template-columns: 92px minmax(0, 1fr); align-items: start; column-gap: 12px; padding: 3px 0; }
.ax-row + .ax-row { border-top: 1px solid var(--line); }
.ax-row > .lab { padding-top: 12px; font: 800 10px/1 var(--slab); letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
.ax-row > .bar { min-width: 0; }
.ax-row > .bar .w { height: 34px; }
.ax-ctl .lab-i { padding: 0 4px 0 11px; font: 800 10px/1 var(--slab); letter-spacing: 0.14em; color: var(--muted); }
@media (max-width: 599px) {
  .ax-row { grid-template-columns: minmax(0, 1fr); padding: 8px 0 4px; }
  .ax-row > .lab { padding-top: 0; }
  .ax-row > .bar { margin-top: 2px; }
}
.ax-wrap[data-view="sheet"] :is(.ax-row:not(.r-view), .ax-frame, .ax-judge) { display: none; }
.ax-wrap[data-view="live"] .ax-sheet { display: none; }

/* Viewport frame: holds the scrollable annex and the pinned back chip. */
.ax-frame { position: relative; border-radius: 18px; overflow: hidden; background: var(--bg); box-shadow: 0 0 0 1px var(--line); }
/* The annex sizes from the frame, never from the desk window. */
.ax-frame { container: ax / inline-size; width: var(--aw, 100%); margin-inline: auto; zoom: var(--z, 1); }
.ax-vp {
  --p: 0; --vh: 620px; --lip: 14px;
  --ax-accent: var(--acc-ink, oklch(0.9 0.07 200));
  --ax-series: oklch(0.88 0.1 200);
  --ax-ink: oklch(0.16 0.012 275);
  --ax-read: oklch(0.87 0.01 275);
  --ax-surface: oklch(0.2 0.014 275);
  --ax-stage: oklch(0.1 0.012 275);
  --ax-gutter: clamp(20px, 5cqw, 56px);
  --ax-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ax-emblem: none;
  position: relative; height: calc(var(--ax-h) / var(--z, 1)); overflow-y: auto; overflow-x: clip;
  background: var(--bg); color: var(--fg); scrollbar-color: var(--line) var(--bg);
}
body.ax-full { overflow: hidden; }
body.ax-full .ax-frame { position: fixed; inset: 0; z-index: 90; border-radius: 0; box-shadow: none; width: auto; zoom: 1; }
body.ax-full .ax-vp { height: 100svh; }
/* Full screen: the lab controls are a Signal bar at the top (shared/signal.css). */
body.ax-full .ax-ctl { position: fixed; left: 0; right: 0; top: 0; z-index: 210; display: block; padding: 0; border: 0; border-radius: 0; pointer-events: none; }
.ax-ctl .ax-sgbar { position: relative; inset: auto; overflow: visible; border-radius: 0; z-index: auto; --acc-img: linear-gradient(var(--acc-ink), var(--acc-ink)); --acc-fill: var(--acc-img); }
.ax-ctl .ax-sgbar .sg-bar { position: relative; left: auto; right: auto; bottom: auto; margin: var(--pad) auto 0; }
.ax-ctl .ax-sgbar .sg-bar + .sg-bar { margin-top: 0; }
/* A strip at the top edge calls the bar back, also over the toy's frame. */
.ax-hot { position: fixed; left: 0; right: 0; top: 0; height: 14px; pointer-events: auto; }
body.ax-full .ax-ctl.bar-off .ax-sgbar { visibility: hidden; }
body.ax-full .ax-ctl:focus-within .ax-sgbar { visibility: visible; }
/* The docked placard owns the top edge. */
body.ax-full:has(.ax-vp[data-dir="e"]) .ax-ctl { top: 46px; }

.ax-vp ::selection { background: var(--ax-accent); color: var(--ax-ink); }
.ax-page { position: relative; min-height: 100%; }

/* ---------- the player ---------- */
.ax-scene { position: relative; height: var(--vh); }
.ax-stage { position: absolute; inset: 0 0 var(--lip) 0; overflow: hidden; background: var(--ax-stage); transform-origin: 50% 50%; }
.ax-still { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0.92; }
.ax-still[hidden] { display: none; }
.ax-stage iframe { position: absolute; inset: 0; display: block; width: 100%; height: 100%; border: 0; background: transparent; }
.ax-stage iframe[hidden] { display: none; }
/* A covered toy leaves the layout, so its frame stops drawing. */
.ax-stage iframe.asleep { display: none; }
.ax-stage-empty { position: absolute; inset: 0; display: grid; place-items: center; color: var(--muted); font: 800 12px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase; }
.ax-stage-empty[hidden] { display: none; }
.ax-shade { position: absolute; inset: 0; pointer-events: none; background: oklch(0.1 0.012 275); opacity: calc(var(--p) * var(--dim, 0.7)); }
.ax-vp.read .ax-stage { visibility: hidden; }

/* Sticky stage for fixed-stage transitions inside the scrollable viewport. */
.ax-vp:is([data-dir="g"], [data-dir="h"], [data-dir="s"], [data-dir="w"]):not(.rm) .ax-scene { position: sticky; top: 0; z-index: 1; }

/* ---------- the content zone ---------- */
.ax-annex { position: relative; z-index: 2; margin-top: calc(var(--lip) * -1); }
.ax-lip {
  position: relative; z-index: 4; display: flex; align-items: center; justify-content: center;
  width: 100%; height: var(--lip); padding: 0; border: 0; background: var(--bg); color: var(--muted); cursor: pointer;
  font: 500 12px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase;
}
.ax-lip svg { fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.ax-lip > * { display: none; }
.ax-body { position: relative; background: var(--bg); min-height: var(--vh); padding: clamp(44px, 7cqw, 88px) var(--ax-gutter) 0; }
.ax-body, .ax-body * { -webkit-user-select: text !important; user-select: text !important; }
.ax-col { max-width: 1040px; margin: 0 auto; }
.ax-annex :focus-visible, .ax-back:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--focus); border-radius: 4px; }

/* Title block: names left, facts right. */
.ax-title { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 300px); grid-template-areas: "names facts"; gap: 28px 56px; align-items: end; transform: translateY(calc((1 - var(--p)) * 40px)); }
.ax-title > div { grid-area: names; }
.ax-facts { grid-area: facts; }
.ax-title h1 { margin: 0; font-size: clamp(48px, 8cqw, 92px); font-weight: 700; letter-spacing: -0.04em; line-height: 0.92; }
.ax-nl { margin: 16px 0 0; font-size: clamp(18px, 2.2cqw, 26px); font-weight: 600; letter-spacing: -0.015em; line-height: 1.15; }
.ax-nl span { font-weight: 400; color: var(--muted); letter-spacing: 0; }
.ax-tag { margin: 22px 0 0; font-size: 17px; line-height: 1.4; }
.ax-tag span { display: block; color: var(--muted); }
.ax-facts { margin: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 18px; }
.ax-facts > div { display: contents; }
.ax-facts dt, .ax-facts dd { margin: 0; padding: 8px 0; border-top: 1px solid var(--line); }
.ax-facts dt { font: 500 11px/20px var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.ax-facts dd { font-size: 14px; line-height: 20px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ax-facts dd svg { width: 20px; height: 20px; flex: none; }
.ax-body a { color: var(--fg); text-decoration: underline; text-decoration-color: var(--ax-accent); text-decoration-thickness: 1.5px; text-underline-offset: 3px; }
.ax-body a:hover { color: var(--ax-accent); }

/* The Placard's docked part links. */
.ax-nav a { font: 500 12px/20px var(--slab); letter-spacing: 0.12em; text-transform: uppercase; text-decoration: none; color: var(--muted); }

/* Sections. */
/* A heading rail, then a reading column of 66 characters. */
.ax-sec { display: grid; grid-template-columns: minmax(140px, 1fr) minmax(0, 66ch); gap: 20px 56px; padding: clamp(48px, 7cqw, 88px) 0 0; scroll-margin-top: 56px; }
.ax-sec h2 { margin: 0; font-size: clamp(24px, 3cqw, 36px); font-weight: 700; letter-spacing: -0.025em; line-height: 1.05; text-wrap: balance; }
.ax-sec h2 + p { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: var(--muted); max-width: 30ch; }
.ax-prose p { margin: 0; font-size: 16px; line-height: 1.65; color: var(--ax-read); text-wrap: pretty; }
.ax-prose p + p { margin-top: 14px; }
.ax-matter > * + * { margin-top: 30px; }
.ax-fig { margin: 0; }
.ax-fig img, .ax-fig svg { display: block; width: 100%; height: auto; border-radius: 10px; background: var(--ax-surface); }
.ax-fig figcaption { margin-top: 10px; font-size: 13px; line-height: 1.45; color: var(--muted); max-width: 60ch; }
.ax-fig--wide { grid-column: 1 / -1; }
.ax-fig--pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.ax-fig--pair figcaption { grid-column: 1 / -1; margin-top: -6px; }
.ax-fig--draw svg { max-width: 440px; background: none; border-radius: 0; }
.ax-table { width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.45; }
.ax-table th, .ax-table td { padding: 9px 16px 9px 0; text-align: left; vertical-align: top; border-top: 1px solid var(--line); }
.ax-table thead th { border-top: 0; padding-top: 0; font: 500 11px/20px var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.ax-table td:first-child { width: 34%; font-weight: 600; }
.ax-table td { color: var(--ax-read); }
.ax-access-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; font: 800 12px/1 var(--slab); letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
.ax-access-row .acc-i { display: inline-flex; align-items: center; gap: 8px; color: var(--fg); }

/* Notes log. */
.ax-log { margin: 0; padding: 0; list-style: none; }
.ax-log li { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 4px 18px; padding: 12px 0; border-top: 1px solid var(--line); }
.ax-log time { font: 500 11px/22px var(--slab); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-variant-numeric: tabular-nums; }
.ax-log p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--ax-read); }
.ax-log b { color: var(--fg); font-weight: 600; }
.ax-log li[hidden] { display: none; }
.ax-more { margin-top: 12px; height: 32px; padding: 0 14px; border: 1px solid var(--line); border-radius: 999px; background: none; color: var(--fg); cursor: pointer; font: 600 13px/1 var(--sans); transition: border-color 0.2s ease, color 0.2s ease; }
.ax-more:hover { border-color: var(--ax-accent); color: var(--ax-accent); }

/* Also try: three sibling toys. */
.ax-try { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; border-top: 1px solid var(--line); }
.ax-body .ax-try button {
  appearance: none; border: 0; background: none; color: var(--fg); text-align: left; cursor: pointer; font: inherit;
  display: flex; align-items: center; gap: 14px; padding: 18px 18px 18px 0; border-bottom: 1px solid var(--line);
}
.ax-try i { flex: none; width: 42px; height: 42px; background: var(--muted); -webkit-mask: var(--e) center / contain no-repeat; mask: var(--e) center / contain no-repeat; mask-mode: luminance; transition: background-color 0.2s ease, transform 0.4s var(--ax-out); }
.ax-try button:hover i { background: var(--ax-accent); transform: rotate(-8deg) scale(1.08); }
.ax-try b { display: block; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.ax-try span span { display: block; font-size: 13px; color: var(--muted); }

.ax-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; margin-top: clamp(48px, 7cqw, 88px); padding: 18px 0 28px; border-top: 1px solid var(--line); font-size: 14px; }
.ax-foot span { flex: 1; }
.ax-play { display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px 0 10px; border: 0; border-radius: 999px; background: var(--ax-accent); color: var(--ax-ink); cursor: pointer; font: 700 13px/1 var(--sans); }
.ax-play svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

/* The way back: pinned to the frame's top-left once reading. */
.ax-back {
  position: absolute; z-index: 25; top: 12px; left: 12px;
  display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px 0 10px;
  border: 1px solid var(--line); border-radius: 999px; background: oklch(0.2 0.014 275 / 0.92); color: var(--fg); cursor: pointer;
  font: 700 13px/1 var(--sans);
  opacity: 0; transform: translateY(-8px); pointer-events: none; transition: opacity 0.3s ease, transform 0.5s var(--ax-out);
}
.ax-back svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ax-frame.read .ax-back { opacity: 1; transform: none; pointer-events: auto; }
.ax-frame.no-back .ax-back { display: none; }
.ax-back:hover { border-color: var(--ax-accent); color: var(--ax-accent); }

/* ---------- E · Placard ---------- */
.ax-vp[data-dir="e"] { --dim: 0.78; --lip: 46px; }
.ax-vp[data-dir="e"]:not(.rm) .ax-scene { overflow: clip; }
.ax-vp[data-dir="e"]:not(.rm) .ax-stage { transform: translateY(calc(var(--p) * var(--vh) * 0.24)); }
.ax-vp[data-dir="e"] .ax-lip {
  position: sticky; top: 0; z-index: 6; justify-content: flex-start; gap: 14px; padding: 0 16px;
  background: var(--ax-accent); color: var(--ax-ink); cursor: default;
  transition: background-color 0.35s ease, color 0.35s ease, box-shadow 0.35s ease;
}
.ax-vp[data-dir="e"] .ax-lip > :is(.pl-no, .pl-name, .pl-nl, .pl-gap, .pl-read) { display: inline-flex; }
.pl-no { font-weight: 700; }
.pl-name { font: 800 16px/1 var(--sans); letter-spacing: 0.02em; }
.pl-nl { font: 500 14px/1 var(--sans); letter-spacing: 0; text-transform: none; }
.ax-vp[data-dir="e"].stuck .pl-nl { color: var(--muted); }
.pl-gap { flex: 1; }
.pl-read, .pl-play { align-items: center; gap: 8px; height: 30px; padding: 0 4px; border: 0; background: none; color: inherit; cursor: pointer; font: 700 12px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase; }
.pl-read svg, .pl-play svg { width: 14px; height: 14px; }
.ax-nav { align-items: center; gap: 20px; }
.ax-nav a { color: var(--muted); transition: color 0.2s ease; }
.ax-nav a:hover, .ax-nav a[aria-current="true"] { color: var(--ax-accent); }
.ax-vp[data-dir="e"].stuck .ax-lip { background: var(--bg); color: var(--ax-accent); box-shadow: 0 1px 0 var(--line); }
.ax-vp[data-dir="e"].stuck .ax-lip > .pl-read { display: none; }
.ax-vp[data-dir="e"].stuck .ax-lip > :is(.ax-nav, .pl-play) { display: inline-flex; }
.ax-vp[data-dir="e"] .ax-sec { scroll-margin-top: 70px; }

/* ---------- G · Lead figure ---------- */
.ax-vp[data-dir="g"] { --dim: 0; }
.ax-vp[data-dir="g"]:not(.rm) .ax-scene { z-index: 3; pointer-events: none; }
.ax-vp[data-dir="g"]:not(.rm) .ax-stage { transform-origin: 0 0; will-change: transform; pointer-events: auto; }
.ax-vp[data-dir="g"]:not(.rm).read .ax-stage { visibility: visible; }
.ax-vp[data-dir="g"]:not(.rm).read .ax-shade { pointer-events: auto; cursor: pointer; }
.ax-vp[data-dir="g"] .ax-lip { border-radius: 18px 18px 0 0; border-top: 1px solid var(--line); }
.ax-vp[data-dir="g"] .ax-lip .lip-handle { display: block; width: 44px; height: 4px; border-radius: 2px; background: var(--line); }
.ax-vp[data-dir="g"] .ax-lip:hover .lip-handle { background: var(--ax-accent); }
.ax-lead { display: none; margin: 0; grid-area: lead; align-self: start; }
.ax-lead div { aspect-ratio: var(--ax-aspect, 16 / 9); border-radius: 10px; background: var(--ax-stage); }
.ax-lead figcaption { display: flex; align-items: center; gap: 12px; margin-top: 10px; font-size: 13px; line-height: 1.45; color: var(--muted); }
.ax-lead button { height: 26px; padding: 0 10px; border: 1px solid var(--line); border-radius: 999px; background: none; color: var(--fg); cursor: pointer; font: 600 12px/1 var(--sans); }
.ax-lead button:hover { border-color: var(--ax-accent); color: var(--ax-accent); }
.ax-vp[data-dir="g"]:not(.rm) .ax-lead { display: block; }
.ax-vp[data-dir="g"]:not(.rm) .ax-title { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); grid-template-areas: "names lead"; align-items: start; transform: none; }
/* A wide title takes the full row; the lead figure goes under it. */
.ax-vp[data-dir="g"]:not(.rm):is([data-v="b"], [data-v="c"], [data-v="d"], [data-v="e"]) .ax-title { grid-template-columns: minmax(0, 1fr); grid-template-areas: "names" "lead"; }
.ax-vp[data-dir="g"]:not(.rm):is([data-v="b"], [data-v="c"], [data-v="d"], [data-v="e"]) .ax-lead { max-width: 720px; }

/* ---------- S · Switch off ---------- */
/* The picture dies as a tube does: to a line, to a dot, and the dot is the emblem. */
.ax-scan, .ax-glow, .ax-bloom { display: none; position: absolute; inset: 0; pointer-events: none; }
.ax-vp[data-dir="s"] { --dim: 0; --lip: 0px; --sx: 1; --sy: 1; --glow: 0; --scan: 0; --bw: 0px; --bh: 0px; --bo: 0; --cx: 50%; --ty: 0px; }
.ax-vp[data-dir="s"]:not(.rm) .ax-stage { transform-origin: var(--cx) 50%; transform: translateY(var(--ty)) scale(var(--sx), var(--sy)); will-change: transform; }
.ax-vp[data-dir="s"]:not(.rm) :is(.ax-scan, .ax-glow, .ax-bloom) { display: block; }
/* Scan lines show as the tube loses its drive. */
.ax-scan { z-index: 2; opacity: var(--scan); background: repeating-linear-gradient(0deg, oklch(0.05 0.01 275 / 0.55) 0 1px, transparent 1px 3px); }
.ax-glow { z-index: 3; background: #fff; opacity: var(--glow); }
/* Halation round the line and the dot. */
.ax-bloom {
  z-index: 2; opacity: var(--bo); mix-blend-mode: screen;
  background:
    radial-gradient(ellipse calc(var(--bw) * 0.5) calc(var(--bh) * 0.5) at var(--cx) calc(50% + var(--ty)), oklch(1 0 0 / 0.9), oklch(0.9 0.06 240 / 0.35) 45%, transparent 100%),
    radial-gradient(ellipse calc(var(--bw) * 0.9) calc(var(--bh) * 2.4) at var(--cx) calc(50% + var(--ty)), oklch(0.85 0.08 250 / 0.22), transparent 100%);
}
.ax-vp[data-dir="s"].read .ax-bloom { display: none; }
.ax-vp:is([data-dir="s"], [data-dir="w"]):not(.rm):not(.read) .ax-body { visibility: hidden; }
.ax-vp:is([data-dir="s"], [data-dir="w"]):not(.rm) .ax-body { border-radius: 0; }

/* ---------- W · Flash wave ---------- */
/* Tiles cut the picture to dark from the foot up; each flashes white first. */
.ax-wave { display: none; position: absolute; inset: 0; z-index: 2; width: 100%; height: 100%; pointer-events: none; }
.ax-vp[data-dir="w"] { --dim: 0; --lip: 0px; }
.ax-vp[data-dir="w"]:not(.rm) .ax-wave { display: block; }
.ax-vp[data-dir="w"].read .ax-wave { display: none; }

/* ---------- H · Flash cut (Tom's pick) ---------- */
.ax-vp[data-dir="h"] { --dim: 0.62; --lip: 0px; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-title { transform: none; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-stage { border-radius: 18px; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-lip {
  position: absolute; left: 50%; bottom: 100%; width: auto; height: 34px; padding: 0 16px; translate: -50% 0;
  gap: 8px; background: none; color: var(--fg); font-size: 11px;
  text-shadow: 0 0 2px oklch(0.1 0.012 275), 0 0 8px oklch(0.1 0.012 275);
  opacity: calc(0.78 - var(--p) * 5); transition: opacity 0.2s ease;
}
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-lip:hover { opacity: 1; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).read .ax-lip { visibility: hidden; }
.ax-vp[data-dir="h"] .ax-body { border-radius: 18px 18px 0 0; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-lip .lip-word { display: inline; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) .ax-lip .lip-chev { display: block; width: 14px; height: 14px; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]):not(.rm) .ax-lip .lip-chev { animation: ax-lip-nod 2.4s ease-in-out 1.2s 3; }
@keyframes ax-lip-nod { 0%, 100% { transform: none; } 50% { transform: translateY(3px); } }

.ax-badge { display: none; width: clamp(68px, 8cqw, 108px); aspect-ratio: 1; margin: 0 0 22px; }
.ax-emblem { display: block; width: 100%; height: 100%; background: var(--ax-accent); -webkit-mask: var(--e, var(--ax-emblem)) center / contain no-repeat; mask: var(--e, var(--ax-emblem)) center / contain no-repeat; mask-mode: luminance; }
.ax-vp .ax-badge { display: block; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]) :is(.ax-title h1, .ax-nl, .ax-tag span, .ax-sec h2) { width: fit-content; }

/* 30 fps Signal flash beats on arrival. */
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-arm .ax-title > * { visibility: hidden; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-badge { animation: ax-h-badge 0.567s steps(1, end) backwards; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-emblem { animation: ax-h-emblem 0.567s steps(1, end); }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-title h1 { animation: ax-h-name 0.567s steps(1, end) backwards; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play :is(.ax-nl, .ax-tag span) { animation: ax-h-hide var(--d) steps(1, end), ax-h-wipe 0.067s var(--d) steps(1, end); }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-nl { --d: 0.7s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-tag span:first-child { --d: 0.833s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-tag span:last-child { --d: 0.967s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-facts > div > * { animation: ax-h-hide var(--d) steps(1, end); }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-facts > div:nth-child(1) > * { --d: 1.1s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-facts > div:nth-child(2) > * { --d: 1.167s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-facts > div:nth-child(3) > * { --d: 1.233s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]).h-play .ax-facts > div:nth-child(4) > * { --d: 1.3s; }
.ax-vp:is([data-dir="h"], [data-dir="s"], [data-dir="w"]):not(.rm) .ax-sec h2.cut { animation: ax-h-wipe 0.1s steps(1, end); }
@keyframes ax-h-badge {
  0% { opacity: 0; }
  17.6% { opacity: 1; background: #fff; transform: scale(1.7); }
  35.3%, 100% { opacity: 1; background: #fff; transform: none; }
}
@keyframes ax-h-emblem { 0%, 100% { background: var(--bg); } }
@keyframes ax-h-name {
  0% { opacity: 0; }
  35.3%, 100% { opacity: 1; color: var(--bg); background: #fff; box-shadow: 0 0 0 0.1em #fff; }
}
@keyframes ax-h-hide { 0%, 100% { opacity: 0; } }
@keyframes ax-h-wipe { 0%, 100% { color: var(--bg); background: #fff; box-shadow: 0 0 0 0.18em #fff; } }
.ax-vp .ax-title h1 { font-weight: 800; letter-spacing: -0.035em; line-height: 0.98; }
.ax-vp :is(.ax-nl, .ax-tag) { font-family: "B612", var(--sans); letter-spacing: 0.01em; }
.ax-vp .ax-nl { font-size: clamp(18px, 2cqw, 24px); }
.ax-vp .ax-tag { font-size: 16px; }

/* The title block's voice, under every transition. */
.ax-vp .ax-title { display: block; }
.ax-vp .ax-title .ax-facts { display: none; }
.ax-facts--credits { display: none; }
.ax-vp .ax-facts--credits { display: grid; max-width: 420px; }

/* 1 · Window */
.ax-vp[data-dir="h"][data-v="a"] { --dim: 0.1; --win: clamp(190px, 28cqw, 380px); }
.ax-vp[data-dir="h"][data-v="a"]:not(.rm) .ax-body {
  -webkit-mask-image: var(--ax-emblem), linear-gradient(#000, #000);
  mask-image: var(--ax-emblem), linear-gradient(#000, #000);
  mask-mode: luminance, alpha;
  -webkit-mask-size: var(--win) var(--win), 100% 100%;
  mask-size: var(--win) var(--win), 100% 100%;
  -webkit-mask-position: var(--win-x, 20px) clamp(44px, 7cqw, 88px), 0 0;
  mask-position: var(--win-x, 20px) clamp(44px, 7cqw, 88px), 0 0;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}
.ax-vp[data-dir="h"][data-v="a"]:not(.rm).read .ax-stage { visibility: visible; }
.ax-vp[data-dir="h"][data-v="a"]:not(.rm) .ax-badge { visibility: hidden; width: var(--win); margin-bottom: 26px; }
.ax-vp[data-v="a"] .ax-title h1 { font-size: clamp(48px, 7.6cqw, 108px); }

/* 2 · Say it: the Flemish name is the hero; English is the label above it. */
.ax-say { display: none; }
.ax-vp[data-v="b"] .ax-title > div { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: 16px; }
.ax-vp[data-v="b"] .ax-badge { width: 52px; margin: 0; }
.ax-vp[data-v="b"] .ax-title h1 { font-size: clamp(20px, 2.2cqw, 28px); letter-spacing: -0.01em; }
.ax-vp[data-v="b"] .ax-nl { display: none; }
.ax-vp[data-v="b"] :is(.ax-say, .ax-tag) { grid-column: 1 / -1; }
.ax-vp[data-v="b"] .ax-say { display: block; margin-top: clamp(18px, 3cqw, 36px); }
.say-nl { width: fit-content; margin: 0; font-size: clamp(72px, 15cqw, 210px); font-weight: 800; letter-spacing: -0.05em; line-height: 0.86; }
.say-ipa { width: fit-content; margin: clamp(12px, 1.6cqw, 20px) 0 0; font: 400 clamp(22px, 3.2cqw, 44px)/1.1 "B612", var(--sans); letter-spacing: 0.04em; color: var(--muted); }
.say-ipa b { display: inline-block; margin: 0 0.12em; font-weight: 700; color: var(--ax-accent); transform: scaleY(1.25); }
.ax-vp[data-v="b"] .ax-tag { margin-top: clamp(22px, 3cqw, 36px); }
.ax-vp.h-arm[data-v="b"] .ax-say { visibility: hidden; }
.ax-vp.h-play[data-v="b"] .say-nl { animation: ax-h-name 0.567s steps(1, end) backwards; animation-delay: 0.2s; }
.ax-vp.h-play[data-v="b"] .say-ipa { animation: ax-h-hide 0.833s steps(1, end), ax-h-wipe 0.067s 0.833s steps(1, end); }

/* 3 · Your frames: three stills from this visit's play, then the name. */
.ax-frames { display: none; }
.ax-vp[data-v="c"] .ax-badge { display: none; }
.ax-vp[data-v="c"] .ax-frames { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(8px, 1.2cqw, 16px); margin-bottom: clamp(22px, 3cqw, 40px); }
.yf { margin: 0; }
.yf canvas { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; border-radius: 10px; background: var(--ax-surface) var(--ax-emblem) center / 34% no-repeat; }
.yf canvas.blank { background-blend-mode: normal; }
.yf figcaption { margin-top: 8px; font: 500 11px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); font-variant-numeric: tabular-nums; }
.yf:last-child figcaption { color: var(--ax-accent); }
.ax-vp[data-v="c"] .ax-title h1 { font-family: "B612", var(--sans); font-weight: 700; letter-spacing: -0.02em; }
.ax-vp.h-arm[data-v="c"] .ax-frames { visibility: hidden; }
.ax-vp.h-play[data-v="c"] .yf canvas { animation: ax-h-hide calc(var(--i) * 0.067s) steps(1, end), ax-yf-flash 0.067s calc(var(--i) * 0.067s) steps(1, end); }
@keyframes ax-yf-flash { 0%, 100% { filter: brightness(0) invert(1); } }
/* 4 · Intro, again: the Signal intro's flash box lands, takes the ink, and settles by the name. */
.ax-vp[data-v="d"] .ax-title > div { container-type: inline-size; --ib: clamp(56px, 12cqw, 128px); display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: clamp(14px, 2.6cqw, 32px); }
.ax-vp[data-v="d"] .ax-badge { width: var(--ib); margin: 0; transform-origin: 50% 0; --mid: calc(50cqw - var(--ib) / 2); }
.ax-vp[data-v="d"] .ax-title h1 { font: 800 clamp(30px, 9cqw, 84px)/1.05 var(--slab); letter-spacing: 0; text-transform: uppercase; overflow-wrap: anywhere; }
.ax-vp[data-v="d"] :is(.ax-nl, .ax-tag) { grid-column: 1 / -1; }
.ax-vp[data-v="d"] .ax-nl { margin-top: clamp(20px, 3cqw, 34px); }
/* 25 film frames: lead 4, pop 2, flash 9, ink 4, then six steps to its place. */
@keyframes ax-d-badge {
  0% { opacity: 0; }
  16% { opacity: 1; background: #fff; box-shadow: 0 0 0 calc(var(--ib) * 0.16) #fff; transform: translateX(var(--mid)) scale(3); }
  24% { opacity: 1; background: #fff; box-shadow: 0 0 0 calc(var(--ib) * 0.16) #fff; transform: translateX(var(--mid)) scale(2.2); }
  60% { opacity: 1; background: transparent; box-shadow: none; transform: translateX(var(--mid)) scale(2.2); }
  76% { opacity: 1; transform: translateX(calc(var(--mid) * 0.833)) scale(2); }
  80% { opacity: 1; transform: translateX(calc(var(--mid) * 0.667)) scale(1.8); }
  84% { opacity: 1; transform: translateX(calc(var(--mid) * 0.5)) scale(1.6); }
  88% { opacity: 1; transform: translateX(calc(var(--mid) * 0.333)) scale(1.4); }
  92% { opacity: 1; transform: translateX(calc(var(--mid) * 0.167)) scale(1.2); }
  96%, 100% { opacity: 1; transform: none; }
}
@keyframes ax-d-emblem { 0% { background: var(--bg); } 60%, 100% { background: var(--ax-accent); } }
/* 5 · Cut-out: a white block across the column; the emblem and the name are cut out of it. */
.ax-vp[data-v="e"] .ax-badge { display: none; }
.ax-vp[data-v="e"] .ax-title h1 {
  display: flex; align-items: center; gap: 0.2em; box-sizing: border-box; width: 100%; padding: 0.14em 0.2em 0.18em;
  background: #fff; color: var(--bg); font: 800 var(--cut, 96px)/0.95 var(--slab); letter-spacing: 0; text-transform: uppercase; white-space: nowrap; overflow: hidden;
}
.ax-vp[data-v="e"] .ax-title h1::before {
  content: ""; flex: none; width: 0.8em; height: 0.8em; background: currentColor;
  -webkit-mask: var(--ax-emblem) center / contain no-repeat; mask: var(--ax-emblem) center / contain no-repeat; mask-mode: luminance;
}
.ax-vp[data-v="e"] .ax-nl { margin-top: clamp(18px, 2.4cqw, 28px); }
/* The block lands whole and oversize; the cut comes five frames later. */
@keyframes ax-e-name {
  0% { opacity: 0; }
  17.6% { opacity: 1; color: #fff; transform: scale(1.04); }
  29.4% { opacity: 1; color: #fff; transform: none; }
  58.8%, 100% { opacity: 1; color: var(--bg); transform: none; }
}
.ax-vp.h-play[data-v="e"] .ax-title h1 { animation: ax-e-name 0.567s steps(1, end) backwards; }
.ax-vp.h-play[data-v="d"] .ax-badge { animation: ax-d-badge 0.833s steps(1, end) backwards; }
.ax-vp.h-play[data-v="d"] .ax-emblem { animation: ax-d-emblem 0.833s steps(1, end) backwards; }
.ax-vp.h-play[data-v="d"] .ax-title h1 { animation-delay: 0.633s; }
.ax-vp.h-play[data-v="d"] .ax-nl { --d: 1.367s; }
.ax-vp.h-play[data-v="d"] .ax-tag span:first-child { --d: 1.5s; }
.ax-vp.h-play[data-v="d"] .ax-tag span:last-child { --d: 1.633s; }

/* Reduced motion: a plain scroll. */
.ax-vp.rm .ax-title { transform: none; }
.ax-vp.rm .ax-shade { opacity: 0; }
.ax-vp.rm.read .ax-stage { visibility: visible; }
.ax-vp.rm * { transition: none !important; }

/* Sheet view: the lab's test sheet, live frames that load only while in view. */
.ax-sheet { height: var(--ax-h); overflow-y: auto; padding: 4px 4px 24px 0; scrollbar-color: var(--line) var(--bg); }
.ax-sheet h2 { margin: 28px 0 14px; font-size: 20px; font-weight: 700; letter-spacing: -0.015em; }
.ax-sheet h2:first-child { margin-top: 4px; }
.ax-sh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap: 24px 20px; }
.ax-sh-card h3 { margin: 0 0 10px; display: flex; align-items: baseline; gap: 10px; font-size: 16px; font-weight: 700; }
.ax-sh-card h3 em { font: 500 11px/1 var(--slab); font-style: normal; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.ax-sh-card h3 em[data-k="pick"] { color: oklch(0.86 0.15 150); }
.ax-sh-card h3 em[data-k="no"] { color: oklch(0.74 0.16 28); }
.ax-sh-frame { position: relative; aspect-ratio: 16 / 10; border-radius: 12px; overflow: hidden; background: var(--ax-surface, oklch(0.2 0.014 275)); }
/* The lab lays out at desktop size, then scales down to the card. */
.ax-sh-frame iframe { position: absolute; left: 0; top: 0; width: 1280px; height: 800px; border: 0; transform-origin: 0 0; transform: scale(var(--k, 0.35)); }
.ax-sh-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 10px; }
.ax-sh-bar :is(button, a) {
  height: 30px; padding: 0 12px; display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 999px;
  background: none; color: var(--fg); cursor: pointer; text-decoration: none; font: 500 11px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase;
}
.ax-sh-bar button[aria-pressed="true"] { background: var(--fg); color: var(--bg); border-color: var(--fg); }
.ax-sh-bar :is(button, a):hover { border-color: var(--fg); }
.ax-sh-bar span { flex: 1; }

/* Judge bar: matches Intro panel. */
.ax-judge { display: flex; flex-wrap: wrap; align-items: center; gap: 0 10px; padding-top: 4px; }
.ax-judge input { flex: 1 1 320px; min-width: 0; background: none; border: 0; border-bottom: 1px solid var(--line); color: var(--fg); font: 500 15px/1.4 var(--sans); padding: 6px 0; }
.ax-judge input:focus { outline: none; border-color: var(--focus); }
.ax-judge .w[data-aj="bad"][aria-pressed="true"]::before { background: var(--warn); }

/* Page f · Reel: one part per screen, each a numbered film frame. */
.ax-vp[data-pg="f"] .ax-col { counter-reset: fr; }
.ax-vp[data-pg="f"] .ax-sec { counter-increment: fr; display: flex; flex-direction: column; justify-content: center; gap: 0; min-height: var(--vh); padding: clamp(48px, 7cqw, 88px) 0; }
.ax-vp[data-pg="f"] .ax-sec > :first-child::before { content: "F" counter(fr); display: block; margin-bottom: 18px; font: 800 14px/1 var(--slab); letter-spacing: 0.12em; color: var(--ax-accent); }
.ax-vp[data-pg="f"] .ax-sec h2 { width: fit-content; font-size: clamp(56px, 10cqw, 136px); font-weight: 800; letter-spacing: -0.045em; line-height: 0.92; }
.ax-vp[data-pg="f"] .ax-sec h2 + p { margin-top: 18px; font-size: 16px; max-width: 44ch; }
.ax-vp[data-pg="f"] .ax-sec > :last-child { margin-top: clamp(28px, 4cqw, 56px); max-width: 66ch; }
.ax-vp[data-pg="f"] :is(#ax-credits, #ax-try) > :last-child { max-width: none; }
/* The frame's heading lands oversize in the flash box, then snaps. */
.ax-vp[data-pg="f"]:not(.rm) .ax-sec h2.cut { animation: ax-reel 0.2s steps(1, end); transform-origin: 0 50%; }
@keyframes ax-reel {
  0% { color: var(--bg); background: #fff; box-shadow: 0 0 0 0.1em #fff; transform: scale(1.08); }
  50% { color: var(--bg); background: #fff; box-shadow: 0 0 0 0.1em #fff; transform: none; }
}

/* Page p · Plate: the toy's instrument plate; labels and short values lead. */
.ax-vp[data-pg="p"] .ax-title { grid-template-columns: minmax(0, 1fr); grid-template-areas: "names" "facts"; gap: 0; }
.ax-vp[data-pg="p"][data-dir="g"]:not(.rm) .ax-title { grid-template-columns: minmax(0, 1fr); grid-template-areas: "names" "facts" "lead"; gap: 28px; }
.ax-vp[data-pg="p"] .ax-title .ax-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px 28px; margin-top: clamp(32px, 5cqw, 56px); }
.ax-vp[data-pg="p"] .ax-title .ax-facts > div { display: block; }
.ax-vp[data-pg="p"] .ax-title .ax-facts :is(dt, dd) { padding: 0; border: 0; }
.ax-vp[data-pg="p"] .ax-title .ax-facts dd { margin-top: 6px; font: 800 clamp(18px, 2.4cqw, 28px)/1.1 var(--slab); letter-spacing: 0.02em; text-transform: uppercase; }
.ax-vp[data-pg="p"] .ax-title .ax-facts dd a { color: inherit; }
.ax-vp[data-pg="p"] .ax-facts--credits { display: none; }
.ax-vp[data-pg="p"] .ax-sec > :last-child { grid-column: 2 / -1; }
.ax-vp[data-pg="p"] .ax-sec { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 28px; padding-top: clamp(28px, 4cqw, 44px); }
.ax-vp[data-pg="p"] .ax-sec h2 { font: 500 11px/20px var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.ax-vp[data-pg="p"] .ax-sec h2 + p { display: none; }
.ax-vp[data-pg="p"] .ax-prose p { font-size: 14px; line-height: 1.6; max-width: 62ch; }
.ax-vp[data-pg="p"] .ax-log p { font-size: 14px; }

@container ax (max-width: 899px) {
  .ax-title, .ax-vp[data-dir="g"]:not(.rm) .ax-title { grid-template-columns: minmax(0, 1fr); grid-template-areas: "lead" "names" "facts"; align-items: start; }
  .ax-sec { grid-template-columns: minmax(0, 1fr); }
  .ax-try { grid-template-columns: minmax(0, 1fr); }
  .ax-nav { display: none !important; }
  .ax-vp[data-pg="p"] .ax-title .ax-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ax-vp[data-pg="p"] .ax-sec { grid-template-columns: minmax(0, 1fr); }
  .ax-vp[data-pg="p"] .ax-sec > :last-child { grid-column: auto; }
}
`;

const DIRS = /** @type {[string, string][]} */ ([
  ['h', 'H · Flash cut ★'],
  ['e', 'E · Placard'],
  ['g', 'G · Lead figure'],
  ['s', 'S · Switch off'],
  ['w', 'W · Flash wave'],
]);
// These transitions land the title in the flash beats.
const BEAT_DIRS = ['h', 's', 'w'];

const LAYOUTS = /** @type {[string, string][]} */ ([
  ['a', '1 · Window'],
  ['b', '2 · Say it'],
  ['c', '3 · Your frames'],
  ['d', '4 · Intro, again'],
  ['e', '5 · Cut-out'],
]);

const TIER_LIB = /** @type {Record<string, [string, string, string][]>} */ ({
  three: [['3D', 'three.js 0.170.0', 'MIT'], ['Colour', 'culori 4.0.1', 'MIT']],
  webgpu: [['Compute', 'three.js 0.186.1 WebGPU', 'MIT'], ['Colour', 'culori 4.0.1', 'MIT']],
  webgl2: [['Shaders', 'Raw WebGL2 (shared/gl.js)', 'In-repo'], ['Colour', 'culori 4.0.1', 'MIT']],
  canvas: [['Sketch', 'Canvas 2D / DOM', 'Native'], ['Colour', 'culori 4.0.1', 'MIT']],
});

/** @type {any} */
let desk = null;
/** @type {any} */
let item = null;
/** @type {Record<string, any>} */
let seriesMap = {};
/** @type {((id: string, icon: string, opts: any) => string) | null} */
let shotIconFn = null;
/** @type {any} */
let S = {};
/** @type {HTMLElement | null} */
let vp = null;
/** @type {HTMLElement | null} */
let frameEl = null;
/** @type {ResizeObserver | null} */
let ro = null;
/** @type {IntersectionObserver | null} */
let cutsIO = null;
/** @type {IntersectionObserver | null} */
let spyIO = null;
let loadTimer = 0;
let ticking = false;
let travel = 1;
let played = false;
let lastP = -1;
// Where the title's emblem rests, from the sheet's top; -1 without one.
let restY = -1;
let gen = 0;
/** @type {'live' | 'sheet'} */
let view = 'live';
/** @type {HTMLElement | null} */
let wrapEl = null;
/** @type {ResizeObserver | null} */
let fitRO = null;
/** @type {IntersectionObserver | null} */
let sheetIO = null;

const keepS = () => desk.keep.set('annex', S);
const esc = (/** @type {any} */ s) => desk.esc(s);

function readJudge(/** @type {string} */ id) {
  return desk?.keep.get(`annex.${id}`, null) || null;
}

function writeJudge(/** @type {boolean | null} */ ok, /** @type {string | undefined} */ note = undefined) {
  const prev = readJudge(item.id) || {};
  const next = {
    ok: ok === null ? (prev.ok ?? true) : ok,
    note: note !== undefined ? note : (prev.note || ''),
    seenWith: { dir: S.dir, layout: S.layout, stage: S.stage, rm: !!S.rm },
    date: new Date().toISOString().slice(0, 10),
  };
  desk.keep.set(`annex.${item.id}`, next);
  desk.refresh();
}

// The annex page under the title: how its parts are laid out.
const PAGES = /** @type {[string, string][]} */ ([
  ['r', '0 · Rail'],
  ['f', '1 · Reel'],
  ['p', '2 · Plate'],
]);

function ctlHTML() {
  const full = document.body.classList.contains('ax-full');
  if (full) return sgBarHTML();
  const sl = '<span class="sl">/</span>';
  const lab = (/** @type {string} */ l) => `<span class="lab-i">${l}</span>`;
  const row = (/** @type {string} */ cls, /** @type {string} */ l, /** @type {string} */ html) => `<div class="ax-row ${cls}"><span class="lab">${l}</span><div class="bar">${html}</div></div>`;
  const stopBtn = (/** @type {string} */ y, /** @type {string} */ l) => `<button class="w" type="button" data-y="${y}">${l}</button>`;
  const dirRow = desk.words(DIRS, 'data-dir', (/** @type {string} */ v) => S.dir === v);
  const layRow = desk.words(LAYOUTS, 'data-lay', (/** @type {string} */ v) => S.layout === v)
    + sl + `<button class="w" type="button" data-aa="replay"${BEAT_DIRS.includes(S.dir) && !S.rm ? '' : ' disabled'} title="Key R">Replay beats</button>`;
  const pageRow = desk.words(PAGES, 'data-pg', (/** @type {string} */ v) => S.page === v);
  const scrollRow = stopBtn('0', 'Toy') + sl + stopBtn('0.5', 'Mid') + sl + stopBtn('1', 'Zone')
    + sl + lab('Stage') + desk.words([['live', 'Live toy'], ['still', 'Still']], 'data-st', (/** @type {string} */ v) => S.stage === v)
    + sl + `<button class="w" type="button" data-aa="rm" aria-pressed="${!!S.rm}">Reduced motion</button>`
    + sl + `<button class="w" type="button" data-aa="full" aria-pressed="${full}">${full ? 'Leave full screen' : 'Full screen'}</button>`;
  const viewRow = desk.words([['live', 'Live'], ['sheet', 'Sheet']], 'data-view', (/** @type {string} */ v) => view === v);
  const widthRow = desk.words(WIDTHS, 'data-aw', (/** @type {string} */ v) => aw === v);
  return row('r-view', 'View', viewRow)
    + row('r-width', 'Width', widthRow)
    + row('r-dir', 'Transition', dirRow)
    + row('r-lay', 'Title', layRow)
    + row('r-page', 'Page', pageRow)
    + row('r-scroll', 'Scroll', scrollRow);
}

/** The full-screen lab bar, in Bar v3 parts and classes. */
function sgBarHTML() {
  const btn = (/** @type {string} */ attrs, /** @type {string} */ l, cls = '') => `<button class="sg-btn${cls}" type="button" ${attrs}><span>${l}</span></button>`;
  const stage = (/** @type {string} */ v, /** @type {string} */ l) => btn(`data-st="${v}" aria-pressed="${S.stage === v}"`, l);
  // A bar name drops the letter, the number and the star.
  const short = (/** @type {string} */ l) => l.replace(/^\S+ · /, '').replace(' ★', '');
  const seg = (/** @type {[string, string][]} */ list, /** @type {string} */ attr, /** @type {string} */ cur) => `<div class="sg-seg">${list.map(([v, l]) => btn(`${attr}="${v}" aria-pressed="${cur === v}"`, short(l))).join('')}</div>`;
  return `<div class="ax-hot"></div><div class="sg-ui ax-sgbar" style="--acc-on: ${inkOn()}"><div class="sg-bar" role="toolbar" aria-label="Transition, title and page">`
    + `<div class="sg-grp">${seg(DIRS, 'data-dir', S.dir)}</div>`
    + `<div class="sg-grp">${seg(LAYOUTS, 'data-lay', S.layout)}</div>`
    + `<div class="sg-grp">${seg(PAGES, 'data-pg', S.page)}</div>`
    + `<div class="sg-grp">${btn(`data-aa="replay" title="Key R"${BEAT_DIRS.includes(S.dir) && !S.rm ? '' : ' disabled data-disabled'}`, 'Replay')}</div>`
    + `</div><div class="sg-bar" role="toolbar" aria-label="Annex lab">`
    + `<div class="sg-grp">${btn('data-y="0"', 'Toy')}${btn('data-y="0.5"', 'Mid')}${btn('data-y="1"', 'Zone')}</div>`
    + `<div class="sg-grp"><div class="sg-seg">${stage('live', 'Live toy')}${stage('still', 'Still')}</div></div>`
    + `<div class="sg-grp"><div class="sg-seg">${btn(`data-aa="rm" aria-pressed="${!!S.rm}"`, 'Reduced motion')}</div>${btn('data-aa="full" title="Esc"', 'Leave full screen')}</div>`
    + '</div></div>';
}

/** Text on the toy's ink: dark on a light ink, white on a dark one. */
function inkOn() {
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--acc-ink');
  const l = parseFloat(ink.match(/oklch\(\s*([\d.]+)/)?.[1] || '1');
  return l >= 0.62 ? 'var(--bg)' : 'var(--fg)';
}

function judgeHTML() {
  const j = readJudge(item.id);
  const ok = j ? j.ok : null;
  return `<div class="bar"><button class="w" type="button" data-aj="ok" aria-pressed="${ok === true}">Good</button><span class="sl">/</span><button class="w" type="button" data-aj="bad" aria-pressed="${ok === false}">Fix</button></div>`
    + `<input type="text" data-ajn placeholder="Notes on transition, seam, or title layout for ${esc(item.name)}" value="${esc(j?.note || '')}">`;
}

// Sheet view: one row per card. Lab query, name, verdict kind, verdict.
const SHEET_DIRS = /** @type {[string, string, string, string][]} */ ([
  ['d=h&v=a', 'H · Flash cut', 'pick', "Tom's pick"],
  ['d=e', 'E · Placard', '', 'Parked'],
  ['d=g', 'G · Lead figure', '', 'Parked'],
]);
const SHEET_LAYS = /** @type {[string, string, string, string][]} */ ([
  ['d=h&v=a', '1 · Window', 'no', 'Rejected: trite'],
]);
const SHEET_STOPS = /** @type {[string, number][]} */ ([['Toy', 0], ['Mid', 0.5], ['Zone', 1]]);

const sheetUrl = (/** @type {HTMLElement} */ f) => `${ROOT}annexlab/round2.html?${f.dataset.q}&y=${f.dataset.y}`;

function sheetCard(/** @type {[string, string, string, string]} */ [query, name, kind, verdict], /** @type {number} */ startAt) {
  const stops = SHEET_STOPS.map(([w, y]) => `<button type="button" data-sy="${y}" aria-pressed="${y === startAt}">${w}</button>`).join('');
  return `<article class="ax-sh-card"><h3>${esc(name)}<em data-k="${kind}">${esc(verdict)}</em></h3>`
    + `<div class="ax-sh-frame"><iframe title="${esc(name)}" data-q="${query}" data-y="${startAt}"></iframe></div>`
    + `<div class="ax-sh-bar">${stops}<span></span><button type="button" data-use="${query}">Use</button><a href="${ROOT}annexlab/round2.html?${query}" target="_blank" rel="noopener">Open</a></div></article>`;
}

function sheetHTML() {
  return '<h2>Transition</h2>'
    + `<div class="ax-sh-grid">${SHEET_DIRS.map(r => sheetCard(r, 0.5)).join('')}</div>`
    + '<h2>Title</h2>'
    + `<div class="ax-sh-grid">${SHEET_LAYS.map(r => sheetCard(r, 1)).join('')}</div>`;
}

/** Each sheet frame holds a live toy, so only the frames in view stay loaded. */
function watchSheet(/** @type {HTMLElement} */ sheet) {
  sheetIO?.disconnect();
  sheetIO = new IntersectionObserver(es => es.forEach(en => {
    const f = /** @type {HTMLIFrameElement} */ (en.target);
    if (en.isIntersecting && !f.dataset.on) { f.dataset.on = '1'; f.src = sheetUrl(f); }
    else if (!en.isIntersecting && f.dataset.on) { delete f.dataset.on; f.removeAttribute('src'); }
  }), { root: sheet, rootMargin: '10% 0px' });
  sheet.querySelectorAll('iframe').forEach(f => sheetIO?.observe(f));
  // Each frame's scale follows its card width.
  sheetRO?.disconnect();
  sheetRO = new ResizeObserver(es => es.forEach(en => /** @type {HTMLElement} */ (en.target).style.setProperty('--k', String(en.contentRect.width / 1280))));
  sheet.querySelectorAll('.ax-sh-frame').forEach(f => sheetRO?.observe(f));
}
/** @type {ResizeObserver | null} */
let sheetRO = null;

function setView(/** @type {'live' | 'sheet'} */ v) {
  view = v;
  if (wrapEl) wrapEl.dataset.view = v;
  if (v === 'sheet' && document.body.classList.contains('ax-full')) setFull(false);
  const ctl = document.querySelector('.ax-ctl');
  if (ctl) ctl.innerHTML = ctlHTML();
  fit();
  if (v === 'live') { measure(); lastP = -1; drive(); }
}

/** Frame height: the viewport less the controls and the judge bar, kept in --ax-chrome. */
function fit() {
  if (!wrapEl) return;
  const h = (/** @type {string} */ sel) => /** @type {HTMLElement | null} */ (wrapEl?.querySelector(sel))?.offsetHeight || 0;
  wrapEl.style.setProperty('--ax-chrome', `${h('.ax-ctl') + (view === 'live' ? h('.ax-judge') : 0) + 20}px`);
  // A device width wider than the panel zooms out to fit.
  const w = aw === 'fit' ? 0 : Number(aw);
  wrapEl.style.setProperty('--aw', w ? `${w}px` : '100%');
  wrapEl.style.setProperty('--z', String(w ? Math.min(1, wrapEl.clientWidth / w) : 1));
}

// Device widths for the frame; Fit fills the panel.
const WIDTHS = /** @type {[string, string][]} */ ([['fit', 'Fit'], ['1920', '1920'], ['1440', '1440'], ['1280', '1280'], ['768', '768'], ['375', '375']]);
const AW_KEY = 'stimming.annex.width';
let aw = localStorage.getItem(AW_KEY) || 'fit';

/** Pick three sibling toys: same series first, then nearby listed toys. */
function siblingsOf(/** @type {any} */ it) {
  const pool = desk.items.filter((/** @type {any} */ o) => o.id !== it.id && o.group !== 'unlisted' && o.emblem);
  const same = it.raw?.series ? pool.filter((/** @type {any} */ o) => o.raw?.series === it.raw.series) : [];
  const rest = pool.filter((/** @type {any} */ o) => !same.includes(o));
  return [...same, ...rest].slice(0, 3);
}

function ideaHTML(/** @type {any} */ it, /** @type {any} */ ax) {
  if (it.id === 'glass') {
    return `<section class="ax-sec" id="ax-idea"><div><h2>Why glass breaks in stars</h2></div><div class="ax-matter"><div class="ax-prose">
      <p>A hit bends the pane away from the blow. The far side stretches, and glass is weak when it stretches. Cracks start there and run out from the hit like spokes.</p>
      <p>The spokes leave long wedges that still bend. Each wedge snaps across, and those breaks join into rings around the hit. A hammer and a brick draw the same star at different sizes. A bullet is so fast that it punches a small cone before the star starts.</p>
      </div><figure class="ax-fig ax-fig--draw"><svg viewBox="0 0 460 300" role="img" aria-label="A pane with cracks that run out from one hit, joined by two rings.">
      <rect x="1" y="1" width="458" height="298" rx="10" fill="none" stroke="var(--line)" stroke-width="2"/>
      <g fill="none" stroke="var(--fg)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M186 132L204 62 196 2M186 132L262 96 336 76 458 30M186 132L276 150 372 148 458 172M186 132L248 204 300 298M186 132L176 214 196 298M186 132L112 196 44 298M186 132L96 138 2 112M186 132L122 74 62 2"/></g>
      <g fill="none" stroke="var(--ax-accent)" stroke-width="1.6" stroke-linejoin="round"><path d="M199 84L232 110 236 142 214 166 182 172 152 160 140 135 156 104Z"/><path d="M204 40L300 86 322 150 268 232 180 258 86 218 58 136 100 54Z"/></g>
      <circle cx="186" cy="132" r="4.5" fill="var(--ax-accent)"/></svg><figcaption>The spokes come first. The rings join them after.</figcaption></figure></div></section>`;
  }
  if (ax?.idea?.length) {
    return `<section class="ax-sec" id="ax-idea"><div><h2>The idea</h2></div><div class="ax-matter">${proseHTML(ax.idea)}</div></section>`;
  }
  const tag = it.raw?.tag ? `“${esc(it.raw.tag)}”` : 'Draft idea copy.';
  return `<section class="ax-sec" id="ax-idea"><div><h2>The idea</h2><p>Draft copy until ${esc(it.id)}/annex.json has an idea.</p></div><div class="ax-matter"><div class="ax-prose">
    <p>${esc(it.name)} ${it.raw?.nl ? `(${esc(it.raw.nl)}) ` : ''}uses the shared annex layout so every toy can be judged in the same scroll transition. ${tag}</p>
    </div></div></section>`;
}

const proseHTML = (/** @type {string[]} */ ps) => `<div class="ax-prose">${ps.map(p => `<p>${esc(p)}</p>`).join('')}</div>`;

/** Notes: newest first; three show, a button opens the rest. */
function notesHTML(/** @type {any} */ it, /** @type {any} */ ax) {
  const fmt = (/** @type {string} */ d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const notes = ax?.notes?.length
    ? [...ax.notes].sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map(n => ({ date: n.date, label: fmt(n.date), title: n.title, text: n.text }))
    : it.id === 'glass' ? GLASS_NOTES : [];
  const lis = notes.map((n, i) => `<li${i > 2 ? ' hidden' : ''}><time datetime="${esc(n.date)}">${esc(n.label)}</time><p>${n.title ? `<b>${esc(n.title)}.</b> ` : ''}${esc(n.text)}</p></li>`).join('')
    || `<li><time>Draft</time><p>The changelog comes from ${esc(it.id)}/annex.json.</p></li>`;
  const more = notes.length > 3 ? `<button class="ax-more" type="button" data-aa="more">Show all ${notes.length} notes</button>` : '';
  return `<section class="ax-sec" id="ax-notes"><div><h2>Notes</h2><p>What changed, newest first.</p></div><div><ol class="ax-log">${lis}</ol>${more}</div></section>`;
}

const GLASS_NOTES = [
  ['2026-11-09', 'Glass moves to the corners bar. The first shot no longer stalls.'],
  ['2026-11-09', 'The frame fits between the corner rows at every size.'],
  ['2026-11-04', 'Settings gets a Quality choice. High renders at the full resolution of the screen.'],
  ['2026-11-04', 'The stepper arrows hide on phones, so the bar keeps two rows.'],
  ['2026-11-03', 'Glass moves to the shared library set, with a Tone.js shot and room.'],
].map(([date, text]) => ({ date, label: new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), title: '', text }));

/** Making of: the toy's own prose from annex.json `how`, then the picture blocks. */
function makingHTML(/** @type {any} */ it, /** @type {any} */ ax, /** @type {string} */ tier) {
  const t = it.raw || {};
  const flags = it.group === 'unlisted' ? '' : (REC[/** @type {keyof typeof REC} */ (it.id)] ? flagsHTML(it.id, t) : '');
  const tech = techHTML(it.id);
  const prose = ax?.how?.length ? proseHTML(ax.how)
    : `<div class="ax-prose"><p>${esc(it.name)} runs on the ${esc(tier)} stack inside Stimming's shared shell. Making-of notes slot here once authored.</p></div>`;
  return `<section class="ax-sec" id="ax-making">
    <div><h2>Making of</h2></div>
    <div class="ax-matter">${prose}${flags || tech ? `<div class="ax-access-row">${flags || '<span>No access flags</span>'}${tech}</div>` : ''}</div>
  </section>`;
}

/** Credits: the toy's own sources from annex.json, then the library set. */
function creditsHTML(/** @type {any} */ it, /** @type {any} */ ax, /** @type {string[][]} */ libs, /** @type {string} */ factsInner) {
  const own = (ax?.credits || []).map((/** @type {any} */ c) => [c.label || c.what || '', c.text || c.who || '', c.licence || '']);
  const rows = [...own, ...libs];
  return `<section class="ax-sec" id="ax-credits">
    <div><h2>Credits</h2><p>What ${esc(it.name)} stands on.</p></div>
    <div class="ax-matter">
      <table class="ax-table"><thead><tr><th scope="col">Part</th><th scope="col">Source</th><th scope="col">Licence</th></tr></thead>
        <tbody>${rows.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</tbody>
      </table>
      <dl class="ax-facts ax-facts--credits">${factsInner}</dl>
    </div>
  </section>`;
}

/** Say it: the Flemish name leads; the IPA stress marks take the toy's ink. */
function sayHTML(/** @type {any} */ it) {
  const t = it.raw || {};
  const ipa = t.ipa ? esc(t.ipa).replace(/[ˈˌ]/g, m => `<b>${m === 'ˈ' ? '|' : '¦'}</b>`) : '';
  return `<p class="say-nl" lang="nl">${esc(t.nl || it.name)}</p>${ipa ? `<p class="say-ipa" aria-label="/${esc(t.ipa)}/">/${ipa}/</p>` : ''}`;
}

function annexBodyHTML(/** @type {any} */ it, /** @type {any} */ ax = null) {
  const t = it.raw || {};
  const ser = t.series ? seriesMap[t.series] : null;
  const serIcon = ser && shotIconFn ? shotIconFn(t.series, ser.icon, { tilt: 'Dutch', frame: 'Hex ring', line: 'Series', c: ser.color }) : '';
  const noText = t.number != null ? String(t.number) : (it.group === 'lab' ? 'Lab' : 'Unlisted');
  const noPrefix = t.number != null ? `No. ${t.number}` : (it.group === 'lab' ? 'Lab' : 'Draft');
  const buildHTML = t.legacy ? `Fresh · <a href="../${esc(it.id)}/legacy.html" target="_blank" rel="noopener">Classic</a>` : 'Fresh';
  const soundText = t.sound ? 'Best with sound (off until you ask)' : 'Off until you ask';
  const factsInner = `<div><dt>No.</dt><dd>${esc(noText)}</dd></div>`
    + `<div><dt>Series</dt><dd>${serIcon ? `<span class="fact-icon">${serIcon}</span>` : ''}<span>${esc(ser?.name || t.series || 'Unassigned')}</span></dd></div>`
    + `<div><dt>Build</dt><dd>${buildHTML}</dd></div>`
    + `<div><dt>Sound</dt><dd>${esc(soundText)}</dd></div>`;
  const embStyle = it.emblem ? `--e: url(${ROOT}${esc(it.emblem)})` : '';
  const tier = t.tech?.webgpu ? 'webgpu' : (t.tech?.tier || 'canvas');
  const libs = [...(TIER_LIB[tier] || TIER_LIB.canvas), ...(t.sound ? [['Sound', 'Tone.js 15.0.4, synthesized', 'MIT']] : []), ['Type', 'Gabarito, B612, Iosevka Term Slab', 'SIL OFL']];
  const sibs = siblingsOf(it);
  return `<div class="ax-page">
    <div class="ax-scene">
      <div class="ax-stage">
        <img class="ax-still" src="${ROOT}shared/stills/${esc(it.id)}.jpg" alt="${esc(it.name)} still">
        <iframe class="ax-toy" title="${esc(it.name)}, the toy" hidden></iframe>
        <div class="ax-stage-empty" hidden>No still or live page for ${esc(it.name)}</div>
        <div class="ax-shade"></div>
        <div class="ax-scan"></div>
        <div class="ax-glow"></div>
      </div>
      <div class="ax-bloom"></div>
      <canvas class="ax-wave"></canvas>
    </div>

    <main class="ax-annex" aria-labelledby="ax-name">
      <div class="ax-lip" role="button" tabindex="0" aria-label="Read about ${esc(it.name)}">
        <span class="lip-handle"></span>
        <span class="lip-word">About</span>
        <svg class="lip-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>
        <span class="pl-no">${esc(noPrefix)}</span>
        <span class="pl-name">${esc(it.name)}</span>
        <span class="pl-nl">${esc(t.nl || '')}</span>
        <span class="pl-gap"></span>
        <nav class="ax-nav" aria-label="Parts">
          <a href="#ax-idea">Idea</a><a href="#ax-making">Making of</a><a href="#ax-notes">Notes</a><a href="#ax-credits">Credits</a>
        </nav>
        <button class="pl-read" type="button" data-aa="read">Read<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3.5 8.5L8 13l4.5-4.5"/></svg></button>
        <button class="pl-play" type="button" data-aa="top" hidden>Play<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg></button>
      </div>

      <div class="ax-body">
        <div class="ax-col">
          <header class="ax-title">
            <div>
              <span class="ax-badge" aria-hidden="true"><span class="ax-emblem" style="${embStyle}"></span></span>
              <h1 id="ax-name">${esc(it.name)}</h1>
              <div class="ax-say">${sayHTML(it)}</div>
              <div class="ax-frames" aria-hidden="true">${[0, 1, 2].map(i => `<figure class="yf" style="--i: ${i}"><canvas width="480" height="270"></canvas><figcaption>F${i + 1} · --:--</figcaption></figure>`).join('')}</div>
              ${t.nl ? `<p class="ax-nl"><span style="font-weight: 600; color: var(--fg)">${esc(t.nl)}</span>${t.ipa ? ` <span>/${esc(t.ipa)}/</span>` : ''}</p>` : ''}
              ${t.tag || t.tagNl ? `<p class="ax-tag">${t.tag ? `<span style="color: var(--fg)">${esc(t.tag)}</span>` : ''}${t.tagNl ? `<span>${esc(t.tagNl)}</span>` : ''}</p>` : ''}
            </div>
            <dl class="ax-facts">${factsInner}</dl>
            <figure class="ax-lead">
              <div class="ax-lead-box"></div>
              <figcaption>The toy, live. <button type="button" data-aa="top">Play</button></figcaption>
            </figure>
          </header>

          ${ideaHTML(it, ax)}

          ${makingHTML(it, ax, tier)}

          ${notesHTML(it, ax)}

          ${creditsHTML(it, ax, libs, factsInner)}

          <section class="ax-sec" id="ax-try">
            <div><h2>Also try</h2></div>
            <div class="ax-try">${sibs.map((/** @type {any} */ o) => `<button type="button" data-go-toy="${esc(o.id)}"><i style="--e: url(${ROOT}${esc(o.emblem)})"></i><span><b>${esc(o.name)}</b><span>${esc(o.raw?.nl || '')}</span></span></button>`).join('')}</div>
          </section>

          <footer class="ax-foot">
            <a href="../" target="_blank" rel="noopener">All toys</a>
            ${t.legacy ? `<a href="../${esc(it.id)}/legacy.html" target="_blank" rel="noopener">Classic build</a>` : ''}
            <span></span>
            <button class="ax-play" type="button" data-aa="top"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>Back to ${esc(it.name)}</button>
          </footer>
        </div>
      </div>
    </main>
  </div>`;
}

/** Cut-out: sizes the name so the block's content spans the column. */
function fitCut() {
  const h1 = /** @type {HTMLElement | null} */ (vp?.querySelector('.ax-title h1'));
  if (!vp || !h1) return;
  if (S.layout !== 'e') { vp.style.removeProperty('--cut'); return; }
  // Width grows in step with the font size, so one probe at 100 px is enough.
  vp.style.setProperty('--cut', '100px');
  h1.style.width = 'max-content';
  const k = h1.offsetWidth / 100;
  h1.style.width = '';
  const room = h1.parentElement?.clientWidth || 0;
  if (!k || !room) return;
  vp.style.setProperty('--cut', `${Math.max(28, Math.min(room / k, vp.clientHeight * 0.3, 240)).toFixed(1)}px`);
}

function measure() {
  if (!vp) return;
  queueMicrotask(waveInit);
  fitCut();
  const vh = Math.max(240, vp.clientHeight);
  vp.style.setProperty('--vh', `${vh}px`);
  const lipPx = parseFloat(getComputedStyle(vp).getPropertyValue('--lip')) || 0;
  travel = Math.max(1, vh - lipPx);
  const wide = vp.clientWidth || 1;
  vp.style.setProperty('--ax-aspect', `${wide} / ${travel}`);
  vp.style.setProperty('--ax-ratio', (wide / travel).toFixed(4));
  const col = vp.querySelector('.ax-col'), body = vp.querySelector('.ax-body');
  // Switch off sends its dot to the spot where the title's emblem rests.
  const badge = /** @type {HTMLElement | null} */ (vp.querySelector('.ax-badge'));
  if (badge && body && badge.offsetWidth) {
    const b = badge.getBoundingClientRect(), o = body.getBoundingClientRect();
    vp.style.setProperty('--cx', `${(b.left - o.left + b.width / 2).toFixed(1)}px`);
    restY = b.top - o.top + b.height / 2;
  } else { vp.style.removeProperty('--cx'); restY = -1; }
  if (col && body) {
    vp.style.setProperty('--win-x', `${(col.getBoundingClientRect().left - body.getBoundingClientRect().left).toFixed(1)}px`);
  }
}

function beats(/** @type {number} */ p) {
  if (!vp) return;
  if (!BEAT_DIRS.includes(S.dir) || S.rm) { vp.classList.remove('h-arm', 'h-play'); played = false; return; }
  // Only Flash cut shows its title before the sheet is whole.
  if (!played && p >= (S.dir === 'h' ? 0.55 : 1)) { played = true; vp.classList.add('h-play'); }
  else if (played && p < 0.15) { played = false; vp.classList.remove('h-play'); }
  vp.classList.toggle('h-arm', !played);
}

/** Switch off: the stage squeezes to a line, then a dot, on the scroll. */
function tube(/** @type {number} */ p) {
  if (!vp) return;
  const w = vp.clientWidth || 1, h = travel;
  const k = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const t1 = k(0.04, 0.62), t2 = k(0.62, 0.9), t3 = k(0.9, 1);
  // A power curve: each scroll step halves the height by the same share.
  const sy = Math.pow(3 / h, t1) * (1 + t2);
  const sx = (1 - 0.04 * t1) * Math.pow(6 / w, t2);
  const glow = Math.min(1, t1 * 1.7);
  const set = (/** @type {string} */ n, /** @type {string} */ v) => vp?.style.setProperty(n, v);
  set('--sx', sx.toFixed(5));
  set('--sy', sy.toFixed(5));
  set('--glow', glow.toFixed(3));
  set('--scan', (k(0, 0.1) * 0.32).toFixed(3));
  set('--bw', `${(sx * w * 1.2 + 90 * glow).toFixed(1)}px`);
  set('--bh', `${(sy * h * 1.4 + 70 * glow * (1 - t2 * 0.4)).toFixed(1)}px`);
  set('--bo', (glow * (1 - t3)).toFixed(3));
  // The line dies at mid height; the dot then runs to the emblem's place.
  const e2 = t2 * t2 * (3 - 2 * t2);
  set('--ty', `${(restY < 0 ? 0 : (restY - h / 2) * e2).toFixed(1)}px`);
}

/**
 * Flash wave state: one threshold per tile, on the scroll's 0 to 1.
 * @type {{ cols: number, rows: number, cell: number, w: number, h: number, th: Float32Array, cur: Uint8Array, em: Uint8Array, until: Float64Array, ctx: CanvasRenderingContext2D, ink: string, fresh: boolean } | null}
 */
let wave = null;
let waveTimer = 0;
let waveP = 0;
/** @type {Map<string, HTMLImageElement>} */
const emblemImgs = new Map();

/** Builds the tile grid for the stage's size. */
function waveInit() {
  const cv = /** @type {HTMLCanvasElement | null} */ (vp?.querySelector('.ax-wave'));
  if (!vp || !cv || S.dir !== 'w' || S.rm) { wave = null; return; }
  const w = vp.clientWidth, h = travel;
  const cell = Math.max(34, Math.min(64, Math.round(w / 22)));
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), n = cols * rows;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const th = new Float32Array(n);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // A fixed hash per tile makes the wave front ragged, the same each time.
      const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
      const jit = x - Math.floor(x);
      th[r * cols + c] = 0.05 + ((rows - 1 - r) / Math.max(1, rows - 1)) * 0.58 + jit * 0.16;
    }
  }
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--acc-ink').trim() || '#fff';
  wave = { cols, rows, cell, w, h, th, cur: new Uint8Array(n), em: new Uint8Array(n), until: new Float64Array(n), ctx, ink, fresh: true };
  waveDraw(Math.max(0, lastP));
  waveEmblem(wave);
}

/** Marks the tiles under the toy's emblem; they go last and hold the ink. */
function waveEmblem(/** @type {NonNullable<typeof wave>} */ wv) {
  const src = item?.emblem ? `${ROOT}${item.emblem}` : '';
  if (!src) return;
  const mark = (/** @type {HTMLImageElement} */ img) => {
    if (wave !== wv) return;
    const n = Math.max(5, Math.floor(Math.min(wv.cols, wv.rows) * 0.62));
    const c0 = Math.floor((wv.cols - n) / 2), r0 = Math.floor((wv.rows - n) / 2);
    const k = 4, oc = new OffscreenCanvas(n * k, n * k), o = /** @type {OffscreenCanvasRenderingContext2D} */ (oc.getContext('2d'));
    o.drawImage(img, 0, 0, n * k, n * k);
    const px = o.getImageData(0, 0, n * k, n * k).data;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        let sum = 0;
        for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
          const i = ((r * k + y) * n * k + c * k + x) * 4;
          sum += ((px[i] * 0.2126 + px[i + 1] * 0.7152 + px[i + 2] * 0.0722) / 255) * (px[i + 3] / 255);
        }
        if (sum / (k * k) < 0.45) continue;
        const t = (r0 + r) * wv.cols + c0 + c;
        wv.em[t] = 1;
        // Emblem tiles go after the wave has passed.
        wv.th[t] = 0.86 + ((wv.th[t] * 7.13) % 1) * 0.08;
      }
    }
    wv.fresh = true;
    waveDraw(waveP);
  };
  const had = emblemImgs.get(src);
  if (had) { if (had.complete) mark(had); else had.addEventListener('load', () => mark(had), { once: true }); return; }
  const img = new Image();
  emblemImgs.set(src, img);
  img.addEventListener('load', () => mark(img), { once: true });
  img.src = src;
}

/** Paints the tiles for scroll value p. A tile that changes is white for two frames. */
function waveDraw(/** @type {number} */ p) {
  const wv = wave;
  if (!wv) return;
  waveP = p;
  const now = performance.now();
  const { cols, cell, th, cur, em, until, ctx } = wv;
  let next = Infinity;
  ctx.clearRect(0, 0, wv.w, wv.h);
  for (let i = 0; i < th.length; i++) {
    const t = p >= th[i] ? 1 : 0;
    if (t !== cur[i]) { cur[i] = t; if (!wv.fresh) until[i] = now + 66; }
    const flash = until[i] > now;
    if (flash) next = Math.min(next, until[i]);
    if (!flash && !t) continue;
    ctx.fillStyle = flash ? '#fff' : (em[i] ? wv.ink : 'oklch(0.16 0.012 275)');
    // One pixel of overlap hides the seams between dark tiles.
    ctx.fillRect((i % cols) * cell, Math.floor(i / cols) * cell, cell + 1, cell + 1);
  }
  wv.fresh = false;
  clearTimeout(waveTimer);
  if (next < Infinity) waveTimer = setTimeout(() => waveDraw(waveP), Math.max(16, next - now + 2));
}

function replayBeats() {
  if (!vp || !BEAT_DIRS.includes(S.dir) || S.rm) return;
  if (vp.scrollTop / travel < 0.55) goStop(1);
  played = true;
  vp.classList.remove('h-arm', 'h-play');
  void vp.offsetWidth;
  vp.classList.add('h-play');
}

function dock(/** @type {number} */ p) {
  if (!vp) return;
  const stage = /** @type {HTMLElement | null} */ (vp.querySelector('.ax-stage'));
  const lead = /** @type {HTMLElement | null} */ (vp.querySelector('.ax-lead-box'));
  if (!stage || !lead) return;
  if (S.dir !== 'g' || S.rm) {
    stage.style.transform = stage.style.borderRadius = stage.style.visibility = '';
    return;
  }
  const vr = vp.getBoundingClientRect(), r = lead.getBoundingClientRect();
  const e = p * p * (3 - 2 * p);
  const s = 1 + (r.width / Math.max(1, stage.offsetWidth) - 1) * e;
  const rx = r.left - vr.left, ry = r.top - vr.top;
  stage.style.transform = `translate(${(rx * e).toFixed(1)}px, ${(ry * e).toFixed(1)}px) scale(${s.toFixed(4)})`;
  stage.style.borderRadius = `${(10 * e / Math.max(0.01, s)).toFixed(1)}px`;
  stage.style.visibility = r.bottom < vr.top ? 'hidden' : 'visible';
}

function fadeCorners(/** @type {number} */ p) {
  const iframe = /** @type {HTMLIFrameElement | null} */ (vp?.querySelector('.ax-toy'));
  if (!iframe || iframe.hidden) return;
  let doc = null;
  try { doc = iframe.contentDocument; } catch { return; }
  const ui = /** @type {HTMLElement | null} */ (doc?.querySelector('.stim-ui'));
  if (ui) ui.style.opacity = S.rm ? '' : String(Math.max(0, 1 - p * 4));
}

function liftKeys(/** @type {HTMLIFrameElement} */ iframe) {
  try {
    const doc = iframe.contentDocument;
    if (!doc || !doc.head || doc.getElementById('ax-lift')) return;
    const css = doc.createElement('style');
    css.id = 'ax-lift';
    css.textContent = '.stim-ui > .s2-keys { translate: 0 -22px; }';
    doc.head.append(css);
  } catch {}
}

/** Your frames: stills grabbed from the live toy while the visitor plays. */
/** @type {{ c: HTMLCanvasElement, t: number }[]} */
let shots = [];
let shotTimer = 0;
let bootT = 0;

function grabFrame() {
  const iframe = /** @type {HTMLIFrameElement | null} */ (vp?.querySelector('.ax-toy'));
  if (!iframe || iframe.hidden || S.layout !== 'c') return;
  let win = null, doc = null;
  try { win = iframe.contentWindow; doc = iframe.contentDocument; } catch { return; }
  if (!win || !doc) return;
  const cvs = /** @type {HTMLCanvasElement[]} */ ([...doc.querySelectorAll('canvas')]);
  const src = cvs.sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (!src || !src.width) return;
  // A WebGL buffer is readable only right after the toy draws, in the same frame.
  win.requestAnimationFrame(() => {
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = Math.round(480 * src.height / src.width);
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    try { g.drawImage(src, 0, 0, c.width, c.height); } catch { return; }
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < px.length; i += 4 * 97) lit += px[i] + px[i + 1] + px[i + 2];
    if (lit < 50) return;
    shots.push({ c, t: performance.now() - bootT });
    if (shots.length > 3) shots.shift();
    paintFrames();
  });
}

function paintFrames() {
  if (!vp) return;
  const figs = vp.querySelectorAll('.yf');
  shots.forEach((sh, i) => {
    const fig = figs[i];
    if (!fig) return;
    const cv = /** @type {HTMLCanvasElement} */ (fig.querySelector('canvas'));
    cv.width = sh.c.width; cv.height = sh.c.height;
    cv.getContext('2d')?.drawImage(sh.c, 0, 0);
    const sec = Math.round(sh.t / 1000);
    const cap = fig.querySelector('figcaption');
    if (cap) cap.textContent = `F${i + 1} · ${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  });
}

function startShots() {
  clearInterval(shotTimer);
  shots = [];
  bootT = performance.now();
  // One grab every four seconds while the toy is on screen.
  shotTimer = setInterval(() => { if (lastP < 0.05 && !document.hidden) grabFrame(); }, 4000);
}

function drive() {
  ticking = false;
  if (!vp || !frameEl) return;
  const sy = vp.scrollTop;
  const p = Math.min(1, Math.max(0, sy / travel));
  vp.style.setProperty('--p', p.toFixed(4));
  const isRead = p >= 1;
  vp.classList.toggle('read', isRead);
  frameEl.classList.toggle('read', isRead);
  vp.classList.toggle('stuck', sy >= travel - 0.5);
  dock(p);
  beats(p);
  if (S.dir === 's') tube(p);
  if (S.dir === 'w') waveDraw(p);
  if (lastP >= 0 && lastP < 0.05 && p >= 0.05) grabFrame();
  // Lead figure and the Window hole keep the toy in view for one more screen.
  const seen = S.dir === 'g' || (S.dir === 'h' && S.layout === 'a');
  sleep(isRead && (!seen || sy > travel * 2));
  if (p !== lastP) { fadeCorners(p); lastP = p; }
}

/** Hides the live toy while the sheet covers it. @param {boolean} on */
function sleep(on) {
  const iframe = vp?.querySelector('.ax-toy');
  if (iframe) iframe.classList.toggle('asleep', on);
}

function goStop(/** @type {number} */ y) {
  if (!vp) return;
  vp.scrollTo({ top: y * travel, behavior: S.rm ? 'auto' : 'smooth' });
}

function syncStage() {
  if (!vp || !item) return;
  clearTimeout(loadTimer);
  const iframe = /** @type {HTMLIFrameElement | null} */ (vp.querySelector('.ax-toy'));
  const still = /** @type {HTMLImageElement | null} */ (vp.querySelector('.ax-still'));
  const empty = /** @type {HTMLElement | null} */ (vp.querySelector('.ax-stage-empty'));
  if (!iframe || !still || !empty) return;
  const my = gen;
  still.hidden = false;
  empty.hidden = true;
  still.onerror = () => {
    still.hidden = true;
    if (S.stage !== 'live') empty.hidden = false;
  };
  if (S.stage === 'live') {
    const targetSrc = `${ROOT}${item.id}/`;
    if (iframe.dataset.loaded === targetSrc) {
      iframe.hidden = false;
      return;
    }
    iframe.hidden = true;
    iframe.removeAttribute('src');
    // Small debounce prevents rapid strip stepping from booting dozens of WebGL contexts.
    loadTimer = setTimeout(() => {
      if (my !== gen || !iframe.isConnected || S.stage !== 'live') return;
      iframe.dataset.loaded = targetSrc;
      iframe.hidden = false;
      iframe.src = targetSrc;
    }, 160);
  } else {
    iframe.hidden = true;
    delete iframe.dataset.loaded;
    iframe.removeAttribute('src');
  }
}

function applyMode() {
  if (!vp || !frameEl) return;
  vp.dataset.dir = S.dir;
  vp.dataset.v = S.layout;
  vp.dataset.pg = S.page;
  vp.classList.toggle('rm', !!S.rm);
  frameEl.classList.toggle('no-back', S.dir === 'e');
  const lip = /** @type {HTMLElement | null} */ (vp.querySelector('.ax-lip'));
  if (lip) {
    const placard = S.dir === 'e';
    lip.setAttribute('role', placard ? 'group' : 'button');
    lip.tabIndex = placard ? -1 : 0;
    const playBtn = /** @type {HTMLElement | null} */ (lip.querySelector('.pl-play'));
    if (playBtn) playBtn.hidden = !placard;
  }
  const ctl = document.querySelector('.ax-ctl');
  if (ctl) ctl.innerHTML = ctlHTML();
  measure();
  lastP = -1;
  drive();
}

/** @type {Map<string, any>} */
const annexCache = new Map();

/** Fetches `<id>/annex.json` once, then swaps in the four content parts. */
async function loadAnnex(/** @type {any} */ it, /** @type {number} */ my) {
  let ax = annexCache.get(it.id);
  if (ax === undefined) {
    try {
      const r = await fetch(`${ROOT}${it.id}/annex.json`, { cache: 'no-cache' });
      ax = r.ok ? await r.json() : null;
    } catch { ax = null; }
    annexCache.set(it.id, ax);
  }
  if (!ax || my !== gen || !vp) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = annexBodyHTML(it, ax);
  for (const id of ['ax-idea', 'ax-making', 'ax-notes', 'ax-credits']) {
    const old = vp.querySelector(`#${id}`), next = tmp.querySelector(`#${id}`);
    if (!old || !next) continue;
    old.replaceWith(next);
    next.querySelectorAll('h2').forEach(h => cutsIO?.observe(h));
    spyIO?.observe(next);
  }
  measure();
}

let barTimer = 0;
/** Shows the full-screen lab bar, or hides it after a delay. */
function barShow(/** @type {boolean} */ on, delay = 0) {
  const ctl = document.querySelector('.ax-ctl');
  if (!ctl) return;
  if (on) { clearTimeout(barTimer); barTimer = 0; ctl.classList.remove('bar-off'); return; }
  if (barTimer) return;
  barTimer = setTimeout(() => { barTimer = 0; ctl.classList.add('bar-off'); }, delay);
}

function setFull(/** @type {boolean} */ on) {
  document.body.classList.toggle('ax-full', on);
  const ctl = document.querySelector('.ax-ctl');
  if (ctl) ctl.innerHTML = ctlHTML();
  // The bar shows on entry, then leaves the title clear.
  barShow(true);
  if (on) barShow(false, 2500);
  measure();
  drive();
}

export default {
  id: 'annex',
  label: 'Annex',
  async setup(/** @type {any} */ d) {
    desk = d;
    const st = document.createElement('style');
    st.textContent = STYLE;
    document.head.append(st);
    // The full-screen lab bar wears the Signal bar's own sheet.
    if (!document.querySelector('link[data-ax-sg]')) {
      const ln = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${ROOT}shared/signal.css` });
      ln.dataset.axSg = '';
      document.head.append(ln);
    }

    const osRm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    S = { dir: 'h', layout: 'd', page: 'r', stage: 'live', rm: osRm, ...desk.keep.get('annex', {}) };
    // Stored state may name a scrapped option.
    if (!['h', 'e', 'g', 's', 'w'].includes(S.dir)) S.dir = 'h';
    if (!LAYOUTS.some(([k]) => k === S.layout)) S.layout = 'd';
    if (!PAGES.some(([k]) => k === S.page)) S.page = 'r';

    try {
      seriesMap = await fetch(`${ROOT}series.json`, { cache: 'no-cache' }).then(r => r.json());
    } catch { seriesMap = {}; }
    try {
      const mod = await import('../../shared/series/shots.js');
      shotIconFn = mod.shotIcon;
    } catch { shotIconFn = null; }

    const host = desk.$('panel');
    host.addEventListener('click', (/** @type {Event} */ e) => {
      const target = /** @type {HTMLElement} */ (e.target);
      if (!target.closest('.ax-wrap')) return;

      // Part links scroll inside the annex viewport, never the desk window.
      const anchor = /** @type {HTMLAnchorElement | null} */ (target.closest('.ax-nav a'));
      if (anchor && vp) {
        e.preventDefault();
        const id = anchor.getAttribute('href')?.slice(1);
        const sec = id ? vp.querySelector(`#${window.CSS.escape(id)}`) : null;
        if (sec) sec.scrollIntoView({ behavior: S.rm ? 'auto' : 'smooth', block: 'start' });
        return;
      }

      const goToy = /** @type {HTMLElement | null} */ (target.closest('[data-go-toy]'));
      if (goToy) { desk.go(goToy.dataset.goToy); return; }

      const b = /** @type {HTMLElement | null} */ (target.closest('button, .ax-lip, .ax-shade'));
      if (!b) return;

      if (b.classList.contains('ax-shade')) {
        if (S.dir === 'g' && vp?.classList.contains('read')) goStop(0);
        return;
      }
      if (b.classList.contains('ax-lip')) {
        if (target.closest('a, [data-aa="top"]')) return;
        if (S.dir !== 'e' || target.closest('[data-aa="read"]')) goStop(1);
        return;
      }

      const ds = b.dataset;
      if (ds.view) { setView(ds.view === 'sheet' ? 'sheet' : 'live'); return; }
      if (ds.aw) {
        aw = ds.aw;
        localStorage.setItem(AW_KEY, aw);
        b.closest('.bar')?.querySelectorAll('[data-aw]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        fit(); measure(); lastP = -1; drive();
        return;
      }
      if (ds.sy !== undefined) {
        const frame = /** @type {HTMLIFrameElement | null} */ (b.closest('.ax-sh-card')?.querySelector('iframe'));
        if (!frame) return;
        frame.dataset.y = ds.sy;
        b.closest('.ax-sh-bar')?.querySelectorAll('button[data-sy]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
        if (frame.dataset.on) frame.src = sheetUrl(frame);
        return;
      }
      if (ds.use) {
        const q = new URLSearchParams(ds.use);
        const d = q.get('d') || 'h';
        S.dir = ['h', 'e', 'g', 's', 'w'].includes(d) ? d : 'h';
        S.layout = 'a';
        keepS();
        setView('live');
        applyMode();
        goStop(0);
        if (S.dir === 'h') replayBeats();
        return;
      }
      if (ds.dir) { S.dir = ds.dir; keepS(); applyMode(); return; }
      if (ds.lay) { S.layout = ds.lay; keepS(); applyMode(); replayBeats(); return; }
      if (ds.pg) { S.page = ds.pg; keepS(); applyMode(); return; }
      if (ds.st) { S.stage = ds.st; keepS(); syncStage(); applyMode(); return; }
      if (ds.y !== undefined) { goStop(parseFloat(ds.y)); return; }
      if (ds.aa === 'top') { goStop(0); return; }
      if (ds.aa === 'read') { goStop(1); return; }
      if (ds.aa === 'replay') { replayBeats(); return; }
      if (ds.aa === 'rm') { S.rm = !S.rm; keepS(); applyMode(); return; }
      if (ds.aa === 'full') { setFull(!document.body.classList.contains('ax-full')); return; }
      if (ds.aa === 'more') {
        vp?.querySelectorAll('.ax-log li[hidden]').forEach(li => { /** @type {HTMLElement} */ (li).hidden = false; });
        b.remove();
        return;
      }
      if (ds.aj) {
        writeJudge(ds.aj === 'ok');
        const j = document.querySelector('.ax-judge');
        if (j) j.innerHTML = judgeHTML();
      }
    });

    host.addEventListener('input', (/** @type {Event} */ e) => {
      const el = /** @type {HTMLInputElement} */ (e.target);
      if ('ajn' in el.dataset && el.closest('.ax-wrap')) writeJudge(null, el.value);
    });

    host.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
      const lip = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('.ax-lip'));
      if (lip && e.target === lip && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        goStop(1);
      }
    });

    // In full screen the lab bar shows only while the pointer is at the top.
    addEventListener('pointermove', e => {
      if (!document.body.classList.contains('ax-full')) return;
      const bar = document.querySelector('.ax-ctl:not(.bar-off) .ax-sgbar');
      const edge = bar ? bar.getBoundingClientRect().bottom + 24 : 14;
      if (e.clientY < edge) barShow(true); else barShow(false, 700);
    });
    // The pointer leaves this document when it enters the toy's frame.
    document.addEventListener('pointerout', e => {
      if (!e.relatedTarget && document.body.classList.contains('ax-full')) barShow(false, 700);
    });
    addEventListener('keydown', e => {
      if (!vp || !vp.isConnected) return;
      const t = /** @type {HTMLElement} */ (e.target);
      if (t.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' && document.body.classList.contains('ax-full')) { setFull(false); return; }
      if (e.key === 'r' || e.key === 'R') { replayBeats(); return; }
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < LAYOUTS.length) {
        S.layout = LAYOUTS[idx][0]; keepS(); applyMode(); replayBeats();
      }
    });
  },

  mount(/** @type {HTMLElement} */ host, /** @type {any} */ it) {
    gen++;
    item = it;
    played = false;
    lastP = -1;

    host.innerHTML = `<div class="ax-wrap" data-view="${view}">`
      + `<div class="ax-ctl">${ctlHTML()}</div>`
      + `<div class="ax-frame"><div class="ax-vp">${annexBodyHTML(it)}</div>`
      + `<button class="ax-back" type="button" data-aa="top"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5"/></svg>${esc(it.name)}</button></div>`
      + `<div class="ax-sheet">${sheetHTML()}</div>`
      + `<div class="ax-judge">${judgeHTML()}</div></div>`;

    wrapEl = /** @type {HTMLElement} */ (host.querySelector('.ax-wrap'));
    watchSheet(/** @type {HTMLElement} */ (host.querySelector('.ax-sheet')));
    fitRO?.disconnect();
    fitRO = new ResizeObserver(fit);
    fitRO.observe(/** @type {Element} */ (host.querySelector('.ax-ctl')));
    fitRO.observe(/** @type {Element} */ (host.querySelector('.ax-judge')));
    fit();

    frameEl = /** @type {HTMLElement} */ (host.querySelector('.ax-frame'));
    vp = /** @type {HTMLElement} */ (host.querySelector('.ax-vp'));

    // Per-toy colour and emblem custom properties.
    const t = it.raw || {};
    const accent = inkOf(it.accent || '');
    if (accent) vp.style.setProperty('--ax-accent', accent);
    const ser = t.series ? seriesMap[t.series] : null;
    if (ser?.color) vp.style.setProperty('--ax-series', ser.color);
    if (it.emblem) vp.style.setProperty('--ax-emblem', `url(${ROOT}${it.emblem})`);

    const iframe = /** @type {HTMLIFrameElement} */ (vp.querySelector('.ax-toy'));
    iframe.addEventListener('load', () => { liftKeys(iframe); startShots(); lastP = -1; drive(); });

    vp.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(drive); }
    }, { passive: true });

    // Headings flash on entry in H · Flash cut.
    cutsIO = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('cut', en.isIntersecting)), {
      root: vp, rootMargin: '0px 0px -12% 0px',
    });
    vp.querySelectorAll('.ax-sec h2').forEach(h => cutsIO?.observe(h));

    // Placard nav highlights the current section.
    const navLinks = [...vp.querySelectorAll('.ax-nav a')];
    spyIO = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${en.target.id}`)));
    }), { root: vp, rootMargin: '-20% 0px -70% 0px' });
    ['ax-idea', 'ax-making', 'ax-notes', 'ax-credits'].forEach(id => {
      const el = vp?.querySelector(`#${id}`);
      if (el) spyIO?.observe(el);
    });

    ro = new ResizeObserver(() => { measure(); drive(); });
    ro.observe(vp);

    applyMode();
    syncStage();
    loadAnnex(it, gen);
  },

  unmount() {
    gen++;
    clearInterval(shotTimer);
    clearTimeout(waveTimer);
    wave = null;
    clearTimeout(loadTimer);
    document.body.classList.remove('ax-full');
    const iframe = /** @type {HTMLIFrameElement | null} */ (vp?.querySelector('.ax-toy'));
    if (iframe) iframe.removeAttribute('src');
    ro?.disconnect(); ro = null;
    cutsIO?.disconnect(); cutsIO = null;
    spyIO?.disconnect(); spyIO = null;
    sheetIO?.disconnect(); sheetIO = null;
    sheetRO?.disconnect(); sheetRO = null;
    fitRO?.disconnect(); fitRO = null;
    wrapEl = null;
    vp = null;
    frameEl = null;
  },

  status(/** @type {any} */ it) {
    const j = readJudge(it.id);
    if (!j) return '';
    return j.ok === false ? 'Fix' : 'Good';
  },

  yaml(/** @type {any} */ it) {
    const j = readJudge(it.id);
    if (!j) return null;
    return {
      verdict: j.ok === false ? 'needs work' : 'ok',
      note: j.note || null,
      seenWith: j.seenWith,
      date: j.date,
    };
  },
};
