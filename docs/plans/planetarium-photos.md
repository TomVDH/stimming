# Planetarium: article photos and photo intros

Status: the 32 article photos approved (Tom, 2026-12-06: "Yes, all 32") and in `planetarium/photos/`; Jupiter's intro photo, Voyager 1 PIA01509, opens its article (Tom, 2026-12-07); the 14 toy shots in (Tom, 2026-12-07: "Yes, toy shots"); far worlds and intros wait · Beans: `stimming-ec8o` (article photos), `stimming-3jau` (photo intros) · MVP bean: `stimming-aenj` · Epic: `stimming-f492`

Tom, 2026-12-06: "I'd like more photos per article card for every object in here -- much like star chart incl a screenshot from the toy -- ... the intro anim for every planet is one iconically famous photo of the object -- with the filter applied of the probe that did it -- and then a slow release of the filter mask on the image to the toy itself -- for the photo we want that blue marble one".

Downloaded: the 32 recommended article photos and PIA01509 (18a), Jupiter's intro photo. Every other file still needs Tom's yes (file, source, size, licence).

## 1. The pattern (Star Chart's)

| Part | Rule |
|---|---|
| Entry | `photos: [{ src, full, alt, credit, after }]` in each `ARTICLES` entry of `planetarium/src/articles.ts` |
| `src` | `planetarium/photos/<id>.webp`, `<id>-2.webp`: 480 × 300 WebP, the dither source and the fallback |
| `full` | The Commons copy, about 960 px wide, streamed in as the photo nears view |
| Toy shot | `<id>-toy.webp`, 480 × 300, at most 3 KB, credit "<Name> in this toy"; taken in the in-app pane on Tom's dev server |
| `after` | The paragraph index (from 0) that the photo follows |
| Credits | A row per photo in `CREDITS.md` and on the credits page |

Each body gets two real photos and one toy shot. ★ marks the iconic photo for the intro (section 4). The ★ photo is also the article's first photo, so the intro adds no download. "Alt" rows are spares: Tom can swap one in.

## 2. The photos, per body

Licences: NASA photos are public domain. "JPL image policy" means free use with the credit line. ESA photos on Commons are CC BY-SA 3.0 IGO. Sizes are the Commons original; our copy is always 480 × 300.

### Earth

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 1 | ★ `earth.webp` | [The Blue Marble, Apollo 17, AS17-148-22727, 7 Dec 1972](https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg) | Public domain | NASA / Apollo 17 crew, public domain | 3000 × 3002, 6.5 MB | 0 |
| 2 | `earth-2.webp` | ["Hello, World": the night side from Artemis II, art002e000192](https://commons.wikimedia.org/wiki/File:Whole_Earth_at_Night_seen_from_Artemis_II.jpg) | Public domain | Reid Wiseman / NASA, public domain | 5568 × 3712, 8.1 MB | 4 |
| 3 | Alt | [The first photo from space, V-2 No. 13, 24 Oct 1946](https://commons.wikimedia.org/wiki/File:First_photo_from_space.jpg) | Public domain | U.S. Army, White Sands Missile Range, public domain | 2048 × 1619, 0.6 MB | 4 |
| 4 | Alt | [Earthrise, Apollo 8, AS8-14-2383, 24 Dec 1968](https://commons.wikimedia.org/wiki/File:NASA-Apollo8-Dec24-Earthrise.jpg) | Public domain | NASA / Bill Anders, public domain | 2400 × 2400, 0.3 MB | 3 |

### Moon

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 5 | ★ `moon.webp` | [Luna 3, the first far-side picture, 7 Oct 1959](https://commons.wikimedia.org/wiki/File:Luna_3_moon.jpg) | Public domain | OKB-1 / Luna 3, public domain | 1502 × 1156, 1.2 MB | 3 |
| 6 | `moon-2.webp` | [Buzz Aldrin on the Moon, Apollo 11, AS11-40-5903](https://commons.wikimedia.org/wiki/File:Aldrin_Apollo_11_original.jpg) | Public domain | NASA / Neil Armstrong, public domain | 3912 × 3936, 4.8 MB | 4 |
| 7 | Alt | [The full Moon, 2010](https://commons.wikimedia.org/wiki/File:FullMoon2010.jpg) | CC BY-SA 3.0 | Gregory H. Revera, CC BY-SA 3.0 | 2580 × 2452, 2.1 MB | 2 |

### Mercury

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 8 | ★ `mercury.webp` | [MESSENGER, first flyby, colour, 14 Jan 2008](https://commons.wikimedia.org/wiki/File:Mercury_in_color_-_Prockter07-edit1.jpg) | Public domain on Commons; JHUAPL asks for credit | NASA / JHUAPL / Carnegie Institution of Washington / MESSENGER, public domain | 1950 × 1950, 0.8 MB | 0 |
| 9 | `mercury-2.webp` | [The Caloris basin in colour, MESSENGER, PIA10359](https://commons.wikimedia.org/wiki/File:PIA10359_Caloris_Basin_-_in_Color%21.jpg) | Public domain | NASA / JHUAPL / Arizona State University / Carnegie Institution of Washington / MESSENGER, public domain | 1012 × 1030, 0.2 MB | 2 |
| 10 | Alt | [Mariner 10 mosaic, March 1974 (first good image)](https://commons.wikimedia.org/wiki/File:Mercury_Mariner_10.jpg) | Public domain | NASA / JPL / USGS / Mariner 10, public domain | 2599 × 4878, 1.1 MB | 4 |

### Venus

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 11 | ★ `venus.webp` | [Mariner 10 in UV, reprocessed 2020, PIA23791](https://commons.wikimedia.org/wiki/File:PIA23791-Venus-NewlyProcessedView-20200608.jpg) | JPL image policy: free use, credit | NASA/JPL-Caltech / Mariner 10 | 1096 × 1096, 0.4 MB | 0 |
| 12 | `venus-2.webp` | [Venera 9, the first picture from the ground of another planet, 22 Oct 1975](https://commons.wikimedia.org/wiki/File:Foto_de_Venera_9.png) | Public domain (Soviet automatic camera) | Venera 9 / USSR, processed by Ted Stryk, public domain | 1600 × 335, 0.4 MB | 4 |
| 13 | Alt | [Magellan radar globe, PIA00104](https://commons.wikimedia.org/wiki/File:Venus_globe.jpg) | Public domain | NASA/JPL / Magellan, public domain | 4096 × 4096, 9.3 MB | 2 |

### Mars

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 14 | ★ `mars.webp` | [Viking 1 Orbiter mosaic with Valles Marineris](https://commons.wikimedia.org/wiki/File:Mars_Valles_Marineris.jpeg) | Public domain | NASA / USGS / Viking 1, public domain | 1552 × 1552, 0.3 MB | 2 |
| 15 | `mars-2.webp` | [Perseverance's selfie with Ingenuity, 6 Apr 2021, PIA24542](https://commons.wikimedia.org/wiki/File:PIA24542-MarsPerseveranceRover-IngenuityHelicopter-SelfPortrait-20210406.jpg) | JPL image policy: free use, credit | NASA/JPL-Caltech/MSSS / Perseverance | 6292 × 6240, 5.8 MB | 4 |
| 16 | Alt | [Mariner 4's first image, coloured by hand, 1965](https://commons.wikimedia.org/wiki/File:Mariner_4_first_image_colored.jpg) | Public domain | NASA/JPL / Mariner 4, public domain | 358 × 356, 0.03 MB | 4 |
| 17 | Alt | [Rosetta OSIRIS, true colour, 24 Feb 2007](https://commons.wikimedia.org/wiki/File:OSIRIS_Mars_true_color.jpg) | CC BY-SA 3.0 IGO (ESA) | ESA & MPS for OSIRIS Team, CC BY-SA 3.0 IGO | 2205 × 2205, 1.3 MB | 0 |

### Jupiter

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 18a | ★ `jupiter-3.webp` | [Voyager 1, full disc, 9 Jan 1979, PIA01509](https://commons.wikimedia.org/wiki/File:J%C3%BApiter_com_Mancha.jpg) | Public domain | NASA/JPL / Voyager 1, public domain | 400 × 400, 0.01 MB (no larger copy, so no `full`) | 0 |
| 18 | `jupiter.webp` | [Cassini, 7 Dec 2000, PIA02873](https://commons.wikimedia.org/wiki/File:Jupiter_by_Cassini-Huygens.jpg) | Public domain | NASA/JPL/University of Arizona / Cassini, public domain | 1080 × 1020, 0.07 MB | 1 |
| 19 | `jupiter-2.webp` | [Voyager 1, the Great Red Spot, 25 Feb 1979, PIA00014](https://commons.wikimedia.org/wiki/File:Great_Red_Spot_From_Voyager_1.jpg) | Public domain | NASA/JPL / Voyager 1, public domain | 895 × 848, 0.4 MB | 2 |
| 20 | Alt | [Juno, the south pole cyclones, PIA21641](https://commons.wikimedia.org/wiki/File:PIA21641-Jupiter-SouthernStorms-JunoCam-20170525.jpg) | JPL image policy: free use, credit | NASA/JPL-Caltech/SwRI/MSSS, Betsy Asher Hall, Gervasio Robles / Juno | 2646 × 2915, 3.6 MB | 2 |
| 21 | Alt | [Hubble, the Shoemaker-Levy 9 impact marks, 1994](https://commons.wikimedia.org/wiki/File:Jupiter_showing_SL9_impact_sites.jpg) | Public domain | Hubble Space Telescope Comet Team and NASA, public domain | 684 × 540, 0.03 MB | 4 |

### Saturn

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 22 | ★ `saturn.webp` | [Cassini portrait, 6 Oct 2004](https://commons.wikimedia.org/wiki/File:Saturn_from_Cassini_Orbiter_%282004-10-06%29.jpg) | Public domain | NASA/JPL/Space Science Institute / Cassini, public domain | 8888 × 4544, 4.7 MB | 0 |
| 23 | `saturn-2.webp` | [The north polar hexagon, Cassini VIMS infrared, PIA09188](https://commons.wikimedia.org/wiki/File:Saturn_hexagonal_north_pole_feature.jpg) | Public domain | NASA/JPL/University of Arizona / Cassini, public domain | 2012 × 1752, 0.6 MB | 2 |
| 24 | Alt | [The Day the Earth Smiled, 19 Jul 2013, PIA17172](https://commons.wikimedia.org/wiki/File:The_Day_the_Earth_Smiled_-_PIA17172.jpg) | Public domain | NASA/JPL-Caltech/SSI / Cassini, public domain | 9000 × 3500, 5.0 MB | 3 |

### Uranus

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 25 | ★ `uranus.webp` | [Voyager 2, January 1986](https://commons.wikimedia.org/wiki/File:Uranus2.jpg) | Public domain | NASA/JPL-Caltech / Voyager 2, public domain | 1720 × 1720, 0.1 MB | 2 |
| 26 | `uranus-2.webp` | [Webb NIRCam: the rings and the polar cap, 2023](https://commons.wikimedia.org/wiki/File:STScI-Uranus-NIRCam.png) | Public domain | NASA, ESA, CSA, STScI / Webb, public domain | 2000 × 2000, 2.5 MB | 3 |

### Neptune

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 27 | ★ `neptune.webp` | [Voyager 2, August 1989, PIA01492](https://commons.wikimedia.org/wiki/File:Neptune_Full.jpg) | Public domain | NASA/JPL / Voyager 2, public domain | 2200 × 2200, 2.0 MB | 0 |
| 28 | `neptune-2.webp` | [Webb NIRCam: the rings, September 2022](https://commons.wikimedia.org/wiki/File:New_Webb_Image_Captures_Clearest_View_of_Neptune%E2%80%99s_Rings_in_Decades.png) | Public domain | NASA, ESA, CSA, STScI, processed by Joseph DePasquale / Webb, public domain | 1680 × 1120, 1.7 MB | 3 |
| 29 | Alt | [The Great Dark Spot, colour corrected, PIA00052](https://commons.wikimedia.org/wiki/File:Neptune%27s_Great_Dark_Spot_colorcorrected.jpg) | Public domain | NASA/JPL / Voyager 2, public domain | 700 × 852, 0.4 MB | 2 |

### Pluto

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 30 | ★ `pluto.webp` | [New Horizons, true colour, 14 Jul 2015](https://commons.wikimedia.org/wiki/File:Pluto_in_True_Color_-_High-Res.jpg) | Public domain | NASA/JHUAPL/SwRI/Alex Parker / New Horizons, public domain | 8000 × 8000, 5.3 MB | 0 |
| 31 | `pluto-2.webp` | [The discovery plates, January 1930](https://commons.wikimedia.org/wiki/File:Pluto_discovery_plates.png) | Public domain | Clyde Tombaugh / Lowell Observatory, public domain | 1779 × 1101, 0.7 MB | 4 |
| 32 | Alt | [The haze layers, New Horizons](https://commons.wikimedia.org/wiki/File:NH-Pluto-Atmosphere-HazeLayers-20150714.png) | Public domain | NASA/JHUAPL/SwRI / New Horizons, public domain | 1735 × 1080, 0.4 MB | 2 |

### Io

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 33 | ★ `io.webp` | [Galileo, true colour, 3 Jul 1999](https://commons.wikimedia.org/wiki/File:Io_highest_resolution_true_color.jpg) | Public domain | NASA/JPL/University of Arizona / Galileo, public domain | 3196 × 3196, 2.0 MB | 0 |
| 34 | `io-2.webp` | [Voyager 1, the Loki plume on the limb, 5 Mar 1979, PIA00010](https://commons.wikimedia.org/wiki/File:Io_with_Loki_Plume_on_Bright_Limb_%28cropped%29.jpg) | Public domain | NASA/JPL/USGS / Voyager 1, public domain | 631 × 526, 0.2 MB | 4 |
| 35 | Alt | [New Horizons, the Tvashtar plume, 28 Feb 2007](https://commons.wikimedia.org/wiki/File:Tvashtar_volcano_on_Io_from_New_Horizons.jpg) | Public domain | NASA/JHUAPL/SwRI / New Horizons, public domain | 420 × 420, 0.1 MB | 2 |

### Europa

Tom, 2026-12-07: 'Go to all'. NASA images, letterboxed to 16:10 so the whole disc shows.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 56 | ★ `europa.webp` | [Galileo colour, reprocessed 2014, PIA19048](https://images.nasa.gov/details/PIA19048) | Public domain | NASA/JPL-Caltech/SETI Institute / Galileo, public domain | 2300 × 1700 | 0 |
| 57 | `europa-2.webp` | [Voyager 2, closest approach, 9 Jul 1979, PIA00459](https://images.nasa.gov/details/PIA00459) | Public domain | NASA/JPL / Voyager 2, public domain | 704 × 680 | 3 |

### Ganymede

Tom, 2026-12-07: 'Go'. NASA images, letterboxed to 16:10 so the whole disc shows.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 58 | ★ `ganymede.webp` | [Galileo, natural colour, first encounter, June 1996, PIA00716](https://images.nasa.gov/details/PIA00716) | Public domain | NASA/JPL / Galileo, public domain | 800 × 800 | 0 |
| 59 | `ganymede-2.webp` | [Juno, JunoCam close-up, 7 Jun 2021, PIA24681](https://images.nasa.gov/details/PIA24681) | Public domain | NASA/JPL-Caltech/SwRI/MSSS / Juno, public domain | 1625 × 2524 | 3 |

### Callisto

Tom, 2026-12-07: 'Let's start with Callisto now'. NASA images, letterboxed to 16:10 so the whole disc shows.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 60 | ★ `callisto.webp` | [Galileo, global colour, PIA03456](https://images.nasa.gov/details/PIA03456) | Public domain | NASA/JPL/DLR / Galileo, public domain | 740 × 753 | 0 |
| 61 | `callisto-2.webp` | [Voyager 2, false colour, 7 Jul 1979, PIA00457](https://images.nasa.gov/details/PIA00457) | Public domain | NASA/JPL / Voyager 2, public domain | 800 × 800 | 3 |

### Rhea

Tom, 2026-12-07: 'Go' (the next Saturn moon after the Jovian four). NASA images; both are Cassini black and white, the second cropped round the disc, then letterboxed to 16:10.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 62 | ★ `rhea.webp` | [Cassini, "Resplendent Rhea", 2006, PIA08307](https://images.nasa.gov/details/PIA08307) | Public domain | NASA/JPL/Space Science Institute / Cassini, public domain | 487 × 494 | 0 |
| 63 | `rhea-2.webp` | [Cassini, "Rhea Day in the Sun", PIA17155](https://images.nasa.gov/details/PIA17155) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 765 × 765 | 3 |

### Dione

Tom, 2026-12-07: 'Go' (the Saturn moons one by one). NASA images, Cassini black and white, letterboxed to 16:10.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 64 | ★ `dione.webp` | [Cassini, "Recalling Voyager", 2010, PIA12729](https://images.nasa.gov/details/PIA12729) | Public domain | NASA/JPL/Space Science Institute / Cassini, public domain | 365 × 365 | 1 |
| 65 | `dione-2.webp` | [Cassini, "Dione with Rings and Shadows", 2015, PIA17200](https://images.nasa.gov/details/PIA17200) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 1024 × 1024 | 3 |

### Enceladus

Tom, 2026-12-07: 'Lets go to enceladus (with the geysers)'. NASA images, Cassini black and white, letterboxed to 16:10.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 66 | ★ `enceladus.webp` | [Cassini, "Fountains of Enceladus", backlit, 2005, PIA07758](https://images.nasa.gov/details/PIA07758) | Public domain | NASA/JPL/Space Science Institute / Cassini, public domain | 1019 × 863 | 1 |
| 67 | `enceladus-2.webp` | [Cassini, "Dichotomy", 2017, PIA20524](https://images.nasa.gov/details/PIA20524) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 1020 × 1020 | 2 |

### Mimas

Tom, 2026-12-07: 'Triton, Mimas, Charon'. NASA images, Cassini black and white, letterboxed to 16:10.

| # | Our file | Photo | Licence | Credit line | Source size | After |
|---|---|---|---|---|---|---|
| 68 | ★ `mimas.webp` | [Cassini, "Flying by the Death Star", 2010, PIA12570](https://images.nasa.gov/details/PIA12570) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 2000 × 2000 | 2 |
| 69 | `mimas-2.webp` | [Cassini, "Oblate Mimas", 2009, PIA11642](https://images.nasa.gov/details/PIA11642) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 537 × 517 | 4 |

### Miranda

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 36 | ★ `miranda.webp` | [Voyager 2 mosaic, 24 Jan 1986, PIA18185](https://commons.wikimedia.org/wiki/File:Miranda.jpg) | Public domain | NASA/JPL-Caltech / Voyager 2, public domain | 571 × 574, 0.06 MB | 0 |
| 37 | `miranda-2.webp` | [Verona Rupes, PIA00044](https://commons.wikimedia.org/wiki/File:Miranda_scarp.jpg) | Public domain | NASA/JPL / Voyager 2, public domain | 1016 × 1002, 0.08 MB | 2 |
| 38 | Alt | [Inverness Corona and the chevron](https://commons.wikimedia.org/wiki/File:InvernessCorona.png) | Public domain | NASA / Voyager 2, public domain | 1000 × 1000, 0.6 MB | 2 |

### Phobos

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 39 | ★ `phobos.webp` | [MRO HiRISE, colour, 23 Mar 2008, PIA10368](https://commons.wikimedia.org/wiki/File:Phobos_colour_2008.jpg) | Public domain | NASA/JPL-Caltech/University of Arizona / MRO HiRISE, public domain | 3500 × 3300, 2.9 MB | 2 |
| 40 | `phobos-2.webp` | [Mars Express HRSC: Phobos over Mars's limb, 22 Jan 2007](https://commons.wikimedia.org/wiki/File:Phobos_over_Mars%27_limb_by_HRSC.jpg) | CC BY-SA 3.0 IGO (ESA) | ESA/DLR/FU Berlin (G. Neukum), CC BY-SA 3.0 IGO | 1461 × 2268, 0.4 MB | 0 |
| 41 | Alt | [Perseverance sees Phobos cross the Sun, 2 Apr 2022](https://commons.wikimedia.org/wiki/File:Phobos_solar_eclipse_-_Perseverance_Sol_397_%2853249585936%29.jpg) | CC BY 2.0 | NASA/JPL-Caltech/ASU, processed by semeion.photo, CC BY 2.0 | 755 × 755, 0.07 MB | 3 |

### Triton

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 42 | ★ `triton.webp` | [Voyager 2 mosaic, 25 Aug 1989, PIA00317](https://commons.wikimedia.org/wiki/File:Triton_moon_mosaic_Voyager_2_%28large%29.jpg) | Public domain | NASA/JPL/USGS / Voyager 2, public domain | 4700 × 4700, 12.7 MB | 0 |
| 43 | `triton-2.webp` | [Dark plume streaks on the south polar cap, PIA14449](https://commons.wikimedia.org/wiki/File:Triton%27s_Volcanic_Plumes_%28PIA14449%29.jpg) | JPL image policy: free use, credit | NASA/JPL / Voyager 2 | 900 × 1558, 0.2 MB | 2 |

### Charon

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 44 | ★ `charon.webp` | [New Horizons, enhanced colour: the red cap, 14 Jul 2015](https://commons.wikimedia.org/wiki/File:Charon_in_Enhanced_Color.jpg) | Public domain | NASA/JHUAPL/SwRI / New Horizons, public domain | 2000 × 2000, 0.3 MB | 2 |
| 45 | `charon-2.webp` | [The discovery image, June 1978](https://commons.wikimedia.org/wiki/File:Charon_Discovery.jpg) | Public domain | U.S. Naval Observatory, public domain | 1416 × 1072, 1.0 MB | 4 |

### Titan

| # | Our file | Photo (Commons) | Licence | Credit line | Commons size | After |
|---|---|---|---|---|---|---|
| 46 | ★ `titan.webp` | [Cassini, natural colour, PIA14602](https://commons.wikimedia.org/wiki/File:Titan_in_true_color.jpg) | Public domain | NASA/JPL-Caltech/Space Science Institute / Cassini, public domain | 600 × 600, 0.3 MB | 1 |
| 47 | `titan-2.webp` | [Huygens on the ground, 14 Jan 2005, PIA07232](https://commons.wikimedia.org/wiki/File:Huygens_surface_color.jpg) | Public domain | ESA/NASA/JPL/University of Arizona / Huygens, public domain | 314 × 628, 0.08 MB | 4 |
| 48 | Alt | [Sun glint on a northern sea, Cassini VIMS, PIA18433](https://commons.wikimedia.org/wiki/File:Sunglint_on_a_Hydrocarbon_Lake_%28PIA18433%29.jpg) | Public domain | NASA/JPL-Caltech/University of Arizona/University of Idaho / Cassini, public domain | 640 × 640, 0.1 MB | 2 |

## 3. Far worlds: no photo of the planet exists

No camera resolves these planets. Star Chart's rule (Tom, 2026-11-24): where no picture of the object exists, an artist's impression of the same kind of object stands in, and its alt text says so.

| # | World | File (Commons) | Licence | Commons size |
|---|---|---|---|---|
| 49 | KELT-9b | [Artist's concept, NASA/JPL-Caltech, PIA21472](https://commons.wikimedia.org/wiki/File:PIA21472_-_Hottest_Hot_Jupiter_Animation_%28Artist%27s_Concept%29,_Figure_1.jpg) | Public domain | 5120 × 2880, 1.2 MB |
| 50 | TrES-2b | [Real: TrES-2 in Kepler's first-light image, April 2009](https://commons.wikimedia.org/wiki/File:Kepler_First_Light_Detail_TrES-2.jpg) | Public domain (NASA/Ames/JPL-Caltech) | 492 × 493, 0.05 MB |
| 51 | TrES-2b | [Real data: the TrES-2A light curve](https://commons.wikimedia.org/wiki/File:TrES-2ALightCurve.png) | CC BY-SA 4.0 (PopePompus) | 1500 × 975, 0.5 MB |
| 52 | TrES-2b | [Artist's impression, David A. Aguilar (CfA)](https://commons.wikimedia.org/wiki/File:TrES-2b.jpg) | CC BY-SA 3.0 | 3000 × 3000, 2.9 MB |
| 53 | LTT 9779b | [Real data: the TESS light curve (ExoMAST)](https://commons.wikimedia.org/wiki/File:Ltt_9779b.png) | Public domain (NASA) | 1350 × 375, 0.15 MB |
| 54 | WASP-12b | [Artist's concept: the star pulls gas off the planet, Hubble 2010](https://commons.wikimedia.org/wiki/File:WASP-12b_%28NASA%29.jpg) | Public domain (NASA) | 3000 × 2400, 0.8 MB |
| 55 | WASP-12b | [Artist's impression: the pitch-black planet, Hubble 2017](https://commons.wikimedia.org/wiki/File:The_Pitch-Black_Exoplanet_WASP-12b.jpg) | CC BY 4.0 (NASA, ESA, G. Bacon, STScI) | 4000 × 3200, 1.5 MB |

Three ways, for Tom to pick:

| Way | What each far world gets |
|---|---|
| A | The toy shot only |
| B | The toy shot and the real thing where it exists: TrES-2 in Kepler's first light (50), the LTT 9779b TESS light curve (53). KELT-9b and WASP-12b get the toy shot only. |
| C | B, plus one artist's impression each, its alt text and credit marked "artist's impression": KELT-9b (49), TrES-2b (52), WASP-12b (54 or 55) |

Far worlds get no photo intro: no probe took one.

## 4. Photo intros

### The reading (to confirm with Tom)

1. The glide in starts on the ★ photo, full screen, with the look of the camera that took it on.
2. The toy's globe sits under the photo, framed to match: the same size, place and phase.
3. A slow mask releases the photo onto the live toy.
4. The camera look eases off to the toy's own look.
5. This replaces First light (`planetarium/src/view/firstlight.ts`). Earth and the Blue Marble come first, then one world at a time.

### The map

| World | ★ Intro photo | Camera look | Look in `shared/probecam` |
|---|---|---|---|
| Earth | The Blue Marble (1) | Apollo Hasselblad on Ektachrome | New: a `shared/` bean and Tom's yes first |
| Moon | Luna 3 far side (5) | `luna3` | Built |
| Mercury | MESSENGER colour (8), or Mariner 10 (10) | MESSENGER MDIS, or `mariner10` | MDIS is new; Mariner 10 is built |
| Venus | Mariner 10 UV (11) | `mariner10`, band `uv` | Built |
| Mars | Viking 1 Orbiter mosaic (14) | `viking` | Built |
| Jupiter | Voyager 1 full disc, 1979 (18a; Tom's pick, 2026-12-07) | `voyager` | Built |
| Saturn | Cassini 2004 (22) | `cassini` | Built |
| Uranus | Voyager 2 (25) | `voyager` | Built |
| Neptune | Voyager 2 (27) | `voyager` | Built |
| Pluto | New Horizons true colour (30) | `lorri` | Built; LORRI is grey, the colour came from Ralph |
| Io | Galileo (33) | `galileo` | Built |
| Miranda | Voyager 2 (36) | `voyager` | Built; the source is 571 px |
| Phobos | HiRISE colour (39) | HiRISE, or `moc` as the nearest | HiRISE is new |
| Triton | Voyager 2 (42) | `voyager` | Built |
| Charon | New Horizons enhanced colour (44) | `lorri` | Built; grey, as Pluto |
| Titan | Cassini natural colour (46) | `cassini` | Built; the source is 600 px |

## 5. Size

Planetarium's own files are 9.78 MB today (`git ls-files`), near the top of the S tier (7.5 to 10 MB). `maps/` is 9.1 MB of it.

| Part | Files | Size |
|---|---|---|
| Article photos | 33 at 480 × 300, in | 0.20 MB (at most 7 KB each; Aldrin 16 KB, Charon's plates 8 KB) |
| Toy shots | 14 at 480 × 300, at most 3 KB, in: one per built body (Pluto, Io, Miranda, Phobos, Triton and Charon are not built yet) | 0.04 MB |
| Intro photos, streamed | 16 from Commons at 1920 px (the Blue Marble is 0.81 MB); Commons sends CORS, so each loads as a texture | 0 MB local |
| Intro photos, local (not proposed) | 16 at 1280 px WebP | About 1.9 MB |

With the article copies, the toy shots and the other work since, Planetarium's own files are 10.18 MB (2026-12-07), over the S tier top. Three ways:

1. Tom accepts about 10.2 MB.
2. Tighter copies: photos at most 5 KB (the dither hides the detail): about 0.22 MB, so about 10.0 MB.
3. Local toy shots only. The article dithers the streamed `full` copy. That is a change in `shared/catalog/article.ts`: a `shared/` bean and Tom's yes.

The intro photo streams in when Tom picks a world, during the glide. If it is late, the intro runs without the photo.

## 6. Open items

- Earth's article says Artemis II's "Hello, World" was taken on 3 April 2026. NASA's file (art002e000192) gives 2 April 2026, about 19:20. Check before the credit goes in.
- Three ★ sources are small for a full screen: Jupiter (400 px), Titan (600 px), Miranda (571 px). The camera look hides some of it.
- Venera 9 (12) is a wide strip, 1600 × 335. Its 480 × 300 copy is a crop.
- The article frame crops each photo to 16:10 from the centre. The Aldrin photo (6) loses his helmet that way, so its local copy is cropped from the top and it streams no large copy.
- Titan's Huygens photo (47) is 314 px wide, under 480. Its copy is upscaled; the Sun glint (48) is the spare.
