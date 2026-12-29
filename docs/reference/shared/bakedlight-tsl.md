# `bakedlight-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Baked light on WebGPURenderer, on WebGPU and its WebGL2 backend (Tom, 2026-12-28: "Build steps 1 to 4"; bean `stimming-c7n3`): a still part carries the light that Blender worked out, one share for each of up to eight lamp groups, so levels and colours change live.
- `loadBaked(THREE, url)` reads a pack, `loadSheet()` the image of a flat wall.
- `makeBakedLight({ THREE, TSL }, { groups })` gives `{ set, level, take, shares, sheet, light, bounce, dispose }`; the toy keeps its own surface and gloss.
- A baked surface shows no live shadow.
- `bakedlight-fx.ts` holds the front `BAKEDLIGHT_FX` and `readPack()`.
- `tools/bakedlight/` makes the packs.
- Dépanneur is the first user.
