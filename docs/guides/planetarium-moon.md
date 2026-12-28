# Add a moon to Planetarium

Status: draft, 2026-12-07. Tom reviews. Reference build: Europa, commit `c869ffe0`, bean `stimming-0x8h`.

One moon, one bean, one commit. Tom judges each moon live before the commit.
Read first: `docs/guides/README.md` (every job, every time), `docs/toys/planetarium.md`, `docs/standards/process.md`.

## 1. Bean

`beans create "Planetarium: <Moon>, a sub-view of <World>" -t task -s in-progress --parent stimming-f492`, with Tom's words and the checklist from `stimming-0x8h`.

## 2. The map

Sources are the USGS bucket (public domain): list it with
`curl -s "https://asc-pds-services.s3.us-west-2.amazonaws.com/?list-type=2&prefix=mosaic/<Name>"`.
Download into `planetarium/bake/raw/` (ignored by git), with its `.lbl`. The downloads of the first moons are in `.worktrees/_maps/`.

| Moon | File in `mosaic/` (or as noted) | Height data |
|---|---|---|
| Ganymede | `Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m.tif` (colour) | None |
| Callisto | `Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif` | None |
| Enceladus | `Enceladus_Cassini_mosaic_global_110m.tif` | `Enceladus/enceladus_cassini_iss_shapemodel_bland_2019/enceladus_2019pm_topography.tif` |
| Iapetus | `Iapetus_Cassini_Voyager_mosaic_global_783m.tif` | None |
| Mimas, Tethys, Dione, Rhea | `<Name>_Cassini_..._global_*.tif` | None |
| Triton | `Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif` (colour) | None |
| Charon | `Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif` | `Charon_NewHorizons_Global_DEM_300m_Jul2017_16bit.tif` |
| Deimos | `wms_basemaps/Deimos/deimoscyl4_cog.tif` (Stooke) | Shape as Phobos's: `world/phobos.ts` |
| Proteus | No map: a lump in code, as Phobos | |
| Miranda, Ariel, Titania | No USGS global map: ask Tom before any other source | |

Bake with `vips` (no GDAL here). Europa's commands, in `planetarium/bake/raw/`:

```sh
vips resize in.tif e1.v <2048/width> --vscale <1024/height> --kernel lanczos3
vips wrap e1.v e2.v --x 1024 --y 0          # only if the map's centre is longitude 180
# Fill blank (0) pixels from nearby tones, then save:
vips relational_const e2.v m.v more 3
vips cast m.v mf.v float && vips linear mf.v mk.v 0.003921569 0
vips cast e2.v ef.v float && vips multiply ef.v mk.v num.v
vips gaussblur num.v nb.v 40 && vips gaussblur mk.v db.v 40 && vips linear db.v db2.v 1 0.000001 && vips divide nb.v db2.v fill.v
vips gaussblur num.v nb2.v 160 && vips gaussblur mk.v dbb.v 160 && vips linear dbb.v dbb2.v 1 0.000001 && vips divide nb2.v dbb2.v fill2.v
vips relational_const db.v ok.v more 0.05 && vips ifthenelse ok.v fill.v fill2.v fillx.v
vips ifthenelse m.v ef.v fillx.v out.v && vips cast out.v out8.v uchar && vips webpsave out8.v <moon>.webp --Q 82
```

### Orientation: check it, every time

The toy wants longitude 0 (the face toward the world) at the map's centre, east to the right.
Read the `.lbl`: `CenterLongitude` and `LongitudeDirection`. Europa's was 180 and PositiveWest, so east already ran right and the map needed a half-width roll.
Then mark one named crater from the IAU gazetteer at x = 0.5 + east longitude / 360, y = 0.5 − latitude / 180 on a small copy, and look. Europa's check was Pwyll, 25° S, 271° W.
A wrong roll still looks like a moon. Only this check catches it.

Show Tom the map: file, source, size, licence. His yes comes before the commit.

## 3. The shader

Copy `world/europa.ts` to `world/<moon>.ts`. Each moon keeps its own file (Tom, 2026-12-07: "keep separate shaders per planet for now").
Change the tint stops (sRGB, read by eye from the moon's true-colour photo), Minnaert's k and the bump scale. A colour map (Ganymede, Triton) needs less tint: start from the map's own colour.

## 4. The wiring: the touchpoints

Europa's commit shows each line. A moon needs all of them:

| File | What |
|---|---|
| `world/bodies.ts` | `WorldId`, the `WORLDS` entry (equatorial mean radius, flat = polar / equatorial, tilt = the world's tilt for a locked moon, `dayH` = the period in hours, `au`, `parent`), the world's `MOONS` list |
| `world/satellites.ts` | Its `SATS` row, if not there: JPL's `aKm`, `rKm`, the sidereal `days`, `inc`, `albedo`, and `L0` = node + ω + M from <https://ssd.jpl.nasa.gov/sats/elem/sep.html> |
| `facts.ts` | `BodyKey`, the source comment, the card rows from Wikipedia's infobox |
| `ui/glyphs.ts` | The tray icon (visible: Tom's yes) |
| `view/view.ts` | `FRAME`: `[1, 1]` for a round moon |
| `world/moonview.ts` | `OPEN_LIT`, if it opens lit from behind |
| `view/cuts.ts` | Two cuts, after real photos, in the world's frame |
| `main.ts` | The loader beside `loadEuropaMap` (boot preload), the material in the `makeGlobe` chain |
| `articles.ts` | Text (about 2,000 characters, checked against Wikipedia), two fun facts, names, photos |
| `photos/` | `<moon>.webp`, `<moon>-2.webp`: 480 × 300, the whole disc letterboxed, quality 50 |
| `CREDITS.md`, `credits/index.html` | The map row and the photo rows; the photo count in the summary |
| `docs/plans/planetarium-photos.md` | The moon's photo table |
| `docs/toys/planetarium.md` | The moon's paragraph, the `maps/` size line, the map count and GPU line |

A world's first moons beyond Mars, Jupiter and Saturn also need the world's orbit in `ORBITS` in `satellites.ts` (JPL Keplerian elements, Standish; `[L, L per century, perihelion, its drift per century, e]`):

| World | Row |
|---|---|
| Uranus | `[313.23810451, 428.48202785, 170.95427630, 0.40805281, 0.04725744]` |
| Neptune | `[-55.12002969, 218.45945325, 44.96476227, -0.32241464, 0.00859048]` |
| Pluto | `[238.92903833, 145.20780515, 224.06891629, -0.04062942, 0.2488273]` |

Uranus's moons orbit in a plane tipped 98°, and Triton runs backward: check `syncPhases()` for them before trusting it.
New `SATS` rows also draw dots on that world's pull back: Tom's yes.

## 5. Check

`npm run check`. Then Tom looks at `http://localhost:8001/planetarium/` with the stored world set to the moon. No screenshot loops: Tom's eyes are the test.

## 6. Commit

Other sessions edit these same files. Commit only your hunks:

```sh
git diff -U1 HEAD -- docs/toys/planetarium.md > /tmp/full.patch
# keep only the hunks that are yours, into /tmp/mine.patch, then:
tools/commit.sh -m "Planetarium: <Moon>, a sub-view of <World>: ... (<bean>)" --hunks /tmp/mine.patch -- <your whole files>
```

Pass whole files only when every hunk in them is yours (`git diff HEAD -- <file>` first).
Editing old rows in place (a new field on a `SATS` row) trips the stale-copy guard: `--drop-ok` with the reason in the message.
Then mark the bean completed with a Summary of Changes.
