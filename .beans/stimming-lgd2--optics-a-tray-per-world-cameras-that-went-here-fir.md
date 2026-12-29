---
# stimming-lgd2
title: 'OPTICS · A tray per world: cameras that went here first, All behind'
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T06:15:42Z
updated_at: 2026-12-14T20:13:29Z
parent: stimming-588c
---


With more cameras the Optics tray grows long again. planetarium/src/ui/bar.ts: on each world the tray lists the cameras in lineup.ts HERE[world] first; an 'All' tile opens the rest. Picking a world re-syncs the tray. Builds on stimming-wh6o (nested camera > filters). Tom judges live.

Rules: read AGENTS.md, docs/standards/code.md; shared/probecam.ts is shared (Tom's yes per batch, rule 3); one camera per session; Tom judges each look live at http://localhost:8001/planetarium/; never start a server or Playwright; commit via tools/commit.sh with --hunks where others have uncommitted work; credits in CREDITS.md; no em dashes.
