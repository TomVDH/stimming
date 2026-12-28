---
# stimming-pkdx
title: 'Sonder: measure and reduce the cost of neighbouring apartments in the city trial'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:03:38Z
updated_at: 2026-12-28T08:25:31Z
parent: stimming-msj1
---

Tom approved proceeding to the neighbours after the main tower comparison. Shader bench report (stimming-sluc): reuse the mesh adapter on feature/stimming-yk9o only. No production renderer, control or lighting changes.

- [x] Audit room addresses and geometry across all visits.
- [x] Extend the experimental comparison to nearby towers and measure GPU cost.
- [x] Verify image fidelity, tests and memory on the two backends.

The four-tower test checks all five visits. The main tower has drawn frames. The other towers use the shell record to locate the main window, even when a side or dining window owns the room. Book IDs fit in half floats. Mixed-use glass retains the shop and office shaders.

## WebGPU measurements

Visit 0, 469 + 350 + 280 + 524 = 1,623 furnished rooms. Render one visibility buffer for the selected towers, then draw the full city with mirror, weather and post. Cull the furniture in each tower's local coordinates. Alternate the original, main hybrid and four-tower hybrid. Reverse the order in the second pass. Two warmups per group. Every timed draw includes recording the opaque surfaces for the hybrid and waiting for GPU completion. The initial build and the first focus on a floor band are outside steady frame times.

Medium at 1188×1261, three groups of five measured draws per mode and pass. For this run only, hold the post clock fixed during draw() so moving grain cannot mask a change. Measure time with the real clock outside draw(). Each pair is ms per frame. The final two columns are mean absolute RGB differences over the full frame, out of 255. Extra memory reported at the end of the run: 81.3 MiB. Build: 559 ms.

| View | Original | Main | Four | Original vs four | Main vs four |
|---|---|---|---|---:|---:|
| Tight | 41.3/42.1 | 13.6/14.4 | 14.1/14.2 | 0.018 | 0 |
| 560 mm | 48.0/52.2 | 17.1/20.0 | 17.7/20.9 | 0.050 | 0 |
| 250 mm | 60.8/61.0 | 24.4/24.2 | 25.1/23.7 | 0.218 | 0 |
| Wide | 43.1/42.6 | 32.3/31.3 | 25.2/24.4 | 0.141 | 0.043 |
| Street | 31.6/30.8 | 21.8/21.6 | 19.8/19.6 | 0.088 | 0.013 |

High, 1620×1720, three groups of six per mode, moving grain. With higher machine load, the wide view took 89.9/91.2 ms original, 68.0/69.5 main, 52.3/51.3 four. Street took 66.2/59.1, 41.5/41.7, 39.8/36.0. Extra memory at the end: 96.1 MiB. The 560 mm run varied by over 10%. A separate shorter run at higher load had the same wide ordering but noisy street timings. Discarded a further run when the view changed. Compare only within a run. Wide misses the High target of 16.7 ms.

## WebGL2 measurements

`tests/sonder-city.html?gl`, Medium, 1188×1261, visit 0, four groups of six draws per mode and pass. 627 ms build, 76.4 MiB extra GPU memory sampled after draws. Moving grain. The last column compares all four against the original. All four towers restored their original materials.

| View | Original | Main | Four | RGB difference |
|---|---|---|---|---:|
| Tight | 169.4/177.8 | 130.8/134.9 | 120.5/135.7 | 0.598 |
| 560 mm | 217.3/239.1 | 164.8/179.0 | 162.0/190.9 | 0.625 |
| 250 mm | 292.8/264.1 | 216.4/195.4 | 215.5/195.6 | 0.785 |
| Wide | 130.8/139.3 | 117.4/121.0 | 105.5/114.0 | 0.727 |
| Street | 108.1/104.3 | 101.4/88.4 | 91.7/85.2 | 0.713 |

All wide pairs agreed within 10%. Some tighter views and the main-only street view varied more. WebGL2 is still slow. The first standard bench on WebGL2 took over three minutes on this machine. The timing comparison follows it.

## Full WebGPU test page

`tests/sonder-city.html?gpu`, Medium at 1188×1261, visit 0. Four groups of six per mode, moving grain and normal clock. 918 ms build, 81.3 MiB extra GPU memory sampled after draws. The test page reports the largest increase sampled after the frame captures. These estimates exclude the CPU-side meshes and the first detail build time. Original vs four in the last column.

| View | Original | Main | Four | RGB difference |
|---|---|---|---|---:|
| Tight | 46.8/44.0 | 15.9/14.8 | 15.3/13.7 | 0.599 |
| 560 mm | 52.6/53.4 | 18.9/19.4 | 19.8/18.0 | 0.626 |
| 250 mm | 61.7/58.3 | 23.5/24.6 | 22.4/24.2 | 0.807 |
| Wide | 46.1/48.1 | 33.4/36.3 | 24.7/24.9 | 0.789 |
| Street | 49.6/43.9 | 40.2/37.4 | 35.9/31.3 | 0.763 |

Wide medians agreed within 10%. Tight and street were noisier. Repeated High in the fixed frame at 1620×1720. Extra 96.1 MiB, 489 ms build. Wide was very noisy at 146.4/69.0 original, 79.2/48.1 main, 74.9/33.5 four. The four-tower street view took 26.2/26.9 and tight took 27.9/24.1. Restored the original quality setting and materials.

A longer High wide-only comparison in the fixed frame used 12 groups of six draws per mode per pass (72 measurements per median). Original 65.4/63.4 ms. Main only 44.4/43.9 ms. All four 32.8/32.8 ms. All pairs agreed within 10%. Extra memory 91.2 MiB at this single view. Full-frame mean RGB difference 0.777/255 including grain. The quality choice was held in the frame and restored. This does not establish sustained rates during play.

## Summary of Changes

The comparison uses the book's room IDs and one shared furniture buffer across the four nearby towers. Each follows its own turn, position, visibility and floor bands. The QA page compares all three modes on the five existing views. Production Sonder is unchanged. The largest repeatable gain from the neighbours is at 71 mm. Geometry and contacts increase GPU memory use, and the High wide view remains over 16.7 ms.

116 Node tests passed, 8 existing TODOs. All 12 seed 7 lighting regions and 10 cushion probes passed on each backend after the change. The new trial and surface modules passed targeted type checks. Checking spike-tower.js also reports existing errors in shared/stim.ts and sonder/van-bay-shape.js. Script parsing and diff checks passed. The only missing browser resource seen in the test run was favicon.ico. SSH still fails for uid 501 and HTTPS cannot resolve github.com.

NEXT: Review the experimental comparison with Tom before considering a production change. Check sustained performance and device memory separately. The shared PR is pending GitHub access.
