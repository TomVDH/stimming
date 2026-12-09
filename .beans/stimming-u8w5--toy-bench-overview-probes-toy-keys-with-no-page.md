---
# stimming-u8w5
title: 'Toy bench: Overview probes toy keys with no page'
status: todo
type: bug
created_at: 2026-12-09T00:31:44Z
updated_at: 2026-12-09T00:31:44Z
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

- [ ] Give the desk a reliable page-exists signal, or skip keys known to have no folder
- [ ] Do not hide genuine missing-page errors for toys that should have a folder
- [ ] Check Overview at 1280 x 800 and 375 x 812 with a clean console

Related data bean: `stimming-e0qw` (postcard).
