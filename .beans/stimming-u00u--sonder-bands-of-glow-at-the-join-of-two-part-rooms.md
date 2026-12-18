---
# stimming-u00u
title: 'Sonder: bands of glow at the join of two-part rooms'
status: todo
type: bug
priority: high
created_at: 2026-12-17T23:56:08Z
updated_at: 2026-12-17T23:56:08Z
parent: stimming-msj1
---

Tom, 2026-12-17: "we get glitchy ful lbands of glow still".

Cause, proven in the Browser pane: `rmRoom` in shared/megacity/near/rooms.js. In a room with two parts, a pane reaches past the join. The ray starts outside its own box, `rmExit` returns a negative distance, and `exp(q.z * 0.7)` blows up to the clamp of 12. Bloom makes the band. It stands at the join on every floor (point tower: face 2, between columns 6 and 7 of the slot), in the light and the full shader.

Fix, tested at run time on that face in both shaders (bright pixels 4035 to 72 and 66; the rest are lamps), also at 24 degrees either way in the light one. In the `if (wing)` block: when `p` is outside its own box and inside the other part's, start from the other part.

```glsl
bool inW = inWing;
vec3 o0 = inWing ? lo2 : lo, o1 = inWing ? hi2 : hi, a = inWing ? lo : lo2, b = inWing ? hi : hi2;
if (!(all(greaterThanEqual(p.xz, o0.xz)) && all(lessThanEqual(p.xz, o1.xz))) && all(greaterThanEqual(p.xz, a.xz)) && all(lessThanEqual(p.xz, b.xz))) {
  vec3 s0 = o0, s1 = o1; o0 = a; o1 = b; a = s0; b = s1; inW = !inW;
}
t = rmExit(p, d, o0, o1, n);
vec3 e = p + d * t;
atWing = inW;
// then the old test, with: t = rmExit(p, d, a, b, n); atWing = !inW;
```

- [ ] Tom's yes for the shared edit
- [ ] Edit rooms.js; bump `rooms-near-N` and `rooms-lite-N`; check sonder/sheet-patch.js
- [ ] Check all five tower kinds and the imported tower from each side

Load, measured the same day (cold full shader, hidden pane, RTX 3070): 22.8 and 24.3 s; stimming-nb95 recorded 14.8 s. The main thread kept running through it (longest gap 63 ms). The first draw of the full rooms took 302 ms. `focusAim` in sonder/main.js casts a ray five times a second; one ray costs about 14 ms. Tom's freeze or crash was not reproduced.
