---
# stimming-m6yl
title: 'Fake Cash: Ella NZ$50 polymer note'
status: completed
type: task
priority: normal
tags:
    - toy:fakecash
created_at: 2026-12-15T20:35:42Z
updated_at: 2026-12-15T20:35:42Z
---

Tom, 2026-12-15: a new bill, Ella's NZ$50 polymer note (front and back images), PBR like the rest.

- [x] Front is Downloads/Ella_Dollars2.png, back is Ella_Dollars1.png (the files are named the other way round from how they were pasted); resized to 1500x720 WebP
- [x] Traced RGB masks at 750x360 (lossless WebP), as Peter's: R is the clear polymer window (the white window, one on each side), G is the foil hologram (bird, fern, window numerals, the fern and patch on the back), B is the numerals (the big 50, the white 50 on each side, the small 50s). Checked on overlays.
- [x] Registered as `ella` (polymer, no ellipse windows, window as the R mask, relief 0.55) in fakecash/src/bills.ts; eleven designs in the copy; bundle cache-buster to v18
- [x] tsc clean; loads, selects, inspects and flips in the pane with no console errors. The 3D look not seen (the pane window was not visible): Tom's eye.
- Size: bills folder 7.6 MB, plus 0.56 MB for the two images and masks (S-tier limit 10 MB).
- One note, two sides: Tom wrote "two new bills" and attached two images that are the front and the back of one note.
