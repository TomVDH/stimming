---
# stimming-cs3k
title: 'Toy bench: the export is full-fledged for model-written blog entries'
status: todo
type: feature
created_at: 2026-12-10T21:43:54Z
updated_at: 2026-12-10T21:43:54Z
parent: stimming-xqd8
---

Tom, 2026-12-10: "ensure that the export YAML / JSON from the feedback lab (toy bench) is full fledged and can be re-ingested by a model to populate the blog entries".

The desk exports per-toy JSON records (docs/inventory/, schema docs/inventory/schema.md) and has a YAML tab. A model writing a blog entry per toy needs, in one file: identity and copy (name, nl, ipa, tag, tagNl, series, number, version, stage, tier, accent, emblem), verdict and review (summary, areas, findings, expansions), triage, tech stack, controls and help, access markers, annex Markdown with song pairings, dates and build, and asset links (toy URL, share card, still, loop).

- [ ] Audit the current JSON and YAML exports against that list; name every gap
- [ ] Define the blog bundle schema in docs/inventory/schema.md, stable enough for a model to rely on
- [ ] Fill the gaps in the desk's export (one bundle per toy, JSON and YAML)
- [ ] Verify by re-ingesting one bundle: every field a blog entry needs is present and non-empty for a signed-off toy
