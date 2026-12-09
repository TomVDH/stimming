---
# stimming-qlci
title: 'Triage: clear in-progress beans'
status: completed
type: task
priority: normal
created_at: 2026-12-09T00:24:28Z
updated_at: 2026-12-09T00:30:36Z
---

Identify which in-progress items can proceed or close safely, and rank the fastest closures.

## Summary of Changes

Triage of 155 in-progress beans at 2026-12-09 00:24 UTC. Three read-only checks covered all beans and verified load-bearing claims against git, toys.json, PR #134, and npm run check (98 projects, 0 errors).

Counts: 9 close-ready (one, stimming-y2i8, was already closed by another session), 64 actionable, 78 waiting on Tom, 3 blocked/umbrella, 1 stale tracking epic.

### Close now, administrative only
- stimming-ztl7: tick deepfield entry and PR #134 merge, both verified, then close.
- stimming-jin6: all checks done, Tom judged live, close.
- stimming-0u78: all MVP steps done, tile on child bean, close.
- stimming-t46p: typed arrays committed, splitplan clean, close; unblocks stimming-k9wn.
- stimming-e4d7: all icon rounds done, Tom picked, close.
- stimming-jqgg: reconcile stale checklist to rounds 1-4 and promotion, then close.
- stimming-4vft: all 19 fix pairs committed and pushed, close.
- stimming-jkga: all MVP steps done, slate true, toy doc exists, close.

### Cheapest work batch: 29 TypeScript ports
Only pane frame checks remain, except where noted. Run npm run build once, then one frame check per toy, tick, close.
- Frame check only: stimming-a3bw, 2q0f, y07l, r56g, qso4, ig0x, r7vd, lqzh, xcr9, 7ye8, 8ei6, bpht, 85gn, jcyn, 3fy9, au6i, 196b, ceug, rrei, 87iq, tqws, 62l2, 9zrg, 5ca5.
- Build/check first, then frame check: stimming-2u2w, pf8e, owsf, rlf7, f2vy.

### Next actionable, no new Tom approval needed
- stimming-1nhe: menu daily re-roll shipped; build and verify three views, close.
- stimming-z71j: Dial Re-roll restyle shipped; responsive pane check, close.
- stimming-k9c0: Star Chart tray portraits fixed; live/idle/reduced-motion check.
- stimming-sqiw: commit menu dial idle-blob preload fix, then Tom judges.
- stimming-e2iq: Planetarium highlight roll-off next.
- stimming-m52e: Planetarium host-star step 3.
- stimming-3kg4: Planetarium camera cuts QA suite.
- stimming-gew1: Beer port check, head-darkness delta, idle/reduced-motion QA.
- stimming-2dm2: Fruit slice device QA.
- stimming-ulkz: fix stackaudit sub-file import count.
- stimming-re1y: Salmon run stage 13.
- stimming-jgxb: brut icon polish.
- stimming-tmuk: cloud deck step 3.
- stimming-47vn: TV tree Scene 2 shrubs.
- stimming-ec8o: remaining Planetarium intro photos.
- stimming-ay6n: Jet hover perf Cut 1.
- stimming-jld0: Deep Field edge-ball framing bug.
- stimming-t8wg: Flare stack B4 ejecta.
- stimming-6iu3: Flare stack step 4 parts break off; dedupe shock ring with t8wg B6.
- stimming-llnv: Hydraulic press step 19.
- stimming-uo2p: daytime key-light comparison and docs.
- stimming-03qk: record 39/78 reviews done, continue remaining.
- stimming-i9j0: reconcile shipped scaffold, continue step 1 to 2.
- stimming-ekbw: Pop field visual QA, then Tom.
- stimming-irbk: Sorting palettes visual QA, then Tom; consider splitting tray work.
- stimming-c9dp: fix capture SETUP for 5 failing toys, capture stills.
- stimming-d4j8: Beer tray flipbook rework and Settings-Reset fix.
- stimming-cqe4: review Fireworks port diff against launch-split map.

### Waiting on Tom, batch these reviews
- Film shutter / Camera cards: stimming-ihkv, ks3c, wf1u, oij1, tcjx, scnk, mxyx, aj3d, a5vc, hku5, gm0v, qo8d, lql2, 12h6, gvxd, 2fyh, mai9, loyq, n0wg, 4gkf.
- Planetarium live review: stimming-q4zm, yynw, kpft, 84d3, s6b8, iuu5, z2kc, 6m5a, p7lf, qhbx, d0d4, oaq6, y2w2, aenj.
- Flare stack / icons / favicons: stimming-a21s, isxu, ixai, w0va, a6b7, x1vw, jqgg parent rounds, gy89.
- Shelf moves and captures: stimming-11zq, d2ti, ul6p, c5az, jm7i, fs0e, kdwr (confirm texture deferral), w7to.
- Hardware / Windows / perf: stimming-8aw6 (high priority), wudc, n4iu, b0ca, 2p8e, cw1a, ty63, 8k5s (paused), hbp7, g1wh, qm8w, 3h78, cqe4 plan decision.

### Blocked / umbrella
- stimming-k9wn: hard-blocked by t46p; closing t46p clears it. Some plan-doc work can proceed now.
- stimming-nps0: waits on todo children; those children are actionable.
- stimming-f492: space-band epic, 94 children, umbrella only.
- stimming-sdxy: tracking epic, work lives in child 03qk.

### Hygiene
- stimming-3h78 has unrelated review reports appended; its own spike deliverable is done, plan draft waits for Tom.
- Checklists lag shipped code in stimming-dx20, i9j0, 03qk, aenj, jld0, jm7i. Reconcile, but never tick a Tom-judges item without his verdict.
