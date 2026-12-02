// @ts-check
// Feedback panel: all of inventorylab, inside the desk. Format: docs/inventory/schema.md.
// The code is inventorylab's own; the desk's strip is its list, and the desk's head its title.
// Drafts share inventorylab's keys (stimming.inventory.<id>), so either page continues the other.
import { INVENTORY_SCHEMA, blankControls, upgradeControls } from '../control-schema.js';
import { accentToHex, GRADIENT_SCHEMES, hexToOklch, randomColour, schemeGradient } from '../accent.js';
import { renderControlPanel } from './feedback-controls.js';

/** @type {any} */
let desk = null;

const STYLE = `
.inv { --panel: oklch(0.19 0.008 275); --dim: oklch(0.44 0.012 275); --flag: oklch(0.72 0.19 25); --draft: oklch(0.8 0.12 85); --good: oklch(0.76 0.12 155); --mono: var(--slab);
  display: flex; flex-direction: column; gap: 0; font: 14px/1.4 var(--sans); }
.inv :is(button, input, select, textarea) { font: inherit; color: inherit; }
/* Buttons speak Bar v3: slab caps, no box; a pick is the white flash box. */
.inv button { appearance: none; position: relative; isolation: isolate; border: 0; background: none; height: 30px; padding: 0 9px; font: 800 11px/1 var(--slab); letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); cursor: pointer; transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1); }
.inv button::before { content: ""; position: absolute; inset: 4px 0; z-index: -1; background: #fff; clip-path: inset(0 50%); transition: clip-path 0.1s steps(3, end); }
.inv button:active { transform: scale(0.96); }
.inv :focus-visible { outline: none; box-shadow: inset 0 -3px 0 var(--focus); }
.inv .label { font: 800 10px/1 var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.inv .mono { font: 500 11px/1.4 var(--slab); }
.inv .reviewLock > header { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; padding: 0 0 10px; }
.inv .reviewLock > header h1 { font: 800 11px/1 var(--slab); letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); margin: 0 auto 0 0; }
.inv .reviewLock > header h1 small { margin-left: 8px; color: var(--dim); }
.inv .reviewLock > header a { font: 800 11px/1 var(--slab); letter-spacing: 0.06em; text-transform: uppercase; color: var(--fg); text-decoration: none; }
.inv #frame { flex: none; height: clamp(360px, 48vh, 600px); border: 0; width: 100%; background: #000; border-radius: 18px; display: block; }
.inv .previewDock { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) 400px; grid-template-rows: minmax(0, 1fr) auto; gap: 12px; align-items: stretch; }
.inv .previewDock > .frameBox { grid-column: 1; grid-row: 1 / 3; align-self: start; }
.inv .previewDock > .iconHero { grid-column: 2; grid-row: 1; display: flex; flex-direction: column; min-height: 0; }
.inv .previewDock > .logos { grid-column: 2; grid-row: 2; }
.inv .reviewLock.pinned { position: sticky; top: 52px; z-index: 12; background: var(--bg); border-bottom: 1px solid var(--line); }
.inv .previewDock.pinned { display: grid; grid-template-columns: minmax(0, 1fr) 400px; height: min(38vh, 360px); gap: 12px; padding: 10px 0; }
.inv .previewDock.pinned #frame { height: 100%; }
.inv .previewDock.pinned .logos { align-self: end; padding: 0; }
.inv .previewDock.pinned .frameBox { height: 100%; min-height: 0; }
.inv.devLight { --bg: oklch(0.91 0.012 275); --fg: oklch(0.2 0.015 275); --muted: oklch(0.38 0.02 275); --dim: oklch(0.48 0.02 275); --line: oklch(0.72 0.016 275); }
.inv.devLight button::before { background: var(--fg); }
.inv.devLight button:is(:hover, [aria-pressed="true"]) { color: var(--bg); }
.inv.devLight .tile { background: oklch(0.82 0.012 275); }
.inv.devLight .tile i { background: var(--fg); }
.inv.devLight .tile.flash { background: #fff; }
.inv.devLight .verdictPanel { border: 1px solid var(--line); }
.inv.devLight .actions { background: var(--bg); }
/* The toy waits behind its still until Play (Tom, 2026-11-30). */
/* The cover is the live site's Resume veil (shared/annex.css .ax-veil): a blur and slab caps. */
.inv .frameBox { position: relative; flex: none; border-radius: 18px; overflow: hidden; background: #000 var(--still, none) center / cover no-repeat; }
.inv .frameBox.idle #frame { visibility: hidden; }
.inv .playToy {
  appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; display: grid; place-items: center;
  margin: 0; padding: 0; border: 0; border-radius: inherit; background: none; cursor: pointer;
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
}
.inv .playToy span {
  display: inline-flex; align-items: center; gap: 10px; height: 56px; padding: 0 20px;
  font: 800 20px/1 "Iosevka Term Slab", ui-monospace, monospace; letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--fg); -webkit-text-stroke: 3.5px oklch(0.1 0.012 275); paint-order: stroke fill;
}
.inv .playToy svg { width: 13px; height: 13px; fill: currentColor; }
.inv .playToy:is(:hover, :focus-visible) span { background: linear-gradient(#fff, #fff) 0 50% / 100% calc(100% - 16px) no-repeat; color: var(--bg); -webkit-text-stroke: 0; }
.inv .playToy:focus-visible { outline: none; }
.inv .playToy[hidden] { display: none; }
.inv.ov .frameBox { display: none; }
.inv .stack { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 12px 0; border-bottom: 1px solid var(--line); color: var(--muted); }
.inv .stack b { color: var(--dim); font-weight: 500; margin-right: 5px; }
.inv .stack span { color: var(--fg); }
.inv .stack i { font-style: normal; }
[data-info] { cursor: help; }
[data-info]:hover { color: var(--fg); text-decoration: underline dotted var(--dim); text-underline-offset: 3px; }
#tip { position: fixed; z-index: 500; max-width: 320px; padding: 6px 9px; background: oklch(0.19 0.008 275); border: 1px solid var(--muted); color: var(--fg); font: 12px/1.4 var(--sans); pointer-events: none; }
#tip[hidden] { display: none; }
.inv .stackBox { border-top: 1px solid var(--line); }
.inv .stackBox > summary { display: flex; gap: 12px; padding: 12px 0; cursor: pointer; }
.inv .stackBox .sum { color: var(--muted); font: 500 11px/1.3 var(--slab); }
.inv .stackBox .stack { border: 0; padding: 0 0 16px; }
.inv .logos { display: grid; grid-template-columns: repeat(3, 96px); gap: 12px; align-items: start; padding: 0; }
.inv .previewDock figure { margin: 0; min-width: 0; display: grid; gap: 6px; justify-items: start; }
.inv .previewDock figcaption { min-height: 24px; font: 800 10px/1.2 var(--slab); letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.inv .tile { width: 96px; height: 96px; position: relative; overflow: hidden; background: oklch(0.12 0.006 275); border-radius: 14px; display: grid; place-items: center; }
.inv .tile.large { flex: 1; width: 400px; height: auto; min-height: 0; }
.inv .previewDock.pinned .tile.large { width: 400px; height: auto; }
.inv .tile.small { width: 96px; height: 96px; border-radius: 14px; }
.inv .tile i { display: block; width: 70%; aspect-ratio: 1; background: #fff; mask: var(--emblem) center / contain no-repeat; mask-mode: luminance; -webkit-mask: var(--emblem) center / contain no-repeat; }
.inv .tile.flash { background: #fff; }
.inv .tile.flash i { background: oklch(0.12 0.006 275); }
.inv .tile .none { color: var(--dim); font: 500 10px/1.3 var(--slab); text-align: center; padding: 8px; }
/* The menu loads wide once, off screen, then shrinks to one tile. */
.inv .menuFrame { border: 0; background: transparent; position: fixed; left: -4000px; top: 0; width: 1280px; height: 900px; visibility: hidden; }
.inv .menuFrame.on { position: absolute; inset: 0; left: 0; width: 100%; height: 100%; visibility: visible; }
.inv #overview { padding: 4px 0 24px; display: grid; gap: 20px; }
.inv #overview .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 20px 28px; align-items: start; }
.inv #overview section { display: grid; gap: 0; }
.inv #overview details { border: 0; border-top: 1px solid var(--line); }
.inv #overview details > summary { padding: 7px 0; display: grid; grid-template-columns: minmax(0, 1fr) 32px 78px; gap: 8px; }
.inv #overview details > summary::before { display: none; }
.inv #overview details > summary .n { text-align: right; color: var(--fg); }
.inv #overview details > summary .split { color: var(--dim); }
.inv #overview .toys { display: flex; flex-wrap: wrap; gap: 4px; padding: 2px 0 10px; }
.inv #overview .toys button { height: 26px; text-transform: none; font: 500 12px/1 var(--sans); letter-spacing: 0; border: 1px solid var(--line); }
.inv #overview .toys button.lab { border-style: dashed; }
.inv.ov > :is(.previewDock, .stackBox, .currentCopy, form), .inv.ov #open, .inv.ov #pinPreview { display: none; }
.inv:not(.ov) #overview { display: none; }
.inv form { padding: 24px 0 0; display: grid; gap: 28px; }
.inv .currentCopy { display: grid; gap: 12px; padding: 20px 0 4px; border-top: 1px solid var(--line); }
.inv .verdictPanel { display: grid; gap: 16px; margin-top: 12px; padding: 20px; background: #fff; color: var(--bg); border-radius: 8px; }
.inv .verdictPanel .sectionHead h2, .inv .verdictPanel .sectionHead p, .inv .verdictPanel .label, .inv .verdictPanel button { color: var(--bg); }
.inv .verdictPanel button::before { background: var(--bg); }
.inv .verdictPanel button:is(:hover, [aria-pressed="true"]) { color: #fff; }
.inv .verdictPanel input { background: oklch(0.94 0.008 275); border-color: oklch(0.75 0.01 275); color: var(--bg); }
.inv .verdictPanel input:focus { background: #fff; border-color: var(--bg); }
.inv .copyGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 32px; margin: 0; }
.inv .copyGrid > div { display: grid; gap: 5px; }
.inv .copyGrid dt { color: var(--muted); font: 800 10px/1 var(--slab); letter-spacing: .08em; text-transform: uppercase; }
.inv .copyGrid dd { margin: 0; color: var(--fg); font-size: 15px; line-height: 1.45; }
.inv .copyGrid .accentEdit { grid-column: 1 / -1; padding-top: 4px; }
.inv .accentEdit dd { display: grid; gap: 10px; }
.inv .accentBase { display: grid; grid-template-columns: 42px minmax(180px, 320px) auto; gap: 10px; align-items: center; }
.inv .accentBase input[type="text"], .accentEdit > dd > input { font: 500 12px/1.4 var(--slab); }
.inv .accentPreview { display: block; width: 100%; height: 48px; border: 1px solid var(--line); border-radius: 6px; }
.inv .accentPicker { appearance: none; width: 42px; height: 42px; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: none; cursor: pointer; }
.inv .accentPicker::-webkit-color-swatch-wrapper { padding: 3px; }
.inv .accentPicker::-webkit-color-swatch { border: 0; border-radius: 3px; }
.inv .accentActions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 0; align-items: center; }
.inv .accentActions select { width: min(240px, 100%); }
.inv .copyGrid input[data-changed="true"] { border-color: var(--draft); }
.inv .sectionHead { display: grid; gap: 6px; }
.inv .sectionHead h2 { margin: 0; font: 600 22px/1.2 var(--sans); letter-spacing: 0; color: var(--fg); }
.inv .sectionHead p { margin: 0; max-width: 65ch; color: var(--muted); font-size: 13px; }
.inv section { display: grid; gap: 10px; }
.inv .quick { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: end; }
.inv .quick .grp { display: grid; gap: 5px; }
.inv .quick .wide { flex: 1 1 260px; }
.inv .cols { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(300px, .8fr); gap: 24px 48px; align-items: start; }
.inv .side { display: grid; gap: 12px; }
.inv .seg { display: flex; flex-wrap: wrap; gap: 2px; }
.inv :is(input[type="text"], textarea, select) { width: 100%; min-width: 0; min-height: 40px; box-sizing: border-box; background: color-mix(in oklab, var(--fg) 3%, transparent); border: 1px solid var(--line); border-radius: 6px; padding: 9px 10px; color: var(--fg); }
.inv :is(input[type="text"], textarea, select):focus { outline: none; border-color: var(--focus); background: color-mix(in oklab, var(--fg) 5%, transparent); }
.inv select option { background: var(--bg); }
.inv textarea { resize: vertical; min-height: 28px; }
.inv .field { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 10px; align-items: center; }
.inv .field > span { color: var(--muted); font: 800 10px/1 var(--slab); letter-spacing: 0.1em; text-transform: uppercase; }
/* A meta field that differs from toys.json shows a left rule. */
.inv .field input[data-changed="true"] { box-shadow: inset 2px 0 var(--draft); padding-left: 8px; }
.inv .area { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; gap: 8px; align-items: start; padding: 16px 0; border-top: 1px solid var(--line); }
.inv .area > .flag { justify-self: start; }
.inv .area > .flag[data-ok="false"] { color: var(--flag); }
.inv .area > .add { display: flex; gap: 2px; }
/* + Bug and + Idea show on hover or focus; a touch screen shows them always. */
.inv .area > .add { opacity: 0; }
.inv .area:is(:hover, :focus-within) > .add { opacity: 1; }
@media (hover: none) { .inv .area > .add { opacity: 1; } }
.inv .area > .items { grid-column: 2 / -1; display: grid; gap: 6px; }
.inv .area > .items:empty { display: none; }
.inv .item { display: grid; grid-template-columns: 70px 84px minmax(0, 1fr) 30px; gap: 6px; }
.inv .item .tag { align-self: center; color: var(--muted); }
.inv .item.bug .tag { color: var(--flag); }
.inv details { border-top: 1px solid var(--line); }
.inv details > summary { cursor: pointer; padding: 10px 0; list-style: none; display: flex; gap: 10px; align-items: baseline; }
.inv details > summary::-webkit-details-marker { display: none; }
.inv details > summary::before { content: "+"; color: var(--dim); width: 10px; }
.inv details[open] > summary::before { content: "–"; }
.inv details > summary .sum { color: var(--muted); font: 500 11px/1.3 var(--slab); }
.inv details > .body { display: grid; gap: 12px; padding: 8px 0 20px; }
.inv details > .body.quick { display: flex; }
.inv details.workspace { border-top: 1px solid var(--fg); }
.inv details.workspace > summary { padding: 20px 0; align-items: center; }
.inv details.workspace > summary .label { font: 600 20px/1.2 var(--sans); letter-spacing: 0; text-transform: none; color: var(--fg); }
.inv details.workspace > summary .sum { margin-left: auto; }
.inv details.workspace > .body { padding-bottom: 28px; }
.inv .actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; position: sticky; bottom: 0; z-index: 2; background: var(--bg); padding: 10px 0; border-top: 1px solid var(--line); }
.inv .actions button { color: var(--fg); }
.inv .actions button.ask { color: var(--warn); }
.inv .actions button.ask:hover { color: var(--bg); }
.inv .status, .inv .keys { font: 500 10px/1.3 var(--slab); color: var(--muted); }
.inv .keys { margin-left: auto; color: var(--dim); }
.inv button[aria-pressed="true"]::before { clip-path: inset(0 0); }
.inv button[aria-pressed="true"] { color: var(--bg); }
@media (hover: hover) and (pointer: fine) {
  .inv button:hover::before { clip-path: inset(0 0); }
  .inv button:hover { color: var(--bg); }
}
@media (max-width: 1000px) {
  .inv .cols { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 640px) {
  .inv #frame { height: 320px; }
  .inv .reviewLock.pinned { top: 100px; }
  .inv .previewDock { grid-template-columns: 1fr; }
  .inv .previewDock.pinned { height: auto; }
  .inv .previewDock > :is(.frameBox, .iconHero, .logos) { grid-column: 1; grid-row: auto; }
  .inv .previewDock .tile.large { width: min(400px, 100%); height: auto; aspect-ratio: 1; }
  .inv .previewDock.pinned #frame { height: 26vh; }
  .inv .previewDock.pinned .logos { grid-template-columns: repeat(3, 60px); }
  .inv .previewDock.pinned .tile { width: 60px; height: 60px; }
  .inv .sectionHead h2 { font-size: 20px; }
  .inv .copyGrid { grid-template-columns: minmax(0, 1fr); }
  .inv .quick { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 12px; }
  .inv .quick .wide { grid-column: 1 / -1; }
  .inv .area { grid-template-columns: 82px minmax(0, 1fr); }
  .inv .area > .add { grid-column: 2; }
  .inv .area > .items { grid-column: 1 / -1; }
  .inv .item { grid-template-columns: 64px 76px minmax(0, 1fr) 30px; gap: 4px; }
  .inv .field { grid-template-columns: 64px minmax(0, 1fr); }
  .inv .keys { flex-basis: 100%; margin-left: 0; }
}
@media (max-height: 500px) {
  .inv .previewDock.pinned { height: 160px; }
  .inv .previewDock.pinned #frame { height: 140px; }
  .inv .previewDock.pinned .logos { grid-template-columns: repeat(3, 64px); }
  .inv .previewDock.pinned .tile { width: 64px; height: 64px; }
  .inv .previewDock.pinned figcaption { display: none; }
}
@media (pointer: coarse) {
  .inv button { min-height: 36px; }
  .inv :is(input[type="text"], select) { min-height: 44px; }
}
.inv .ctl { display: grid; gap: 22px; }
.inv .ctl-source, .inv .ctl-inline { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: end; }
.inv .ctl-source .field { grid-template-columns: 52px minmax(150px, 220px); }
.inv .ctl-source select { width: auto; }
.inv .ctl > .status:empty { display: none; }
.inv .ctl-empty, .inv .ctl-current { margin: 0; color: var(--muted); }
.inv .ctl button:disabled { opacity: .35; cursor: default; }
.inv .ctl-observed, .inv .ctl-edit, .inv .ctl-panel { display: grid; gap: 12px; }
.inv .ctl > section + section { border-top: 1px solid var(--line); padding-top: 22px; }
.inv .ctl-line { display: grid; grid-template-columns: 110px minmax(0, 1fr) 50px auto; gap: 8px; align-items: center; }
.inv .is-deleted > :not(button) { opacity: .5; text-decoration: line-through; }
.inv .barLive { height: 280px; overflow: hidden; border-radius: 12px; background: var(--stage, #000); }
.inv .barLive iframe { display: block; width: 100%; height: 100%; border: 0; }
.inv .ctl-line code { color: var(--muted); }
.inv .ctl-control { display: grid; gap: 10px; padding: 16px 0; border-top: 1px solid var(--line); }
.inv .ctl-grid { display: grid; grid-template-columns: 100px 110px minmax(0, 1fr) auto; gap: 8px; }
.inv .ctl-grid > :nth-child(4) { grid-column: 1 / 4; grid-row: 2; }
.inv .ctl-grid > :nth-child(5) { grid-column: 1; grid-row: 3; }
.inv .ctl-grid > :nth-child(6) { grid-column: 2 / 4; grid-row: 3; }
.inv .ctl-grid > :nth-child(7) { grid-column: 4; grid-row: 1; }
.inv .ctl-control textarea { min-height: 54px; }
.inv .ctl-entry { display: grid; grid-template-columns: minmax(80px, 1fr) minmax(140px, 3fr) 30px 30px auto; gap: 4px; align-items: center; }
.inv .ctl-entry:has(> code) { grid-template-columns: 110px minmax(0, 1fr) auto; }
@media (max-width: 640px) {
  .inv .ctl-grid { grid-template-columns: 70px 80px minmax(0, 1fr) auto; gap: 4px; }
  .inv .ctl-line { grid-template-columns: 90px minmax(0, 1fr) auto; }
  .inv .ctl-line code { display: none; }
  .inv .ctl-entry { grid-template-columns: 30px 30px minmax(0, 1fr); }
  .inv .ctl-entry input { grid-column: 1 / -1; }
}
@media (prefers-reduced-motion: reduce) {
  .inv button, .inv button::before { transition: none; }
}
`;

const MARKUP = `<div class="inv" id="inv">
  <div class="reviewLock" id="reviewLock">
  <header>
    <h1 id="invTitle">Toy</h1>
    <a id="open" target="_blank" rel="noopener">Open tab ↗</a>
    <button type="button" id="pinPreview" aria-pressed="false">Pin preview</button>
    <button type="button" id="lightUI" aria-pressed="false">Light UI</button>
    <button type="button" id="ovBtn">Overview</button>
  </header>
  <div id="overview" aria-live="polite"></div>
  <div class="previewDock" id="previewDock">
  <div class="frameBox" id="frameBox"><iframe id="frame" title="Toy" allow="autoplay; fullscreen; gyroscope; accelerometer"></iframe><button type="button" class="playToy" id="playToy"><span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>Play</span></button></div>
  <figure class="iconHero"><div class="tile large"><iframe class="menuFrame" id="menuFrameLarge" title="Large menu icon" tabindex="-1"></iframe><span class="none" id="iconLargeNone">Loading the menu…</span></div><figcaption>Menu icon · large</figcaption></figure>
  <div class="logos" aria-label="Toy icon previews">
    <figure><div class="tile" id="iconTile"><iframe class="menuFrame" id="menuFrame" title="True-size menu icon" tabindex="-1"></iframe><span class="none" id="iconNone">Loading the menu…</span></div><figcaption>Menu icon · true size</figcaption></figure>
    <figure><div class="tile" id="embTile"></div><figcaption>Intro emblem</figcaption></figure>
    <figure><div class="tile small flash" id="flashTile"></div><figcaption>Flash</figcaption></figure>
  </div>
  </div>
  <details class="stackBox"><summary><span class="label">Technical stack</span><span class="sum" id="stackSummary">Reading the page…</span></summary><div class="stack mono" id="stack" aria-label="Detected stack"></div></details>
  </div>
  <section class="currentCopy" aria-labelledby="currentCopyTitle">
    <div class="sectionHead">
      <h2 id="currentCopyTitle">Toy copy</h2>
      <p>Edit the live titles, translations, subtitles, and How to play helper.</p>
    </div>
    <dl class="copyGrid" id="currentCopy"></dl>
    <section class="verdictPanel" aria-labelledby="verdictTitle">
      <div class="sectionHead">
        <h2 id="verdictTitle">Overall verdict</h2>
        <p>Judge the toy first. Triage and tags set up the work that follows.</p>
      </div>
      <div class="quick">
        <div class="grp"><span class="label">Verdict</span><div class="seg" id="verdict"></div></div>
        <div class="grp wide"><span class="label">Summary</span><input type="text" id="summary" placeholder="One line on the toy"></div>
      </div>
    </section>
  </section>
  <form id="form" autocomplete="off">
    <details id="triBox" data-key="triage"><summary><span class="label">Triage</span><span class="sum" id="triSum"></span></summary>
      <div class="body quick">
        <div class="grp"><span class="label">Priority</span><div class="seg" id="priority"></div></div>
        <div class="grp"><span class="label">Effort</span><div class="seg" id="effort"></div></div>
        <div class="grp"><span class="label">Risk</span><div class="seg" id="risk"></div></div>
        <div class="grp"><span class="label">GPU</span><div class="seg" id="heavy"></div></div>
      </div></details>
    <div class="cols">
      <section aria-label="Notes by area" class="reviewAreas">
        <div class="sectionHead">
          <h2>Review by area</h2>
          <p>Flag what needs work, then add bugs and ideas in context.</p>
        </div>
        <div id="areas"></div>
      </section>
      <div class="side">
        <details id="metaBox" data-key="meta"><summary><span class="label">Series &amp; shelf</span><span class="sum" id="metaSum"></span></summary><div class="body" id="meta"></div></details>
        <details id="modBox" data-key="mod"><summary><span class="label">Modularize</span><span class="sum" id="modSum"></span></summary><div class="body" id="modular"></div></details>
        <label class="field"><span>Tags</span><input type="text" id="tags" placeholder="phone, perf, needs-asset"></label>
      </div>
    </div>
    <details id="controlBox" class="workspace" data-key="controls"><summary><span class="label">Controls &amp; How to play</span><span class="sum" id="controlSum"></span></summary><div class="body" id="controls"></div></details>
    <details id="barBox" class="workspace" data-key="barpreview"><summary><span class="label">Bar Preview</span><span class="sum">Actual Bar v3 · live controls</span></summary><div class="body"><div class="barLive"><iframe id="barFrame" title="Actual Bar v3 preview"></iframe></div></div></details>
    <div class="actions">
      <button type="button" id="save">Save toy JSON</button>
      <button type="button" id="exportAll">Export all JSON</button>
      <button type="button" id="clear">Clear</button>
      <span class="status" id="status"></span>
      <span class="status" id="count"></span>
      <span class="keys">Alt+J next · Alt+K previous</span>
    </div>
  </form>
</div>`;
// Inventory workbench: one schema-3 record per toy. Format: docs/inventory/schema.md.
const SCHEMA = INVENTORY_SCHEMA;
const KEY = 'stimming.inventory.';
const AREAS = ['icon', 'intro', 'bar', 'controls', 'graphics', 'sound', 'perf'];
const FINDING_AREAS = ['meta', ...AREAS];
const META = [['name', 'Name'], ['nl', 'Dutch'], ['ipa', 'IPA'], ['tag', 'Motto'], ['tagNl', 'Motto NL'], ['accent', 'Accent']];
const VERDICTS = ['keep', 'polish', 'rework', 'cut'];
// The desk's one verdict vocabulary; stored values keep their words.
const VERDICT_WORD = /** @type {Record<string, string>} */ ({ keep: 'Good', polish: 'Fix (small)', rework: 'Fix (big)', cut: 'Cut' });
const KINDS = ['bug', 'gaffe'];
const SEVERITIES = ['blocker', 'major', 'minor', 'polish'];
const SIZES = ['S', 'M', 'L'];
const MOVES = ['none', 'to-main', 'to-lab'];
const PRIORITIES = ['now', 'next', 'later', 'never'];
const EFFORTS = ['S', 'M', 'L', 'XL'];
const RISKS = ['low', 'mid', 'high'];
const SHARED = ['stim', 'intro', 'gl', 'environment', 'fire', 'daytime', 'detail', 'sky', 'water', 'wetglass',
  'precip', 'weather', 'flare', 'glow', 'grade', 'output', 'bokeh', 'air', 'glassrain', 'rocket', 'signal'];

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

// Fetch failures give null, never a thrown error.
const load = (/** @type {string} */ url, /** @type {'json'|'text'} */ as) =>
  fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r[as]() : null)).catch(() => null);

let toys = /** @type {any} */ ({});
let series = /** @type {any} */ ({});
let done = new Set();

// Main shelf first by number, then the Lab in file order.
let ids = /** @type {string[]} */ ([]);

/** @type {Record<string, 'saved'|'draft'|undefined>} */
const state = {};
/** @type {Record<string, any>} */
const saved = {};
/** @type {Record<string, Promise<any>>} */
const stacks = {};
let current = '';
/** @type {any} */
let dirHandle = null;
/** @type {any} */
let rec;

const store = {
  get(/** @type {string} */ id) { try { return JSON.parse(localStorage.getItem(KEY + id) || 'null'); } catch { return null; } },
  set(/** @type {string} */ id, /** @type {any} */ v) { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch {} },
  drop(/** @type {string} */ id) { try { localStorage.removeItem(KEY + id); } catch {} },
};


// ---- What each item does: the hover box text. ----
/** @type {Record<string, string>} */
const INFO = {
  // Libraries
  'three': 'three.js: the 3D engine. Scenes, cameras, meshes, materials and lights, drawn with WebGL.',
  'three/webgpu': 'three.js WebGPU build: the same engine on the newer WebGPU API, with a WebGL2 fallback.',
  'three/tsl': 'Three Shading Language: three.js shaders written as JavaScript node graphs, for the WebGPU build.',
  'culori': 'culori: colour maths. Converts and mixes colours in OKLCH and OKLab.',
  'gsap': 'GSAP: a tween and timeline library for animating values and DOM.',
  'simplex-noise': 'simplex-noise: smooth random noise in 2D, 3D and 4D, for organic motion and shapes.',
  'tone': 'Tone.js: synths, effects and scheduling on top of Web Audio.',
  'js-yaml': 'js-yaml: reads and writes YAML text.',
  // three.js addons
  'AfterImageNode': 'Addon (WebGPU): a fading trail of earlier frames over the picture.',
  'BloomNode': 'Addon (WebGPU): bloom, a soft glow round bright parts of the picture.',
  'BokehPass': 'Addon: depth of field. Things off the focus distance blur.',
  'BokehShader2': 'Addon: a fuller depth-of-field shader with shaped bokeh discs.',
  'Line2': 'Addon: a thick line object (with LineGeometry and LineMaterial).',
  'BufferGeometryUtils': 'Addon: tools to merge geometries, weld vertices and build tangents.',
  'CopyShader': 'Addon: a plain copy pass, used inside post-processing chains.',
  'DragControls': 'Addon: drag 3D objects with the pointer.',
  'EffectComposer': 'Addon: runs a chain of post-processing passes after the 3D render.',
  'FXAAShader': 'Addon: fast approximate anti-aliasing on the final picture.',
  'GLTFLoader': 'Addon: loads glTF / GLB 3D model files.',
  'GTAOPass': 'Addon: ground-truth ambient occlusion, soft contact shadows in corners.',
  'GaussianBlurNode': 'Addon (WebGPU): a Gaussian blur of a texture.',
  'ImprovedNoise': 'Addon: Ken Perlin\'s improved noise in JavaScript.',
  'LineGeometry': 'Addon: geometry for thick lines (pairs with LineMaterial).',
  'LineMaterial': 'Addon: a material that draws lines wider than one pixel.',
  'MeshSurfaceSampler': 'Addon: picks random points on a mesh surface, for scattering.',
  'OrbitControls': 'Addon: orbit, pan and zoom a camera with the pointer.',
  'OutputPass': 'Addon: the last post pass. Tone mapping and sRGB conversion.',
  'Pass': 'Addon: the base class and full-screen quad for custom post passes.',
  'RectAreaLightUniformsLib': 'Addon: the lookup tables that rectangular area lights need.',
  'Reflector': 'Addon: a flat mirror that renders the scene reflected.',
  'RenderPass': 'Addon: the first post pass. Renders the scene into the chain.',
  'RoomEnvironment': 'Addon: a built-in studio room, used as an environment map for reflections.',
  'RoundedBoxGeometry': 'Addon: a box with rounded edges.',
  'ShaderPass': 'Addon: a post pass that runs one custom fragment shader.',
  'UnrealBloomPass': 'Addon: bloom, a multi-scale glow round bright parts of the picture.',
  'WebGPU': 'Addon: checks whether the browser supports WebGPU.',
  'curlNoise': 'Addon (TSL): curl noise, a swirling flow field with no sinks.',
  // Renderers
  'WebGL2': 'Raw WebGL2: the toy draws with its own shaders on the GPU, often through shared/gl.js.',
  'three WebGL': 'three.js with its WebGL renderer.',
  'three WebGPU': 'three.js with its WebGPU renderer.',
  'Canvas 2D': 'The browser\'s 2D canvas: paths, fills and images, drawn on the CPU. Often only for small textures.',
  'DOM': 'Plain page elements and CSS; no canvas renderer found.',
  'DOM/SVG': 'Page elements and inline SVG; no canvas renderer found.',
  // Shared modules
  'stim': 'shared/stim.js: the shell. Page setup, the bar, settings, sound kit, quality, idle.',
  'intro': 'shared/intro.js: the intro. Emblem in a flash box, the name, hold until ready.',
  'gl': 'shared/gl.js: raw WebGL2 plumbing. Programs, render targets, the full-screen triangle.',
  'environment': 'shared/environment.js: the environment runner. Every shader bundle in one frame.',
  'fire': 'shared/fire.js: fire and smoke, a 3D fluid on the GPU drawn as a lit volume (WebGPU).',
  'daytime': 'shared/daytime.js: time of day. One hour drives sun, moon, light, stars and lamps.',
  'detail': 'shared/detail.js: the detail driver. One quality level for shaders and canvas.',
  'sky': 'shared/sky.js: the sky bundle. Sky by direction, stars, height haze.',
  'water': 'shared/water.js: a water surface that never aliases.',
  'wetglass': 'shared/wetglass.js: the wet window pane in one piece.',
  'precip': 'shared/precip.js: rain and snow in the air, on the frame.',
  'weather': 'shared/weather.js: one weather value drives the bundled shaders together.',
  'flare': 'shared/flare.js: lens flare.',
  'glow': 'shared/glow.js: glow orbs round lights, and a bloom chain for raw WebGL2.',
  'grade': 'shared/grade.js: the grade. Tint, vignette and film grain on linear colour.',
  'output': 'shared/output.js: the last step of a frame. Tone curve, sRGB and dither.',
  'bokeh': 'shared/bokeh.js: disc bokeh.',
  'air': 'shared/air.js: the air as single scatter, at any height.',
  'glassrain': 'shared/glassrain.js: rain on a window pane, and pane fog.',
  'rocket': 'shared/rocket.js: one rocket model in three sizes, and its flame.',
  'signal': 'shared/signal.js: Bar v3, the Signal bar.',
  'favicon': 'shared/favicon.js: the tab icon.',
  // Bar, sound, TypeScript
  'Signal bar': 'The toy gives the shell a bar spec; the shell builds the shared Signal bar.',
  'Signal bar, no controls': 'The toy uses the shell (intro, settings) but gives it no controls.',
  'own bar': 'The toy builds its own controls and does not use the shell.',
  'Web Audio': 'Sound through the browser\'s Web Audio, mostly via the shell\'s audio kit.',
  'Tone.js': 'Sound through Tone.js.',
  'none': 'No sound code found.',
  'yes': 'TypeScript: source in <id>/src/, bundled by esbuild to dist/main.js.',
  'no': 'Plain JavaScript in the page.',
  '0.170.0': 'three.js 0.170.0: the pinned version for the WebGL build.',
  '0.186.1': 'three.js 0.186.1: the pinned version for the WebGPU build.',
};
const infoOf = (/** @type {string} */ k) => INFO[k] || INFO[k.replace(/^three\/addons:/, '')] || '';

// One hover box serves every item that carries data-info.
const tip = Object.assign(document.createElement('div'), { id: 'tip', role: 'tooltip', hidden: true });
document.body.append(tip);
addEventListener('pointerover', e => {
  const el = /** @type {HTMLElement} */ (e.target).closest?.('[data-info]');
  if (!(el instanceof HTMLElement) || !el.dataset.info) { tip.hidden = true; return; }
  tip.textContent = el.dataset.info;
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  tip.style.left = `${Math.min(r.left, innerWidth - tip.offsetWidth - 8)}px`;
  tip.style.top = `${r.bottom + 6 + tip.offsetHeight > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6}px`;
});

// ---- Stack detection: reads the page and its local modules. ----

// A specifier holds no spaces, brackets or template marks.
const IMPORT = /\b(?:from\s*|import\s*\(\s*|import\s+)['"]([\w@./:+-]+)['"]/g;
const SRC = /<script[^>]*\ssrc=["']([^"']+)["']/g;

async function scan(/** @type {string} */ id, /** @type {string} */ build) {
  const base = new URL(`../${id}/`, location.href);
  const entry = new URL('index.html', base).href;
  const queue = [entry], seen = new Set(queue), libs = new Set(), shared = new Set(), files = [];
  let text = '', three = '', ts = false;
  while (queue.length && files.length < 16) {
    const url = /** @type {string} */ (queue.shift());
    const body = await load(url, 'text');
    if (!body) continue;
    files.push(url.slice(base.href.length));
    text += body;
    // A TypeScript toy's page loads its esbuild bundle from dist/.
    if (url === entry) ts = /dist\/main\.js/.test(body);
    three ||= (body.match(/"three":\s*"[^"]*three@([\d.]+)/) || [])[1] || '';
    // A script src is always a path; an import without ./ is a bare name.
    const specs = [...[...body.matchAll(IMPORT)].map(m => m[1]),
      ...[...body.matchAll(SRC)].map(m => (/^(https?:)?\/\/|^[./]/.test(m[1]) ? m[1] : `./${m[1]}`))];
    for (const s of specs) {
      if (/^(https?:)?\/\//.test(s)) { libs.add(s.replace(/^.*npm\/([^@/]+).*$/, '$1')); continue; }
      if (!/^[./]/.test(s)) { libs.add(s.replace(/^(three\/addons)\/.*\/([\w-]+)\.js$/, '$1:$2')); continue; }
      const u = new URL(s, url).href;
      const m = u.match(/\/shared\/(?:menu\/)?([\w-]+)\.js$/);
      if (m) { shared.add(m[1]); continue; }
      if (u.startsWith(base.href) && /\.m?js$/.test(u) && !seen.has(u)) { seen.add(u); queue.push(u); }
    }
  }
  const has = (/** @type {RegExp} */ re) => re.test(text);
  const renderer = [
    has(/WebGPURenderer|three\/webgpu/) && 'three WebGPU',
    has(/WebGLRenderer/) && 'three WebGL',
    (shared.has('gl') || shared.has('environment') || has(/getContext\(\s*['"]webgl2/)) && 'WebGL2',
    has(/getContext\(\s*['"]2d/) && 'Canvas 2D',
  ].filter(Boolean);
  // Inline SVG counts only when no canvas renderer is found.
  if (!renderer.length) renderer.push(has(/<svg[\s>]/) ? 'DOM/SVG' : 'DOM');
  return {
    libraries: [...libs].sort(),
    three: [...libs].some(l => String(l).startsWith('three')) ? three || '?' : null,
    shared: [...shared].sort(),
    renderer,
    bar: !shared.has('stim') ? 'own bar' : has(/\bbar\s*:/) ? 'Signal bar' : 'Signal bar, no controls',
    sound: has(/from\s*['"]tone['"]/) ? 'Tone.js' : has(/audioKit|AudioContext/) ? 'Web Audio' : 'none',
    typescript: ts,
    files,
  };
}

const stackOf = (/** @type {string} */ id, /** @type {string} */ build) => (stacks[`${id}:${build}`] ??= scan(id, build));

function renderStack(/** @type {any} */ s) {
  const part = (/** @type {string} */ k, /** @type {string[]} */ items, info = true) => {
    const div = document.createElement('div');
    const span = document.createElement('span');
    items.forEach((v, i) => {
      const it = Object.assign(document.createElement('i'), { textContent: v });
      const text = info ? infoOf(v) : '';
      if (text) it.dataset.info = text;
      span.append(...(i ? [', '] : []), it);
    });
    if (!items.length) span.textContent = '–';
    div.append(Object.assign(document.createElement('b'), { textContent: k }), span);
    return div;
  };
  $('stackSummary').textContent = [...s.renderer, s.bar, s.sound, s.typescript ? 'TypeScript' : 'JavaScript'].join(' · ');
  $('stack').replaceChildren(
    part('render', s.renderer),
    part('libs', s.libraries.map((/** @type {string} */ l) => l.replace(/^three\/addons:/, ''))),
    part('three', s.three ? [s.three] : []),
    part('shared', s.shared),
    part('bar', [s.bar]),
    part('sound', [s.sound]),
    part('ts', [s.typescript ? 'yes' : 'no']),
    part('files', s.files, false));
}

// ---- Records. ----

function snapshot(/** @type {string} */ id) {
  const t = toys[id];
  return { name: t.name, nl: t.nl, ipa: t.ipa, tag: t.tag, tagNl: t.tagNl, helpQuip: t.helpQuip, accent: t.accent, emblem: t.emblem, shelf: t.number == null ? 'lab' : 'main',
    number: t.number, series: t.series, stage: t.stage, version: t.version, sound: t.sound, done: done.has(id) };
}

function blank(/** @type {string} */ id) {
  const t = toys[id];
  return {
    schema: SCHEMA, id, date: '', build: 'fresh', snapshot: snapshot(id), stack: null,
    verdict: '', summary: '',
    meta: { name: t.name, nl: t.nl, ipa: t.ipa, tag: t.tag, tagNl: t.tagNl, accent: t.accent, accentBase: '', series: t.series ?? '', notes: '' },
    areas: Object.fromEntries(AREAS.map(a => [a, { ok: true, notes: '' }])),
    triage: { priority: '', effort: '', risk: '', heavy: false, tags: '' },
    modular: { toTypeScript: false, bar: 'none', dropLegacy: false, adopt: [], extract: '', notes: '' },
    controls: blankControls(),
    findings: [], expansions: [], shelfMove: 'none',
  };
}

// Fills fields a record from an older shape lacks.
function upgrade(/** @type {any} */ r, /** @type {string} */ id) {
  const b = blank(id);
  const out = { ...b, ...r, schema: SCHEMA };
  for (const k of ['meta', 'triage', 'modular']) out[k] = { ...b[k], ...(r[k] || {}) };
  out.controls = upgradeControls(r.controls);
  out.areas = Object.fromEntries(AREAS.map(a => [a, { ...b.areas[a], ...(r.areas?.[a] || {}) }]));
  return out;
}

// A local draft wins over the saved file when it is newer.
function recordFor(/** @type {string} */ id) {
  const local = store.get(id), file = saved[id];
  const r = local && (!file || (local.edited || 0) > (file.edited || 0)) ? local : file ? structuredClone(file) : blank(id);
  return upgrade(r, id);
}

const strip = (/** @type {any} */ r) => JSON.stringify({ ...r, edited: 0, date: '', stack: null, snapshot: null });
const isSame = (/** @type {string} */ id) => !!saved[id] && !!store.get(id) && strip(upgrade(store.get(id), id)) === strip(upgrade(saved[id], id));

// The local server lists the folder, so only existing files are fetched.
async function probeSaved() {
  const listing = (await load('../docs/inventory/', 'text')) || '';
  const found = [...listing.matchAll(/href="(?:[^"]*\/)?([\w-]+)\.json"/g)].map(m => m[1]).filter(id => toys[id]);
  await Promise.all(found.map(async id => { const r = await load(`../docs/inventory/${id}.json`, 'json'); if (r) saved[id] = r; }));
  for (const id of ids) state[id] = store.get(id) && !isSame(id) ? 'draft' : saved[id] ? 'saved' : undefined;
  // The saved files change many items at once.
  desk?.refresh('all');
}

// ---- List. ----

// The desk's strip is the list; a refresh redraws its dots and the tab word.
function renderList() { desk?.refresh(); }

function select(/** @type {string} */ id) {
  if (id === 'overview') return overview();
  $('inv')?.classList.remove('ov');
  current = id;
  rec = recordFor(id);
  rec.snapshot = snapshot(id);
  const t = toys[id];
  if (rec.controls.observed.source === 'none') rec.controls.observed.panel.helpQuip = t.helpQuip ?? null;
  $('invTitle').replaceChildren(t.name, Object.assign(document.createElement('small'), { textContent: t.version ? `${id} · v${t.version}` : id }));
  rec.build = 'fresh';
  showFrame();
  renderForm();
  showIcon();
  renderList();
  syncBarPreview();
}

function syncBarPreview() {
  const box = /** @type {HTMLDetailsElement|null} */ ($('barBox'));
  const frame = /** @type {HTMLIFrameElement|null} */ ($('barFrame'));
  if (!box || !frame) return;
  if (!box.open) { frame.src = 'about:blank'; return; }
  const id = current;
  frame.onload = () => {
    if (id !== current) return;
    const doc = frame.contentDocument;
    if (!doc) return;
    const css = doc.createElement('style');
    css.textContent = `
      html, body, body > .wrap, .stim-frame { height: 100% !important; overflow: hidden !important; }
      body > .wrap { padding: 0 !important; display: block !important; }
      .wrap > header, .about, .intro { display: none !important; }
      .stim-frame > .stage { display: block !important; height: 100% !important; visibility: hidden !important; }
      .sg-ui, .sg-bar[data-off], .sg-home[data-off] { visibility: visible !important; pointer-events: auto !important; }
    `;
    doc.head.append(css);
  };
  frame.src = `../${current}/?toyonly&qa`;
}

function showFrame() {
  const url = `../${current}/`;
  // The toy loads only on Play, and without its annex.
  const frame = /** @type {HTMLIFrameElement} */ ($('frame')), play = /** @type {HTMLButtonElement} */ ($('playToy'));
  const box = /** @type {HTMLElement} */ ($('frameBox'));
  frame.src = 'about:blank';
  box.style.setProperty('--still', `url("../shared/stills/${current}.webp")`);
  box.classList.add('idle');
  play.setAttribute('aria-label', `Play ${toys[current]?.name || current}`);
  play.hidden = false;
  play.onclick = () => { play.hidden = true; box.classList.remove('idle'); frame.src = `${url}?toyonly&qa`; frame.focus(); };
  /** @type {HTMLAnchorElement} */ ($('open')).href = url;
  $('stackSummary').textContent = 'Reading the page…';
  $('stack').textContent = 'Reading the page…';
  const id = current, build = rec.build;
  stackOf(id, build).then(s => { if (id === current && build === rec.build) { rec.stack = s; renderStack(s); } });
}

// ---- Form parts. ----

function seg(/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(w: string) => void} */ pick, toggle = true, /** @type {Record<string, string>} */ label = {}) {
  const host = document.createElement('div');
  host.className = 'seg';
  host.append(...words.map(w => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label[w] ?? w;
    b.setAttribute('aria-pressed', String(w === value));
    b.onclick = () => { pick(toggle && w === value ? '' : w); renderForm(); touch(); };
    return b;
  }));
  return host;
}

function pickList(/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(v: string) => void} */ set) {
  const s = document.createElement('select');
  s.append(...words.map(w => new Option(w || '–', w, false, w === value)));
  s.onchange = () => { set(s.value); touch(); };
  return s;
}

function text(/** @type {string} */ value, /** @type {string} */ hint, /** @type {(v: string) => void} */ set, line = false) {
  const t = document.createElement(line ? 'input' : 'textarea');
  if (t instanceof HTMLInputElement) t.type = 'text'; else t.rows = 1;
  t.value = value;
  t.placeholder = hint;
  t.oninput = () => { set(t.value); touch(); };
  return t;
}

function field(/** @type {string} */ label, /** @type {Node} */ control) {
  const row = document.createElement('label');
  row.className = 'field';
  row.append(Object.assign(document.createElement('span'), { textContent: label }), control);
  return row;
}

function check(/** @type {boolean} */ on, /** @type {string} */ label, /** @type {(v: boolean) => void} */ set) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.setAttribute('aria-pressed', String(on));
  b.onclick = () => { set(!on); renderForm(); touch(); };
  return b;
}

function del(/** @type {() => void} */ fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'del';
  b.textContent = '×';
  b.setAttribute('aria-label', 'Remove row');
  b.onclick = () => { fn(); renderForm(); touch(); };
  return b;
}

function setSeg(/** @type {string} */ id, /** @type {string[]} */ words, /** @type {string} */ value, /** @type {(w: string) => void} */ pick, /** @type {Record<string, string>} */ label = {}) {
  $(id).replaceWith(Object.assign(seg(words, value, pick, true, label), { id }));
}

function item(/** @type {'bug'|'idea'} */ kind, /** @type {any} */ x, /** @type {any[]} */ list, /** @type {number} */ i) {
  const row = document.createElement('div');
  row.className = `item ${kind}`;
  row.append(
    kind === 'bug' ? pickList(KINDS, x.kind, v => { x.kind = v; }) : Object.assign(document.createElement('span'), { className: 'tag mono', textContent: 'idea' }),
    kind === 'bug' ? pickList(SEVERITIES, x.severity, v => { x.severity = v; }) : pickList(SIZES, x.size, v => { x.size = v; }),
    text(x.text, kind === 'bug' ? 'What goes wrong' : 'What it adds', v => { x.text = v; }),
    del(() => list.splice(i, 1)));
  return row;
}

function addButton(/** @type {string} */ area, /** @type {string} */ label, /** @type {() => void} */ add) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.onclick = () => {
    add();
    renderForm();
    touch();
    // The redraw replaces the button, so find the area by name.
    const rows = document.querySelectorAll(`.area[data-area="${area}"] .item textarea`);
    /** @type {HTMLElement|undefined} */ (rows[rows.length - 1])?.focus();
  };
  return b;
}

function renderCurrentCopy() {
  const fields = [['name', 'English title'], ['nl', 'Dutch title'], ['ipa', 'IPA'], ['tag', 'English subtitle'], ['tagNl', 'Dutch subtitle'], ['helpQuip', 'How to play helper']];
  const out = [];
  for (const [key, label] of fields) {
    const box = document.createElement('div');
    const term = document.createElement('dt'); term.textContent = label;
    const value = document.createElement('dd');
    const control = document.createElement('input');
    control.type = 'text';
    control.id = `copy-${key}`;
    control.value = key === 'helpQuip' ? rec.controls.edits.panel.helpQuip ?? rec.snapshot.helpQuip ?? '' : rec.meta[key] ?? '';
    control.placeholder = rec.snapshot[key] || `Add ${label.toLowerCase()}`;
    control.setAttribute('aria-labelledby', `copy-label-${key}`);
    term.id = `copy-label-${key}`;
    control.dataset.changed = String(control.value !== (rec.snapshot[key] ?? ''));
    control.oninput = () => {
      if (key === 'helpQuip') rec.controls.edits.panel.helpQuip = control.value;
      else rec.meta[key] = control.value;
      control.dataset.changed = String(control.value !== (rec.snapshot[key] ?? ''));
      summaries(); paintLogos(); touch();
    };
    value.append(control); box.append(term, value); out.push(box);
  }
  out.push(renderAccentEditor());
  $('currentCopy').replaceChildren(...out);
}

function renderAccentEditor() {
  const box = document.createElement('div'); box.className = 'accentEdit';
  const term = document.createElement('dt'); term.textContent = 'Accent & gradient'; term.id = 'copy-label-accent';
  const value = document.createElement('dd');
  const original = String(rec.snapshot.accent || '').match(/oklch\([^)]*\)/i)?.[0] || 'oklch(0.8 0.15 80)';
  const base = rec.meta.accentBase ||= original;
  const baseLabel = document.createElement('span'); baseLabel.className = 'label'; baseLabel.textContent = 'Base accent';
  const baseInput = document.createElement('input'); baseInput.type = 'text'; baseInput.value = base;
  baseInput.setAttribute('aria-label', 'Editable base accent in OKLCH');
  const picker = document.createElement('input'); picker.type = 'color'; picker.value = accentToHex(base);
  picker.className = 'accentPicker'; picker.setAttribute('aria-label', 'Pick the base accent colour');
  const preview = document.createElement('span'); preview.className = 'accentPreview'; preview.style.background = rec.meta.accent || 'none';
  const resultLabel = document.createElement('span'); resultLabel.className = 'label'; resultLabel.textContent = 'Resulting accent or gradient';
  const result = document.createElement('input'); result.type = 'text'; result.value = rec.meta.accent || '';
  result.setAttribute('aria-label', 'Resulting accent CSS');
  result.dataset.changed = String((rec.meta.accent || '') !== (rec.snapshot.accent || ''));
  /** @param {string} accent */
  const applyResult = accent => {
    rec.meta.accent = accent; result.value = accent; preview.style.background = accent || 'none';
    result.dataset.changed = String(accent !== (rec.snapshot.accent || ''));
    summaries(); paintLogos(); touch();
  };
  /** @param {string} accent */
  const applyBase = accent => {
    rec.meta.accentBase = accent; baseInput.value = accent; picker.value = accentToHex(accent); applyResult(accent);
  };
  baseInput.oninput = () => applyBase(baseInput.value);
  picker.oninput = () => applyBase(hexToOklch(picker.value) || picker.value);
  result.oninput = () => applyResult(result.value);
  const button = (/** @type {string} */ label, /** @type {() => void} */ fn) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; return b;
  };
  const baseLine = document.createElement('div'); baseLine.className = 'accentBase';
  baseLine.append(picker, baseInput, button('Randomize base', () => applyBase(randomColour())));
  const actions = document.createElement('div'); actions.className = 'accentActions';
  const scheme = document.createElement('select'); scheme.setAttribute('aria-label', 'Gradient colour scheme');
  for (const [id, label] of Object.entries(GRADIENT_SCHEMES)) scheme.append(new Option(label, id));
  const generate = button('Generate gradient', () => applyResult(schemeGradient(rec.meta.accentBase, scheme.value)));
  const surprise = button('Random scheme', () => {
    const names = Object.keys(GRADIENT_SCHEMES); scheme.value = names[Math.floor(Math.random() * names.length)];
    applyResult(schemeGradient(rec.meta.accentBase, scheme.value));
  });
  actions.append(scheme, generate, surprise, button('Use solid base', () => applyResult(rec.meta.accentBase)));
  value.append(baseLabel, baseLine, resultLabel, preview, result, actions); box.append(term, value); return box;
}

function captureControls() {
  const frame = /** @type {HTMLIFrameElement} */ ($('frame'));
  const win = /** @type {any} */ (frame.contentWindow);
  if (!win?.__stimUI?.inspect) throw new Error('Play and finish loading first');
  const data = win.__stimUI.inspect();
  return structuredClone(data);
}

function renderForm() {
  renderCurrentCopy();
  const tr = rec.triage;
  setSeg('verdict', VERDICTS, rec.verdict, w => { rec.verdict = w; }, VERDICT_WORD);
  setSeg('priority', PRIORITIES, tr.priority, w => { tr.priority = w; });
  setSeg('effort', EFFORTS, tr.effort, w => { tr.effort = w; });
  setSeg('risk', RISKS, tr.risk, w => { tr.risk = w; });
  // The toy needs a big GPU: it is intensive or poorly optimized.
  const heavy = check(!!tr.heavy, 'needs big GPU', v => { tr.heavy = v; });
  heavy.title = 'Intensive or poorly optimized';
  heavy.dataset.info = 'Intensive or poorly optimized: the toy needs a big GPU to run well.';
  $('heavy').replaceChildren(heavy);
  /** @type {HTMLInputElement} */ ($('summary')).value = rec.summary;
  /** @type {HTMLInputElement} */ ($('tags')).value = tr.tags;

  // Areas: each block holds its flag, notes, bugs and ideas.
  $('areas').replaceChildren(...AREAS.map(a => {
    const box = document.createElement('div');
    box.className = 'area';
    box.dataset.area = a;
    const flag = document.createElement('button');
    flag.type = 'button';
    flag.className = 'flag';
    const mark = () => { flag.textContent = rec.areas[a].ok ? a : `${a} · Fix`; flag.dataset.ok = String(rec.areas[a].ok); };
    mark();
    flag.title = 'Mark this area Fix';
    flag.onclick = () => { rec.areas[a].ok = !rec.areas[a].ok; mark(); touch(); };
    const add = document.createElement('div');
    add.className = 'add';
    add.append(
      addButton(a, '+ bug', () => rec.findings.push({ area: a, kind: 'bug', severity: 'minor', text: '' })),
      addButton(a, '+ idea', () => rec.expansions.push({ area: a, size: 'M', text: '' })));
    const items = document.createElement('div');
    items.className = 'items';
    rec.findings.forEach((/** @type {any} */ f, /** @type {number} */ i) => { if (f.area === a) items.append(item('bug', f, rec.findings, i)); });
    rec.expansions.forEach((/** @type {any} */ x, /** @type {number} */ i) => { if (x.area === a) items.append(item('idea', x, rec.expansions, i)); });
    box.append(flag, text(rec.areas[a].notes, '', v => { rec.areas[a].notes = v; }), add, items);
    return box;
  }));

  // Series, shelf wishes, and meta bugs.
  const metaItems = document.createElement('div');
  metaItems.className = 'items';
  rec.findings.forEach((/** @type {any} */ f, /** @type {number} */ i) => { if (f.area === 'meta') metaItems.append(item('bug', f, rec.findings, i)); });
  $('meta').replaceChildren(
    field('Series', pickList(['', ...Object.keys(series)], rec.meta.series ?? '', v => { rec.meta.series = v; summaries(); paintLogos(); })),
    field('Shelf', seg(MOVES, rec.shelfMove, w => { rec.shelfMove = w; }, false)),
    field('Notes', text(rec.meta.notes, 'Name, emblem, series fit', v => { rec.meta.notes = v; })),
    metaItems);

  // Modularize: moves, shared modules to adopt, code to extract.
  const md = rec.modular;
  const moves = document.createElement('div');
  moves.className = 'seg';
  moves.append(
    check(md.toTypeScript, 'to TypeScript', v => { md.toTypeScript = v; }),
    check(md.bar === 'to-signal', 'to Signal bar', v => { md.bar = v ? 'to-signal' : 'none'; }));
  const adopt = document.createElement('div');
  adopt.className = 'seg';
  adopt.append(...SHARED.map(m => check(md.adopt.includes(m), m, on => {
    md.adopt = on ? [...md.adopt, m] : md.adopt.filter((/** @type {string} */ x) => x !== m);
  })));
  $('modular').replaceChildren(
    field('Moves', moves),
    field('Adopt', adopt),
    field('Extract', text(md.extract, 'Code to lift into shared/', v => { md.extract = v; })),
    field('Notes', text(md.notes, 'Split, drift, dead code', v => { md.notes = v; })));
  renderControlPanel($('controls'), rec, touch, captureControls);
  summaries();
  paintLogos();
  status();
}

// ---- Overview. ----

let ovRun = 0;
async function overview() {
  const run = ++ovRun;
  $('inv').classList.add('ov');
  // The hidden toy stops, so the overview does no per-frame work.
  /** @type {HTMLIFrameElement} */ ($('frame')).src = 'about:blank';
  $('invTitle').replaceChildren('Overview', Object.assign(document.createElement('small'), { textContent: 'libraries and modules, every toy' }));
  const out = $('overview');
  // Eight pages at a time; each toy is read once per visit.
  let n = 0;
  /** @type {Record<string, any>} */
  const all = {};
  const queue = [...ids];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const id = /** @type {string} */ (queue.shift());
      all[id] = await stackOf(id, 'fresh');
      if (run !== ovRun) return;
      out.textContent = `Reading ${++n} of ${ids.length} toys…`;
    }
  }));
  if (run !== ovRun) return;

  /** @type {(pick: (s: any) => string[]) => [string, string[]][]} */
  const group = pick => {
    /** @type {Map<string, string[]>} */
    const m = new Map();
    for (const id of ids) for (const k of pick(all[id])) m.set(k, [...(m.get(k) || []), id]);
    return [...m].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  };
  const lib = (/** @type {string} */ l) => (l.startsWith('three/addons:') ? null : l);
  const tables = [
    ['Libraries', group(s => s.libraries.map(lib).filter(Boolean))],
    ['three.js versions', group(s => (s.three ? [s.three] : []))],
    ['three.js addons', group(s => s.libraries.filter((/** @type {string} */ l) => l.startsWith('three/addons:')).map((/** @type {string} */ l) => l.slice(13)))],
    ['Renderer', group(s => s.renderer)],
    ['Shared modules', group(s => s.shared)],
    ['Bar', group(s => [s.bar])],
    ['Sound', group(s => [s.sound])],
    ['TypeScript', group(s => [s.typescript ? 'yes' : 'no'])],
  ];

  const sec = (/** @type {string} */ title, /** @type {[string, string[]][]} */ rows) => {
    const el = document.createElement('section');
    el.append(Object.assign(document.createElement('span'), { className: 'label', textContent: `${title} · ${rows.length}` }));
    for (const [k, list] of rows) {
      const d = document.createElement('details');
      const lab = list.filter(id => toys[id].number == null).length;
      d.innerHTML = '<summary class="mono"><span></span><span class="n"></span><span class="split"></span></summary><div class="toys"></div>';
      const [name, num, split] = d.querySelectorAll('summary span');
      name.textContent = k;
      if (infoOf(k)) /** @type {HTMLElement} */ (name).dataset.info = infoOf(k);
      num.textContent = String(list.length);
      split.textContent = `${list.length - lab} main · ${lab} lab`;
      /** @type {HTMLElement} */ (d.querySelector('.toys')).append(...list.map(id => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = toys[id].name;
        if (toys[id].number == null) b.className = 'lab';
        b.onclick = () => desk.go(id, 'feedback');
        return b;
      }));
      el.append(d);
    }
    return el;
  };
  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.append(...tables.map(([t, rows]) => sec(/** @type {string} */ (t), /** @type {any} */ (rows))));
  out.replaceChildren(
    Object.assign(document.createElement('span'), { className: 'mono', textContent: `${ids.length} toys read · main shelf solid, Lab dashed · click a row for its toys` }),
    grid);
}

// ---- Logos. ----

function paintLogos() {
  const emb = toys[current].emblem;
  for (const id of ['embTile', 'flashTile']) {
    const tile = $(id);
    if (emb) {
      const i = document.createElement('i');
      i.style.setProperty('--emblem', `url(../${emb})`);
      tile.replaceChildren(i);
    } else tile.replaceChildren(Object.assign(document.createElement('span'), { className: 'none', textContent: id === 'embTile' ? 'No emblem' : '–' }));
  }
}

// Two live menu frames show the current icon at large and true sizes.
/** @type {HTMLIFrameElement[]} */
let menuFrames = [];
/** @type {[HTMLElement, string][]} */
let touched = [];
const NAKED = 'display: block !important; position: static !important; transform: none !important; filter: none !important; opacity: 1 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; contain: none !important; width: auto !important; height: auto !important; min-height: 0 !important;';

function restyle(/** @type {HTMLElement} */ el, /** @type {string} */ css) {
  touched.push([el, el.style.cssText]);
  el.style.cssText += `; ${css}`;
}

function showIcon() {
  for (const [el, css] of touched) el.style.cssText = css;
  touched = [];
  for (const frame of menuFrames) {
    const doc = frame.contentDocument;
    if (!doc) continue;
    const none = frame.id === 'menuFrameLarge' ? $('iconLargeNone') : $('iconNone');
    const a = /** @type {HTMLElement|null} */ (doc.querySelector(`a.toy#${CSS.escape(current)}`));
    none.hidden = !!a;
    none.textContent = 'Not on the menu';
    frame.style.visibility = a ? '' : 'hidden';
    if (!a) continue;
    const chain = new Set();
    for (let n = a.parentElement; n && n !== doc.documentElement; n = n.parentElement) chain.add(n);
    for (const n of chain) {
      for (const c of /** @type {HTMLElement[]} */ ([...n.children])) {
        if (c !== a && !chain.has(c) && !c.matches('svg.defs, script, style, link')) restyle(c, 'display: none !important;');
      }
      restyle(/** @type {HTMLElement} */ (n), NAKED);
    }
    for (const c of /** @type {HTMLElement[]} */ ([...a.children])) if (!c.matches('.obj')) restyle(c, 'display: none !important;');
    restyle(a, 'position: absolute !important; inset: 0 !important; display: grid !important; place-items: center !important; width: 100% !important; height: 100% !important; margin: 0 !important; padding: 0 !important; opacity: 1 !important; filter: none !important; transform: none !important;');
  }
}

async function loadMenu(/** @type {HTMLIFrameElement} */ f) {
  f.src = '../index.html?raw';
  await new Promise(r => { f.addEventListener('load', r, { once: true }); setTimeout(r, 6000); });
  // The menu's script fits each icon at full width first.
  await new Promise(r => setTimeout(r, 900));
  // The panel can close while the menu loads.
  if (!menuFrames.includes(f) || !f.isConnected) return;
  const doc = f.contentDocument;
  const none = f.id === 'menuFrameLarge' ? $('iconLargeNone') : $('iconNone');
  if (!doc) { none.textContent = 'Menu did not load'; return; }
  const css = doc.createElement('style');
  css.textContent = `
    html, body { background: transparent !important; overflow: hidden !important; margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
    a.toy .obj { display: grid !important; place-items: center !important; width: 100% !important; height: 100% !important; max-width: none !important; overflow: visible !important; }
    a.toy .obj svg { display: block !important; width: 90% !important; height: 90% !important; max-width: 100% !important; max-height: 100% !important; overflow: visible !important; }
    a.toy .obj .series, a.toy .obj::after { display: none !important; }`;
  doc.head.append(css);
  // A click plays with the icon; it never opens the toy.
  doc.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  f.classList.add('on');
  showIcon();
}

// The closed sections say what they hold.
function summaries() {
  const snap = rec.snapshot, md = rec.modular;
  const edits = META.map(([k]) => k).concat('series').filter(k => (rec.meta[k] ?? '') !== (snap[k] ?? ''));
  $('metaSum').textContent = [edits.length ? `${edits.length} edit${edits.length > 1 ? 's' : ''}` : 'no edits',
    rec.shelfMove !== 'none' && rec.shelfMove].filter(Boolean).join(' · ');
  const moves = [md.toTypeScript && 'to TS', md.bar === 'to-signal' && 'to Signal bar', md.dropLegacy && 'drop Classic', ...md.adopt];
  $('modSum').textContent = moves.filter(Boolean).join(' · ') || 'nothing';
  const t = rec.triage;
  const co = rec.controls.observed, ce = rec.controls.edits;
  const controlEdits = (ce.index !== null ? 1 : 0) + (ce.panel.helpQuip !== null ? 1 : 0) + (ce.panel.entries !== null ? 1 : 0);
  $('controlSum').textContent = [`${co.index.length} controls`, `${co.panel.entries.length} help rows`, controlEdits ? `${controlEdits} edits` : ''].filter(Boolean).join(' · ');
  $('triSum').textContent = [t.priority, t.effort, t.risk && `${t.risk} risk`, t.heavy && 'big GPU'].filter(Boolean).join(' · ') || 'not set';
}

// Every edit writes the draft to localStorage.
function touch() {
  rec.edited = Date.now();
  store.set(current, rec);
  state[current] = isSame(current) ? 'saved' : 'draft';
  $('count').textContent = `${ids.filter(id => state[id]).length} of ${ids.length} started`;
  status();
  desk?.refresh();
}

function status(/** @type {string} */ msg = '') {
  $('status').textContent = msg || (state[current] === 'draft' ? 'Draft, not saved to a file' : state[current] === 'saved' ? 'Saved' : 'Not started');
}

async function finished(/** @type {any} */ r = rec) {
  const out = structuredClone(r);
  out.date = new Date().toISOString().slice(0, 10);
  out.stack = await stackOf(out.id, out.build);
  out.findings = out.findings.filter((/** @type {any} */ f) => f.text.trim());
  out.expansions = out.expansions.filter((/** @type {any} */ x) => x.text.trim());
  return out;
}

function download(/** @type {string} */ name, /** @type {any} */ data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// File System Access writes into docs/inventory/; other browsers get a download.
async function save() {
  const r = await finished();
  const accept = () => {
    saved[current] = r;
    rec = structuredClone(r);
    store.set(current, rec);
    state[current] = 'saved';
    renderList();
  };
  try {
    const response = await fetch(`/__inventory/${current}`, { method: 'PUT', body: JSON.stringify(r) });
    if (response.ok) {
      accept();
      desk.toast(`Saved ${current}.json and rebuilt the master`);
      return status('Saved docs/inventory/' + current + '.json and docs/inventory.json · commit to publish');
    }
    if (response.status !== 404) return status(`Save failed: ${await response.text()}`);
  } catch {}
  const pick = /** @type {any} */ (window).showDirectoryPicker;
  if (pick) {
    try {
      dirHandle ??= await pick({ id: 'stimming-inventory', mode: 'readwrite' });
      const fh = await dirHandle.getFileHandle(`${current}.json`, { create: true });
      const w = await fh.createWritable();
      await w.write(JSON.stringify(r, null, 2) + '\n');
      await w.close();
      accept();
      desk.toast(`Saved ${dirHandle.name}/${current}.json`);
      return status(`Saved to ${dirHandle.name}/${current}.json · run node tools/inventory.mjs`);
    } catch (e) {
      if (/** @type {any} */ (e)?.name === 'AbortError') return status('Save cancelled');
    }
  }
  download(`${current}.json`, r);
  desk.toast(`Downloaded ${current}.json`);
  status(`Downloaded ${current}.json; move it to docs/inventory/`);
}

// ---- Wiring: per mount, since the panel's elements are new each time. ----
function wire() {
  const pin = /** @type {HTMLButtonElement} */ ($('pinPreview'));
  const paintPin = () => {
    const pinned = desk.keep.get('pinPreview', false);
    $('previewDock').classList.toggle('pinned', pinned);
    $('reviewLock').classList.toggle('pinned', pinned);
    pin.setAttribute('aria-pressed', String(pinned));
    pin.textContent = pinned ? 'Unpin preview' : 'Pin preview';
  };
  pin.onclick = () => { desk.keep.set('pinPreview', !desk.keep.get('pinPreview', false)); paintPin(); };
  paintPin();
  const light = /** @type {HTMLButtonElement} */ ($('lightUI'));
  const paintLight = () => {
    const on = desk.keep.get('lightUI', false);
    $('inv').classList.toggle('devLight', on);
    light.setAttribute('aria-pressed', String(on));
    light.textContent = on ? 'Dark UI' : 'Light UI';
  };
  light.onclick = () => { desk.keep.set('lightUI', !desk.keep.get('lightUI', false)); paintLight(); };
  paintLight();
  $('summary').addEventListener('input', e => { rec.summary = /** @type {HTMLInputElement} */ (e.target).value; touch(); });
  $('tags').addEventListener('input', e => { rec.triage.tags = /** @type {HTMLInputElement} */ (e.target).value; touch(); });
  // Open sections stay open from toy to toy.
  for (const d of document.querySelectorAll('.inv details[data-key]')) {
    const k = `stimming.inventorylab.open.${/** @type {HTMLElement} */ (d).dataset.key}`;
    try { /** @type {HTMLDetailsElement} */ (d).open = localStorage.getItem(k) === '1'; } catch {}
    d.addEventListener('toggle', () => {
      try { localStorage.setItem(k, /** @type {HTMLDetailsElement} */ (d).open ? '1' : '0'); } catch {}
      if (d.id === 'barBox') syncBarPreview();
    });
  }
  $('save').onclick = save;
  $('exportAll').onclick = async () => {
    const all = await Promise.all(ids.filter(id => state[id]).map(id => finished(id === current ? rec : recordFor(id))));
    download('inventory-export.json', all);
    desk.toast(`Downloaded inventory-export.json · ${all.length} toys`);
    status(`Downloaded inventory-export.json with ${all.length} records`);
  };
  // Clear asks in place; a second click within 4 s clears, with Undo.
  let asking = 0;
  const clear = $('clear');
  const unask = () => { clearTimeout(asking); asking = 0; clear.textContent = 'Clear'; clear.classList.remove('ask'); };
  clear.onclick = () => {
    if (!asking) { clear.textContent = 'Clear draft? Yes'; clear.classList.add('ask'); asking = setTimeout(unask, 4000); return; }
    unask();
    const id = current, prev = store.get(id), was = state[id];
    store.drop(id);
    rec = saved[id] ? upgrade(structuredClone(saved[id]), id) : blank(id);
    state[id] = saved[id] ? 'saved' : undefined;
    renderForm();
    renderList();
    if (!prev) return;
    desk?.toast(`Draft cleared · ${toys[id].name}`, () => {
      store.set(id, prev);
      state[id] = was;
      if (current === id && $('inv')) { rec = recordFor(id); rec.snapshot = snapshot(id); renderForm(); }
      renderList();
    });
  };
  $('ovBtn').onclick = () => { if ($('inv').classList.contains('ov')) select(current); else overview(); };
  $('form').addEventListener('submit', e => e.preventDefault());
}


/** @type {Promise<void> | null} */
let saving = null;
// Saved files arrive once; then the record reads them too.
const reread = (/** @type {string} */ id) => saving?.then(() => { if (current === id && $('inv')) { rec = recordFor(current); rec.snapshot = snapshot(current); renderForm(); } });

export default {
  id: 'feedback',
  label: 'Feedback',
  async setup(/** @type {any} */ d) {
    desk = d;
    const st = document.createElement('style');
    st.textContent = STYLE;
    document.head.append(st);
    toys = Object.fromEntries(d.items.filter((/** @type {any} */ i) => i.group !== 'unlisted').map((/** @type {any} */ i) => [i.id, i.raw]));
    series = (await load('../series.json', 'json')) || {};
    const menu = (await load('../index.html', 'text')) || '';
    done = new Set([...new DOMParser().parseFromString(menu, 'text/html').querySelectorAll('li[data-done] a.toy')].map(a => a.id));
    ids = d.items.filter((/** @type {any} */ i) => toys[i.id]).map((/** @type {any} */ i) => i.id);
    saving = probeSaved();
    // Alt+J and Alt+K step through the toys; the toy keeps plain keys.
    addEventListener('keydown', e => {
      if (!e.altKey || !['KeyJ', 'KeyK'].includes(e.code)) return;
      e.preventDefault();
      const i = d.items.indexOf(d.item);
      d.go(d.items[(i + (e.code === 'KeyJ' ? 1 : -1) + d.items.length) % d.items.length].id);
    });
  },
  mount(/** @type {HTMLElement} */ host, /** @type {any} */ it) {
    if (!toys[it.id]) { host.innerHTML = '<p class="hd">Not in toys.json yet: no inventory record.</p>'; return; }
    host.innerHTML = MARKUP;
    menuFrames = [$('menuFrameLarge'), $('menuFrame')];
    touched = [];
    wire();
    select(it.id);
    menuFrames.forEach(loadMenu);
    reread(it.id);
  },
  // A step keeps both menu frames, so the menu loads once per size.
  step(/** @type {any} */ it) {
    if (!toys[it.id] || !$('inv')) return false;
    ovRun++;
    select(it.id);
    reread(it.id);
    return true;
  },
  unmount() {
    // A toy left running does per-frame work; the blank page stops it.
    const f = /** @type {HTMLIFrameElement | null} */ (document.getElementById('frame'));
    if (f) f.src = 'about:blank';
    const bar = /** @type {HTMLIFrameElement | null} */ (document.getElementById('barFrame'));
    if (bar) bar.src = 'about:blank';
    ovRun++;
  },
  status(/** @type {any} */ it) {
    if (!toys[it.id]) return '';
    const r = recordFor(it.id);
    const s = state[it.id] === 'saved' ? 'saved' : store.get(it.id) ? 'draft' : '';
    return [VERDICT_WORD[r.verdict], s].filter(Boolean).join(' · ');
  },
  yaml(/** @type {any} */ it) {
    if (!toys[it.id] || !store.get(it.id) && !saved[it.id]) return null;
    const r = recordFor(it.id), snap = snapshot(it.id);
    const edits = Object.fromEntries([...META.map(([k]) => k), 'series'].filter(k => (r.meta[k] ?? '') !== (snap[k] ?? '')).map(k => [k, r.meta[k]]));
    // The parts a fix needs; the full record stays in docs/inventory/.
    return {
      state: state[it.id] || 'draft', build: null,
      verdict: r.verdict, summary: r.summary,
      priority: r.triage.priority, effort: r.triage.effort, risk: r.triage.risk, bigGpu: r.triage.heavy || null, tags: r.triage.tags,
      needsWork: Object.fromEntries(AREAS.filter(a => !r.areas[a].ok).map(a => [a, r.areas[a].notes || 'yes'])),
      notes: Object.fromEntries(AREAS.filter(a => r.areas[a].ok && r.areas[a].notes).map(a => [a, r.areas[a].notes])),
      findings: r.findings.filter((/** @type {any} */ f) => f.text?.trim()),
      ideas: r.expansions.filter((/** @type {any} */ x) => x.text?.trim()),
      meta: { edits, notes: r.meta.notes, shelfMove: r.shelfMove === 'none' ? null : r.shelfMove },
      controls: r.controls,
      modular: { toTypeScript: r.modular.toTypeScript || null, bar: r.modular.bar === 'none' ? null : r.modular.bar, dropLegacy: r.modular.dropLegacy || null, adopt: r.modular.adopt, extract: r.modular.extract, notes: r.modular.notes },
      date: r.date,
    };
  },
};
