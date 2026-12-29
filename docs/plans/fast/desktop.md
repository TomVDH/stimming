# FAST D: the desktop app and a download people can check

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: active, waits on Tom's yes and Gate B · Bean: see `README.md`, Tracker

**Goal:** a Windows download that runs every shelf toy with no network, with proof of where it was built.

**Architecture:** `desktop/` is its own npm package, so the site's tools stay small. Electron serves the assembled site from inside the app on `stim://app/`. It has no preload script, no Node in the page and no network. A GitHub workflow builds the installer from a tag, writes the checksums, signs a build attestation and opens a draft release. Tom publishes it.

**Tech Stack:** Electron 45.8.2, electron-builder 26.18.0, `@electron/fuses`, GitHub Actions. Check each version again when the bean starts: Electron fixes security bugs often.

**Spec:** `docs/plans/fast/README.md`.

## Global Constraints

- Needs Gate B. A page with a CDN URL does not run offline.
- Windows x64 only in version 1. macOS needs an Apple account (99 USD a year) to open without a warning. Linux waits.
- No auto-update, no telemetry, no crash upload in version 1.
- Desktop tags are `desktop-v<semver>`. The repo already has releases v0.5.0 to v1.1.8 for the site.
- An agent never publishes a release, never makes an account and never holds a signing key. Tom does these three.
- SHA-256 and the attestation prove the file. MD5 only finds a broken download, since anyone can forge an MD5 match. The page says so.
- Worktree, PR and `/code-review` as in `bench.md`, Global Constraints. `/security-review` too, before Gate D.

## Review Focus

1. `stim://app/../../Windows/win.ini`, in plain and in `%2e%2e%5c` form: 404, and no file is read outside the site.
2. A sound file that the player seeks: a `Range` request gets 206 and the right bytes.
3. A link to another site in the annex: it opens in the person's browser, never inside the app.
4. A PC whose GPU blocks WebGPU: the toy shows its still and its line, not a black window.
5. A second start while the app is open: the first window comes forward.

---

### Task D1: Spike, go or no-go

**Files:** Create `desktop/package.json`, `desktop/spike.mjs`, `docs/plans/fast/desktop-spike.md` (the result)

Time limit: one session. Needs Tom's yes: it downloads Electron and opens windows on his PC.

- [ ] **Step 1:** In `desktop/`, pin Electron. `spike.mjs` registers `stim` as standard, secure, fetch, stream and code cache, serves the repo root, and opens `stim://app/loadbench/?only=<ids>` at 1280 by 800.
- [ ] **Step 2:** Toys: lava, cauldron, trainride, tornado, observatory, tvtree, planetarium, galaxy, glass, scope. Run cold with each switch: none, `--use-angle=gl`, `--use-angle=vulkan`. Start the app again and run warm. Record `ff`, the GPU string and every failure.
- [ ] **Step 3:** Answer five questions in `desktop-spike.md`, each with its number:
  1. Do all ten draw on the default backend?
  2. Does another backend halve Lava and Trainride cold, with no GPU reset?
  3. Does the shader cache live through a restart on `stim://`?
  4. Do `localStorage`, WebGPU, workers and Tone work on `stim://`?
  5. How large is the unpacked app?
- [ ] **Step 4: Rule.** Go when 1 and 4 are yes. Use another backend only when 2 is yes for every toy that draws on the default. Tom reads the table and says go or stop.

**Gate D1:** Tom's word in the bean. On "stop", delete `desktop/`, keep the result file, close the beans. Plans A to C stand without D.

### Task D2: The file server

**Files:** Create `desktop/serve.mjs` · Test `tests/desktop-serve.test.mjs`

**Interfaces:** Produces `createHandler(root: string): (request: Request) => Promise<Response>`. It imports nothing from Electron, so Node tests it.

- [ ] **Step 1: Write the failing tests** on a temp folder:

| Request | Response |
|---|---|
| `stim://app/` | 200, `text/html; charset=utf-8`, the root `index.html` |
| `stim://app/glass/` | 200, `glass/index.html` |
| `stim://app/glass` | 301 to `stim://app/glass/` |
| `.js`, `.mjs` | `text/javascript` |
| `.json`, `.css`, `.svg`, `.webp`, `.png`, `.jpg`, `.woff2`, `.mp3`, `.wasm`, `.glb` | their standard types |
| `Range: bytes=2-5` on a 10-byte file | 206, `content-range: bytes 2-5/10`, 4 bytes |
| `Range: bytes=6-` | 206, 4 bytes |
| `Range: bytes=50-` | 416 |
| The two traversal forms in Review Focus 1, and `stim://other/` | 404 |
| A missing file | 404 |
| `POST` | 405 |

  Each 200 has `x-content-type-options: nosniff` and the CSP below.
- [ ] **Step 2:** Run, see FAIL. **Step 3:** Implement: decode the path, resolve it, and test `relative(root, path)` before any read. Stream with `createReadStream` and `Readable.toWeb`.
- [ ] **Step 4:** CSP, one string: `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'`. The pages use inline modules and importmaps, so `'unsafe-inline'` stays.
- [ ] **Step 5:** Run, see PASS. Commit `Desktop: the file server (bean-id)`.

### Task D3: The window

**Files:** Create `desktop/main.mjs`, `desktop/policy.mjs` · Test `tests/desktop-policy.test.mjs` · Remove `desktop/spike.mjs`

**Interfaces:** Consumes `createHandler` (D2). Produces `linkAction(url: string): 'stay' | 'browser' | 'block'`, `permissionAllowed(name: string, details: { mediaTypes?: string[] }): boolean`, `requestAllowed(url: string): boolean`

- [ ] **Step 1: Write the failing tests.** `linkAction`: `stim://app/x` stays; `https:` goes to the browser; `http:`, `file:`, `javascript:`, `ms-settings:` block. `permissionAllowed`: `fullscreen`, `pointerLock`, `clipboard-sanitized-write` yes; `media` only when `mediaTypes` is exactly `['audio']`; all else no. `requestAllowed`: `stim:`, `blob:`, `data:` and `devtools:` yes; all else no.
- [ ] **Step 2:** Run, see FAIL, implement, run, see PASS.
- [ ] **Step 3: Write `main.mjs`:** one instance; `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webviewTag: false`, no preload; `setWindowOpenHandler` and `will-navigate` use `linkAction`; `webRequest.onBeforeRequest` uses `requestAllowed`; both permission handlers use `permissionAllowed`. The window keeps its size and place. Esc leaves full screen; F11 toggles it. DevTools open only in a run from source.
- [ ] **Step 4:** Run from source on `_site`. Open the menu and ten toys, two with sound. Expected: a clean console. The annex song row has no network: its row stays plain and shows no error.
- [ ] **Step 5:** Commit `Desktop: the window and its rules (bean-id)`.

### Task D4: What goes in the box

**Files:** Create `desktop/site-filter.mjs`, `desktop/notices.mjs`, `LICENSE` (Tom's text) · Test `tests/desktop-site.test.mjs`

**Interfaces:** Produces `desktopEntries(entries: { relativePath: string }[], audio: { path: string, licence: string }[]): string[]` and `notices(): string`

- [ ] **Step 1: List the risky files** in `docs/perf/desktop-audio.md`: each audio, MIDI and image file with its source and licence from `CREDITS.md`. Known cases: `scope/*-kit.mp3` (Online Sequencer, licence unknown), `scope/model.mp3` and the MIDI files of songs in copyright, the GSAP licence (free of charge, not open source). Tom rules on each row. An agent gives no legal advice.
- [ ] **Step 2: Write the failing tests:** a file Tom marks `out` is absent; `shared/cards/` is absent; every toy in scope has its page; a toy whose file is out still loads, since its code already handles a failed fetch (check `scope` by hand).
- [ ] **Step 3:** Implement. `notices()` joins `CREDITS.md`, each `vendor/**/LICENSE*` and Electron's own files into `THIRD_PARTY_NOTICES.txt`.
- [ ] **Step 4:** Add `LICENSE`. The footer says GPL-3.0 and the repo has no licence file. Tom picks the text first.
- [ ] **Step 5:** Run, see PASS. Commit `Desktop: the contents and the notices (bean-id)`.

### Task D5: The installer

**Files:** Create `desktop/electron-builder.yml`, `desktop/checkapp.mjs`, `desktop/icon.ico`

- [ ] **Step 1:** Targets: `nsis` (per user, no admin) and `zip`. App id `io.github.tomvdh.stimmings`. Name: `Stimmings`. Artifact: `Stimmings-${version}-win-x64.${ext}`. The site goes inside `app.asar`, so the integrity check covers it. The icon comes from an approved menu icon; Tom picks it.
- [ ] **Step 2:** Fuses: `runAsNode` off, `enableNodeOptionsEnvironmentVariable` off, `enableNodeCliInspectArguments` off, `enableCookieEncryption` on, `enableEmbeddedAsarIntegrityValidation` on, `onlyLoadAppFromAsar` on, `grantFileProtocolExtraPrivileges` off.
- [ ] **Step 3:** `checkapp.mjs <unpacked folder>` reads the fuses with `npx @electron/fuses read --app` and exits 1 on any difference. It then changes one byte in a copy of `app.asar` and starts the copy. Expected: the app does not start. Sources disagree on this check for Windows, so this test is the proof. If it starts, drop the claim from the page.
- [ ] **Step 4:** Build, install, open ten toys, uninstall. Expected: no folder left in Program Files; saved settings stay in `%APPDATA%`, and the page says so.
- [ ] **Step 5:** Commit `Desktop: the installer (bean-id)`.

### Task D6: The release workflow

**Files:** Create `.github/workflows/desktop.yml`, `tools/desktop-sums.mjs` · Test `tests/desktop-sums.test.mjs`

**Interfaces:** Produces `sums(dir: string, names: string[]): { sha256: string, md5: string }`: the text of `SHA256SUMS` and `MD5SUMS`, as `<hash> *<name>` lines sorted by name, LF endings.

- [ ] **Step 1: Write the failing test.** A file with the text `abc` gives SHA-256 `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` and MD5 `900150983cd24fb0d6963f7d28e17f72`.
- [ ] **Step 2:** Run, see FAIL, implement, run, see PASS.
- [ ] **Step 3: Write the workflow.** Trigger: a push of `desktop-v*`, and by hand for a dry run with no release. Runner: `windows-latest`. Permissions: `contents: write`, `id-token: write`, `attestations: write`. Each action is pinned to a full commit SHA with its version in a comment. Steps: checkout, Node 24, `npm ci`, `npm test`, `npm run build`, `npm run vendor -- check`, assemble, `npm ci` in `desktop/`, build, `checkapp.mjs`, the SBOM (`npm sbom --sbom-format cyclonedx`), `desktop-sums.mjs`, `actions/attest` on the installer, the zip and the SBOM, then `gh release create --draft --verify-tag`.
- [ ] **Step 4:** The job fails when the tag and `desktop/package.json` versions differ.
- [ ] **Step 5:** Run it by hand. Download the artifact, and run `gh attestation verify <file> -R TomVDH/stimming`. Expected: verified.
- [ ] **Step 6: Signing, only if Tom chose it** (`README.md`, Q6). Set `forceCodeSigning: true`, so an unsigned build fails. The key lives in a GitHub environment that needs Tom's approval for each run.
- [ ] **Step 7:** Tom turns on immutable releases in the repo settings. Commit `Desktop: the release workflow (bean-id)`.

### Task D7: The download page

**Files:** Create `download/index.html`, `download/release.json`, `tools/release-page.mjs` · Modify `tools/assemble-site.mjs` (`SITE_FOLDERS`), `tests/assemble-site.test.mjs` (`allowedTop`) · Test `tests/release-page.test.mjs`

A visible page: Tom sees one design before the build. `DESIGN.md` and the `sg-` parts rule it. Copy states facts only.

- [ ] **Step 1: Write the failing test:** `release.json` holds `version`, `date`, `commit`, `files: [{ name, bytes, sha256, md5, url }]`. The page shows each value, and no hash is typed by hand. `release-page.mjs <tag>` fills the file from the published release and fails when a file's SHA-256 differs from `SHA256SUMS`.
- [ ] **Step 2:** Run, see FAIL, implement, run, see PASS.
- [ ] **Step 3:** The page has five parts: the download and its size; the hashes with a copy button; how to check; what the app does and does not do (no network, no tracking, no updates, where settings live); the source commit, the build log, the SBOM and a VirusTotal link. The check commands, each in its own block:

```powershell
Get-FileHash .\Stimmings-1.0.0-win-x64.exe -Algorithm SHA256
gh attestation verify .\Stimmings-1.0.0-win-x64.exe -R TomVDH/stimming
gh release verify-asset desktop-v1.0.0 .\Stimmings-1.0.0-win-x64.exe -R TomVDH/stimming
```

- [ ] **Step 4:** If the build is unsigned, the page says that Windows shows a "protected your PC" window, and why.
- [ ] **Step 5:** Commit `Download: the page (bean-id)`. The menu link is a separate yes from Tom.

### Task D8: Proof on a clean PC, then release

- [ ] **Step 1:** In Windows Sandbox with the network off: install, open ten toys, close, uninstall. Expected: all pass.
- [ ] **Step 2:** With the network on, watch the app for five minutes in Resource Monitor. Expected: no connection from `Stimmings.exe`. If Chromium makes one, name it, then switch it off or correct the page.
- [ ] **Step 3:** Run `/security-review` on `desktop/`. Fix what it finds.
- [ ] **Step 4:** Tom uploads the installer to VirusTotal, publishes the draft release, and says go for the page.

**Gate D:** a person who never saw the repo downloads the file, follows the page, and gets a match on the hash and on the attestation.
