---
# stimming-588c
title: OPTICS · More probe cameras, from every agency
status: draft
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T06:15:42Z
updated_at: 2026-12-14T20:13:25Z
parent: stimming-epwx
---


Tom, 2026-12-07: 'perhaps we can expand probe optics that may not necessarily pertain to these missions -- like chinese, indian, ESA and japanese craft'.

Today: 21 cameras, 19 American and 2 Soviet. Gaps: Mercury has only Mariner 10; Pluto only LORRI (black and white).
Per camera: research the real camera (detector, filter wheel, its signature look: colour, grain, compression, scan lines); a look in shared/probecam.ts; its wheel in planetarium/src/ui/lineup.ts (WHEEL, HERE); a silhouette (tools/probesil.sh, or drawn as an SVG, stimming-1pa2); credits; Tom judges live.
Cost guide (Sonnet): about $3 to $5 per camera plus $1 to $2 for its silhouette; batch 1 (9 cameras) about $35 to $60; the per-world tray about $5 to $8.

- [ ] Tom picks batch 1
- [ ] Tom's yes for probecam.ts edits

Rules: read AGENTS.md, docs/standards/code.md; shared/probecam.ts is shared (Tom's yes per batch, rule 3); one camera per session; Tom judges each look live at http://localhost:8001/planetarium/; never start a server or Playwright; commit via tools/commit.sh with --hunks where others have uncommitted work; credits in CREDITS.md; no em dashes.
