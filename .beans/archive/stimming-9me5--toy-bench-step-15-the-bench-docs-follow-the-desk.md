---
# stimming-9me5
title: 'Toy bench step 15: the bench docs follow the desk'
status: completed
type: task
priority: normal
created_at: 2026-12-08T20:02:57Z
updated_at: 2026-12-08T21:07:20Z
---

Plan step 15 (docs/plans/toybench.md). Make the bench docs true after the redesign: TEMPLATE.md's export shape and panel API, accesslab/AGENTS.md's page count, the root AGENTS.md lab list, DESIGN.md's Lab Voice Rule, and docs/plans/annex.md's status and 'Annex tab' lines. Also fix the Export all lines that step 6 made false.

Done: TEMPLATE.md (export file name, mermaid, allRecords in the panel API, full records under `toys:` with `keepNull`, the desk handle); accesslab/AGENTS.md (five workbench pages, the `?` keys sheet); docs/plans/access.md (one Export all in More, the YAML row, the Feedback row); docs/inventory/schema.md (apply-inventory reads the desk bundle); AGENTS.md (inventorylab and annexlab redirect to the desk); docs/plans/annex.md (status, the shell annex and the Feedback composer); docs/plans/toybench.md step 15.

Also fixed the export round trip that step 6 made false: `toYAML` gained a public `keepNull`, so the Export all bundle keeps cleared metadata as `null`; `apply-inventory` reads `toys:` as full records; tests/inventory-apply.test.mjs proves a bundle clears `number` and sets `tier`.
