# Baked light: the Blender half

Bean `stimming-c7n3`. The module is `shared/bakedlight-tsl.ts`; its card is `shaderbench/?m=bakedlight`.
Blender 5.2 works out the light on a still part, one lamp group at a time, in white. The toy sets each group's colour and level live.

| File | Holds |
|---|---|
| `kit.py` | Lamps that match three.js, the bake, the pack and the wall image |
| `corner.py` | A whole example: the card's stair, its lamps and its pack |

## Bake a part

1. Copy `corner.py` into the toy's `bake/` folder. Build the part, or load it.
2. Put the lamps in `groups`, by name. `lamp()` is a PointLight or a SpotLight, in candela. `panel()` is a RectAreaLight. An empty group is the sky.
3. Add the rest of the scene as plain meshes: it throws shadows and gives bounced light.
4. Run it, then load the pack in the toy with `loadBaked()`.

```bash
/Applications/Blender.app/Contents/MacOS/Blender --factory-startup -b -P tools/bakedlight/corner.py -- shaderbench/corner.bin.gz 512
```

- Places are the toy's: metres, y up.
- A pack holds 1 to 8 groups. The last argument is the samples for each point.
- The points hold the light, so a shadow is as sharp as the mesh is fine. For a large flat wall use `Wall` and `write_sheet()`: an image holds its light.
- `CORNER` is for parts with hard edges, `POINT` for smooth ones such as snow.
- Keep the material slots of a mesh. Clearing them gives each face material 0.
- A pack has a form number. The writer in `kit.py` and the reader in `shared/bakedlight-fx.ts` change together: then bake or convert every pack.
- `write_pack()` takes more fields for the toy, by name. They stand in `pack.head`.
