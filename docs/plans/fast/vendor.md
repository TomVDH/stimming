# FAST B: libraries in the repo's own site

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: active, waits on Tom's yes · Bean: see `README.md`, Tracker

**Goal:** every library loads from our own site, with a hash per file, and one command updates a library.

**Architecture:** npm holds the packages, and `package-lock.json` pins their integrity. `tools/vendor.mjs` copies or bundles the files that our pages reach into `vendor/<package>/<version>/`. The folder is generated and git-ignored, as `shared/stim.js` is today. `vendor.lock.json` is committed: it holds a SHA-256 per file, and the build fails on a difference. One codemod changes the pages from the CDN to `vendor/`.

**Tech Stack:** Node 24, esbuild 0.25.10, npm aliases.

**Spec:** `docs/plans/fast/README.md`. Skills to invoke first: `threejs-loaders`, and `webgpu-threejs-tsl` for the 0.186.1 pages.

## Global Constraints

- No version bump. The versions stay: three 0.170.0 and 0.186.1, culori 4.0.1, tone 15.0.4, gsap 3.13.0, simplex-noise 4.0.3, js-yaml 4.1.0, zzfx 1.3.2. The move to r187 belongs to `stimming-vmj5`, which Tom paused.
- Worktree from `origin/main`, PR, `/code-review`. Same rules as `bench.md`, Global Constraints.
- Never commit a file under `vendor/`. `docs/standards/code.md` forbids minified source in git.
- The version is in the path. A bump makes a new folder and never changes an old URL.
- Every page keeps one copy of three. Two copies break `instanceof` and print "Multiple instances of Three.js".
- `three.webgpu.min.js` imports `./three.core.js`. The remap line to `three.core.min.js` stays, with both URLs changed.

## Review Focus

1. A page two folders deep (`drone/zd1000/wash/`, `eastvan/postcard/`) gets `../../vendor/`, not `../vendor/`.
2. A worktree page at `/.worktrees/<bean>/<toy>/` loads the worktree's own `vendor/`.
3. The menu warms a toy on hover: `resolve()` in `shared/menu/navigation.ts` returns a map value as it is, so a relative value resolves against the menu. It must resolve against the toy page.
4. A new addon import with no `npm run vendor` after it: the test names the missing file, and the page does not fail in silence.
5. A clone with no `npm ci`: the build stops with one line that says `run npm ci`.

---

### Task B1: The vendor tool

**Files:** Create `tools/vendor.mjs`, `vendor.lock.json` · Modify `package.json`, `package-lock.json`, `.gitignore` (add `/vendor/`) · Test `tests/vendor.test.mjs`

**Interfaces:** Produces
- `PACKAGES: { key: string, npm: string, name: string, version: string, kind: 'copy' | 'esm' | 'umd', files?: string[], entry?: string }[]`
- `addonSpecifiers(files: string[]): Set<string>`: every `three/addons/...` and every `three@<v>/examples/jsm/...` path in the sources
- `closure(dir: string, entries: string[]): string[]`: the entries and each relative import they reach
- `buildVendor({ root, out }): Promise<Record<string, { sha256: string, bytes: number }>>`
- `checkVendor({ root, out }): string[]`: one line per missing, extra or changed file
- CLI: `node tools/vendor.mjs build | check | lock | outdated | bump`

- [ ] **Step 1: Add the packages.** `npm i -D --save-exact three-186@npm:three@0.186.1 culori@4.0.1 js-yaml@4.1.0 zzfx@1.3.2`. `three` stays 0.170.0. The site still loads nothing from `node_modules`.
- [ ] **Step 2: Write the failing tests:**
  - `closure` on a fixture of three files, where `a.js` imports `./b.js` and `b.js` imports `../c.js`, returns the three paths once each. A cycle ends.
  - `addonSpecifiers` finds a static import, a dynamic `import()`, and a `modulepreload` link.
  - `checkVendor` on a fixture returns `changed x.js` after one byte changes, `missing y.js` and `extra z.js`.
  - Two `buildVendor` runs into two temp folders give the same hashes.
  - Each ESM bundle has the same export names as its package: gsap 25, simplex-noise 4, tone 169 (counted against jsDelivr `+esm` on 2026-12-19). For culori compare with `Object.keys(await import('culori'))`.
- [ ] **Step 3:** Run `node --test tests/vendor.test.mjs`. Expected: FAIL.
- [ ] **Step 4: Implement** this table:

| Package | Kind | Output under `vendor/` |
|---|---|---|
| three 0.170.0 | copy | `three/0.170.0/build/three.module.min.js`, `three/0.170.0/examples/jsm/<closure>` |
| three 0.186.1 | copy | `three/0.186.1/build/three.{webgpu,tsl,core,module}.min.js`, `three/0.186.1/examples/jsm/<closure>` |
| culori, tone, simplex-noise, gsap | esm | `<name>/<version>/<name>.js`: esbuild, `bundle`, `format: 'esm'`, `target: 'es2022'`, `minify`, `legalComments: 'eof'` |
| gsap | umd | `gsap/3.13.0/gsap.min.js`, `gsap/3.13.0/MorphSVGPlugin.min.js`, copied from `dist/` |
| js-yaml, zzfx | copy | `js-yaml/4.1.0/js-yaml.mjs`, `zzfx/1.3.2/ZzFX.js` |

  Each version folder also gets the package's licence file. A package with none gets `LICENSE.txt` with its `license` field and its home page. `lock` writes `vendor.lock.json`, sorted by path: `{ "<path>": { "sha256", "bytes" } }`.
- [ ] **Step 5:** Run the test. Expected: PASS. Run `node tools/vendor.mjs build && node tools/vendor.mjs check`. Expected: exit 0. The three folders are near 1.4 MB (0.170.0) and 2.1 MB (0.186.1) plus the addons `sonder` and `drone` use.
- [ ] **Step 6:** Commit `Tools: vendor the libraries from npm (bean-id)`.

### Task B2: Build, site and tests know the folder

**Files:** Modify `tools/build.mjs`, `tools/assemble-site.mjs`, `tools/minify.mjs`, `tests/assemble-site.test.mjs`, `package.json`

**Interfaces:** Consumes `buildVendor`, `checkVendor` (B1).

- [ ] **Step 1: Write the failing test** in `tests/assemble-site.test.mjs`: add `'vendor'` to `allowedTop`, and assert that the plan holds `vendor/three/0.170.0/build/three.module.min.js` and `vendor/gsap/3.13.0/gsap.min.js`.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Add `'vendor'` to `SITE_FOLDERS`. Call `buildVendor` and `checkVendor` first in `tools/build.mjs`, for the one-shot and the `--dev` run; skip the build when `checkVendor` is already clean. Print `run npm ci` and exit 1 when a package is missing. Skip `vendor/` in `tools/minify.mjs`. Add the script `"vendor": "node tools/vendor.mjs"`.
- [ ] **Step 4:** Run `npm run build` twice. Expected: the second run adds under 0.5 s. Run `npm test` and `node tools/assemble-site.mjs _site`. Expected: PASS, and `_site/vendor` exists.
- [ ] **Step 5:** Commit `Tools: the build and the site carry vendor (bean-id)`.

### Task B3: Pilot on three toys

**Files:** Modify `galaxy/index.html` (WebGPU), `railgun/index.html` (WebGL, S tier), `scope/index.html` (no three) · Create `tools/vendor-rewrite.mjs` · Test `tests/vendor-rewrite.test.mjs` · Writes `docs/perf/live.md`

**Interfaces:** Produces `rewrite(text: string, depth: number): string`. `depth` is the number of folders between the file and the root. CLI: `node tools/vendor-rewrite.mjs <path>...` and `--check`.

- [ ] **Step 1: Write the failing test** with this table. `<p>` is `'../'.repeat(depth)`:

| From | To |
|---|---|
| `https://cdn.jsdelivr.net/npm/three@0.170.0/<rest>` | `<p>vendor/three/0.170.0/<rest>` |
| `https://cdn.jsdelivr.net/npm/three@0.186.1/<rest>` | `<p>vendor/three/0.186.1/<rest>` |
| `https://cdn.jsdelivr.net/npm/culori@4.0.1/+esm` | `<p>vendor/culori/4.0.1/culori.js` |
| `.../tone@15.0.4/+esm`, `.../gsap@3.13.0/+esm`, `.../simplex-noise@4.0.3/+esm` | the same pattern |
| `https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/<rest>` | `<p>vendor/gsap/3.13.0/<rest>` |
| `.../js-yaml@4.1.0/dist/js-yaml.mjs`, `.../zzfx@1.3.2/ZzFX.js` | `<p>vendor/js-yaml/4.1.0/js-yaml.mjs`, `<p>vendor/zzfx/1.3.2/ZzFX.js` |

  Depth 0 gives `./vendor/`, since an importmap value needs `./`. Depths 1 and 3 have a case each. A `crossorigin` attribute on a rewritten link or script goes. A URL of another version throws with the file name. A second run changes nothing.
- [ ] **Step 2:** Run, see FAIL, implement, run, see PASS.
- [ ] **Step 3:** Rewrite the three pages. `shared/stim.js` still loads culori from the CDN in this task, so culori loads twice. That is expected until B4.
- [ ] **Step 4: Check in the Browser pane:** each toy draws, the console is clean, and `performance.getEntriesByType('resource')` shows three from `/vendor/`. Run the bench on the three, cold, before and after.
- [ ] **Step 5:** Open the PR. After Tom's yes to merge, read the three live pages as in `bench.md`, Task A6, Step 3: five loads each with an empty cache, before and after. Write the medians to `docs/perf/live.md`.

**Gate B1:** no live median is over 10% slower. If one is, stop and tell Tom. The fallback keeps `vendor/` for dev and the desktop app, and `assemble-site.mjs` maps the paths back to the CDN at publish.

### Task B4: The shared modules and the menu

**Files:** Modify `shared/stim.ts` (culori import, `TONE_URL`), `shared/intro.ts` (`GSAP_CDN`), `shared/menu/icons/mount.ts`, `shared/menu/navigation.ts`, `shared/types/cdn.d.ts`, `index.html` (the preloads and the two script tags), `shared/AGENTS.md` · Test `tests/menu-warm.test.mjs`

A change in `shared/` and the menu: this task's bean holds Tom's yes in his words before the first edit.

- [ ] **Step 1: Write the failing test** for `resolve(spec, map, base)`, exported from `shared/menu/navigation.ts`: map `{ three: '../vendor/three/0.170.0/build/three.module.min.js', 'three/addons/': '../vendor/three/0.170.0/examples/jsm/' }`, base `http://x/stimming/galaxy/`. `three` gives `http://x/stimming/vendor/three/0.170.0/build/three.module.min.js`. `three/addons/math/ImprovedNoise.js` gives the matching path. An `https:` value stays.
- [ ] **Step 2:** Run, see FAIL. Wrap both returns in `new URL(value, base).href`. Run, see PASS.
- [ ] **Step 3:** In a shared module, build each URL from the module: `new URL('../vendor/tone/15.0.4/tone.js', import.meta.url).href`. A static import uses the relative path. `cdn.d.ts` gets the new module paths.
- [ ] **Step 4:** Run `npm run build`, `npm run check`, `npm test`. Expected: PASS.
- [ ] **Step 5:** Check the menu, the intro of one toy, and the sound of one toy (Tone) in the pane. The icons morph, so MorphSVG loaded.
- [ ] **Step 6:** Commit `Shell: libraries from vendor (bean-id)`.

### Task B5: The codemod on every page

**Files:** Modify each served page and toy source with a CDN URL, `fxlab/`, the workbenches, `tests/flashguard.html`, `tools/{stackaudit,iconstatic,shadyos-defaults}.mjs`, `docs/standards/{code,typescript}.md`, `AGENTS.md`, `CREDITS.md` · Create `tests/no-cdn.test.mjs`

- [ ] **Step 1:** Ask Tom for an hour with no other session at work: none may hold uncommitted edits to a toy page. On 2026-12-19 the main checkout held edits to about 30 files outside `.beans/`. Run `git fetch` and rebase.
- [ ] **Step 2: Write the failing test.** No file that `planSite` lists has a script, module, preload or stylesheet URL on another host. Allowed: plain links (`<a href>`), the share tags, the iTunes lookup in `shared/annex.js`, and `frietkot/index.html` for Google Fonts until Tom rules (`README.md`, Q7).
- [ ] **Step 3:** Run it. Expected: FAIL with the list. Run `node tools/vendor-rewrite.mjs` on that list, then on the workbenches. Keep each file's line endings: read and write as bytes, and compare `git diff --stat` with `git diff --ignore-cr-at-eol --stat`.
- [ ] **Step 4:** Rewrite the importmap block in `docs/standards/code.md` and its rule "loads only from its own folder, `shared/`, jsDelivr and cdnjs" to "its own folder, `shared/` and `vendor/`". Quote Tom's words of 2026-12-19: "we need to also get three JS locally and build routines to update it".
- [ ] **Step 5:** Run `npm test`, `npm run check`, then a full warm bench. Expected: no regression against the baseline, `remote` is 0 for every toy but Frietkot.
- [ ] **Step 6:** Commit `All toys: libraries from vendor (bean-id)`. One PR, one commit, as `code.md` asks for a map change.

### Task B6: The update routine

**Files:** Modify `tools/vendor.mjs` · Create `docs/guides/library-update.md`, `.github/workflows/libraries.yml` · Test `tests/vendor.test.mjs`

**Interfaces:** Produces `outdated(): Promise<{ name, have, latest, notes }[]>` and `bump({ name, from, to, pages }): string[]` (the changed files)

- [ ] **Step 1: Write the failing tests:** `bump` on a fixture with two pages and `pages: ['galaxy']` changes one page only, and adds the second version beside the first. `bump` with `pages: 'all'` changes both and drops the old version from `PACKAGES`. The lock holds only versions that a page uses.
- [ ] **Step 2:** Run, see FAIL, implement, run, see PASS.
- [ ] **Step 3: Write the guide**, one command per step:
  1. `npm run vendor -- outdated` lists each library, our version, the newest, and its release notes.
  2. Tom says yes to one library. Open a `chore` bean.
  3. `npm run vendor -- bump three 0.186.1 <new> --pages galaxy` trials the reference toy.
  4. Run the bench on it, cold. Compare a same-frame screenshot with the live page. Show Tom.
  5. `--pages all` on his yes. Run `npm test`, `npm run check`, a full bench and `tools/loadreport.mjs --base`.
  6. One PR. To roll back, revert the PR.
- [ ] **Step 4:** `libraries.yml` runs `npm run vendor -- outdated` on the first of each month and by hand, with `permissions: contents: read`. It writes the table to the job summary. It opens nothing and changes nothing.
- [ ] **Step 5:** Run the guide for real once, as a dry run on simplex-noise 4.0.3 to 4.0.3. Expected: no diff.
- [ ] **Step 6:** Commit `Tools: the library update routine (bean-id)`.

**Gate B:** `tests/no-cdn.test.mjs` passes; `npm run vendor -- check` exits 0 in the Pages build; with the network off, Galaxy, Railgun and Oscilloscope draw from `http://localhost:8000/`.
