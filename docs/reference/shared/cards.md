# `cards/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Share cards, one og:image per main-shelf toy, 1200 x 630 JPEG.
- `tools/sharecards.mjs` writes them from `accesslab/share-card.js`; never edit one by hand.
- Each toy page points at its card through `tools/ogtags.mjs`.
