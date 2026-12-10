---
# stimming-ru9t
title: 'Accesslab: align type sandbox cards and audit typography'
status: completed
type: feature
priority: normal
created_at: 2026-12-02T06:49:13Z
updated_at: 2026-12-05T20:15:00Z
---

Finish the Font Forge card and typography follow-up.

- [x] Verify Gemini's pending card and help changes against production
- [x] Align the sandbox card shade with production
- [x] Audit typography consistency and record recommendations
- [x] Answer the early Volvo V40 dashboard font question
- [x] Add Handel Gothic D Light and a V40 Dash preset to Font Forge
- [x] Add a thinner, 7% narrower Handel trial derivative
- [x] Cover tray names, titles, group heads, and arrows with Font Forge roles
- [x] Limit Handel trials to numerals and numeric punctuation
- [x] Add an independent Handel numbers mode to Font Forge
- [x] Cover the shared object tray, including Galaxy and mobile
- [x] Add independent text-edge and icon-edge switches
- [x] Keep ? under icon edge and preserve unedged SVG weight
- [x] Trim redundant font families and presets from Font Forge
- [x] Organize typography by titles, body, labels, info spans, and exceptions
- [x] Add five curated role palettes
- [x] Simplify the drawer and restrict Handel to its exception toggle
- [x] Record button font practice
- [x] Run build, type checks, and relevant tests
- [x] Refine icon edging without changing the approved text edge
- [ ] In-app browser check with Tom

## Typography audit

- Keep B612 for prose and headings, Iosevka Term Slab for controls and machine labels.
- Star Chart's Caption card and annex headings are deliberate exceptions.
- Font Forge trials do not set production typography.
- Consolidate duplicate B612 and Iosevka font declarations in a separate maintenance bean.
- Review 7.5 to 9 px footer labels and their contrast before changing more sizes.
- Corrected docs that gave bar controls the wrong size and toy labels the wrong family.
- Early Volvo dashboard lettering is closest to Handel Gothic, possibly Volvo-modified, not Volvo Broad.

## Control copy levels

1. Bar controls: Iosevka 800, 14 px, uppercase.
2. Sheet titles and group headings: B612 700, 11 px, uppercase.
3. Options and help rows: 13 px, uppercase; help quips stay B612 400, 15 px, sentence case.
4. Tray object title: Iosevka 800, 24 to 36 px, uppercase.
5. Tray group name: B612 700, 9 px, uppercase, 0.22 em tracking.
6. Tray tile name: Iosevka 800, 10.5 px, uppercase.
7. Tray description: B612 500, 14 px, 13 px on mobile.
8. Dev rows and metadata: 10 to 12 px by role.

Galaxy uses the same shared ribbon tray as Star Chart. No separate legacy object menu remains in this revision. Mobile uses the same tray with an 80 px preview well and 20 px minimum preview.

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (merge fdbb242). Any open live check moved to stimming-yg2v.
