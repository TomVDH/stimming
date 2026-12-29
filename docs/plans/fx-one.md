# FX ONE: r187, the FX lab standard, three vs ours

Status: strand 2 resumed as [fx-front.md](fx-front.md) (Tom, 2026-12-19); strands 1 and 4 resumed (Tom, 2026-12-23: "0.187, clean up and start"); strand 3 paused (Tom, 2026-12-07: "Can't do this right now") · Ultra epic: `stimming-vmj5` (milestone `stimming-ft0e`) · Team B, tmux session `teamb`

Tom, 2026-12-07:

- "standardized controls -- advaned enough standard scene, shared across all cards together with one dedicated for their needs -- the abiltiy to run comparisons between default moduel value and what toys make of it -- the ability to have these master c ontrols per fx module be able to work with other fx module controls as to create combined effects"
- "I have decided I want all on r187 -- no matter what -- webgl toys will gracefully and demurely stay light and very simple"
- "add development and adoption of three js proided effects which we have devised our own solution for -- we wcan compare supplant or meld"

## Decisions

| Decision | Effect |
|---|---|
| All on three.js r187 | Every three.js toy on Main, Slate and Lab: 83 on `WebGLRenderer`, 10 on WebGPU. Archive keeps 0.170. |
| Raw WebGL2 stays raw | 86 raw WebGL2, Canvas and DOM toys keep their code. Their importmap text changes only when a chat next touches the toy. |
| Accept the new look | A toy is bumped, fixed and shown to Tom; it is retuned only where he flags it. |
| FX lab | Superseded by [fx-front.md](fx-front.md) (Tom, 2026-12-19): 27 cards in families, one card frame, rows with each module, the dockyard by default. |
| Three vs ours | Each pair gets compare (lab only), supplant (toys move to three's) or meld (three's effect plus our layer, as a new shared TypeScript module). Tom picks the verb in FX lab. |

## Strands

```mermaid
flowchart LR
  F["1 · r187 foundation"] --> B["2 · FX lab standard"]
  F --> A["4 · r187 migration"]
  B --> C["3 · Three vs ours"]
  C --> T["Adoption in each toy's own chat"]
```

| Feature | Bean | Strand |
|---|---|---|
| r187 foundation | `stimming-b8fm` | 1 |
| FX lab: groundwork | `stimming-gtgt` | 2 |
| FX lab: master controls | `stimming-iyb9` | 2 |
| FX lab: layout and compare | `stimming-wnl4` | 2 |
| FX lab: the stage | `stimming-rmap` | 2 |
| FX lab: cards on the stage, Probe camera | `stimming-cqs5` | 2 |
| FX lab: links and mixes | `stimming-xrhw` | 2 |
| Three vs ours | `stimming-lbzd` | 3 |
| r187: WebGPU, Main, Slate, Lab | `stimming-1ls8`, `stimming-hnsm`, `stimming-dkf8`, `stimming-pnat` | 4 |

Folded in: `6qeh` and `5dri` (master controls), `qm8w` (Glow calls), `ulkz` (a card per module), `u5tu` and `nudv` (three vs ours). Linked: `3s8z`, `0id1`, `2s6y`, `z2kc`, `dagk`.

## Priority score

Score = 3G + 2K + 2R + V + A + C, each 0 to 3, out of 30.

| Factor | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| G gate | Nothing waits | One bean | A phase | A whole strand |
| K unknown | None | Small | Can change a phase | Can change the plan |
| R reach | 1 toy | 2 to 9 | 10 to 40 | All, or every card |
| V visible | Lab tool | Lab shelf | Slate | Main shelf |
| A ask | Implied | In a plan | Tom asked | Named today |
| C cheap (Claude's share only) | XL | L | M | S |

22 and up critical (at most 3 open), 17 to 21 high, 11 to 16 normal, 6 to 10 low, 0 to 5 deferred.
Priority sets order, not scope. Hard order uses `--blocked-by`. A `shared/` bean waiting for Tom's yes stays `draft`.
Per-toy migration beans score on tier and shelf: T1 (simple) K0 C3, T2 (PBR, environment) K1 C2, T3 (`onBeforeCompile`, `ShaderChunk`, S tier) K2 C1. A delegated edit raises C to 3.
Tags: `strand:`, `lane:`, `shelf:`, `tier:`, `score:`.

## Team B

| Lane | Agent | Model | Pane | Gives |
|---|---|---|---|---|
| Lead | Claude | Opus 5.5; Sonnet 5.5 for task sessions | `teamb:lanes.0` | Briefs, `shared/`, visual and shader work, T3 toys, browser checks, Tom's looks, commits |
| Gemini | agy | `gemini-4-neon-high` | `teamb:lanes.1` | Reads: audits, inventories, copies per pair, type-error triage |
| Kimi A | kimi | `k3.1-pro` (Tom asked for 3.5 Pro; not on this machine yet) | `teamb:lanes.2` | Mechanical edits: Main bumps (T1, T2), tools, bean bodies, doc sweeps |
| Kimi B | kimi | `k3.1-pro` | `teamb:lanes.3` | FX lab groundwork (sole writer in `shaderbench/`), then Slate and Lab bumps (T1, T2) |

Rules: `docs/standards/delegation.md`. Delegates never touch `shared/`, the menu, visuals or git. Each writing lane runs in its own worktree. Two writers never share a file.

## Waves

| Wave | Lead | Gemini | Kimi A | Kimi B |
|---|---|---|---|---|
| 0 | Lanes (`63d0`), importmap spike (`3gal`), standard (`qwaq`) | Tier audit (`385u`) | `threeaudit.mjs` (`1qre`) | Our copies per pair (`azwb`) |
| 1 | Types (`mk2z`), shared kit bumps, TSL on WebGL spike (`hzu3`) | r187 node inventory (`azwb`), type triage | Bean bodies for the 93 toys | FX lab groundwork (`7xke`, `xx3m`, `m1gi`) once the Film card lands |
| 2 | Stage spike (`cr34`) and the four stage steps, master controls, WebGPU toys, Main T3 | Leftover audits | Main T1 and T2 bumps | Slate T1 and T2 bumps |
| 3 | Cards on the stage, compare, three vs ours cards, Slate and Lab T3 | | Doc sweeps, type fixes | Lab T1 and T2 bumps |
| 4 | Links, mixes, meld modules (Tom's yes), supplant adoptions | | | |

## Task block (every bean)

1. **Read:** the files and line ranges the bean names. Never open all of `shaderbench/index.html`: grep and offsets.
2. **Do:** the steps in the bean.
3. **Check:** `npm run check`; `node --test tests/devwires.test.mjs tests/fxlab-cards.test.mjs` when FX lab changed; `node tools/stackaudit.mjs --write` when module files changed; `fxHash()` before and after on a no-change task; 1280 x 800, 375 x 812 and 812 x 375 in the in-app browser.
4. **Stop:** a hash moved on a no-change task; a `shared/` edit without Tom's yes; prose on a lab page. Show Tom.
5. **Commit:** `tools/commit.sh -m "<Area>: what (<bean>)" -- <paths>`, hunks only, after Tom's yes.

A delegated bean adds: brief (Lead), run (lane, from its worktree), check (Lead).

## Per-toy migration step (r187)

1. Swap the importmap to the r187 block in `docs/standards/code.md`. WebGPU toys import from `three/webgpu` and `three/tsl`.
2. Fix what breaks. Three rebuilt these inside; a type check does not see them:
   - `KERNEL_RADIUS` or `gaussianCoefficients` in the toy: three removed both, and the toy throws on load. Use `bloomPass` from `shared/three-post.ts`. Hit: Canal, Fireworks, Frietkot, Ice tray, Ten seconds, Railgun, Broodautomaat.
   - A plain `UnrealBloomPass`: three no longer squares the strength, so 0.3 glows about three times as bright. Square the toy's number, at each place that sets it. `bloomPass` does this itself.
   - `vColor` in a shader patch: always a vec4 now. Write `vColor.rgb`. Hit: Balloon letters, Forge, Parcel sorter.
3. Fix what the audit lists: `PCFSoftShadowMap` to `PCFShadowMap`, shader chunk names in `onBeforeCompile`, `setViewport` and `setScissor` on render targets (r187 no longer scales by pixel ratio), `RoomEnvironment`, `Clock` to `Timer`.
4. Bump only: no new effects in the bump commit.
5. No console error, no three.js deprecation warning; High and Standard quality; reduced motion; three sizes.
6. Tom looks, in batches of five.

## Three vs ours: the pairs

The inventory (`azwb`) confirms each row against the r187 source first.

| Ours | Three r187 | First guess |
|---|---|---|
| Bloom: `glow.js`, `three-post` bloom | `BloomNode` | Meld |
| Depth of field: `dofPass`, `bokeh.js` | `DepthOfFieldNode` | Compare |
| Colour fringe, about 41 folders | `ChromaticAberrationNode` | Supplant |
| Height fog: `skHaze`, `weather()` | `fog()` with `exponentialHeightFogFactor` | Meld |
| Lamp Kelvin fits, about 10 folders | `Color.setKelvin()` | Supplant for light; keep Forge's `heatRGB` |
| 0.170 SSAO and GTAO passes | `GTAONode` | Supplant |
| Film blend and shutter | `AfterImageNode`, motion blur | Compare |
| `output.js` curves, local `aces()` | ACES Filmic, AgX, Neutral | Compare |
| `flare.js` | `LensflareMesh`, `LensflareNode` | Compare |
| `sky.js`, `atmosphere.js` | `SkyMesh` | Compare |
| `water.js`, planar mirrors | `WaterMesh`, `ReflectorNode`, `SSRNode` | Compare water; supplant mirrors |
| Sun light per toy | `SunLight`, cascaded shadows | Adopt, driven by `daytime.js` |
| `smoke.js`, `clouddeck` | Volume node material | Compare |

New, with no version of ours: SSGI, screen-space shadows, TRAA, HDR output, retroreflection, EON diffuse.

## Results so far

| Bean | Result |
|---|---|
| `3gal` importmap spike | One core, both renderers: a `cars.js` car draws in `WebGLRenderer` and `WebGPURenderer` unchanged. The r187 WebGPU build imports `./three.tsl.js` by URL, so the standard block remaps it, or TSL loads twice. |
| `hzu3` TSL on WebGL | Works in part: `WebGLNodesHandler` runs TSL materials and Film's pipeline on `WebGLRenderer`. Limits: no MRT, storage textures, VSM shadows or transmission. Each TSL module proves itself on both renderers. |
| `385u` tier audit | 84 toys to move (9 `toys.json` entries have no page): T3 50, T2 16, T1 18, 10 WebGPU. Table: [fx-one-audit.md](fx-one-audit.md). |
| `mk2z` types | `@types/three` 0.187.0 leaves 63 type errors in 12 toys; `shared/` is clean. |

## Open

1. Lane quotas, 2026-12-07: agy Gemini 4 is out until about 2026-12-13 (all Gemini models share it); Kimi hit its 5-hour window (both lanes and the `crew` Kimis share it). Gemini CLI has no login.
2. Kimi 3.5 Pro: not in `~/.kimi-code/config.toml`; lanes run `k3.1-pro` until it is.
3. Gemini writes: read only for now.

## Resumed, 2026-12-23

The foundation, the shared kit sweep and the pilot sit in one PR from main of 2026-12-23. The old branch `feature/stimming-b8fm` stays as history.

| Pilot toy (`fav6`) | Pages | Edits besides the importmap | Checked |
|---|---|---|---|
| Washing line | 1 | Shadow type; bloom strength at 3 places | Ran clean |
| Terrarium | 2 | Bloom strength (probe page) | Ran clean |
| Observatory | 3 | None: its bloom is `shared/three-post.ts` | Ran clean |
| Phaeton | 2 | Shadow type; bloom strength | Ran clean |
| East Van | 4 | Shadow type; bloom strength per card | Ran clean |

"Ran clean": headless Chromium on a software renderer, 2026-12-23 (Tom's yes for this PR only). All 12 pages ran on 0.170 and on 0.187 with no console error and no three.js deprecation warning. The frames match closely; the largest mean difference is 4.8 of 255, on pages with rain or wind. The five main pages also ran at High, and at 375 x 812 with reduced motion. Not covered: a real GPU, 812 x 375, the other postcard scenes, Observatory's close views.
The edits took minutes for all five, and no toy needed a retune so far.

Batch 1 (Tom, 2026-12-28: "ok"). "Code only": type check, build and tests pass; no page has run in a browser yet.

| Toy | Pages | Edits besides the importmap | Checked |
|---|---|---|---|
| Fake Cash (`oljl`) | 1 | None | Code only |
| Train Ride (`4y67`) | 1, and Border Run | None | Code only |
| Fireworks (`ttc8`) | 1 | Bloom moves to `bloomPass` | Code only |
| Frietkot (`685q`) | 2 | Bloom moves to `bloomPass` | Code only |
| Fruit slice (`95tx`) | 1 | Bloom strength | Code only |

| Order | Bean | What |
|---|---|---|
| 1 | `fav6` | Tom looks at the five pilot toys; record the retune time here |
| 2 | `cfyu` | Look sheet, so later looks are short |
| 3 | Main shelf beans | Batches of five, one commit per toy |
| 4 | Slate and Lab beans | After the cut list is settled |

## Paused, 2026-12-07 (history)

Paused on 2026-12-07 for cheaper HTML, web, UI and bar work. The FX lab beans that are HTML and UI work carry the tag `cheap:ui`: `beans list --tag cheap:ui`.

| Order | Bean | Why first |
|---|---|---|
| 1 | The 11 shared kit beans (one sweep) | The modules take `THREE` as an argument or resolve `three` from the page; each bean is a check and a doc line. About 2 to 3 h. |
| 2 | `zuvz` foundation PR | Puts the r187 standard and types on `main` |
| 3 | `eceg` re-tier 13 S-tier toys | 5 minutes; cuts the estimate |
| 4 | `cfyu` look sheet (`cheap:ui`) | Makes Tom's looks short |
| 5 | The 10 WebGPU toys, then the 18 T1 toys | WebGPU toys already import from `three/webgpu` and `three/tsl`; T1 is an importmap swap |
| 6 | `fav6` pilot, `fj6w` real cost | Measures the T3 cost and the money before the rest |

Estimate when paused: about 125 to 240 Claude hours for all four strands, before Sonnet task sessions and the Kimi lanes; about 110 looks from Tom.
The foundation work sits on `feature/stimming-b8fm` (worktree `.worktrees/stimming-b8fm`).
Small module bugs to take with the cards: `57v0` (Daytime golden preset under the horizon), `bslt` (Clouds dawn rays), `7j45` (Smoke comment sign). Mechanical, no visible change: `nudv` (16 local `ouAces` copies).
