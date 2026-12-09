---
# stimming-u8w5
title: 'Toy bench: Overview probes toy keys with no page'
status: completed
type: bug
priority: normal
created_at: 2026-12-09T00:31:44Z
updated_at: 2026-12-09T08:29:04Z
parent: stimming-xqd8
---

Found while checking `stimming-49ak` on 2026-12-09.

Opening Feedback's Overview calls `stackOf(id, 'fresh')` for every listed toy. `scan()` fetches `<id>/index.html` even when the `toys.json` key has no folder. Chromium logs one console error per missing page.

Observed on Pop field's Overview:

- [ ] postcard
- [ ] whip
- [ ] tapemeasure
- [ ] riffle
- [ ] typewriter
- [ ] marblerun
- [ ] pizza
- [ ] contraption
- [ ] papertear

The Overview still opens and returns to the toy. The fault is the network probe and noisy console, not a blank panel.

- [x] Give the desk a reliable page-exists signal, or skip keys known to have no folder
- [x] Do not hide genuine missing-page errors for toys that should have a folder
- [x] Check Overview at 1280 x 800 and 375 x 812 with a clean console

Related data bean: `stimming-e0qw` (postcard).


## Summary of Changes

`tools/hubdata.mjs` now writes two page-exists signals into `accesslab/hub.json`: `noPage` (toys.json keys with no `<id>/index.html`) and `noStill` (keys with no `shared/stills/<id>.webp`). `desk.config.js` passes both through as item flags.

In the Feedback panel (`accesslab/panels/feedback.js`):

- `scan()` returns a `noPage` stub for flagged keys without fetching; Overview probes only real pages (189 read, 9 skipped) and lists the nine under a "No page yet" section with working record buttons.
- A key hubdata expects to have a page whose fetch fails is marked `missing` and named in the Overview head line, so genuine missing-page errors still surface.
- The single-toy stack section says "No page yet" instead of probing; the annex fetch and the stage still are skipped via the two flags.

The Intro panel skips its still image for `noStill` items. Share card's `loadStill` is unchanged (user-triggered, already graceful).

Verified in the browser: Overview at 1280 x 800 and 375 x 812 with a clean console (zero errors; previously nine 404s per Overview), no horizontal overflow, and Whip crack's record opens probe-free. `postcard` keeps its still (`shared/stills/postcard.webp` exists); its missing root folder stays with `stimming-e0qw`.
