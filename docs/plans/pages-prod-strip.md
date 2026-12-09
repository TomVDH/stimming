# Pages prod strip: workbenches, dev sub-pages, and query flags

Status: done (route assembly) · Bean: `stimming-80x7` · Query-flag rulings remain open in separate beans.

The GitHub Pages artifact (`_site/`) contains public routes only. Local dev keeps every workbench, dev sub-page, and query flag. `stimming-z9je` is merged into this bean.

## Locked decisions

1. **Lab toys stay deployed behind the gate.** Every unnumbered toy with a real folder stays in `_site/` behind `?lab` and the Lab sections in All Toys.
2. **Font flip leaves prod.** `shared/fontflip.js` is excluded. No live toy or menu page uses it.
3. **`?dev` stays available in prod.** The five-click Annex emblem unlock needs it.
4. **Local dev stays untouched.** `npm run dev` serves the whole checkout on `localhost`.

## Public allowlist

| Category | Included in `_site/` | Exclusions |
|---|---|---|
| Root files | `index.html`, `toys.json`, `series.json`, `updates.json`, `.nojekyll` | The menu keeps its doctype and viewport wrapper. |
| Toy folders | Every `toys.json` key with a real folder, including Lab and Archive toys | Keys without folders are skipped and reported. |
| Toy HTML | Each toy's root `index.html`; `eastvan/postcard/index.html`, `observatory/sim.html`, `tvtree/channels.html` | Every other toy HTML route. |
| Toy sources and dev folders | Compiled `dist/` and public assets | `src/`, `*.ts`, `*.md`, `tsconfig.json`, `archive/`, `protos/`, `dev/`, `stages/`. |
| Site folders | `credits/`, `shared/` | `shared/fontflip.js`, `shared/loops/sheet.html`, sources and Markdown. |

The top-level allowlist excludes every workbench and unlisted draft, including future folders that are not named here. It also excludes `tools/`, `tests/`, `docs/`, `.beans/`, and `node_modules/`.

## Implementation

1. `tools/assemble-site.mjs` derives toy folders from `toys.json`, builds the explicit manifest, copies it, wraps the menu HTML, and runs `tools/updates.py`.
2. `tests/assemble-site.test.mjs` checks a small fixture and the real repository manifest. Every existing toy root must be present; unexpected top-level folders, sources, dev directories, and non-allowlisted toy HTML must be absent.
3. `.github/workflows/pages.yml` runs `node tools/assemble-site.mjs _site` after `npm run build`. Minification and artifact upload stay unchanged.

## Query flags still open

| Disposition | Flags | Scope |
|---|---|---|
| Keep everywhere | `?all`, `?lab`, `?dev`, `?toy`, and public toy deep-links | Core navigation, the Lab gate, the Annex dev unlock, and public toy links. |
| Remove in a shared-menu bean | `?style=brut` | Needs its own bean and Tom's yes. |
| Gate to localhost after approval | `?godmode`, `?raw`, `?lorem`, `?qa`, `?toyonly`, `?phone`, `?intro`, `?barshape`, `?dial`, `?diamond`, `?hoverentry` | Pending Tom's go-ahead and a shared shell/menu bean. |
| Leave untouched | Individual toy tuning and QA params | No per-toy edits in the route-strip bean. |

Regenerate `docs/query-flags.md` only after those source changes. Route assembly alone does not change scanner output.

## Verify

```sh
npm run build
node --check tools/assemble-site.mjs
node --test tests/assemble-site.test.mjs
node tools/assemble-site.mjs _site
node tools/minify.mjs _site --dry
npm test
```
