---
# stimming-tc8r
title: 'Border Run: Brussels as a city'
status: completed
type: task
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T08:21:00Z
updated_at: 2026-12-14T20:12:18Z
parent: stimming-obhy
---


Tom, 2026-11-30: Brussels reads as countryside after stage 2; filed for later ("file beans for future work").

Why: the engine draws a building as a city block (kind 2, three to five floors, flat or mansard roofs) only where s < 5500 (the terminus city) or a mapped height passes 14 m. Elsewhere an unknown height becomes a house of one and a half or two floors. Brussels has 88,186 OSM buildings on the window side, only 2,389 with a height or levels. The bake (buildings.py) shares one target of 15,000 records over the whole line, so Brussels keeps few.

Started approach (reverted, unverified; the diff below):
- buildings.py: config.buildings.cities, [from, to, most kept] in route metres. A city keeps its bigger blocks as the terminus city does, with its own budget; route.json gains cities: [from, to].
- houses.ts: kind 2 where inCity(s): s < 5500, or inside a route.json city.
- benelux config: cities [[186000, 196000, 5000]].
- Note: more buildings move the seeded random stream for every later module in Border Run.

- [x] Rebake buildings with the Brussels city; check the count and frame time (2,496 more, the old 14,877 records unchanged; frame time needs a visible pane)
- [x] Brussels blocks in the engine (kind 2 in the city range)
- [x] Night: a sodium glow on the low sky and cloud over Brussels (ride.json cities; Tom chose it over a point-light field, which the near trees and houses hid)
- [x] Ground in the city: no farm fields or grass; the photo's paving and track bed show up to the line, and stay on through the loop's last 3 km (the town map undercounts Brussels, so the city span sets it)
- [x] Tom judges it live (Tom, 2026-12-06: yes)

```diff
diff --git a/benelux/bake/config.json b/benelux/bake/config.json
index 9c2110b1..dabab6ff 100644
--- a/benelux/bake/config.json
+++ b/benelux/bake/config.json
@@ -189,5 +189,14 @@
         145000
       ]
     }
-  ]
+  ],
+  "buildings": {
+    "cities": [
+      [
+        186000,
+        196000,
+        5000
+      ]
+    ]
+  }
 }
diff --git a/trainride/bake/buildings.py b/trainride/bake/buildings.py
index 8808eb6f..e5e41aee 100644
--- a/trainride/bake/buildings.py
+++ b/trainride/bake/buildings.py
@@ -3,7 +3,8 @@
 Reads raw/grid.npz and raw/osm/buildings (osm.py). Each record: s along the line (u16, steps of bs metres), t out from it (u16, decimetres),
 across and along the ridge (quarter metres), height (quarter metres, 0 unknown), ridge heading (0 to pi in 256 steps).
 The city round the terminus keeps its bigger blocks; elsewhere a share survives, so the land leads.
-config.buildings: {city: route metres the terminus city reaches (5500), target: most records kept (15000)}.
+config.buildings: {city: route metres the terminus city reaches (5500), target: most records kept (15000),
+cities: more cities, [from, to, most kept] in route metres}. route.json gains cities: [from, to] each.
 """
 import json, math, random
 import numpy as np
@@ -80,11 +81,19 @@ yaw = np.mod(np.arctan2(wx, wz), np.pi)
 area = L1 * L2
 ok = (err < 30) & (t > 22) & (t < 4500) & (L1 > 4) & (L2 > 3)
 city = B.get('city', 5500)
+# More cities along the line: [from, to, most kept] in route metres; each keeps its blocks as the terminus city does.
+cities = B.get('cities', [])
+inc = np.zeros(len(s), bool)
+for a, b, _ in cities: inc |= (s >= a) & (s < b)
 # The city keeps its bigger blocks, but not the ones crowding the line; elsewhere a third survive near.
-p = np.where(s < city, np.where(area > 120, 0.75, 0.2) * (t >= 45), np.where(area > 70, 0.36, 0.1) * np.where(t < 600, 0.7, np.where(t < 1500, 1.0, 0.7)))
+p = np.where((s < city) | inc, np.where(area > 120, 0.75, 0.2) * (t >= 45), np.where(area > 70, 0.36, 0.1) * np.where(t < 600, 0.7, np.where(t < 1500, 1.0, 0.7)))
 p = p * ok
+# Each city has its own budget; the rest of the line shares the target.
+for a, b, most in cities:
+    m = (s >= a) & (s < b)
+    if p[m].sum() > most: p[m] *= most / p[m].sum()
 target = B.get('target', 15000)
-if p.sum() > target: p *= target / p.sum()
+if p[~inc].sum() > target: p[~inc] *= target / p[~inc].sum()
 random.seed(7)
 keep = np.array([random.random() < q for q in p])
 print('kept', int(keep.sum()), 'in the city', int((keep & (s < city)).sum()), 'with height', int((keep & (H > 0)).sum()), 'median err', round(float(np.median(err[ok])), 2))
@@ -100,5 +109,6 @@ rec[:, 6] = np.clip(np.round(H[k] * 4), 0, 255)
 rec[:, 7] = np.clip(np.round(yaw[k] / np.pi * 256), 0, 255)
 rec.tofile(toy / 'buildings.bin')
 meta = json.loads((toy / 'route.json').read_text()); meta['bs'] = bs
+if cities: meta['cities'] = [[a, b] for a, b, _ in cities]
 (toy / 'route.json').write_text(json.dumps(meta, ensure_ascii=False))
 print(f'buildings.bin {rec.nbytes / 1e6:.2f} MB, step {bs} m')
diff --git a/trainride/src/props/houses.ts b/trainride/src/props/houses.ts
index f3a72d9e..c18e615f 100644
--- a/trainride/src/props/houses.ts
+++ b/trainride/src/props/houses.ts
@@ -11,13 +11,16 @@ import { HIDE, PW, joinParts, placer, propMesh } from './kit.ts';
   // Each has its real place, footprint and heading; a share survive, so the land leads.
   // Each record's route metre counts in steps of bs metres (route.json); absent, 1.2 m.
   const B = ROUTE.bld, n0 = B.length / 8, places = ROUTE.meta.places.filter(p => p[2] !== 'c'), BS = ROUTE.meta.bs ?? 1.2;
+  // The terminus city, and any more cities the bake lists.
+  const CITIES = ROUTE.meta.cities ?? [];
+  const inCity = (s: number) => s < 5500 || CITIES.some(([a, b]) => s >= a && s < b);
   const n = n0 + places.length, d = new Float32Array(n * 4), at = new Float32Array(PW * Math.ceil(n / PW) * 4);
   for (let i = 0; i < n0; i++) {
     const o = i * 8, s = (B[o] | B[o + 1] << 8) * BS, t = (B[o + 2] | B[o + 3] << 8) / 10;
     let w = B[o + 4] / 4, l = B[o + 5] / 4, yaw = B[o + 7] / 256 * Math.PI;
     const h = B[o + 6] / 4, area = w * l;
     // Kind 2 is a city block, 1 a barn or hall, 0 a house.
-    const kind = (s < 5500 && (area > 160 || h > 11)) || h > 14 ? 2 : area > 450 && (h === 0 || h < 10) ? 1 : 0;
+    const kind = (inCity(s) && (area > 160 || h > 11)) || h > 14 ? 2 : area > 450 && (h === 0 || h < 10) ? 1 : 0;
     // H is the eaves height. A mapped height counts the roof, so a house loses it.
     // Unknown heights: blocks three to five floors; houses one and a half or two.
     const H = h ? (kind === 2 ? h * 0.8 : Math.max(3.4, h * 0.8 - 2.5))
diff --git a/trainride/src/route/types.ts b/trainride/src/route/types.ts
index 24e58cf7..926e8850 100644
--- a/trainride/src/route/types.ts
+++ b/trainride/src/route/types.ts
@@ -18,6 +18,8 @@ export interface RouteMeta {
   aer?: [number, number];
   // The building records' route-metre step; absent, 1.2 m.
   bs?: number;
+  // More cities along the line, [from, to] in route metres: their buildings are city blocks.
+  cities?: [number, number][];
 }
 
 // tunnels.json: start and end in route metres, and the name.
```

## Summary of Changes

- Buildings (71a0ce6d): buildings.py takes config.buildings.cities; Brussels, 186 to 196 km, keeps 2,496 more buildings, and its bigger ones stand as blocks. The new records draw from their own random stream, so the rest of the line is unchanged.
- Night (87838ba8): ride.json cities; a warm glow on the low sky and cloud over the nearest city. A point-light field was tried first and dropped: the near trees and houses hid it.
- Ground (bc409e56): inside a city the photo's paving and track bed reach the line, the photo stays on through the loop's last 3 km, no farms are invented, and the paving is duller.
- Train Ride lists no cities and keeps its pixels.
