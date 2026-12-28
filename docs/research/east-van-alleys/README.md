# East Van alleys: research

Made 2026-12-25 for East Van's View (bean `stimming-fyt4`). Kept for Tom's photography project on the alleys of East Van.
Area: Main Street to Boundary Road, the inlet to the river.

## Files

| File | What |
|---|---|
| `index.html` | The full index with its map: 3,011 alley blocks, each with a number. It opens with no network |
| `index.csv` | The same index as a spreadsheet, with empty columns for visits, light, photos and notes |
| `index.kml` | The same index for Google Earth or a phone map |
| `alleys.csv` | The raw map segments over 40 m. The calendar reads it |
| `spots.gpx` | The 24 best views of downtown, for a phone map. Each has its bearing and its sunset dates |
| `calendar.html` | 2027, one row for each Saturday: alleys that line up with the low sun, with times |
| `calendar.ics` | The same times for a phone or desktop calendar |
| `what-stands-in-a-lane.md` | Notes from Street View: garages, houses, plants, vehicles and junk in five residential lanes |
| `eastvan/spike-vista.html` | The same 24 on a map, with what each one sees |
| `eastvan/spike-map.html` | The region from above, with the peaks |

## Facts

| | |
|---|---|
| Alleys | 2,472 map segments, about 385 km. A long alley can be two or more segments |
| Direction, by length | East-west 54%, north-south 30%, other 16% |
| Steeper than 8%, over 80 m long | 46 segments |
| With a good view of downtown | 170 segments |
| Steepest over 100 m | McGill and Eton, Kootenay to Fellowes: 19% |

## Light

- East-west alleys point at 270 to 272°. The low sun shines straight down them about 23 to 27 March and 16 to 20 September: west in the evening, east in the morning.
- From the alley between Venables and Adanac, the sun sets behind downtown about 14 March to 25 April and 18 August to 29 September.
- North-south alleys get sun on both walls near midday, and point at the North Shore.

Dates assume a sun 1.5° over a flat horizon. They can be wrong by two or three days. Check the day with a sun app.

## Limits

- Calendar times are UTC-7 all year: British Columbia ended its clock changes in 2026.
- Morning sun counts from 3° up, because the hills east of 123° W are not in the height data.
- No trees, wires, parked cars or fences are in the data.
- Many low buildings use a default height, so a clear view can be blocked.
- Heights come from a 30 m grid. The grade of a short alley is rough.
- The data does not say what an alley looks like, how it is lit, or if it is private. `what-stands-in-a-lane.md` describes five.

## Make it again

1. `eastvan/bake/vista.mjs` finds the views.
2. `eastvan/bake/alleys.mjs` writes the alley list and the phone map.
3. `eastvan/bake/calendar.mjs 2028` writes the calendar for a year.
4. `eastvan/bake/index.mjs` writes the index. A number holds only while the map data stays the same: a new download can shift the numbers.

All need the raw inputs in `eastvan/bake/raw/`, which git ignores. Sources: `eastvan/CREDITS.md`.

## Licence

The lists come from OpenStreetMap: © OpenStreetMap contributors, ODbL 1.0. A published list or map needs that credit, and a published list keeps that licence. Photographs do not.
Heights: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
