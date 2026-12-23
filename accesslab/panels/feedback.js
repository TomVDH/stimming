// @ts-check
// Feedback panel: live toy, icon strip, real Bar v3 preview, review notes, accessibility and Annex Markdown.
// Drafts keep the retired inventorylab's keys, stimming.inventory.<id>.
import { INVENTORY_SCHEMA, blankControls, upgradeControls } from '../control-schema.js';
import { accentToHex, GRADIENT_SCHEMES, hexToOklch, randomColour, schemeGradient } from '../accent.js';
import { glyph } from '../access-data.js';
import { annexToMarkdown, buildAnnexJson, countAnnexWords, parseAnnexMarkdown, renderAnnexHTML } from '../annex-md.js';
import { buildPreviewSpec, computeAccentVars, createPreviewEye, patchIntroDOM, patchSignalDOM, syncPreviewEyes } from '../feedback-preview.js';
import {
  ACCESS_COLOUR, ACCESS_FLASH, ACCESS_FLASH_ON, ACCESS_GATES,
  ACCESS_MOTION, ACCESS_MOTOR, ACCESS_SOUND,
  CATALOG_META_KEYS, COPY_META_KEYS, MOVES, STAGES, TECH_TIERS, TIERS,
  accessMarkersEqual, diffMeta, metaValueEqual, normalizeAccess, normalizeMetaFromToy,
  normalizeNumber, normalizePairings, normalizeTech,
} from '../inventory-model.js';
import { countControlEdits, inputPreview, renderControlPanel } from './feedback-controls.js';

/** @type {any} */
let desk = null;

const STYLE = `
html { scrollbar-gutter: stable; }
html.inv-light {
  --bg: oklch(0.84 0.008 275);
  --line: oklch(0.70 0.012 275);
  --fg: oklch(0.20 0.014 275);
  --muted: oklch(0.39 0.016 275);
  --focus: oklch(0.44 0.14 220);
  --warn: oklch(0.50 0.19 25);
  color-scheme: light;
}
html.inv-light .w::before { background: var(--fg); }
html.inv-light .w:hover, html.inv-light .w[aria-pressed="true"], html.inv-light .w[aria-selected="true"] { color: var(--bg); }
html.inv-light .find { background: oklch(0.88 0.007 275); }
.inv { --panel: oklch(0.185 0.011 275); --panel-deep: oklch(0.135 0.01 275); --dim: oklch(0.56 0.016 275); --flag: oklch(0.74 0.18 25); --draft: oklch(0.82 0.13 85); --good: oklch(0.78 0.13 155); --mono: var(--slab);
  display: flex; flex-direction: column; gap: 16px; font: 400 14px/1.45 var(--sans);
  scrollbar-width: thin; scrollbar-color: var(--line) transparent; }
.inv :is(button, input, select, textarea) { font: inherit; color: inherit; }
.inv ::selection { background: color-mix(in oklch, var(--acc-ink, var(--fg)) 32%, transparent); color: var(--fg); }
/* Buttons and toolbar links use Stimming slab caps and the center-out 3-step hover fill. */
/* Two button sizes: form words 34 px, bar words 40 px. */
.inv button, .inv .invHead a { appearance: none; position: relative; isolation: isolate; border: 0; background: none; height: var(--h-compact); padding: 0 11px; font: 800 var(--fs-fact)/1 var(--slab); letter-spacing: var(--track-bar); text-transform: uppercase; color: var(--muted); cursor: pointer; display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; text-decoration: none; }
.inv .invHead a { color: var(--fg); }
.inv button::before, .inv .invHead a::before { content: ""; position: absolute; inset: 4px 0; z-index: -1; background: #fff; clip-path: inset(0 50%); transition: clip-path 0.1s steps(3, end); }
.inv button:disabled { opacity: 0.35; cursor: default; }
.inv button:disabled::before { display: none; }
.inv button:disabled:hover { color: var(--muted); }
.inv :focus-visible { outline: none; box-shadow: inset 0 -3px 0 var(--focus); }
/* Group labels follow Signal Stim's B612 Bold tracked-caps rule (Tom, 2026-11-30). */
.inv .label { font: 700 var(--fs-label)/1 var(--sans); letter-spacing: var(--track-label); text-transform: uppercase; color: var(--muted); }
.inv .mono { font: 500 11px/1.4 var(--slab); font-variant-numeric: tabular-nums; }

/* Top toolbar: Stimming shell bar with slash separators. */
/* The first word pulls left 11px so its text aligns to the gutter; the padding keeps its flash box inside the scroller. */
.inv .invHead { display: flex; flex-wrap: nowrap; gap: var(--s-1); align-items: center; padding: 0 0 var(--s-2) 11px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
.inv .invHead::-webkit-scrollbar { display: none; }
.inv .invHead > * { flex: none; }
.inv .invHead .grp { display: flex; align-items: center; }
.inv .invHead :is(button, a) { height: var(--h-control); font-size: var(--fs-control); color: var(--fg); }
/* One separator rule: a slash between groups, never two. */
.inv .invHead .grp + .grp::before { content: "/"; color: var(--dim); padding: 0 4px; font: 500 var(--fs-fact)/1 var(--slab); }
.inv .invHead > .grp:first-child { margin-left: -11px; }
.inv .invHead .feedbackMore { display: none; }
.inv .invHead .headSep { margin-left: auto; }
.inv .invHead .verTag { font: 500 11px/1 var(--slab); color: var(--muted); font-variant-numeric: tabular-nums; padding: 0 8px; }
.inv .invHead .actions { display: contents; }
.inv .invHead .status, .inv .invHead .count { font: 500 10px/1.3 var(--slab); color: var(--muted); white-space: nowrap; }
.inv .invHead .status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--dim); display: inline-block; margin-right: 4px; }
.inv .invHead .status[data-state="saved"]::before { background: var(--good); }
.inv .invHead .status[data-state="draft"]::before { background: var(--draft); }
.inv .invHead button.ask { color: var(--warn); }
.top .feedbackActions { display: flex; flex: none; align-items: center; gap: 0; margin-left: auto; }
.top .feedbackActions .feedbackAction { width: 40px; justify-content: center; padding: 0; }
.top .feedbackActions .feedbackAction svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.top .feedbackActions .feedbackAction.ask { color: var(--warn); }
.top .feedbackActions .lbl { display: none; }
/* On a phone the actions sit in More, as words. */
.more .feedbackActions { display: grid; justify-items: start; margin-left: -11px; border-top: 1px solid var(--line); font: 800 var(--fs-control)/1 var(--slab); letter-spacing: var(--track-bar); text-transform: uppercase; }
.more .feedbackActions .feedbackAction svg { display: none; }
.more .feedbackActions .feedbackAction.ask { color: var(--warn); }
.more .feedbackMore { display: grid; justify-items: start; margin-left: -11px; border-top: 1px solid var(--line); font: 800 var(--fs-control)/1 var(--slab); letter-spacing: var(--track-bar); text-transform: uppercase; }

/* Full-width desktop top dock: live toy stage with icons beside it. */
.inv .reviewDock { display: grid; grid-template-columns: minmax(0, 1fr) 312px; gap: var(--s-5); align-items: start; }
.inv .reviewDock.pinned { position: sticky; top: var(--top-h, 52px); z-index: 12; padding: var(--s-3) 0; background: var(--bg); border-bottom: 1px solid var(--line); }
.inv.splitLayout { display: grid; grid-template-columns: minmax(240px, 0.78fr) minmax(340px, 1.22fr); gap: 0 var(--s-6); align-items: start; }
.inv.splitLayout > .invHead, .inv.splitLayout > #overview { grid-column: 1 / -1; }
.inv.splitLayout > .reviewDock { display: contents; }
.inv.splitLayout .stageWrap { grid-column: 1; grid-row: 3; position: sticky; top: calc(var(--top-h, 52px) + var(--s-2)); margin-top: var(--s-3); }
.inv.splitLayout .stageWell { height: clamp(560px, 78vh, 900px); }
.inv.splitLayout .stageWell[data-ratio="desktop"] .frameBox { width: min(100cqw, calc(100cqh * 375 / 812)); height: min(100cqh, calc(100cqw * 812 / 375)); }
.inv.splitLayout .iconDock { display: none; }
.inv.splitLayout form { grid-column: 2; grid-row: 3; }
.inv.splitLayout #stageRatio [data-ratio="desktop"] { display: none; }
.inv .stageWrap { display: grid; gap: 0; min-width: 0; }
.inv .stageWell { container-type: size; height: clamp(340px, 42vh, 420px); display: grid; place-items: center; }
/* The frame is a real device viewport (1280x720, 375x812, 800x800), scaled to fit the well. */
.inv .stageWell[data-ratio="desktop"] { --frame-w: 1280px; --frame-h: 720px; }
.inv .stageWell[data-ratio="phone"] { --frame-w: 375px; --frame-h: 812px; }
.inv .stageWell[data-ratio="square"] { --frame-w: 800px; --frame-h: 800px; }
.inv .frameBox { position: relative; width: 100%; height: 100%; border-radius: var(--r-stage); overflow: hidden; background: #000 var(--still, none) center / cover no-repeat; }
/* The Desktop well takes the full width at 16:9, under a height cap. */
.inv:not(.splitLayout) .reviewDock:not(.pinned) .stageWell[data-ratio="desktop"] { height: auto; aspect-ratio: 16 / 9; max-height: 78vh; }
.inv .stageWell[data-ratio="desktop"] .frameBox { width: min(100cqw, calc(100cqh * 16 / 9)); height: min(100cqh, calc(100cqw * 9 / 16)); }
.inv .stageWell[data-ratio="phone"] .frameBox { width: min(100cqw, calc(100cqh * 375 / 812)); height: min(100cqh, calc(100cqw * 812 / 375)); }
.inv .stageWell[data-ratio="square"] .frameBox { width: min(100cqw, 100cqh); height: min(100cqw, 100cqh); }
/* Scale, not shrink: the toy lays out at the device's own width, so its type stays true. */
.inv #frame { position: absolute; left: 50%; top: 50%; width: var(--frame-w, 100%); height: var(--frame-h, 100%); transform: translate(-50%, -50%) scale(var(--frame-s, 1)); transform-origin: center; border: 0; background: #000; border-radius: inherit; display: block; }
.inv .frameBox.idle #frame { visibility: hidden; }
.inv .playToy {
  appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; display: grid; place-items: center;
  margin: 0; padding: 0; border: 0; border-radius: inherit; background: none; cursor: pointer;
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
}
.inv .playToy::before { display: none; }
.inv .playToy span {
  display: inline-flex; align-items: center; gap: 12px; height: 56px; padding: 0 20px;
  font: 800 20px/1 "Iosevka Term Slab", ui-monospace, monospace; letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--fg); -webkit-text-stroke: 3.5px oklch(0.1 0.012 275); paint-order: stroke fill;
}
.inv .playToy svg { width: 13px; height: 13px; fill: currentColor; }
.inv .playToy:is(:hover, :focus-visible) span { background: linear-gradient(#fff, #fff) 0 50% / 100% calc(100% - 16px) no-repeat; color: var(--bg); -webkit-text-stroke: 0; }
.inv .playToy:focus-visible { outline: none; box-shadow: none; }
.inv .playToy[hidden] { display: none; }

/* Icons column beside the desktop stage: one live menu iframe plus emblem and flash. */
.inv .iconDock { display: grid; gap: var(--s-3); min-width: 0; }
.inv .iconDockHead { display: flex; align-items: center; gap: 8px; height: 34px; }
.inv .iconDockHead .label { margin-right: auto; }
.inv .iconDockHead button { margin-right: -11px; }
.inv .iconAccent { appearance: none; width: 38px; height: 14px; padding: 0; border: 0; border-radius: 2px; cursor: pointer; }
.inv .iconAccent::before { display: none; }
.inv .logos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.inv .logoMenu { grid-column: 1 / -1; }
.inv .logos figure { margin: 0; min-width: 0; display: grid; gap: 4px; justify-items: start; }
.inv .logos figcaption { font: 700 var(--fs-label)/1.2 var(--sans); letter-spacing: var(--track-label); text-transform: uppercase; color: var(--muted); }
.inv .tile { width: 92px; height: 92px; position: relative; overflow: hidden; background: oklch(0.12 0.008 275); border-radius: var(--r-cell); display: grid; place-items: center; }
.inv .logoMenu .tile { width: 204px; height: 204px; }
.inv .iconDock.expanded .logoMenu .tile { width: 100%; height: auto; aspect-ratio: 1; }
.inv .tile i { display: block; width: 70%; aspect-ratio: 1; background: var(--emb-ink, #fff); mask: var(--emblem) center / contain no-repeat; mask-mode: luminance; -webkit-mask: var(--emblem) center / contain no-repeat; }
.inv .tile.flash { background: #fff; }
.inv .tile.flash i { background: oklch(0.12 0.006 275); }
.inv .tile .none { color: var(--dim); font: 500 10px/1.3 var(--slab); text-align: center; padding: 8px; }
.inv .menuFrame { border: 0; background: transparent; position: fixed; left: -4000px; top: 0; width: 1280px; height: 900px; visibility: hidden; }
.inv .menuFrame.on { position: absolute; inset: 0; left: 0; width: 100%; height: 100%; visibility: visible; }

/* Stack details under the top dock. */
.inv .stackBox { border-top: 1px solid var(--line); }
.inv .stackBox .sum { color: var(--muted); font: 500 11px/1.3 var(--slab); }
.inv .stack { display: flex; flex-wrap: wrap; gap: 8px 16px; padding: 0 0 16px; color: var(--muted); }
.inv .stack b { color: var(--dim); font-weight: 500; margin-right: 4px; }
.inv .stack span { color: var(--fg); }
.inv .stack i { font-style: normal; }
[data-info] { cursor: help; }
[data-info]:hover { color: var(--fg); text-decoration: underline dotted var(--dim); text-underline-offset: 3px; }
#tip { position: fixed; z-index: 500; max-width: 320px; padding: 8px 12px; background: oklch(0.19 0.008 275); border: 1px solid var(--muted); color: var(--fg); font: 12px/1.4 var(--sans); pointer-events: none; }
#tip[hidden] { display: none; }

/* Overview mode hides the review workspace. */
.inv #overview { padding: 4px 0 24px; display: grid; gap: 20px; }
.inv #overview .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 20px 32px; align-items: start; }
.inv #overview section { display: grid; gap: 0; }
.inv #overview details { border: 0; border-top: 1px solid var(--line); }
.inv #overview details > summary { padding: 8px 0; display: grid; grid-template-columns: minmax(0, 1fr) 32px 78px; gap: 8px; }
.inv #overview details > summary::before { display: none; }
.inv #overview details > summary .n { text-align: right; color: var(--fg); font-variant-numeric: tabular-nums; }
.inv #overview details > summary .split { color: var(--dim); font-variant-numeric: tabular-nums; }
.inv #overview .toys { display: flex; flex-wrap: wrap; gap: 4px; padding: 2px 0 12px; }
.inv #overview .toys button { height: 28px; text-transform: none; font: 400 13px/1 var(--sans); letter-spacing: 0; border: 1px solid var(--line); }
.inv #overview .toys button.lab { border-style: dashed; }
.inv.ov > :is(.reviewDock, form), .inv.ov .g-stage, :root:has(.inv.ov) .feedbackMore #collapseAll { display: none; }
.inv:not(.ov) #overview { display: none; }

/* Stacked fields below the stage with ergonomic max measure. */
.inv form { display: grid; gap: 0; max-width: 1240px; width: 100%; }
.inv section { display: grid; gap: 12px; }
.inv .verdictPanel { display: grid; gap: 16px; padding: 16px 0 24px; border-top: 1px solid var(--line); }
.inv .verdictHead { display: flex; flex-wrap: wrap; gap: 12px 20px; align-items: center; justify-content: space-between; }
.inv .verdictHead .seg { margin-right: -11px; }
.inv .sectionHead h2 { margin: 0; font: 700 18px/1.2 var(--sans); letter-spacing: -0.015em; color: var(--fg); }
.inv .noteField { display: grid; gap: 8px; }
.inv .noteField textarea { min-height: 76px; font-size: 14.5px; line-height: 1.5; }
.inv .triageBar { display: flex; flex-wrap: wrap; gap: 12px 32px; align-items: end; padding-top: 12px; border-top: 1px solid var(--line); }
.inv .triageBar .grp { display: grid; gap: 4px; }
.inv .triageBar .grp .seg { margin-left: -11px; }
.inv .triageBar .tagsGrp { flex: 1 1 220px; }
/* The review screen: the toy, the verdict, the tier, one note, one button. */
.inv .reviewDock { grid-template-columns: minmax(0, 1fr); }
.inv .iconDock { display: none; }
.inv .verdictHead { justify-content: flex-start; }
.inv .verdictHead .seg { margin-right: 0; }
.inv #verdict button { height: 56px; padding: 0 22px; font-size: 15px; }
.inv .tierGrp { display: flex; align-items: center; gap: 14px; }
.inv .reviewFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding-top: 4px; }
/* The one main action: filled, like the held tab. */
.inv .reviewFoot .clock { margin-left: auto; font: 700 var(--fs-fact)/1.3 var(--slab); letter-spacing: 0.04em; color: var(--muted); font-variant-numeric: tabular-nums; }
/* Past the budget the clock turns warm; no sound, no pop-up. */
.inv .reviewFoot .clock.over { color: var(--warn); }
/* Past the budget the main button breathes, unless motion is reduced. */
@keyframes fbUrge { 50% { box-shadow: 0 0 0 6px color-mix(in oklch, var(--warn) 45%, transparent); } }
.inv .reviewFoot .primary.urge { animation: fbUrge 2.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .inv .reviewFoot .primary.urge { animation: none; outline: 2px solid var(--warn); outline-offset: 3px; } }
.inv .reviewFoot .secondary { height: 52px; padding: 0 20px; font-size: 14px; background: transparent; color: var(--fg); border: 1px solid var(--line, currentColor); }
.inv .reviewFoot .secondary:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
.inv .reviewFoot .primary { height: 52px; padding: 0 26px; font-size: 15px; background: var(--fg); color: var(--bg); }
.inv .reviewFoot .primary::before { display: none; }
.inv .reviewFoot .primary:hover { background: color-mix(in oklch, var(--fg) 82%, var(--bg)); }
.inv .reviewFoot .primary:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
.inv .moreChecks { border-top: 1px solid var(--line); }
.inv .moreChecks > .triageBar { border-top: 0; padding: 4px 0 20px; }
/* More views: a small menu in the header. */
.inv .fbMenu { position: relative; }
.inv .fbMenu > summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; height: 44px; padding: 0 11px; font: 800 13px/1 "Iosevka Term Slab", ui-monospace, monospace; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fg); }
/* The stage leaves room for the verdict on one screen. */
.inv:not(.splitLayout) .reviewDock:not(.pinned) .stageWell[data-ratio="desktop"] { max-height: 52vh; width: min(100%, 52vh * 16 / 9); margin-inline: auto; }
.inv .fbMenu > summary::-webkit-details-marker { display: none; }
.inv .fbMenuBody { position: absolute; z-index: 30; top: calc(100% + 6px); left: 0; display: grid; gap: 2px; min-width: 190px; padding: 8px; border: 1px solid var(--line); border-radius: var(--r-pop); background: var(--bg); box-shadow: 0 12px 32px oklch(0 0 0 / 0.4); }
.inv .fbMenuBody .grp { display: flex; }
.inv .seg { display: flex; flex-wrap: wrap; gap: 0; }
.inv .secTools { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.inv .secTools > button:first-child { margin-left: -11px; }

/* Form controls use Stimming's 2 px slab radius and auto-grow cleanly. */
.inv :is(input[type="text"], textarea, select) {
  width: 100%; min-width: 0; min-height: var(--h-control); box-sizing: border-box;
  background: var(--panel-deep); border: 1px solid var(--line); border-radius: 2px;
  padding: 8px 12px; color: var(--fg); caret-color: var(--acc-ink, var(--fg)); line-height: 1.45;
}
.inv :is(input[type="text"], textarea)::placeholder { color: var(--muted); opacity: 1; }
.inv :is(input[type="text"], textarea, select):focus { outline: none; border-color: var(--focus); background: color-mix(in oklab, var(--fg) 3%, var(--panel-deep)); }
.inv select option { background: var(--bg); }
.inv textarea { resize: vertical; min-height: 54px; max-height: 360px; field-sizing: content; }
.inv .field { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; align-items: start; }
.inv .field > span { padding-top: 12px; color: var(--muted); font: 700 var(--fs-label)/1 var(--sans); letter-spacing: var(--track-label); text-transform: uppercase; }
.inv .field .seg { margin-left: -11px; }
.inv .fieldPair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 32px; align-items: start; }
.inv .field :is(input, select)[data-changed="true"], .inv .copyGrid :is(input, textarea)[data-changed="true"] { border-color: var(--draft); }
.inv .field input[data-invalid="true"] { border-color: var(--flag); }
.inv .metaFields { display: grid; gap: 16px; }
.inv .metaGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 32px; align-items: start; }
.inv .metaGrid .spanAll { grid-column: 1 / -1; }

/* Review by area: compact 2-column ledger (area+flag left, notes+items right). */
.inv .areaList { display: grid; gap: 0; }
.inv .area { display: grid; grid-template-columns: 164px minmax(0, 1fr); gap: 12px 20px; align-items: start; padding: 16px 0; border-top: 1px solid var(--line); }
.inv .area:first-child { border-top: 0; padding-top: 4px; }
.inv .area.needsFix { border-top-color: var(--flag); }
.inv .areaSide { display: flex; align-items: center; gap: 8px; min-height: 36px; }
.inv .areaName { font: 700 var(--fs-label)/1 var(--sans); letter-spacing: var(--track-label); text-transform: uppercase; color: var(--fg); min-width: 78px; }
.inv .areaSide .flag[aria-pressed="true"] { color: var(--bg); }
.inv .areaSide .flag[aria-pressed="true"]::before { background: var(--flag); clip-path: inset(0 0); }
.inv .areaMain { display: grid; gap: 8px; min-width: 0; }
.inv .areaMain > textarea { min-height: 46px; }
.inv .areaFoot { display: flex; align-items: center; gap: 2px; margin-left: -11px; }
.inv .areaMain > .items { display: grid; gap: 8px; }
.inv .areaMain > .items:empty { display: none; }
.inv .item { display: grid; grid-template-columns: 82px 96px minmax(0, 1fr) 34px; gap: 8px; align-items: start; }
.inv .item .tag { align-self: center; color: var(--muted); }
.inv .item.bug .tag { color: var(--flag); }
.inv .item textarea { min-height: var(--h-control); }

/* Accessibility markers: 2-column matrix for compact choices, full width for motor & note. */
.inv .accFields { display: grid; gap: 16px; }
.inv .accGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 32px; align-items: start; }
.inv .accFields .field > span { display: inline-flex; align-items: center; gap: 8px; padding-top: 8px; }
.inv .accFields .g { width: 20px; height: 14px; color: var(--muted); }
.inv .accNote { display: grid; gap: 8px; padding-top: 8px; border-top: 1px solid var(--line); }
.inv .accNote textarea { min-height: 74px; }

/* Toy copy and accent editor. */
.inv .copyGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; margin: 0; }
.inv .copyGrid > div { display: grid; gap: 8px; }
.inv .copyGrid > .spanAll { grid-column: 1 / -1; }
.inv .copyGrid dt { display: flex; align-items: center; gap: 8px; color: var(--muted); font: 700 var(--fs-label)/1 var(--sans); letter-spacing: var(--track-label); text-transform: uppercase; }
.inv .copyGrid dt .editMark { color: var(--draft); font-weight: 800; }
.inv .copyGrid dd { margin: 0; color: var(--fg); }
.inv .copyGrid .accentEdit { grid-column: 1 / -1; padding-top: 16px; margin-top: 4px; border-top: 1px solid var(--line); }
.inv .accentEdit dd { display: grid; gap: 12px; }
.inv .accentBase { display: grid; grid-template-columns: 40px minmax(180px, 340px) auto auto; gap: 8px 12px; align-items: center; justify-content: start; }
.inv .accentBase input[type="text"], .inv .accentEdit > dd > input { font: 500 12px/1.4 var(--slab); }
.inv .accentPreview { display: block; width: 100%; height: 32px; border-radius: 2px; }
.inv .accentPicker { appearance: none; width: var(--h-control); height: var(--h-control); padding: 0; border: 1px solid var(--line); border-radius: 2px; background: none; cursor: pointer; }
.inv .accentPicker::-webkit-color-swatch-wrapper { padding: 4px; }
.inv .accentPicker::-webkit-color-swatch { border: 0; border-radius: 1px; }
.inv .accentActions { display: flex; flex-wrap: wrap; gap: 2px 8px; align-items: center; }
.inv .accentActions select { width: min(230px, 100%); }

/* Annex Markdown editor and live preview. */
.inv .axWrap { display: grid; gap: 12px; }
.inv .axBar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.inv .axBar .seg { margin-left: -11px; }
.inv .axCols { display: inline-flex; align-items: center; gap: 8px; }
.inv .axCols .seg { margin-left: 0; }
.inv .axCols .seg button { height: var(--h-compact); padding: 0 8px; font-size: var(--fs-fact); }
.inv .axBar .axMeta { margin-left: auto; font: 500 11px/1.3 var(--slab); font-variant-numeric: tabular-nums; color: var(--muted); }
.inv .axBar .axMeta[data-target="good"] { color: var(--good); }
.inv .axPair { display: grid; gap: 8px; padding: 12px 0 2px; border-top: 1px solid var(--line); }
.inv .axPairHead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.inv .axPairHead button { margin-right: -11px; height: var(--h-compact); font-size: var(--fs-fact); }
.inv .axPairRows { display: grid; gap: 8px; }
.inv .axSongRow { display: grid; grid-template-columns: minmax(120px, 1.1fr) minmax(110px, 1fr) repeat(3, minmax(100px, 0.9fr)) 34px; gap: 8px; align-items: center; }
.inv .axPanes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
.inv .axPanes[data-mode="write"] { grid-template-columns: minmax(0, 1fr); }
.inv .axPanes[data-mode="write"] .axOut, .inv .axPanes[data-mode="write"] .axJson { display: none; }
.inv .axPanes[data-mode="preview"] { grid-template-columns: minmax(0, 1fr); }
.inv .axPanes[data-mode="preview"] .axIn, .inv .axPanes[data-mode="preview"] .axJson { display: none; }
.inv .axPanes[data-mode="json"] { grid-template-columns: minmax(0, 1fr); }
.inv .axPanes[data-mode="json"] .axIn, .inv .axPanes[data-mode="json"] .axOut { display: none; }
.inv .axPanes[data-mode="split"] .axJson { display: none; }
.inv .axMd { min-height: 240px; max-height: 520px; font: 500 13px/1.55 var(--slab); }
.inv .axOut { padding: 16px 20px; border: 1px solid var(--line); border-radius: 2px; background: var(--panel-deep); min-height: 240px; overflow: auto; }
.inv .axOut .about { --ax-ink: var(--acc-ink, var(--fg)); --ax-gap: 0px; --stage: var(--panel); display: block; margin: 0; padding: 0; border: 0; max-width: none; background: none; }
.inv .axOut .about .ax-col { min-height: 0; max-width: none; margin: 0; }
.inv .axEmpty { color: var(--muted); font-style: italic; margin: 0; }
.inv .axJson { margin: 0; padding: 16px; border: 1px solid var(--line); border-radius: 2px; background: var(--panel-deep); font: 500 12px/1.5 var(--slab); white-space: pre-wrap; overflow: auto; max-height: 360px; }

/* Collapsible hairline workspace sections. */
.inv details { border-top: 1px solid var(--line); }
.inv details > summary { cursor: pointer; padding: 16px 0; list-style: none; display: flex; gap: 12px; align-items: baseline; }
.inv details > summary::-webkit-details-marker { display: none; }
.inv details > summary::before { content: "+"; flex: none; color: var(--dim); width: 12px; font: 800 12px/1 var(--slab); }
/* With room in the page margin, the marker hangs, so titles start on the gutter. */
@media (min-width: 960px) { .inv details > summary::before { margin-left: -24px; } }
.inv details[open] > summary::before { content: "–"; }
.inv details > summary .sum { margin-left: auto; color: var(--muted); font: 500 11px/1.3 var(--slab); font-variant-numeric: tabular-nums; }
.inv details > .body { display: grid; gap: 16px; padding: 4px 0 24px; }
.inv details.workspace > summary { padding: 16px 0; align-items: center; }
.inv details.workspace > summary .label { display: inline-flex; align-items: center; gap: 8px; font: 700 17px/1.2 var(--sans); letter-spacing: -0.015em; text-transform: none; color: var(--fg); }

/* Live Bar v3 preview frame sized for Settings, How to play and trays. */
.inv .barWork { display: grid; gap: 16px; }
.inv .barPreviewWrap { display: grid; gap: 12px; }
.inv .barPreviewWrap .secTools .label { margin-right: 4px; }
.inv .barPreviewWrap .secTools .barState { margin-left: auto; color: var(--muted); }
.inv .barLive { height: clamp(360px, 46vh, 460px); overflow: hidden; border-radius: var(--r-stage); background: oklch(0.11 0.01 275); }
.inv .barLive iframe { display: block; width: 100%; height: 100%; border: 0; }

/* Save actions sit in the top toolbar. */
.inv .actions { display: contents; }
.inv .status { display: inline-flex; align-items: center; gap: 8px; font: 500 11px/1.3 var(--slab); font-variant-numeric: tabular-nums; color: var(--muted); }
.inv .status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--dim); flex: none; }
.inv .status[data-state="saved"]::before { background: var(--good); }
.inv .status[data-state="draft"]::before { background: var(--draft); }
.inv .count, .inv .keys { font: 500 11px/1.3 var(--slab); font-variant-numeric: tabular-nums; color: var(--muted); }
.inv .keys { margin-left: auto; color: var(--dim); }
.inv button[aria-pressed="true"]::before { clip-path: inset(0 0); }
.inv button[aria-pressed="true"] { color: var(--bg); }
@media (hover: hover) and (pointer: fine) {
  .inv button:hover::before, .inv .invHead a:hover::before { clip-path: inset(0 0); }
  .inv button:hover, .inv .invHead a:hover { color: var(--bg); }
}

/* Calm low-glare light polarity with zero padding or layout shift. */
.inv.devLight {
  --bg: oklch(0.84 0.008 275); --panel: oklch(0.79 0.009 275); --panel-deep: oklch(0.875 0.007 275);
  --fg: oklch(0.20 0.014 275); --muted: oklch(0.39 0.016 275); --dim: oklch(0.45 0.016 275); --line: oklch(0.70 0.012 275);
  --flag: oklch(0.50 0.19 25); --draft: oklch(0.54 0.14 75); --good: oklch(0.46 0.13 155); --focus: oklch(0.44 0.14 220);
  background: var(--bg); color: var(--fg);
}
.inv.devLight button::before, .inv.devLight .invHead a::before { background: var(--fg); }
.inv.devLight button:is(:hover, [aria-pressed="true"]), .inv.devLight .invHead a:hover { color: var(--bg); }
.inv.devLight button:disabled:hover { color: var(--muted); }
.inv.devLight .areaSide .flag[aria-pressed="true"]::before { background: var(--flag); }
.inv.devLight .areaSide .flag[aria-pressed="true"] { color: oklch(0.96 0.005 275); }
.inv.devLight .tile { background: oklch(0.76 0.009 275); }
.inv.devLight .tile.flash { background: oklch(0.95 0.004 275); }
.inv.devLight .actions { background: var(--bg); }

/* Controls workspace (feedback-controls.js): single-surface ledger, inline editor and options UI. */
.inv .ctl { display: grid; gap: 16px; padding-top: 16px; border-top: 1px solid var(--line); }
.inv .ctl-bar { padding-bottom: 12px; border-bottom: 1px solid var(--line); margin-left: -11px; }
.inv .ctl-bar .w { height: var(--h-control); font-size: var(--fs-control); }
.inv .ctl-bar .ctl-cnt { font: 500 11px/1 var(--slab); font-variant-numeric: tabular-nums; opacity: 0.72; }
.inv .ctl-bar .sl-sys { letter-spacing: -0.08em; padding: 0 8px; }
.inv .ctl-bar .ctl-sync { color: var(--draft); }
.inv .ctl-bar .ctl-sync:hover { color: var(--bg); }
.inv .ctl > .status:empty { display: none; }
.inv .ctl > .status::before { display: none; }
.inv .ctl-empty { margin: 0; color: var(--muted); }
.inv .ctl-emptyRow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.inv .ctl-secHead { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.inv .ctl-secHead > .hd { display: inline-flex; align-items: center; gap: 8px; margin-right: auto; }
.inv .ctl-secHead .editMark { color: var(--draft); font-weight: 700; }
.inv .ctl-secHead > button:last-child { margin-right: -11px; }
.inv .ctl-quip { min-height: 62px; }
.inv .ctl-quip[data-changed="true"] { border-color: var(--draft); }
.inv .ctl-p2 { padding-top: 16px; border-top: 1px solid var(--line); }
.inv .ctl-panel { display: grid; gap: 12px; }

.inv .ctl-ledger { display: grid; gap: 0; }
.inv .ctl-grpHd { margin: 16px 0 4px; color: var(--muted); }
.inv .ctl-grpHd:first-child { margin-top: 0; }
.inv .ctl-row { display: grid; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); }
.inv .ctl-row:first-child { border-top: 0; padding-top: 2px; }
.inv .ctl-rowHead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 36px; }
.inv .ctl-rowMain { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; }
.inv .ctl-rowTitle { display: inline-flex; align-items: center; gap: 8px; font: 700 14.5px/1.3 var(--sans); color: var(--fg); }
.inv .ctl-rowLive { color: var(--muted); }
.inv .ctl-rowMeta { color: var(--dim); }
.inv .ctl-rowKbd { display: inline-flex; align-items: center; }
.inv .ctl-badge { font: 700 10px/1 var(--slab); letter-spacing: 0.08em; text-transform: uppercase; padding: 4px 8px; border-radius: 2px; border: 1px solid currentColor; }
.inv .ctl-badge[hidden] { display: none; }
.inv .ctl-badge[data-state="edited"] { color: var(--draft); }
.inv .ctl-badge[data-state="added"] { color: var(--good); }
.inv .ctl-badge[data-state="deleted"] { color: var(--flag); }
.inv .ctl-row.is-deleted .ctl-rowTitle, .inv .ctl-row.is-deleted .ctl-rowLive { opacity: 0.45; text-decoration: line-through; }
.inv .ctl-rowActs { display: inline-flex; align-items: center; gap: 0; margin-right: -11px; }
.inv .ctl-rowActs .w { height: var(--h-compact); padding: 0 8px; font-size: var(--fs-fact); }
.inv .ctl-rowActs .w[hidden] { display: none; }
.inv .ctl-rowActs .ctl-del[aria-pressed="true"] { color: var(--bg); }
.inv .ctl-rowActs .ctl-del[aria-pressed="true"]::before { background: var(--flag); clip-path: inset(0 0); }

.inv .ctl-editor { display: grid; gap: 12px; padding: 12px 0 8px; border-top: 1px dashed var(--line); }
.inv .ctl-editor[hidden] { display: none; }
.inv .ctl-gridPrimary { display: grid; grid-template-columns: minmax(0, 2fr) minmax(100px, 0.8fr) minmax(130px, 1fr); gap: 12px 12px; }
.inv .ctl-gridSchema { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 12px; }
.inv .ctl-cell { display: grid; gap: 4px; min-width: 0; }
.inv .ctl-hint { color: var(--muted); font: 400 11px/1.35 var(--sans); }
.inv .ctl-previewEye { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; opacity: 0.45; transition: opacity 0.15s ease, filter 0.15s ease, stroke 0.15s ease; }
.inv .ctl-previewEye.is-live { stroke: #fff; opacity: 1; filter: drop-shadow(0 0 3px #fff); }
.inv.devLight .ctl-previewEye.is-live { stroke: var(--focus); filter: drop-shadow(0 0 2px color-mix(in oklab, var(--focus) 55%, transparent)); }
.inv button:is(:hover, [aria-pressed="true"]) .ctl-previewEye.is-live { stroke: currentColor; filter: none; }
.inv #previewToy > svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.inv .ctl-opts { display: grid; gap: 8px; padding-top: 12px; border-top: 1px solid var(--line); }
.inv .ctl-optFoot { margin-left: -11px; }
.inv .ctl-optRow { display: grid; grid-template-columns: minmax(140px, 1.8fr) minmax(72px, 0.6fr) minmax(110px, 1.1fr) auto; gap: 8px; align-items: center; }
.inv .ctl-optRow.ctl-optCols { padding-bottom: 2px; }

.inv .ctl-helpRow { display: grid; grid-template-columns: minmax(64px, max-content) minmax(110px, 0.9fr) minmax(180px, 2.2fr) auto; gap: 8px 12px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line); }
.inv .ctl-helpRow.ctl-helpCols { border-top: 0; padding: 2px 0 4px; }
.inv .ctl-helpRow.is-deleted input { opacity: 0.48; text-decoration: line-through; }
.inv .ctl-kbdCell { display: inline-flex; align-items: center; min-height: 26px; }
.inv .ctl-kbdCell .sg-input { display: inline-flex; align-items: center; gap: 8px; }
.inv .ctl-kbdCell .sg-input svg { flex: none; width: 39px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
.inv .ctl-kbdCell .sg-input svg .solid { fill: currentColor; stroke: none; }
.inv .ctl-kbdCell .sg-input small { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85; }
.inv .ctl-device { margin-left: auto; }
/* Keycaps are the shared family (shared/keycaps.css); the light desk lightens them. */
.inv.devLight .sg-key { --key-top: var(--panel); --key-low: var(--panel-deep); --key-line: var(--line); }
.inv .ctl-keyLegend { display: grid; gap: 4px; padding: 0 0 8px; color: var(--muted); }
.inv .ctl-keyLegendLine { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font: 400 11px/1.5 var(--sans); }
.inv .ctl-dim { color: var(--dim); }

.inv .ctl-sysFoot { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; padding-top: 12px; border-top: 1px solid var(--line); }
.inv .ctl-sysFoot .field { grid-template-columns: 64px minmax(170px, 230px); align-items: center; }
.inv .ctl-sysFoot .field > span { padding-top: 0; }
.inv.devLight .ctl-rowActs .ctl-del[aria-pressed="true"] { color: oklch(0.96 0.005 275); }

/* Responsive collapse on medium and narrow screens. */
@media (max-width: 960px) {
  .inv .reviewDock { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .inv .logos { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .inv .logoMenu { grid-column: auto; }
  .inv .logoMenu .tile { width: 96px; height: 96px; }
  .inv .iconDock.expanded .logoMenu { grid-column: 1 / -1; }
  .inv .iconDock.expanded .logoMenu .tile { width: min(260px, 100%); height: auto; aspect-ratio: 1; }
  .inv .reviewDock.pinned .stageWell { height: clamp(190px, 26vh, 260px); }
  .inv .reviewDock.pinned .tile, .inv .reviewDock.pinned .logoMenu .tile { width: 64px; height: 64px; }
  .inv .accGrid, .inv .metaGrid, .inv .fieldPair { grid-template-columns: minmax(0, 1fr); }
  .inv .ctl-gridPrimary, .inv .ctl-gridSchema { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .inv .axSongRow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .inv.splitLayout { grid-template-columns: minmax(0, 1fr); }
  .inv.splitLayout .stageWrap, .inv.splitLayout .iconDock, .inv.splitLayout form { grid-column: 1; grid-row: auto; }
  .inv.splitLayout .stageWrap { position: static; }
  .inv .axPanes, .inv .copyGrid { grid-template-columns: minmax(0, 1fr); }
  .inv .axSongRow { grid-template-columns: minmax(0, 1fr); }
  .inv .area { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .inv .field { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .inv .field > span { padding-top: 0; }
  .inv .accentBase { grid-template-columns: 40px minmax(0, 1fr); }
  .inv .item { grid-template-columns: 70px 80px minmax(0, 1fr) 34px; gap: 4px; }
  .inv .ctl-gridPrimary, .inv .ctl-gridSchema { grid-template-columns: minmax(0, 1fr); }
  .inv .ctl-optRow, .inv .ctl-helpRow { grid-template-columns: minmax(0, 1fr); }
  .inv .ctl-optCols, .inv .ctl-helpCols { display: none; }
  .inv .keys { flex-basis: 100%; margin-left: 0; }
}
@media (max-height: 500px) {
  .inv .reviewDock.pinned .stageWell { height: 140px; }
  .inv .reviewDock.pinned .iconDock { display: none; }
}
@media (pointer: coarse) {
  .inv button, .inv .invHead a { min-height: var(--h-control); }
  .inv .invHead :is(button, a), .inv .ctl-bar .w { min-height: var(--h-touch); }
}
@media (prefers-reduced-motion: reduce) {
  .inv button::before, .inv .invHead a::before { transition: none; }
}
`;

const MARKUP = `<div class="inv" id="inv">
  <header class="invHead edgeFade">
    <div class="grp seg g-stage" id="stageRatio" role="group" aria-label="Viewport aspect ratio">
      <button type="button" data-ratio="desktop" aria-pressed="true">Desktop</button>
      <button type="button" data-ratio="phone" aria-pressed="false">Phone</button>
      <button type="button" data-ratio="square" aria-pressed="false">Square</button>
    </div>
    <span class="verTag" id="invTitle"></span>
    <!-- Views and links a review rarely needs sit in one menu. -->
    <details class="fbMenu">
      <summary class="w">More views</summary>
      <div class="fbMenuBody">
        <div class="grp g-stage"><button type="button" id="splitLayout" aria-pressed="false">Split layout</button></div>
        <div class="grp g-stage"><button type="button" id="pinPreview" aria-pressed="false">Pin stage</button></div>
        <div class="grp"><button type="button" id="ovBtn" aria-pressed="false">Overview</button></div>
        <div class="grp g-stage"><a id="open" target="_blank" rel="noopener">Open tab ↗</a></div>
        <div class="grp g-stage"><button type="button" id="previewToy" aria-pressed="false" title="Reload the viewport with current copy, accent, controls and Help edits">Preview</button></div>
        <div class="grp" id="blogHere"></div>
      </div>
    </details>
    <div class="feedbackMore">
      <button type="button" class="w" id="collapseAll">Collapse all</button>
      <button type="button" class="w" id="lightUI" aria-pressed="false">Light UI</button>
    </div>
    <div class="actions">
      <button type="button" id="save" class="primary">Save toy JSON</button>
      <button type="button" id="clear">Clear</button>
      <button type="button" id="blog" title="Download this toy's blog bundle: the full record, asset links and the annex, all in one file">Blog bundle</button>
      <span class="status" id="status" data-state="none"></span>
      <span class="count" id="count"></span>
    </div>
  </header>
  <div id="overview" aria-live="polite"></div>
  <div class="reviewDock" id="reviewDock">
    <div class="stageWrap">
      <div class="stageWell" id="stageWell" data-ratio="desktop">
        <div class="frameBox" id="frameBox">
          <iframe id="frame" title="Toy" allow="autoplay; fullscreen; gyroscope; accelerometer"></iframe>
          <button type="button" class="playToy" id="playToy"><span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>Play</span></button>
        </div>
      </div>
    </div>
    <aside class="iconDock" id="iconDock" aria-label="Toy icon previews">
      <div class="iconDockHead">
        <span class="label">Icons</span>
        <button type="button" class="iconAccent" id="iconAccent" title="Edit toy accent colour" aria-label="Edit toy accent colour"></button>
        <button type="button" id="expandIcon" aria-pressed="false">Large icon</button>
      </div>
      <div class="logos">
        <figure class="logoMenu"><div class="tile" id="iconTile"><iframe class="menuFrame" id="menuFrame" title="Live menu icon" tabindex="-1"></iframe><span class="none" id="iconNone">Loading the menu…</span></div><figcaption>Menu icon</figcaption></figure>
        <figure><div class="tile" id="embTile"></div><figcaption>Intro emblem</figcaption></figure>
        <figure><div class="tile flash" id="flashTile"></div><figcaption>Flash box</figcaption></figure>
      </div>
    </aside>
  </div>

  <form id="form" autocomplete="off">
    <section class="verdictPanel" aria-labelledby="verdictTitle">
      <div class="verdictHead">
        <div class="sectionHead"><h2 id="verdictTitle">Verdict</h2></div>
        <div class="seg" id="verdict"></div>
      </div>
      <div class="grp tierGrp"><span class="label">Tier</span><div id="tierHere"></div></div>
      <label class="noteField">
        <span class="label">Note</span>
        <textarea id="summary" rows="3" placeholder="What feels off, what to fix…"></textarea>
      </label>
      <div class="reviewFoot">
        <span class="count" id="sitting"></span>
        <span class="clock" id="clock" aria-live="off"></span>
        <button type="button" class="secondary" id="saveDrafts">Save drafts to files</button>
        <button type="button" class="primary" id="saveNext">Next toy →</button>
      </div>
    </section>

    <!-- The rest of the review folds away until it is needed. -->
    <details id="moreChecks" class="workspace moreChecks" data-key="more">
      <summary><span class="label">More checks</span><span class="sum" id="moreSum"></span></summary>
      <div class="triageBar">
        <div class="grp"><span class="label">Priority</span><div class="seg" id="priority"></div></div>
        <div class="grp"><span class="label">Effort</span><div class="seg" id="effort"></div></div>
        <div class="grp"><span class="label">Risk</span><div class="seg" id="risk"></div></div>
        <div class="grp"><span class="label">GPU</span><div class="seg" id="heavy"></div></div>
        <div class="grp"><span class="label">Shelf move</span><div class="seg" id="shelfMove"></div></div>
        <label class="grp tagsGrp"><span class="label">Tags</span><input type="text" id="tags" placeholder="phone, perf, needs-asset"></label>
      </div>

    <details id="copyBox" class="workspace" data-key="copy">
      <summary><span class="label">Toy copy &amp; accent</span><span class="sum" id="copySum"></span></summary>
      <div class="body">
        <div class="secTools"><button type="button" id="copyReset" disabled>Reset copy to toys.json</button></div>
        <dl class="copyGrid" id="currentCopy"></dl>
      </div>
    </details>

    <details id="barBox" class="workspace" data-key="barpreview">
      <summary><span class="label">Bar, controls &amp; help</span><span class="sum" id="barSum"></span></summary>
      <div class="body barWork">
        <div class="barPreviewWrap">
          <div class="secTools">
            <span class="label">Live bar</span>
            <button type="button" id="barDev" aria-pressed="false">Include ?dev</button>
            <button type="button" id="barReload">Reload bar</button>
            <span class="barState mono" id="barState">Closed</span>
          </div>
          <div class="barLive"><iframe id="barFrame" title="Live Bar v3 preview"></iframe></div>
        </div>
        <div id="controls"></div>
      </div>
    </details>

    <details id="areaBox" class="workspace" data-key="areas">
      <summary><span class="label">Review by area</span><span class="sum" id="areaSum"></span></summary>
      <div class="body"><div class="areaList" id="areas"></div></div>
    </details>

    <details id="accessBox" class="workspace" data-key="access">
      <summary><span class="label">Accessibility</span><span class="sum" id="accessSum"></span></summary>
      <div class="body accFields" id="accessFields"></div>
    </details>

    <details id="annexBox" class="workspace" data-key="annex">
      <summary><span class="label">Annex &amp; musings</span><span class="sum" id="annexSum"></span></summary>
      <div class="body axWrap">
        <div class="axBar">
          <div class="seg" id="axMode">
            <button type="button" data-mode="split" aria-pressed="true">Split</button>
            <button type="button" data-mode="write" aria-pressed="false">Write</button>
            <button type="button" data-mode="preview" aria-pressed="false">Preview</button>
            <button type="button" data-mode="json" aria-pressed="false">JSON</button>
          </div>
          <div class="axCols"><span class="label">Cols</span><div class="seg" id="axCols" role="group" aria-label="Annex columns"><button type="button" data-cols="1" aria-pressed="true">1</button><button type="button" data-cols="2" aria-pressed="false">2</button><button type="button" data-cols="3" aria-pressed="false">3</button><button type="button" data-cols="4" aria-pressed="false">4</button></div></div>
          <button type="button" id="axSave" disabled>Save annex.json</button>
          <button type="button" id="axCopyJson">Copy annex.json</button>
          <button type="button" id="axReset" disabled>Reset to file</button>
          <span class="axMeta" id="axWordCount">0 words · target 150–400</span>
        </div>
        <div class="axPair" id="axPair"></div>
        <div class="axPanes" id="axPanes" data-mode="split">
          <div class="axIn"><textarea class="axMd" id="axMd" rows="9" aria-label="Annex Markdown content" placeholder="## Heading&#10;&#10;Paragraph with **bold**, *italic* or \`code\`.&#10;&#10;![Alt text](annex/shot.webp &quot;Caption&quot;)&#10;&#10;&gt; Quote&#10;&gt; -- Attribution"></textarea></div>
          <div class="axOut" id="axOut" aria-live="polite"></div>
          <pre class="axJson" id="axJson"></pre>
        </div>
      </div>
    </details>

    <details id="metaBox" class="workspace" data-key="meta">
      <summary><span class="label">Catalog &amp; JSON metadata</span><span class="sum" id="metaSum"></span></summary>
      <div class="body metaFields" id="meta"></div>
    </details>

    <details id="modBox" class="workspace" data-key="mod">
      <summary><span class="label">Modularize</span><span class="sum" id="modSum"></span></summary>
      <div class="body" id="modular"></div>
    </details>

    <details class="workspace stackBox" data-key="stack">
      <summary><span class="label">Technical stack</span><span class="sum" id="stackSummary">Reading the page…</span></summary>
      <div class="body"><div class="stack mono" id="stack" aria-label="Detected stack"></div></div>
    </details>
    </details>

  </form>
</div>`;

const SCHEMA = INVENTORY_SCHEMA;
const KEY = 'stimming.inventory.';
const AREAS = ['icon', 'intro', 'bar', 'controls', 'graphics', 'sound', 'perf'];
const META = [['name', 'Name'], ['nl', 'Dutch'], ['ipa', 'IPA'], ['tag', 'Motto'], ['tagNl', 'Motto NL'], ['accent', 'Accent']];
const VERDICTS = ['keep', 'polish', 'rework', 'cut'];
const VERDICT_WORD = /** @type {Record<string, string>} */ ({ keep: 'Good', polish: 'Fix (small)', rework: 'Fix (big)', cut: 'Cut' });
const KINDS = ['bug', 'gaffe'];
const SEVERITIES = ['blocker', 'major', 'minor', 'polish'];
const SIZES = ['S', 'M', 'L'];
const MOVE_WORD = /** @type {Record<string, string>} */ ({ none: 'None', 'to-main': 'To-main', 'to-lab': 'To-lab', 'to-slate': 'To-slate' });
const PRIORITIES = ['now', 'next', 'later', 'never'];
const EFFORTS = ['S', 'M', 'L', 'XL'];
const RISKS = ['low', 'mid', 'high'];
const ACCESS_GATE_WORD = /** @type {Record<string, string>} */ ({ auto: 'Auto', on: 'Always', off: 'Off' });
const ACCESS_MOTOR_WORD = /** @type {Record<string, string>} */ ({ hold: 'Hold', drag: 'Drag', keys: 'Keys' });
const SHARED = ['stim', 'intro', 'gl', 'environment', 'fire', 'daytime', 'detail', 'sky', 'water', 'wetglass',
  'precip', 'weather', 'flare', 'glow', 'grade', 'output', 'bokeh', 'air', 'glassrain', 'rocket', 'signal'];

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

// Fetch failures return null instead of throwing.
const load = (/** @type {string} */ url, /** @type {'json'|'text'} */ as) =>
  fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r[as]() : null)).catch(() => null);

let toys = /** @type {any} */ ({});
// A time budget per toy: 3 minutes, more for big, 3D or early toys.
const CLOCK = 'stimming.desk.clock';
let clockTimer = 0;
function budgetOf(/** @type {any} */ t) {
  const why = [];
  let m = 3;
  if (t.tier === 'S') { m += 2; why.push('S tier'); }
  if (t.tech?.tier === 'three') { m += 1; why.push('3D'); }
  if ((t.number ?? 999) <= 30 || ['alpha', 'concept'].includes(t.stage)) { m += 2; why.push('early'); }
  return { min: Math.min(7, m), why };
}
// Past the budget the page title says so, for a glance at the tab strip.
const TITLE = document.title;
const setTitle = (/** @type {boolean} */ over) => { document.title = over ? `⏰ Move on · ${TITLE}` : TITLE; };
// The clock starts on a toy's first visit this sitting; tabs do not reset it.
function startClock(/** @type {string} */ id) {
  clearInterval(clockTimer);
  let starts = {};
  try { starts = JSON.parse(sessionStorage.getItem(CLOCK) || '{}'); } catch {}
  starts[id] ??= Date.now();
  try { sessionStorage.setItem(CLOCK, JSON.stringify(starts)); } catch {}
  const { min, why } = budgetOf(toys[id] || {}), end = starts[id] + min * 60000;
  const name = toys[id]?.name || id;
  // Nudges: one minute left, time up, then every two minutes past.
  let nudged = Date.now() > end - 60000 ? Math.floor((Date.now() - end) / 120000) + 1 : -1;
  const tick = () => {
    // It runs on every tab and stops when the desk moves to another toy.
    if (desk?.item?.id !== id) { clearInterval(clockTimer); setTitle(false); return; }
    const el = document.getElementById('clock');
    const left = Math.round((end - Date.now()) / 1000);
    const step = left > 60 ? -1 : left > 0 ? 0 : Math.floor(-left / 120) + 1;
    if (step > nudged) {
      nudged = step;
      desk.toast(step === 0 ? `One minute left on ${name}` : `Time's up on ${name}: save and move on`);
    }
    setTitle(left <= 0);
    $('saveNext')?.classList.toggle('urge', left <= 0);
    if (!el) return;
    el.classList.toggle('over', left <= 0);
    el.textContent = left > 0
      ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left of ${min} min${why.length ? ` · ${why.join(', ')}` : ''}`
      : `Time to move on · ${min} min`;
  };
  tick();
  clockTimer = setInterval(tick, 1000);
}
let series = /** @type {any} */ ({});
let done = new Set();
let ids = /** @type {string[]} */ ([]);
/** toys.json keys hubdata reports as having no <id>/index.html: never probed. */
let noPages = new Set();
/** toys.json keys with no shared/stills/<id>.webp: never probed. */
let noStills = new Set();
/** toys.json keys with no shared/cards/<id>.jpg or shared/loops/<id>.mp4: no blog link. */
let noCards = new Set(), noLoops = new Set();

/** @type {Record<string, 'saved'|'draft'|undefined>} */
const state = {};
/** @type {Record<string, any>} */
const saved = {};
/** @type {Record<string, Promise<any>>} */
const stacks = {};
/** @type {Record<string, Promise<any>>} */
const annexFiles = {};
let current = '';
/** @type {any} */
let dirHandle = null;
/** @type {any} */
let rec;
/** @type {any} */
let currentAnnexFile = null;
/** False until annex.json is read: a save before that wipes the file. */
let annexReady = false;
/** Toys whose annex.json this page saved. @type {Set<string>} */
const annexToCommit = new Set();
let currentAnnexBaseline = '';
let currentAnnexColumns = 1;
/** @type {any[]} */
let currentAnnexPairings = [];
let annexCols = 1;
/** @type {any[]} */
let annexPairings = [];

// Live Bar v3 preview cleanup handles.
let barPulse = 0;
let barCheckTimer = 0;
/** @type {MutationObserver | null} */
let barObserver = null;
let barPreviewStatus = '';
let previewRun = 0;
let previewActiveId = '';
let previewObserver = /** @type {MutationObserver|null} */ (null);
// The width where the header's Feedback icons move into More; desk.css uses it too.
const phone = matchMedia('(max-width: 500px)');
let placeActions = () => {};
/** @type {{ update(): void, stop(): void } | null} */
let headFade = null;
let previewTimer = 0;
/** The stage's frame scale follows the well. @type {ResizeObserver|null} */
let stageFit = null;
/** @type {any} */
let liveBarInspect = null;
/** @type {Set<number>} */
const ctlExpanded = new Set();

const store = {
  get(/** @type {string} */ id) { try { return JSON.parse(localStorage.getItem(KEY + id) || 'null'); } catch { return null; } },
  set(/** @type {string} */ id, /** @type {any} */ v) { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch {} },
  drop(/** @type {string} */ id) { try { localStorage.removeItem(KEY + id); } catch {} },
};

// Hover definitions for detected stack labels.
/** @type {Record<string, string>} */
const INFO = {
  'three': 'three.js: the 3D engine. Scenes, cameras, meshes, materials and lights, drawn with WebGL.',
  'three/webgpu': 'three.js WebGPU build: the same engine on the newer WebGPU API, with a WebGL2 fallback.',
  'three/tsl': 'Three Shading Language: three.js shaders written as JavaScript node graphs, for the WebGPU build.',
  'culori': 'culori: colour maths. Converts and mixes colours in OKLCH and OKLab.',
  'gsap': 'GSAP: a tween and timeline library for animating values and DOM.',
  'simplex-noise': 'simplex-noise: smooth random noise in 2D, 3D and 4D, for organic motion and shapes.',
  'tone': 'Tone.js: synths, effects and scheduling on top of Web Audio.',
  'js-yaml': 'js-yaml: reads and writes YAML text.',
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
  'WebGL2': 'Raw WebGL2: the toy draws with its own shaders on the GPU, often through shared/gl.js.',
  'three WebGL': 'three.js with its WebGL renderer.',
  'three WebGPU': 'three.js with its WebGPU renderer.',
  'Canvas 2D': 'The browser\'s 2D canvas: paths, fills and images, drawn on the CPU. Often only for small textures.',
  'DOM': 'Plain page elements and CSS; no canvas renderer found.',
  'DOM/SVG': 'Page elements and inline SVG; no canvas renderer found.',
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
  'signal': 'shared/signal.js: Signal Stim, the shared control bar.',
  'favicon': 'shared/favicon.js: the tab icon.',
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

// One tooltip serves every data-info label.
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

// ---- Stack detection. ----

const IMPORT = /\b(?:from\s*|import\s*\(\s*|import\s+)['"]([\w@./:+-]+)['"]/g;
const SRC = /<script[^>]*\ssrc=["']([^"']+)["']/g;

async function scan(/** @type {string} */ id) {
  // Keys hubdata knows have no page: don't probe, don't 404 (stimming-u8w5).
  if (noPages.has(id)) {
    return { noPage: true, libraries: [], three: null, shared: [], renderer: [], bar: '', sound: '', typescript: false, files: [] };
  }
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
    if (url === entry) ts = /dist\/main\.js/.test(body);
    three ||= (body.match(/"three":\s*"[^"]*three@([\d.]+)/) || [])[1] || '';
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
  // A key hubdata says has a page, but the fetch failed: a genuine missing-page error to surface.
  if (!files.length) {
    return { missing: true, libraries: [], three: null, shared: [], renderer: [], bar: '', sound: '', typescript: false, files: [] };
  }
  const renderer = [
    has(/WebGPURenderer|three\/webgpu/) && 'three WebGPU',
    has(/WebGLRenderer/) && 'three WebGL',
    (shared.has('gl') || shared.has('environment') || has(/getContext\(\s*['"]webgl2/)) && 'WebGL2',
    has(/getContext\(\s*['"]2d/) && 'Canvas 2D',
  ].filter(Boolean);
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

const stackOf = (/** @type {string} */ id, /** @type {string} */ build) => (stacks[`${id}:${build}`] ??= scan(id));
// A noPage toy has no folder, so no annex.json: don't probe for one.
const annexOf = (/** @type {string} */ id) => (annexFiles[id] ??= noPages.has(id) ? Promise.resolve(null) : load(`../${id}/annex.json`, 'json'));

function renderStack(/** @type {any} */ s) {
  if (s.noPage || s.missing) {
    $('stackSummary').textContent = s.noPage ? 'No page yet' : 'Page unreadable: the fetch failed';
    $('stack').replaceChildren(Object.assign(document.createElement('span'), {
      textContent: s.noPage
        ? 'toys.json lists this toy but tools/hubdata.mjs finds no index.html; nothing was probed.'
        : `toys.json and hub.json expect ${current}/index.html but it did not load. Check the folder.`,
    }));
    return;
  }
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

function defaultAccess(/** @type {any} */ t) {
  return {
    ...normalizeAccess(t?.access, t),
    notes: '',
  };
}

function snapshot(/** @type {string} */ id) {
  const t = toys[id];
  return {
    name: t.name, nl: t.nl, ipa: t.ipa, tag: t.tag, tagNl: t.tagNl, helpQuip: t.helpQuip, nudge: t.nudge ?? [],
    accent: t.accent, emblem: t.emblem, shelf: t.number == null ? 'lab' : 'main',
    number: t.number, series: t.series, tier: t.tier, stage: t.stage, version: t.version,
    sub: t.sub, sound: Boolean(t.sound), slate: Boolean(t.slate), archive: Boolean(t.archive),
    tech: normalizeTech(t.tech),
    access: t.access ? structuredClone(t.access) : null, done: done.has(id),
  };
}

function blank(/** @type {string} */ id) {
  const t = toys[id];
  return {
    schema: SCHEMA, id, date: '', build: 'fresh', snapshot: snapshot(id), stack: null,
    verdict: '', summary: '',
    meta: normalizeMetaFromToy(t),
    areas: Object.fromEntries(AREAS.map(a => [a, { ok: true, notes: '' }])),
    access: defaultAccess(t),
    triage: { priority: '', effort: '', risk: '', heavy: false, tags: '' },
    modular: { toTypeScript: false, bar: 'none', dropLegacy: false, adopt: [], extract: '', notes: '' },
    controls: blankControls(),
    annex: null,
    findings: [], expansions: [], shelfMove: 'none',
  };
}

function upgrade(/** @type {any} */ r, /** @type {string} */ id) {
  const b = blank(id);
  const out = { ...b, ...r, schema: SCHEMA };
  for (const k of ['meta', 'triage', 'modular']) out[k] = { ...b[k], ...(r[k] || {}) };
  out.meta.tech = normalizeTech(r.meta?.tech, b.meta.tech);
  out.access = {
    ...b.access,
    ...(r.access || {}),
    motor: Array.isArray(r.access?.motor) ? [...r.access.motor] : [...b.access.motor],
  };
  out.controls = upgradeControls(r.controls);
  out.areas = Object.fromEntries(AREAS.map(a => [a, { ...b.areas[a], ...(r.areas?.[a] || {}) }]));
  return out;
}

function recordFor(/** @type {string} */ id) {
  const local = store.get(id), file = saved[id];
  const r = local && (!file || (local.edited || 0) > (file.edited || 0)) ? local : file ? structuredClone(file) : blank(id);
  return upgrade(r, id);
}

const strip = (/** @type {any} */ r) => JSON.stringify({ ...r, edited: 0, date: '', stack: null, snapshot: null });
const isSame = (/** @type {string} */ id) => !!saved[id] && !!store.get(id) && strip(upgrade(store.get(id), id)) === strip(upgrade(saved[id], id));

async function probeSaved() {
  const listing = (await load('../docs/inventory/', 'text')) || '';
  const found = [...listing.matchAll(/href="(?:[^"]*\/)?([\w-]+)\.json"/g)].map(m => m[1]).filter(id => toys[id]);
  await Promise.all(found.map(async id => { const r = await load(`../docs/inventory/${id}.json`, 'json'); if (r) saved[id] = r; }));
  for (const id of ids) state[id] = store.get(id) && !isSame(id) ? 'draft' : saved[id] ? 'saved' : undefined;
  saving = null;
  desk?.refresh('all');
}

function renderList() { desk?.refresh(); }

function select(/** @type {string} */ id) {
  if (id === 'overview') return overview();
  $('inv')?.classList.remove('ov');
  $('ovBtn')?.setAttribute('aria-pressed', 'false');
  current = id;
  startClock(id);
  liveBarInspect = null;
  ctlExpanded.clear();
  rec = recordFor(id);
  rec.snapshot = snapshot(id);
  const t = toys[id];
  if (rec.controls.observed.source === 'none') rec.controls.observed.panel.helpQuip = t.helpQuip ?? null;
  $('invTitle').textContent = t.version ? `${id} · v${t.version}` : id;
  rec.build = 'fresh';
  showFrame();
  renderForm();
  loadAnnexFor(id);
  showIcon();
  renderList();
  syncBarPreview();
}

// ---- Live Bar v3 preview (actual shell Signal Stim, unloaded when closed). ----

function setBarStatus(/** @type {string} */ msg) {
  barPreviewStatus = msg;
  const el = document.getElementById('barState');
  if (el) el.textContent = msg || 'Closed';
  if (rec && document.getElementById('barSum')) summaries();
}

function stopBarPreview() {
  clearInterval(barPulse);
  barPulse = 0;
  clearTimeout(barCheckTimer);
  barCheckTimer = 0;
  barObserver?.disconnect();
  barObserver = null;
  const frame = /** @type {HTMLIFrameElement|null} */ (document.getElementById('barFrame'));
  if (frame) {
    frame.onload = null;
    if (frame.getAttribute('src') !== 'about:blank') frame.src = 'about:blank';
  }
  setBarStatus('');
}

function paintBarAccent() {
  const frame = /** @type {HTMLIFrameElement|null} */ (document.getElementById('barFrame'));
  const doc = frame?.contentDocument;
  const layer = /** @type {HTMLElement|null} */ (doc?.querySelector('.sg-ui') || null);
  if (!doc || !layer || !rec) return;
  const vars = computeAccentVars(rec.meta.accent || rec.snapshot?.accent);
  layer.style.setProperty('--acc-ink', vars.ink);
  layer.style.setProperty('--acc-img', vars.img);
  layer.style.setProperty('--acc-fill', vars.fill);
  layer.style.setProperty('--acc-on', vars.on);
}

function patchBarFramePreview() {
  const box = /** @type {HTMLDetailsElement|null} */ (document.getElementById('barBox'));
  const frame = /** @type {HTMLIFrameElement|null} */ (document.getElementById('barFrame'));
  const doc = frame?.contentDocument;
  if (!box?.open || !doc || !rec) return;
  const spec = buildPreviewSpec(rec, toys[current] || {});
  patchSignalDOM(doc, spec, inputPreview);
}

function syncBarPreview() {
  stopBarPreview();
  const box = /** @type {HTMLDetailsElement|null} */ (document.getElementById('barBox'));
  const frame = /** @type {HTMLIFrameElement|null} */ (document.getElementById('barFrame'));
  if (!box || !frame || !box.open || !current) return;
  const id = current;
  const stillUrl = new URL(`../shared/stills/${id}.webp`, location.href).href;
  setBarStatus('Loading live Bar v3…');

  frame.onload = () => {
    if (id !== current || !box.open) { stopBarPreview(); return; }
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) return;
    // Show only Bar v3 and its sheets over a faint static still; hide the top main-menu glyph.
    const css = doc.createElement('style');
    css.textContent = `
      html, body, body > .wrap, body > .wrap > main, .stim-frame {
        height: 100% !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important;
      }
      body > .wrap, body > .wrap > main { display: block !important; width: 100% !important; }
      .wrap > header, .about, .intro, .sg-home { display: none !important; }
      .stim-frame > .stage {
        position: relative !important;
        display: block !important; width: 100% !important; height: 100% !important;
        min-height: 0 !important; border-radius: 0 !important;
        background: oklch(0.11 0.01 275) !important;
      }
      .stim-frame > .stage::before {
        content: "" !important; position: absolute !important; inset: 0 !important;
        background: url("${stillUrl}") center / cover no-repeat !important;
        opacity: 0.24 !important; filter: saturate(0.8) !important;
        pointer-events: none !important;
      }
      .stim-frame > .stage > * { visibility: hidden !important; pointer-events: none !important; }
      .sg-ui { border-radius: 0 !important; }
    `;
    doc.head.append(css);

    // Removing .intro from the DOM triggers Signal Stim's own arrive(true) and clears bar.inert.
    const dropIntro = () => doc.querySelectorAll('.intro').forEach(el => el.remove());
    dropIntro();

    const inspectBarReady = () => {
      dropIntro();
      const layer = doc.querySelector('.sg-ui');
      const bar = doc.querySelector('.sg-bar');
      if (!layer || !bar) return false;
      paintBarAccent();
      const bare = layer.hasAttribute('data-bare');
      setBarStatus(bare ? 'Controls hidden (data-bare)' : 'Live Bar v3');
      win.dispatchEvent(new Event('resize'));
      const live = /** @type {any} */ (win).__stimUI?.inspect?.();
      if (live) onBarLiveInspect(structuredClone(live));
      patchBarFramePreview();
      return true;
    };

    if (!inspectBarReady()) {
      barObserver = new MutationObserver(() => {
        if (inspectBarReady()) { barObserver?.disconnect(); barObserver = null; }
      });
      barObserver.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-bare'] });
      barCheckTimer = setTimeout(() => {
        if (id !== current || !box.open) return;
        if (!inspectBarReady()) setBarStatus('No Signal bar on this toy');
      }, 3500);
    }

    // Keep Signal Stim's 8 s idle timer awake while Bar Preview stays open.
    barPulse = setInterval(() => {
      if (id !== current || !box.open || !frame.isConnected) { stopBarPreview(); return; }
      try { win.dispatchEvent(new Event('pointermove')); } catch {}
    }, 5000);
  };

  const dev = desk.keep.get('barDev', false);
  frame.src = `../${id}/?toyonly&qa${dev ? '&dev' : ''}`;
}

function showFrame() {
  const url = `../${current}/`;
  const frame = /** @type {HTMLIFrameElement} */ ($('frame')), play = /** @type {HTMLButtonElement} */ ($('playToy'));
  const box = /** @type {HTMLElement} */ ($('frameBox'));
  previewRun++;
  previewActiveId = '';
  previewObserver?.disconnect();
  previewObserver = null;
  clearTimeout(previewTimer);
  $('previewToy').setAttribute('aria-pressed', 'false');
  syncPreviewEyes($('inv'), false);
  frame.onload = null;
  frame.src = 'about:blank';
  box.style.setProperty('--still', noStills.has(current) ? 'none' : `url("../shared/stills/${current}.webp")`);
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

function patchActivePreview() {
  if (previewActiveId !== current || !rec) return;
  const frame = /** @type {HTMLIFrameElement|null} */ (document.getElementById('frame'));
  const doc = frame?.contentDocument;
  if (!doc) return;
  const spec = buildPreviewSpec(rec, toys[current] || {});
  patchIntroDOM(doc, spec.info);
  patchSignalDOM(doc, spec, inputPreview);
  previewObserver?.takeRecords();
}

async function applyFeedbackPreview(/** @type {string} */ id, /** @type {number} */ run) {
  const frame = /** @type {HTMLIFrameElement} */ ($('frame'));
  const win = /** @type {any} */ (frame.contentWindow);
  const doc = frame.contentDocument;
  if (!win || !doc || !doc.body) return false;
  const all = await Promise.resolve(win.__stimToys);
  if (id !== current || run !== previewRun) return false;
  const api = win.__stimUI;
  const base = all?.[id] || toys[id] || {};
  const spec = buildPreviewSpec(rec, base);
  if (!api?.applyToy && !doc.querySelector('.intro, .sg-ui')) return false;
  api?.applyToy?.(spec.info);

  let patching = false;
  const paintAll = () => {
    if (patching || id !== current || run !== previewRun) return;
    patching = true;
    try {
      const latest = buildPreviewSpec(rec, base);
      patchIntroDOM(doc, latest.info);
      const barPatched = patchSignalDOM(doc, latest, inputPreview);
      // Stop observing once the intro clears and Signal Stim is mounted.
      if (barPatched && !doc.querySelector('.intro')) {
        previewObserver?.disconnect();
        previewObserver = null;
        clearTimeout(previewTimer);
      } else {
        previewObserver?.takeRecords();
      }
    } finally {
      patching = false;
    }
  };
  paintAll();
  win.dispatchEvent(new win.Event('resize'));
  previewObserver?.disconnect();
  previewObserver = null;
  clearTimeout(previewTimer);
  if (doc.querySelector('.intro') || !doc.querySelector('.sg-ui')) {
    previewObserver = new MutationObserver(paintAll);
    previewObserver.observe(doc.body, { childList: true, subtree: true });
    previewTimer = setTimeout(() => { previewObserver?.disconnect(); previewObserver = null; }, 12000);
  }
  return true;
}

function previewToy() {
  const id = current, run = ++previewRun;
  const frame = /** @type {HTMLIFrameElement} */ ($('frame'));
  const box = /** @type {HTMLElement} */ ($('frameBox'));
  const play = /** @type {HTMLButtonElement} */ ($('playToy'));
  previewActiveId = id;
  $('previewToy').setAttribute('aria-pressed', 'false');
  syncPreviewEyes($('inv'), false);
  play.hidden = true;
  box.classList.remove('idle');
  frame.onload = () => {
    void applyFeedbackPreview(id, run).then(applied => {
      if (id !== current || run !== previewRun) return;
      if (applied) {
        $('previewToy').setAttribute('aria-pressed', 'true');
        syncPreviewEyes($('inv'), true);
        status('Preview applied · temporary');
      } else {
        previewActiveId = '';
        $('previewToy').setAttribute('aria-pressed', 'false');
        syncPreviewEyes($('inv'), false);
        status('This toy has no intro or Signal bar to preview');
      }
    });
  };
  frame.src = `../${id}/?toyonly&qa&feedbackPreview=${run}`;
}

// ---- Annex Markdown editor and live preview. ----

function annexBaselineState() {
  const md = /** @type {HTMLTextAreaElement} */ ($('axMd')).value;
  return {
    markdown: md,
    columns: annexCols,
    pairings: normalizePairings(annexPairings),
    dirty: md !== currentAnnexBaseline
      || annexCols !== currentAnnexColumns
      || JSON.stringify(normalizePairings(annexPairings)) !== JSON.stringify(currentAnnexPairings),
  };
}

/** What a save writes. Songs go along only when they changed. */
function annexEdits() {
  const { markdown, columns, pairings } = annexBaselineState();
  const same = JSON.stringify(pairings) === JSON.stringify(currentAnnexPairings);
  return { markdown, columns, ...(same ? {} : { pairings }) };
}

/** Writes this toy's annex.json through the dev server; the review record is not saved. */
async function saveAnnexFile() {
  const id = current;
  const sent = annexEdits();
  const button = /** @type {HTMLButtonElement} */ ($('axSave'));
  button.disabled = true;
  /** @type {Response | null} */
  const response = await fetch(`/__annex/${id}`, { method: 'PUT', body: JSON.stringify({ base: currentAnnexFile, ...sent }) }).catch(() => null);
  const text = (await response?.text().catch(() => '')) || '';
  const here = () => current === id && !!$('inv');
  if (response?.status === 409) {
    // The draft stays; the next save goes over the new file.
    delete annexFiles[id];
    if (here()) { loadAnnexFor(id); status(`${id}/annex.json changed on disk · compare your draft with it, then save again`); }
    return;
  }
  if (!response?.ok) {
    if (!here()) return;
    renderAnnexPreview(annexBaselineState().markdown);
    // An older dev server has no annex route.
    const old = !response || [404, 405, 501].includes(response.status) && !/^Unknown toy|has no page/.test(text);
    status(old ? 'Annex not saved · restart npm run dev' : `Annex not saved: ${text}`);
    return;
  }
  annexFiles[id] = Promise.resolve(JSON.parse(text).annex);
  annexToCommit.add(id);
  desk.toast(`Saved ${id}/annex.json · needs a commit`);
  if (!here()) {
    const draft = store.get(id);
    if (draft?.annex) { draft.annex = null; store.set(id, draft); }
    return;
  }
  // Text typed during the save stays a draft.
  if (JSON.stringify(annexEdits()) === JSON.stringify(sent)) rec.annex = null;
  touch();
  // A draft with no other edit has nothing left to save.
  const none = blank(id);
  // The form fills the accent base and the observed quip by itself.
  none.meta.accentBase = rec.meta.accentBase;
  if (rec.controls.observed.source === 'none') none.controls.observed = structuredClone(rec.controls.observed);
  if (!saved[id] && strip(rec) === strip(none)) {
    store.drop(id);
    state[id] = undefined;
    paintDrafts();
    desk.refresh();
  }
  loadAnnexFor(id);
  status(`Saved ${id}/annex.json · commit to publish`);
}

function syncAnnexRecord(touchRecord = true) {
  const stateNow = annexBaselineState();
  rec.annex = stateNow.dirty
    ? {
        markdown: stateNow.markdown,
        body: parseAnnexMarkdown(stateNow.markdown),
        columns: stateNow.columns,
        pairings: stateNow.pairings,
      }
    : null;
  renderAnnexPreview(stateNow.markdown);
  if (touchRecord) touch();
}

function renderAnnexCols() {
  const host = document.getElementById('axCols');
  if (!host) return;
  for (const b of host.querySelectorAll('button')) {
    const val = Number(/** @type {HTMLElement} */ (b).dataset.cols || 1);
    b.setAttribute('aria-pressed', String(val === annexCols));
  }
}

function renderAnnexPairings() {
  const pairEl = $('axPair');
  const head = document.createElement('div');
  head.className = 'axPairHead';
  const title = Object.assign(document.createElement('span'), { className: 'label', textContent: `Song suggestions (${annexPairings.length}/4)` });
  const add = document.createElement('button');
  add.type = 'button';
  add.textContent = '+ Add song';
  add.disabled = annexPairings.length >= 4;
  add.onclick = () => {
    if (annexPairings.length >= 4) return;
    annexPairings.push({ title: '', artist: '', apple: '', spotify: '', youtube: '' });
    renderAnnexPairings();
    syncAnnexRecord();
  };
  head.append(title, add);

  const rowsWrap = document.createElement('div');
  rowsWrap.className = 'axPairRows';
  annexPairings.forEach((pr, idx) => {
    const row = document.createElement('div');
    row.className = 'axSongRow';
    const makeInput = (/** @type {keyof typeof pr} */ key, /** @type {string} */ placeholder) => {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = pr[key] || '';
      inp.placeholder = placeholder;
      inp.setAttribute('aria-label', `Song ${idx + 1} ${String(key)}`);
      inp.oninput = () => {
        pr[key] = inp.value;
        syncAnnexRecord();
      };
      return inp;
    };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'del';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove song ${idx + 1}`);
    remove.onclick = () => {
      const [gone] = annexPairings.splice(idx, 1);
      renderAnnexPairings();
      syncAnnexRecord();
      desk?.toast('Song removed', () => {
        annexPairings.splice(idx, 0, gone);
        renderAnnexPairings();
        syncAnnexRecord();
      });
    };
    row.append(
      makeInput('title', 'Title *'),
      makeInput('artist', 'Artist *'),
      makeInput('apple', 'Apple Music URL'),
      makeInput('spotify', 'Spotify URL'),
      makeInput('youtube', 'YouTube URL'),
      remove,
    );
    rowsWrap.append(row);
  });
  pairEl.replaceChildren(head, ...(annexPairings.length ? [rowsWrap] : []));
}

function renderAnnexPreview(/** @type {string} */ markdown) {
  const blocks = parseAnnexMarkdown(markdown);
  const words = countAnnexWords(blocks);
  const out = $('axOut');
  const jsonEl = $('axJson');
  const countEl = $('axWordCount');
  const resetBtn = /** @type {HTMLButtonElement} */ ($('axReset'));
  const cleanPairings = normalizePairings(annexPairings);
  if (blocks.length) {
    const html = renderAnnexHTML(blocks, `../${current}/`, `../shared/stills/${current}.webp`);
    const colStyle = annexCols > 1 ? ` style="--ax-cols:${annexCols}"` : '';
    out.innerHTML = `<div class="about"><div class="ax-col"><article class="ax-article"${colStyle}>${html}</article></div></div>`;
  } else {
    out.innerHTML = '<p class="axEmpty">No annex copy yet.</p>';
  }
  const payload = buildAnnexJson(currentAnnexFile, markdown, annexEdits());
  jsonEl.textContent = JSON.stringify(payload, null, 2);
  countEl.textContent = `${words} word${words === 1 ? '' : 's'} · ${blocks.length} block${blocks.length === 1 ? '' : 's'} · target 150–400`;
  countEl.dataset.target = words >= 150 && words <= 400 ? 'good' : '';
  const dirty = markdown !== currentAnnexBaseline
    || annexCols !== currentAnnexColumns
    || JSON.stringify(cleanPairings) !== JSON.stringify(currentAnnexPairings);
  resetBtn.disabled = !dirty;
  /** @type {HTMLButtonElement} */ ($('axSave')).disabled = !dirty || !annexReady || noPages.has(current);
  $('annexSum').textContent = [
    dirty ? 'edited' : annexToCommit.has(current) ? 'saved, needs a commit' : blocks.length ? 'from annex.json' : 'empty',
    words ? `${words} words` : '',
    annexCols > 1 ? `${annexCols} cols` : '',
    cleanPairings.length ? `songs: ${cleanPairings.length}` : '',
  ].filter(Boolean).join(' · ');
}

function loadAnnexFor(/** @type {string} */ id) {
  annexReady = false;
  currentAnnexFile = null;
  currentAnnexBaseline = '';
  currentAnnexColumns = 1;
  currentAnnexPairings = [];
  const mdEl = /** @type {HTMLTextAreaElement} */ ($('axMd'));
  mdEl.value = typeof rec.annex?.markdown === 'string' ? rec.annex.markdown : '';
  annexCols = rec.annex?.columns ? Math.max(1, Math.min(4, Number(rec.annex.columns))) : 1;
  annexPairings = Array.isArray(rec.annex?.pairings) ? structuredClone(rec.annex.pairings) : [];
  renderAnnexCols();
  renderAnnexPairings();
  renderAnnexPreview(mdEl.value);
  annexOf(id).then(ax => {
    if (id !== current || !$('inv')) return;
    annexReady = true;
    currentAnnexFile = ax;
    currentAnnexBaseline = annexToMarkdown(ax);
    currentAnnexColumns = Math.max(1, Math.min(4, Number(ax?.columns) || 1));
    currentAnnexPairings = normalizePairings(Array.isArray(ax?.pairings) ? ax.pairings : ax?.pairing ? [ax.pairing] : []);
    const active = typeof rec.annex?.markdown === 'string' ? rec.annex.markdown : currentAnnexBaseline;
    annexCols = rec.annex?.columns !== undefined ? Math.max(1, Math.min(4, Number(rec.annex.columns) || 1)) : currentAnnexColumns;
    annexPairings = Array.isArray(rec.annex?.pairings) ? structuredClone(rec.annex.pairings) : structuredClone(currentAnnexPairings);
    mdEl.value = active;
    renderAnnexCols();
    renderAnnexPairings();
    renderAnnexPreview(active);
  });
}

// ---- Form parts (in-place state updates prevent layout jumping). ----

function seg(/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(w: string) => void} */ pick, toggle = true, /** @type {Record<string, string>} */ label = {}) {
  const host = document.createElement('div');
  host.className = 'seg';
  let active = value;
  const buttons = words.map(w => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label[w] ?? w;
    b.setAttribute('aria-pressed', String(w === active));
    b.onclick = () => {
      active = toggle && w === active ? '' : w;
      pick(active);
      buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(words[i] === active)));
      summaries();
      touch();
    };
    return b;
  });
  host.append(...buttons);
  return host;
}

function pickList(/** @type {string[]} */ words, /** @type {string} */ value, /** @type {(v: string) => void} */ set) {
  const s = document.createElement('select');
  s.append(...words.map(w => new Option(w || '–', w, false, w === value)));
  s.onchange = () => { set(s.value); summaries(); touch(); };
  return s;
}

function text(/** @type {string} */ value, /** @type {string} */ hint, /** @type {(v: string) => void} */ set, line = false, rows = 2) {
  const t = document.createElement(line ? 'input' : 'textarea');
  if (t instanceof HTMLInputElement) t.type = 'text'; else t.rows = rows;
  t.value = value;
  t.placeholder = hint;
  t.oninput = () => { set(t.value); summaries(); touch(); };
  return t;
}

function field(/** @type {string} */ label, /** @type {Node} */ control, /** @type {string} */ icon = '') {
  const row = document.createElement('label');
  row.className = 'field';
  const name = document.createElement('span');
  if (icon) name.innerHTML = `${glyph(icon)}${label}`;
  else name.textContent = label;
  row.append(name, control);
  return row;
}

function check(/** @type {boolean} */ on, /** @type {string} */ label, /** @type {(v: boolean) => void} */ set) {
  let stateOn = on;
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.setAttribute('aria-pressed', String(stateOn));
  b.onclick = () => {
    stateOn = !stateOn;
    set(stateOn);
    b.setAttribute('aria-pressed', String(stateOn));
    summaries();
    touch();
  };
  return b;
}

function del(/** @type {() => void} */ fn, /** @type {() => void} */ redraw, /** @type {(() => void) | undefined} */ undo) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'del';
  b.textContent = '×';
  b.setAttribute('aria-label', 'Remove row');
  b.onclick = () => {
    fn(); redraw(); summaries(); touch();
    if (undo) desk?.toast('Row removed', () => { undo(); redraw(); summaries(); touch(); });
  };
  return b;
}

function setSeg(/** @type {string} */ id, /** @type {string[]} */ words, /** @type {string} */ value, /** @type {(w: string) => void} */ pick, /** @type {Record<string, string>} */ label = {}) {
  $(id).replaceWith(Object.assign(seg(words, value, pick, true, label), { id }));
}

function item(/** @type {'bug'|'idea'} */ kind, /** @type {any} */ x, /** @type {any[]} */ list, /** @type {number} */ i, /** @type {() => void} */ redraw) {
  const row = document.createElement('div');
  row.className = `item ${kind}`;
  row.append(
    kind === 'bug' ? pickList(KINDS, x.kind, v => { x.kind = v; }) : Object.assign(document.createElement('span'), { className: 'tag mono', textContent: 'idea' }),
    kind === 'bug' ? pickList(SEVERITIES, x.severity, v => { x.severity = v; }) : pickList(SIZES, x.size, v => { x.size = v; }),
    text(x.text, kind === 'bug' ? 'What goes wrong' : 'What it adds', v => { x.text = v; }, false, 1),
    del(() => list.splice(i, 1), redraw, () => list.splice(i, 0, x)));
  return row;
}

function renderAreaItems(/** @type {string} */ area, /** @type {HTMLElement} */ items) {
  const redraw = () => renderAreaItems(area, items);
  items.replaceChildren();
  rec.findings.forEach((/** @type {any} */ f, /** @type {number} */ i) => { if (f.area === area) items.append(item('bug', f, rec.findings, i, redraw)); });
  rec.expansions.forEach((/** @type {any} */ x, /** @type {number} */ i) => { if (x.area === area) items.append(item('idea', x, rec.expansions, i, redraw)); });
}

function addButton(/** @type {string} */ label, /** @type {() => void} */ add, /** @type {HTMLElement} */ items, /** @type {string} */ area) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.onclick = () => {
    add();
    renderAreaItems(area, items);
    summaries();
    touch();
    const rows = items.querySelectorAll('.item textarea');
    /** @type {HTMLElement|undefined} */ (rows[rows.length - 1])?.focus();
  };
  return b;
}

function renderCurrentCopy() {
  const fields = [
    ['name', 'English title', false],
    ['nl', 'Dutch title', false],
    ['ipa', 'IPA', false],
    ['tag', 'English subtitle', false],
    ['tagNl', 'Dutch subtitle', false],
  ];
  const out = [];
  for (const [key, label, multiline] of /** @type {[string, string, boolean][]} */ (fields)) {
    const box = document.createElement('div');
    if (multiline) box.className = 'spanAll';
    const term = document.createElement('dt');
    const mark = Object.assign(document.createElement('span'), { className: 'editMark', textContent: 'edited' });
    term.append(label, createPreviewEye(previewActiveId === current), mark);
    const value = document.createElement('dd');
    const control = document.createElement(multiline ? 'textarea' : 'input');
    if (control instanceof HTMLInputElement) control.type = 'text'; else control.rows = 2;
    control.id = `copy-${key}`;
    control.value = rec.meta[key] ?? '';
    control.placeholder = rec.snapshot[key] || `Add ${label.toLowerCase()}`;
    control.setAttribute('aria-labelledby', `copy-label-${key}`);
    term.id = `copy-label-${key}`;
    const setChanged = () => {
      const changed = control.value !== (rec.snapshot[key] ?? '');
      control.dataset.changed = String(changed);
      mark.hidden = !changed;
    };
    setChanged();
    control.oninput = () => {
      rec.meta[key] = control.value;
      setChanged();
      summaries(); paintLogos(); touch();
      patchBarFramePreview();
      patchActivePreview();
    };
    value.append(control); box.append(term, value); out.push(box);
  }
  out.push(renderAccentEditor());
  $('currentCopy').replaceChildren(...out);
}

function renderAccentEditor() {
  const box = document.createElement('div'); box.className = 'accentEdit';
  const term = document.createElement('dt'); term.id = 'copy-label-accent';
  const mark = Object.assign(document.createElement('span'), { className: 'editMark', textContent: 'edited' });
  term.append('Accent & gradient', createPreviewEye(previewActiveId === current), mark);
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
  const syncChanged = (/** @type {string} */ accent) => {
    const changed = accent !== (rec.snapshot.accent || '');
    result.dataset.changed = String(changed);
    mark.hidden = !changed;
  };
  syncChanged(rec.meta.accent || '');
  /** @param {string} accent */
  const applyResult = accent => {
    rec.meta.accent = accent; result.value = accent; preview.style.background = accent || 'none';
    paintBarAccent();
    syncChanged(accent);
    summaries(); paintLogos(); touch();
    patchActivePreview();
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
  baseLine.append(picker, baseInput, button('Randomize', () => applyBase(randomColour())), button('Use solid', () => applyResult(rec.meta.accentBase)));
  const actions = document.createElement('div'); actions.className = 'accentActions';
  const scheme = document.createElement('select'); scheme.setAttribute('aria-label', 'Gradient colour scheme');
  for (const [id, label] of Object.entries(GRADIENT_SCHEMES)) scheme.append(new Option(label, id));
  const generate = button('Generate gradient', () => applyResult(schemeGradient(rec.meta.accentBase, scheme.value)));
  const surprise = button('Random scheme', () => {
    const names = Object.keys(GRADIENT_SCHEMES); scheme.value = names[Math.floor(Math.random() * names.length)];
    applyResult(schemeGradient(rec.meta.accentBase, scheme.value));
  });
  actions.append(scheme, generate, surprise);
  value.append(baseLabel, baseLine, resultLabel, preview, result, actions); box.append(term, value); return box;
}

function drawControls() {
  const host = document.getElementById('controls');
  if (!host || !rec) return;
  renderControlPanel(host, rec, touch, captureControls, {
    onSummary: () => {
      summaries();
      patchBarFramePreview();
      patchActivePreview();
    },
    tab: desk.keep.get('ctlTab', 'bar'),
    setTab: t => desk.keep.set('ctlTab', t),
    liveData: liveBarInspect,
    expanded: ctlExpanded,
    helpDevice: desk.keep.get('helpDevice', 'mouse'),
    setHelpDevice: device => desk.keep.set('helpDevice', device),
    previewed: previewActiveId === current,
  });
}

function onBarLiveInspect(/** @type {any} */ data) {
  liveBarInspect = data;
  const o = rec?.controls?.observed;
  if (o && o.source === 'none' && !o.index.length && !o.panel.entries.length) {
    rec.controls.observed = { source: 'signal', captured: new Date().toISOString().slice(0, 10), ...structuredClone(data) };
  }
  drawControls();
  summaries();
}

function captureControls() {
  const barWin = /** @type {any} */ (/** @type {HTMLIFrameElement|null} */ (document.getElementById('barFrame'))?.contentWindow);
  const stageWin = /** @type {any} */ (/** @type {HTMLIFrameElement|null} */ (document.getElementById('frame'))?.contentWindow);
  const inspect = barWin?.__stimUI?.inspect || stageWin?.__stimUI?.inspect;
  if (!inspect) throw new Error('Wait for the live bar to load or press Play first');
  return structuredClone(inspect());
}

function renderAccess() {
  const a = rec.access;
  const tools = document.createElement('div');
  tools.className = 'secTools';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.id = 'accessReset';
  reset.textContent = 'Reset markers to toys.json';
  reset.disabled = !accessChanged(a, toys[current]);
  reset.onclick = () => {
    rec.access = defaultAccess(toys[current]);
    renderAccess();
    summaries();
    touch();
  };
  tools.append(reset);

  const grid = document.createElement('div');
  grid.className = 'accGrid';
  const calm = document.createElement('div');
  calm.className = 'seg';
  calm.append(check(!!a.calm, 'Honours Calm', v => { a.calm = v; }));
  grid.append(
    field('Pre-play gate', seg(ACCESS_GATES, a.gate || 'auto', v => { a.gate = v || 'auto'; }, false, ACCESS_GATE_WORD)),
    field('Calm mode', calm),
    field('Flash', seg(ACCESS_FLASH, a.flash, v => { a.flash = v || 'none'; }, false), 'flash'),
    field('Flash trigger', seg(ACCESS_FLASH_ON, a.flashOn, v => { a.flashOn = v || 'input'; }, false)),
    field('Motion', seg(ACCESS_MOTION, a.motion, v => { a.motion = v || 'calm'; }, false), 'motion'),
    field('Colour', seg(ACCESS_COLOUR, a.colour, v => { a.colour = v || 'none'; }, false), 'colour'),
    field('Sound', seg(ACCESS_SOUND, a.sound, v => { a.sound = v || 'none'; }, false), 'sound'));

  const motor = document.createElement('div');
  motor.className = 'seg';
  motor.append(...ACCESS_MOTOR.map(m => check(a.motor.includes(m), ACCESS_MOTOR_WORD[m] || m, on => {
    a.motor = on ? [...a.motor.filter((/** @type {string} */ x) => x !== m), m] : a.motor.filter((/** @type {string} */ x) => x !== m);
  })));
  const noteBox = document.createElement('label');
  noteBox.className = 'accNote';
  noteBox.append(
    Object.assign(document.createElement('span'), { className: 'label', textContent: 'Accessibility notes' }),
    text(a.notes || '', 'Epilepsy triggers, contrast, colour-blind cues, motor or keyboard alternatives…', v => { a.notes = v; }, false, 3));
  $('accessFields').replaceChildren(tools, grid, field('Hands', motor, 'hold'), noteBox);
}

function renderCatalogMeta() {
  const snap = rec.snapshot;
  const tools = document.createElement('div');
  tools.className = 'secTools';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.id = 'metaReset';
  reset.textContent = 'Reset catalog metadata to toys.json';
  reset.disabled = !Object.keys(diffMeta(rec.meta, snap, CATALOG_META_KEYS)).length;
  reset.onclick = () => {
    const base = normalizeMetaFromToy(toys[current]);
    for (const k of CATALOG_META_KEYS) rec.meta[k] = structuredClone(/** @type {any} */ (base)[k]);
    renderCatalogMeta();
    paintLogos();
    summaries();
    touch();
  };
  tools.append(reset);

  const grid = document.createElement('div');
  grid.className = 'metaGrid';
  const markChanged = (/** @type {HTMLElement} */ el, /** @type {string} */ key) => {
    el.dataset.changed = String(!metaValueEqual(key, rec.meta[key], snap[key]));
  };

  const seriesSel = pickList(['', ...Object.keys(series)], rec.meta.series ?? '', v => {
    rec.meta.series = v || null;
    markChanged(seriesSel, 'series');
    paintLogos();
  });
  markChanged(seriesSel, 'series');

  const tierSeg = seg(['', ...TIERS], rec.meta.tier ?? '', v => { rec.meta.tier = v || null; }, false, { '': 'None' });
  // The tier sits beside the verdict, since every review sets both.
  $('tierHere').replaceChildren(tierSeg);
  const stageSeg = seg(['', ...STAGES], rec.meta.stage ?? '', v => { rec.meta.stage = v || null; }, false, { '': 'None' });

  const numInput = document.createElement('input');
  numInput.type = 'text';
  numInput.inputMode = 'numeric';
  numInput.value = rec.meta.number == null ? '' : String(rec.meta.number);
  numInput.placeholder = 'Lab (none)';
  const syncNum = () => {
    const parsed = normalizeNumber(numInput.value);
    numInput.dataset.invalid = String(Number.isNaN(parsed));
    markChanged(numInput, 'number');
  };
  syncNum();
  numInput.oninput = () => {
    const parsed = normalizeNumber(numInput.value);
    rec.meta.number = Number.isNaN(parsed) ? numInput.value.trim() : parsed;
    syncNum();
    summaries();
    touch();
  };

  const textMeta = (/** @type {string} */ key, /** @type {string} */ hint, onChange = () => {}) => {
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = rec.meta[key] ?? '';
    inp.placeholder = hint;
    markChanged(inp, key);
    inp.oninput = () => {
      rec.meta[key] = inp.value.trim() || null;
      markChanged(inp, key);
      onChange();
      summaries();
      touch();
    };
    return inp;
  };

  const flags = document.createElement('div');
  flags.className = 'seg';
  flags.append(
    check(Boolean(rec.meta.sound), 'Sound', v => { rec.meta.sound = v; }),
    check(Boolean(rec.meta.slate), 'Slate', v => { rec.meta.slate = v; }),
    check(Boolean(rec.meta.archive), 'Archive', v => { rec.meta.archive = v; }),
  );

  const curTech = normalizeTech(rec.meta.tech);
  const techTier = pickList(TECH_TIERS, curTech.tier, v => {
    rec.meta.tech = normalizeTech({ ...rec.meta.tech, tier: v });
    markChanged(techTier, 'tech');
  });
  markChanged(techTier, 'tech');

  const techGpu = document.createElement('div');
  techGpu.className = 'seg';
  techGpu.append(check(Boolean(curTech.webgpu), 'WebGPU', v => {
    rec.meta.tech = normalizeTech({ ...rec.meta.tech, webgpu: v });
  }));

  const techAlso = document.createElement('input');
  techAlso.type = 'text';
  techAlso.value = (curTech.also || []).join(', ');
  techAlso.placeholder = 'Optional extra tech tags (comma-separated)';
  markChanged(techAlso, 'tech');
  techAlso.oninput = () => {
    rec.meta.tech = normalizeTech({ ...rec.meta.tech, also: techAlso.value });
    markChanged(techAlso, 'tech');
    summaries();
    touch();
  };

  const alsoField = field('Tech also', techAlso);
  alsoField.classList.add('spanAll');

  grid.append(
    field('Series', seriesSel),
    field('Shelf number', numInput),
    field('Stage', stageSeg),
    field('Version', textMeta('version', 'e.g. 1.5')),
    field('Subtitle', textMeta('sub', 'e.g. Stimmings Lab')),
    field('Emblem path', textMeta('emblem', `shared/emblems/${current}.svg`, paintLogos)),
    field('Flags', flags),
    field('Tech tier', techTier),
    field('WebGPU', techGpu),
    alsoField,
  );

  const metaItems = document.createElement('div');
  metaItems.className = 'items';
  renderAreaItems('meta', metaItems);
  $('meta').replaceChildren(
    tools,
    grid,
    field('Notes', text(rec.meta.notes, 'Name, emblem, series, shelf fit', v => { rec.meta.notes = v; }, false, 2)),
    metaItems);
}

function renderForm() {
  renderCurrentCopy();
  renderAccess();
  const tr = rec.triage;
  setSeg('verdict', VERDICTS, rec.verdict, w => { rec.verdict = w; }, VERDICT_WORD);
  const shelfMove = seg(MOVES, rec.shelfMove, w => { rec.shelfMove = w; }, false, MOVE_WORD);
  shelfMove.id = 'shelfMove';
  $('shelfMove').replaceWith(shelfMove);
  setSeg('priority', PRIORITIES, tr.priority, w => { tr.priority = w; });
  setSeg('effort', EFFORTS, tr.effort, w => { tr.effort = w; });
  setSeg('risk', RISKS, tr.risk, w => { tr.risk = w; });
  const heavy = check(!!tr.heavy, 'needs big GPU', v => { tr.heavy = v; });
  heavy.title = 'Intensive or poorly optimized';
  heavy.dataset.info = 'Intensive or poorly optimized: the toy needs a big GPU to run well.';
  $('heavy').replaceChildren(heavy);
  /** @type {HTMLTextAreaElement} */ ($('summary')).value = rec.summary;
  /** @type {HTMLInputElement} */ ($('tags')).value = tr.tags;

  $('areas').replaceChildren(...AREAS.map(a => {
    const box = document.createElement('div');
    box.className = `area${rec.areas[a].ok ? '' : ' needsFix'}`;
    box.dataset.area = a;
    const side = document.createElement('div');
    side.className = 'areaSide';
    const areaName = Object.assign(document.createElement('span'), { className: 'areaName', textContent: a });
    const flag = document.createElement('button');
    flag.type = 'button';
    flag.className = 'flag';
    flag.textContent = 'Fix';
    const mark = () => {
      flag.setAttribute('aria-pressed', String(!rec.areas[a].ok));
      box.classList.toggle('needsFix', !rec.areas[a].ok);
    };
    mark();
    flag.setAttribute('aria-label', `Flag ${a} for fix`);
    flag.onclick = () => { rec.areas[a].ok = !rec.areas[a].ok; mark(); summaries(); touch(); };
    side.append(areaName, flag);

    const main = document.createElement('div');
    main.className = 'areaMain';
    const note = text(rec.areas[a].notes, `Notes on ${a}…`, v => { rec.areas[a].notes = v; }, false, 1);
    note.setAttribute('aria-label', `${a} notes`);
    const items = document.createElement('div');
    items.className = 'items';
    renderAreaItems(a, items);
    const foot = document.createElement('div');
    foot.className = 'areaFoot';
    foot.append(
      addButton('+ bug', () => rec.findings.push({ area: a, kind: 'bug', severity: 'minor', text: '' }), items, a),
      addButton('+ idea', () => rec.expansions.push({ area: a, size: 'M', text: '' }), items, a));
    main.append(note, items, foot);
    box.append(side, main);
    return box;
  }));

  renderCatalogMeta();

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
    field('Extract', text(md.extract, 'Code to lift into shared/', v => { md.extract = v; }, false, 2)),
    field('Notes', text(md.notes, 'Split, drift, dead code', v => { md.notes = v; }, false, 2)));
  drawControls();
  summaries();
  paintLogos();
  status();
}

// ---- Overview. ----

let ovRun = 0;
async function overview() {
  const run = ++ovRun;
  stopBarPreview();
  $('inv').classList.add('ov');
  $('ovBtn')?.setAttribute('aria-pressed', 'true');
  /** @type {HTMLIFrameElement} */ ($('frame')).src = 'about:blank';
  $('invTitle').replaceChildren('Overview', Object.assign(document.createElement('small'), { textContent: 'libraries and modules, every toy' }));
  const out = $('overview');
  let n = 0;
  /** @type {Record<string, any>} */
  const all = {};
  // Only toys with a real page are probed; hubdata's noPage keys never fetch (stimming-u8w5).
  const probed = ids.filter(id => !noPages.has(id));
  const queue = [...probed];
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const id = /** @type {string} */ (queue.shift());
      all[id] = await stackOf(id, 'fresh');
      if (run !== ovRun) return;
      out.textContent = `Reading ${++n} of ${probed.length} toys…`;
    }
  }));
  if (run !== ovRun) return;

  /** @type {(pick: (s: any) => string[]) => [string, string[]][]} */
  const group = pick => {
    /** @type {Map<string, string[]>} */
    const m = new Map();
    for (const id of probed) {
      const s = all[id];
      if (!s || s.missing) continue;
      for (const k of pick(s)) m.set(k, [...(m.get(k) || []), id]);
    }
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
  const head = Object.assign(document.createElement('span'), { className: 'mono' });
  const missing = probed.filter(id => all[id]?.missing);
  head.textContent = `${probed.length} toys read · main shelf solid, Lab dashed · click a row for its toys`
    + (missing.length ? ` · unreadable, the page did not load: ${missing.map(id => toys[id].name).join(', ')}` : '');
  /** Keys with no page are listed, not probed: their records stay one click away. */
  const noPageIds = ids.filter(id => noPages.has(id));
  let noPageSec = null;
  if (noPageIds.length) {
    noPageSec = document.createElement('section');
    noPageSec.append(Object.assign(document.createElement('span'), { className: 'label', textContent: `No page yet · ${noPageIds.length}` }));
    const box = document.createElement('div');
    box.className = 'toys';
    box.append(...noPageIds.map(id => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = toys[id].name;
      b.className = 'lab';
      b.title = 'No index.html; only the record opens';
      b.onclick = () => desk.go(id, 'feedback');
      return b;
    }));
    noPageSec.append(box);
  }
  out.replaceChildren(head, grid, ...(noPageSec ? [noPageSec] : []));
}

// ---- Logos and single live menu iframe. ----

function paintLogos() {
  const emb = rec.meta.emblem !== undefined ? rec.meta.emblem : toys[current].emblem;
  const accent = rec.meta.accent || toys[current].accent || '#fff';
  $('iconAccent').style.background = accent;
  for (const id of ['embTile', 'flashTile']) {
    const tile = $(id);
    if (emb) {
      const i = document.createElement('i');
      i.style.setProperty('--emblem', `url(../${emb})`);
      if (id === 'embTile') i.style.setProperty('--emb-ink', accent);
      tile.replaceChildren(i);
    } else tile.replaceChildren(Object.assign(document.createElement('span'), { className: 'none', textContent: id === 'embTile' ? 'No emblem' : '–' }));
  }
}

/** @type {HTMLIFrameElement | null} */
let menuFrame = null;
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
  const frame = menuFrame;
  const doc = frame?.contentDocument;
  if (!frame || !doc) return;
  const none = $('iconNone');
  const a = /** @type {HTMLElement|null} */ (doc.querySelector(`a.toy#${CSS.escape(current)}`));
  none.hidden = !!a;
  none.textContent = 'Not on the menu';
  frame.style.visibility = a ? '' : 'hidden';
  if (!a) return;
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

async function loadMenu(/** @type {HTMLIFrameElement} */ f) {
  f.src = '../index.html?raw';
  await new Promise(r => { f.addEventListener('load', r, { once: true }); setTimeout(r, 6000); });
  await new Promise(r => setTimeout(r, 900));
  if (menuFrame !== f || !f.isConnected) return;
  const doc = f.contentDocument;
  const none = $('iconNone');
  if (!doc) { none.textContent = 'Menu did not load'; return; }
  const css = doc.createElement('style');
  css.textContent = `
    html, body { background: transparent !important; overflow: hidden !important; margin: 0 !important; padding: 0 !important; min-height: 0 !important; }
    a.toy .obj { display: grid !important; place-items: center !important; width: 100% !important; height: 100% !important; max-width: none !important; overflow: visible !important; }
    a.toy .obj svg { display: block !important; width: 90% !important; height: 90% !important; max-width: 100% !important; max-height: 100% !important; overflow: visible !important; }
    a.toy .obj .series, a.toy .obj::after { display: none !important; }`;
  doc.head.append(css);
  doc.addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  f.classList.add('on');
  showIcon();
}

function accessChanged(/** @type {any} */ a, /** @type {any} */ toy) {
  return !accessMarkersEqual(a, toy?.access, toy) || Boolean((a.notes || '').trim());
}

function summaries() {
  const snap = rec.snapshot, md = rec.modular, ac = rec.access;
  const flagged = AREAS.filter(a => !rec.areas[a].ok).length;
  const noted = AREAS.filter(a => (rec.areas[a].notes || '').trim()).length;
  const bugs = rec.findings.filter((/** @type {any} */ f) => f.area !== 'meta' && (f.text || '').trim()).length;
  const ideas = rec.expansions.filter((/** @type {any} */ x) => (x.text || '').trim()).length;
  $('areaSum').textContent = [
    flagged ? `${flagged} flagged` : '',
    noted ? `${noted} note${noted > 1 ? 's' : ''}` : '',
    bugs ? `${bugs} bug${bugs > 1 ? 's' : ''}` : '',
    ideas ? `${ideas} idea${ideas > 1 ? 's' : ''}` : '',
  ].filter(Boolean).join(' · ') || 'all ok';

  const copyEdits = Object.keys(diffMeta(rec.meta, snap, COPY_META_KEYS)).length;
  $('copySum').textContent = copyEdits ? `${copyEdits} edit${copyEdits > 1 ? 's' : ''}` : 'matches toys.json';
  const copyReset = /** @type {HTMLButtonElement|null} */ (document.getElementById('copyReset'));
  if (copyReset) copyReset.disabled = !copyEdits;

  const flags = [
    ac.gate && ac.gate !== 'auto' && `gate: ${ACCESS_GATE_WORD[ac.gate] || ac.gate}`,
    ac.flash !== 'none' && `${ac.flash} flash`,
    ...(ac.motor || []).map((/** @type {string} */ m) => ACCESS_MOTOR_WORD[m] || m),
    ac.colour === 'needed' && 'colour needed',
    ac.sound === 'needed' && 'sound needed',
    ac.motion === 'strong' && 'strong motion',
    ac.calm && 'calm',
    (ac.notes || '').trim() && 'note',
  ].filter(Boolean);
  $('accessSum').textContent = flags.join(' · ') || 'no markers';
  const accessReset = /** @type {HTMLButtonElement|null} */ (document.getElementById('accessReset'));
  if (accessReset) accessReset.disabled = !accessChanged(ac, toys[current]);

  const metaEdits = Object.keys(diffMeta(rec.meta, snap, CATALOG_META_KEYS)).length;
  $('metaSum').textContent = [metaEdits ? `${metaEdits} edit${metaEdits > 1 ? 's' : ''}` : '', rec.shelfMove !== 'none' ? rec.shelfMove : '', rec.meta.notes ? 'notes' : ''].filter(Boolean).join(' · ') || 'matches toys.json';
  const metaReset = /** @type {HTMLButtonElement|null} */ (document.getElementById('metaReset'));
  if (metaReset) metaReset.disabled = !metaEdits;
  const moves = [md.toTypeScript && 'to TS', md.bar === 'to-signal' && 'to Signal bar', md.dropLegacy && 'drop Classic', ...md.adopt];
  $('modSum').textContent = moves.filter(Boolean).join(' · ') || 'nothing';
  const co = rec.controls.observed, ce = rec.controls.edits;
  const controlCount = (ce.index ?? co.index).length;
  const helpCount = (ce.panel.entries ?? co.panel.entries).length;
  const controlEdits = countControlEdits(rec);
  $('barSum').textContent = [
    barPreviewStatus || 'open for live bar',
    `${controlCount} control${controlCount === 1 ? '' : 's'}`,
    `${helpCount} help row${helpCount === 1 ? '' : 's'}`,
    controlEdits ? `${controlEdits} edit${controlEdits === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(' · ');
}

function touch() {
  rec.edited = Date.now();
  store.set(current, rec);
  state[current] = isSame(current) ? 'saved' : 'draft';
  paintDrafts();
  $('count').textContent = `${ids.filter(id => state[id]).length} of ${ids.length} started`;
  status();
  desk?.refresh();
}

function status(/** @type {string} */ msg = '') {
  const el = $('status');
  el.textContent = msg || (state[current] === 'draft' ? 'Draft, not saved to a file' : state[current] === 'saved' ? 'Saved' : 'Not started');
  el.dataset.state = state[current] || 'none';
}

async function finished(/** @type {any} */ r = rec) {
  const out = structuredClone(r);
  out.date = new Date().toISOString().slice(0, 10);
  out.stack = await stackOf(out.id, out.build);
  out.findings = out.findings.filter((/** @type {any} */ f) => f.text.trim());
  out.expansions = out.expansions.filter((/** @type {any} */ x) => x.text.trim());
  return out;
}

// Every toy with a record, as the full JSON Save writes: the desk's one Export all asks for these.
async function allRecords() {
  await saving;
  return Promise.all(ids.filter(id => state[id]).map(id => finished(id === current && $('inv') ? rec : recordFor(id))));
}

/**
 * A self-contained blog bundle for one toy (stimming-cs3k): the full review record,
 * plus links to the assets that exist, plus the annex even when it was never edited.
 * A model can write the toy's blog entry from this one file; no other lookups needed.
 * @param {string} id
 */
export async function blogBundle(id) {
  await saving;
  const r = await finished(id === current && $('inv') ? rec : recordFor(id));
  r.links = {};
  if (!noPages.has(id)) r.links.page = `${id}/`;
  if (!noCards.has(id)) r.links.card = `shared/cards/${id}.jpg`;
  if (!noStills.has(id)) r.links.still = `shared/stills/${id}.webp`;
  if (!noLoops.has(id)) r.links.loop = `shared/loops/${id}.mp4`;
  if (!r.annex) {
    const ax = await annexOf(id);
    if (ax) {
      const markdown = annexToMarkdown(ax);
      r.annex = { markdown, body: ax.body ?? parseAnnexMarkdown(markdown), columns: ax.columns || 1, pairings: normalizePairings(ax.pairings || (ax.pairing ? [ax.pairing] : [])) };
    }
  }
  return r;
}

function download(/** @type {string} */ name, /** @type {any} */ data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save() { return saveIds([current]); }

/** Toys with a draft that no file holds yet. */
const drafts = () => ids.filter(id => state[id] === 'draft');

/** The second button names how many drafts wait for a file. */
function paintDrafts() {
  const b = /** @type {HTMLButtonElement|null} */ ($('saveDrafts'));
  if (!b) return;
  const n = drafts().length;
  b.textContent = n ? `Save ${n} draft${n === 1 ? '' : 's'} to files` : 'All drafts saved';
  b.disabled = !n;
}

/**
 * Writes the records of these toys to docs/inventory/.
 * The dev server takes them first, then a picked folder, then downloads.
 * @param {string[]} list
 */
async function saveIds(list) {
  if (!list.length) return status('No drafts to save');
  const recs = await Promise.all(list.map(id => finished(id === current ? rec : recordFor(id))));
  const accept = (/** @type {string} */ id, /** @type {any} */ r) => {
    saved[id] = r;
    store.set(id, structuredClone(r));
    if (id === current) rec = structuredClone(r);
    state[id] = 'saved';
  };
  const what = list.length === 1 ? `${list[0]}.json` : `${list.length} toys`;
  /** @type {'server'|'folder'|'download'} */
  let way = 'server';
  const pick = /** @type {any} */ (window).showDirectoryPicker;
  for (let i = 0; i < list.length; i++) {
    const id = list[i], r = recs[i];
    if (way === 'server') {
      try {
        const response = await fetch(`/__inventory/${id}`, { method: 'PUT', body: JSON.stringify(r) });
        if (response.ok) { accept(id, r); continue; }
        // A plain static server refuses the PUT; then the file picker takes over.
        if (![404, 405, 501].includes(response.status)) { renderList(); return status(`Save failed on ${id}: ${await response.text()}`); }
      } catch {}
      way = pick ? 'folder' : 'download';
    }
    if (way === 'folder') {
      try {
        dirHandle ??= await pick({ id: 'stimming-inventory', mode: 'readwrite' });
        const fh = await dirHandle.getFileHandle(`${id}.json`, { create: true });
        const w = await fh.createWritable();
        await w.write(JSON.stringify(r, null, 2) + '\n');
        await w.close();
        accept(id, r);
        continue;
      } catch (e) {
        if (/** @type {any} */ (e)?.name === 'AbortError') { renderList(); return status('Save cancelled'); }
        way = 'download';
      }
    }
    download(`${id}.json`, r);
  }
  renderList();
  paintDrafts();
  if (way === 'server') {
    desk.toast(`Saved ${what} and rebuilt the master`);
    return status(`Saved ${what} to docs/inventory/ and docs/inventory.json · commit to publish`);
  }
  if (way === 'folder') {
    desk.toast(`Saved ${what} to ${dirHandle.name}`);
    return status(`Saved ${what} to ${dirHandle.name} · run node tools/inventory.mjs`);
  }
  desk.toast(`Downloaded ${what}`);
  status(`Downloaded ${what}; move ${list.length === 1 ? 'it' : 'them'} to docs/inventory/`);
}

// ---- Wiring. ----

function wire() {
  const actions = /** @type {HTMLDivElement|null} */ ($('inv').querySelector('.actions'));
  const top = document.querySelector('.top');
  if (actions && top) {
    const headerActions = document.createElement('div');
    headerActions.className = 'feedbackActions';
    headerActions.setAttribute('role', 'group');
    headerActions.setAttribute('aria-label', 'Feedback actions');
    const icons = {
      save: '<path d="M4 3h13l3 3v15H4zM8 3v7h9V3M8 21v-7h11v7"/>',
      clear: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
    };
    const labels = { save: 'Save toy JSON', clear: 'Clear draft' };
    for (const id of ['save', 'clear']) {
      const button = /** @type {HTMLButtonElement|null} */ (actions.querySelector(`#${id}`));
      if (!button) continue;
      button.className = 'w feedbackAction';
      button.setAttribute('aria-label', labels[id]);
      button.title = labels[id];
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg><span class="lbl">${labels[id]}</span>`;
      headerActions.append(button);
    }
    const more = top.querySelector('.more'), menu = document.getElementById('more');
    // A phone header has no room for the icons: they move into More.
    placeActions = () => {
      if (phone.matches && menu) menu.insertBefore(headerActions, menu.querySelector(':scope > .w'));
      else top.insertBefore(headerActions, more);
    };
    phone.addEventListener('change', placeActions);
    placeActions();
  }
  // Collapse all and Light UI live in More.
  const rare = $('inv').querySelector('.feedbackMore'), menu = document.getElementById('more');
  if (rare && menu) menu.insertBefore(rare, menu.querySelector(':scope > .w'));
  headFade = desk.edges(/** @type {HTMLElement} */ ($('inv').querySelector('.invHead')));

  const pin = /** @type {HTMLButtonElement} */ ($('pinPreview'));
  const paintPin = () => {
    const pinned = desk.keep.get('pinPreview', false);
    $('reviewDock').classList.toggle('pinned', pinned);
    pin.setAttribute('aria-pressed', String(pinned));
  };
  pin.onclick = () => { desk.keep.set('pinPreview', !desk.keep.get('pinPreview', false)); paintPin(); };
  paintPin();

  $('collapseAll').onclick = () => {
    for (const d of document.querySelectorAll('.inv details[open]')) /** @type {HTMLDetailsElement} */ (d).open = false;
    stopBarPreview();
  };

  const stageWell = /** @type {HTMLElement} */ ($('stageWell'));
  const stageRatio = $('stageRatio');
  // The frame keeps the device's own width and is scaled into the well, so the toy's type is true.
  const fitFrame = () => {
    const box = $('frameBox');
    if (!box) return;
    const cs = getComputedStyle(stageWell);
    const w = parseFloat(cs.getPropertyValue('--frame-w')) || 1280;
    const h = parseFloat(cs.getPropertyValue('--frame-h')) || 720;
    const k = Math.min(box.clientWidth / w, box.clientHeight / h);
    if (k > 0 && Number.isFinite(k)) box.style.setProperty('--frame-s', k.toFixed(4));
  };
  stageFit?.disconnect();
  stageFit = new ResizeObserver(fitFrame);
  stageFit.observe(stageWell);
  const setStageRatio = (/** @type {string} */ ratio) => {
    const next = ['desktop', 'phone', 'square'].includes(ratio) ? ratio : 'desktop';
    // A new viewport needs a fresh layout; the intro sizes once, at load.
    const running = previewActiveId === current && !$('frameBox')?.classList.contains('idle');
    stageWell.dataset.ratio = next;
    desk.keep.set('stageRatio', next);
    for (const b of stageRatio.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.ratio === next));
    fitFrame();
    if (running) previewToy();
  };
  setStageRatio(desk.keep.get('stageRatio', 'desktop'));
  stageRatio.addEventListener('click', e => {
    const b = /** @type {HTMLElement|null} */ (e.target instanceof Element ? e.target.closest('button') : null);
    if (b?.dataset.ratio) setStageRatio(b.dataset.ratio);
  });
  const splitButton = /** @type {HTMLButtonElement} */ ($('splitLayout'));
  const paintSplit = () => {
    const split = desk.keep.get('splitLayout', false);
    $('inv').classList.toggle('splitLayout', split);
    splitButton.setAttribute('aria-pressed', String(split));
  };
  splitButton.onclick = () => {
    const split = !desk.keep.get('splitLayout', false);
    if (split) {
      desk.keep.set('splitPreviousRatio', desk.keep.get('stageRatio', 'desktop'));
      setStageRatio('phone');
    } else {
      setStageRatio(desk.keep.get('splitPreviousRatio', 'desktop'));
    }
    desk.keep.set('splitLayout', split);
    paintSplit();
  };
  if (desk.keep.get('splitLayout', false)) setStageRatio('phone');
  paintSplit();

  $('iconAccent').onclick = () => {
    const copyBox = /** @type {HTMLDetailsElement|null} */ (document.getElementById('copyBox'));
    if (copyBox) copyBox.open = true;
    const picker = /** @type {HTMLElement|null} */ (document.querySelector('#currentCopy .accentPicker'));
    picker?.scrollIntoView({ block: 'center' });
    picker?.focus();
  };

  const expand = /** @type {HTMLButtonElement} */ ($('expandIcon'));
  const paintExpand = () => {
    const large = desk.keep.get('expandIcon', false);
    $('iconDock').classList.toggle('expanded', large);
    expand.setAttribute('aria-pressed', String(large));
  };
  expand.onclick = () => { desk.keep.set('expandIcon', !desk.keep.get('expandIcon', false)); paintExpand(); };
  paintExpand();

  const light = /** @type {HTMLButtonElement} */ ($('lightUI'));
  const paintLight = () => {
    const on = desk.keep.get('lightUI', false);
    $('inv').classList.toggle('devLight', on);
    document.documentElement.classList.toggle('inv-light', on);
    light.setAttribute('aria-pressed', String(on));
  };
  light.onclick = () => { desk.keep.set('lightUI', !desk.keep.get('lightUI', false)); paintLight(); };
  paintLight();

  $('summary').addEventListener('input', e => { rec.summary = /** @type {HTMLTextAreaElement} */ (e.target).value; touch(); });
  $('tags').addEventListener('input', e => { rec.triage.tags = /** @type {HTMLInputElement} */ (e.target).value; touch(); });

  // Wire Annex Markdown editor, mode tabs, copy and reset.
  const axPanes = $('axPanes');
  const axMode = $('axMode');
  const setAxMode = (/** @type {string} */ mode) => {
    axPanes.dataset.mode = mode;
    desk.keep.set('axMode', mode);
    for (const b of axMode.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  };
  setAxMode(desk.keep.get('axMode', 'split'));
  axMode.addEventListener('click', e => {
    const b = /** @type {HTMLElement|null} */ (e.target instanceof Element ? e.target.closest('button') : null);
    if (b?.dataset.mode) setAxMode(b.dataset.mode);
  });
  const axMd = /** @type {HTMLTextAreaElement} */ ($('axMd'));
  axMd.addEventListener('input', () => syncAnnexRecord());
  $('axCols').addEventListener('click', e => {
    const b = /** @type {HTMLElement|null} */ (e.target instanceof Element ? e.target.closest('button') : null);
    if (!b?.dataset.cols) return;
    annexCols = Math.max(1, Math.min(4, Number(b.dataset.cols) || 1));
    renderAnnexCols();
    syncAnnexRecord();
  });
  $('axReset').onclick = () => {
    rec.annex = null;
    axMd.value = currentAnnexBaseline;
    annexCols = currentAnnexColumns;
    annexPairings = structuredClone(currentAnnexPairings);
    renderAnnexCols();
    renderAnnexPairings();
    renderAnnexPreview(currentAnnexBaseline);
    touch();
  };
  $('axSave').onclick = saveAnnexFile;
  $('axCopyJson').onclick = async () => {
    const payload = JSON.stringify(buildAnnexJson(currentAnnexFile, axMd.value, annexEdits()), null, 2) + '\n';
    try {
      await navigator.clipboard.writeText(payload);
      desk.toast(`Copied ${current}/annex.json`);
    } catch {
      download(`${current}-annex.json`, JSON.parse(payload));
      desk.toast(`Downloaded ${current}-annex.json`);
    }
  };

  // Start all collapsible headers collapsed on load; load live Bar v3 only on open.
  $('barBox').addEventListener('toggle', () => syncBarPreview());
  const barDev = /** @type {HTMLButtonElement} */ ($('barDev'));
  const paintBarDev = () => barDev.setAttribute('aria-pressed', String(desk.keep.get('barDev', false)));
  paintBarDev();
  barDev.onclick = () => { desk.keep.set('barDev', !desk.keep.get('barDev', false)); paintBarDev(); syncBarPreview(); };
  $('barReload').onclick = () => syncBarPreview();

  $('copyReset').onclick = () => {
    const snap = rec.snapshot;
    for (const [k] of META) rec.meta[k] = snap[k] ?? '';
    rec.meta.accentBase = '';
    renderCurrentCopy();
    summaries();
    paintLogos();
    patchBarFramePreview();
    patchActivePreview();
    touch();
  };

  for (const id of ['barBox', 'copyBox']) {
    const label = $(id)?.querySelector('summary .label');
    if (label && !label.querySelector('.ctl-previewEye')) {
      label.append(createPreviewEye(previewActiveId === current));
    }
  }

  $('save').onclick = save;
  // One button ends a review: save, count it, open the next toy.
  const SIT = 'stimming.desk.sitting';
  const sitting = () => { try { return JSON.parse(sessionStorage.getItem(SIT) || '[]'); } catch { return []; } };
  const paintSitting = () => { const n = sitting().length; $('sitting').textContent = n ? `${n} reviewed this sitting` : 'Drafts save on this machine'; };
  paintSitting();
  // Next keeps the draft on this machine; Save drafts writes the files.
  $('saveDrafts').onclick = () => saveIds(drafts());
  paintDrafts();
  $('saveNext').onclick = async () => {
    const done = new Set(sitting()).add(current);
    try { sessionStorage.setItem(SIT, JSON.stringify([...done])); } catch {}
    paintSitting();
    /** @type {HTMLElement | null} */ (document.querySelector('[data-step="1"]'))?.click();
  };
  // The closed fold names only the sections this toy has filled in.
  // Accessibility and stack are read from the page, so they never count.
  const EMPTY = /** @type {[string, string, RegExp][]} */ ([['copy', 'copy', /^matches toys\.json$/], ['barpreview', 'bar', /0 controls · 0 help rows/],
    ['areas', 'areas', /^all ok$/], ['annex', 'annex', /^empty$/], ['meta', 'catalog', /^matches toys\.json$/], ['mod', 'modules', /^nothing$/]]);
  const paintMore = () => {
    const triage = [...$('moreChecks').querySelectorAll('.triageBar [aria-pressed="true"]')].filter(b => b.textContent !== 'None').length + ($('tags').value.trim() ? 1 : 0);
    const got = [triage ? 'triage' : '', ...EMPTY.map(([k, word, none]) => {
      const sum = $('moreChecks').querySelector(`details[data-key="${k}"] > summary .sum`)?.textContent?.trim() || '';
      return sum && !none.test(sum) ? word : '';
    })].filter(Boolean);
    const line = got.length ? `filled: ${got.join(' · ')}` : 'nothing filled in';
    if ($('moreSum').textContent !== line) $('moreSum').textContent = line;
  };
  new MutationObserver(paintMore).observe($('form'), { subtree: true, childList: true, characterData: true, attributeFilter: ['aria-pressed'] });
  $('tags').addEventListener('input', paintMore);
  paintMore();
  if ($('blogHere') && $('blog') && !$('blogHere').contains($('blog'))) $('blogHere').append($('blog'));
  $('blog').onclick = async () => {
    const r = await blogBundle(current);
    download(`${current}.blog.json`, r);
    status('Blog bundle downloaded');
  };
  const previewButton = /** @type {HTMLButtonElement} */ ($('previewToy'));
  previewButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg><span>Preview</span>';
  previewButton.setAttribute('aria-label', 'Preview current changes in the toy viewport');
  previewButton.onclick = previewToy;
  let asking = 0;
  const clear = $('clear');
  const unask = () => {
    clearTimeout(asking);
    asking = 0;
    clear.setAttribute('aria-label', 'Clear draft');
    clear.title = 'Clear draft';
    clear.classList.remove('ask');
    const lbl = clear.querySelector('.lbl');
    if (lbl) lbl.textContent = 'Clear draft';
  };
  clear.onclick = () => {
    if (!asking) {
      clear.setAttribute('aria-label', 'Confirm clear draft');
      clear.title = 'Click again to clear this draft';
      clear.classList.add('ask');
      const lbl = clear.querySelector('.lbl');
      if (lbl) lbl.textContent = 'Clear draft? Again';
      asking = setTimeout(unask, 4000);
      return;
    }
    unask();
    const id = current, prev = store.get(id), was = state[id];
    store.drop(id);
    rec = saved[id] ? upgrade(structuredClone(saved[id]), id) : blank(id);
    state[id] = saved[id] ? 'saved' : undefined;
    renderForm();
    loadAnnexFor(id);
    renderList();
    if (!prev) return;
    desk?.toast(`Draft cleared · ${toys[id].name}`, () => {
      store.set(id, prev);
      state[id] = was;
      if (current === id && $('inv')) { rec = recordFor(id); rec.snapshot = snapshot(id); renderForm(); loadAnnexFor(id); }
      renderList();
    });
  };
  $('ovBtn').onclick = () => { if ($('inv').classList.contains('ov')) select(current); else overview(); };
  $('form').addEventListener('submit', e => e.preventDefault());
}

/** @type {Promise<void> | null} */
let saving = null;
const reread = (/** @type {string} */ id) => saving?.then(() => { if (current === id && $('inv')) { rec = recordFor(current); rec.snapshot = snapshot(current); renderForm(); loadAnnexFor(current); } });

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
    noPages = new Set(d.items.filter((/** @type {any} */ i) => i.noPage && toys[i.id]).map((/** @type {any} */ i) => i.id));
    noStills = new Set(d.items.filter((/** @type {any} */ i) => i.noStill && toys[i.id]).map((/** @type {any} */ i) => i.id));
    noCards = new Set(d.items.filter((/** @type {any} */ i) => i.noCard && toys[i.id]).map((/** @type {any} */ i) => i.id));
    noLoops = new Set(d.items.filter((/** @type {any} */ i) => i.noLoop && toys[i.id]).map((/** @type {any} */ i) => i.id));
    saving = probeSaved();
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
    menuFrame = /** @type {HTMLIFrameElement} */ ($('menuFrame'));
    touched = [];
    wire();
    select(it.id);
    loadMenu(menuFrame);
    reread(it.id);
    // The toy's id now sits in the toolbar: check its edges again.
    headFade?.update();
  },
  step(/** @type {any} */ it) {
    if (!toys[it.id] || !$('inv')) return false;
    ovRun++;
    select(it.id);
    reread(it.id);
    return true;
  },
  unmount() {
    document.documentElement.classList.remove('inv-light');
    document.querySelector('.feedbackActions')?.remove();
    document.querySelector('.feedbackMore')?.remove();
    headFade?.stop();
    headFade = null;
    phone.removeEventListener('change', placeActions);
    previewObserver?.disconnect();
    previewObserver = null;
    stageFit?.disconnect();
    stageFit = null;
    clearTimeout(previewTimer);
    stopBarPreview();
    const f = /** @type {HTMLIFrameElement | null} */ (document.getElementById('frame'));
    if (f) f.src = 'about:blank';
    ovRun++;
  },
  status(/** @type {any} */ it) {
    if (!toys[it.id]) return '';
    const r = recordFor(it.id);
    const s = state[it.id] === 'saved' ? 'saved' : store.get(it.id) ? 'draft' : '';
    return [VERDICT_WORD[r.verdict], s].filter(Boolean).join(' · ');
  },
  allRecords,
  yaml(/** @type {any} */ it) {
    if (!toys[it.id] || !store.get(it.id) && !saved[it.id]) return null;
    const r = recordFor(it.id), snap = snapshot(it.id);
    const metaDiff = diffMeta(r.meta, snap);
    const edits = Object.fromEntries(Object.entries(metaDiff).map(([k, v]) => [k, v.to]));
    /** @type {Record<string, any>} */
    const ctlEdits = {};
    if (r.controls.edits.index !== null) ctlEdits.index = r.controls.edits.index;
    /** @type {Record<string, any>} */
    const panelEdits = {};
    if (r.controls.edits.panel.helpQuip !== null) panelEdits.helpQuip = r.controls.edits.panel.helpQuip;
    if (r.controls.edits.panel.entries !== null) panelEdits.entries = r.controls.edits.panel.entries;
    if (r.controls.edits.panel.nudge != null) panelEdits.nudge = r.controls.edits.panel.nudge;
    if (Object.keys(panelEdits).length) ctlEdits.panel = panelEdits;
    const controls = { observed: r.controls.observed, edits: ctlEdits };
    const annex = r.annex
      ? {
          markdown: typeof r.annex.markdown === 'string' ? r.annex.markdown : '',
          body: Array.isArray(r.annex.body) ? r.annex.body : parseAnnexMarkdown(r.annex.markdown || ''),
          columns: r.annex.columns || 1,
          pairings: normalizePairings(r.annex.pairings),
        }
      : null;
    return {
      state: state[it.id] || 'draft', build: null,
      verdict: r.verdict, summary: r.summary,
      priority: r.triage.priority, effort: r.triage.effort, risk: r.triage.risk, bigGpu: r.triage.heavy || null, tags: r.triage.tags,
      needsWork: Object.fromEntries(AREAS.filter(a => !r.areas[a].ok).map(a => [a, r.areas[a].notes || 'yes'])),
      notes: Object.fromEntries(AREAS.filter(a => r.areas[a].ok && r.areas[a].notes).map(a => [a, r.areas[a].notes])),
      findings: r.findings.filter((/** @type {any} */ f) => f.text?.trim()),
      ideas: r.expansions.filter((/** @type {any} */ x) => x.text?.trim()),
      access: accessChanged(r.access, toys[it.id]) ? r.access : null,
      meta: { edits, notes: r.meta.notes, shelfMove: r.shelfMove === 'none' ? null : r.shelfMove },
      controls,
      annex,
      modular: { toTypeScript: r.modular.toTypeScript || null, bar: r.modular.bar === 'none' ? null : r.modular.bar, dropLegacy: r.modular.dropLegacy || null, adopt: r.modular.adopt, extract: r.modular.extract, notes: r.modular.notes },
      date: r.date,
    };
  },
};
