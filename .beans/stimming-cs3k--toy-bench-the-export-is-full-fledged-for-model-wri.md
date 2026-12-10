---
# stimming-cs3k
title: 'Toy bench: the export is full-fledged for model-written blog entries'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-10T21:43:54Z
updated_at: 2026-12-10T22:27:48Z
parent: stimming-xqd8
---

Tom, 2026-12-10: "ensure that the export YAML / JSON from the feedback lab (toy bench) is full fledged and can be re-ingested by a model to populate the blog entries".

The desk exports per-toy JSON records (docs/inventory/, schema docs/inventory/schema.md) and has a YAML tab. A model writing a blog entry per toy needs, in one file: identity and copy (name, nl, ipa, tag, tagNl, series, number, version, stage, tier, accent, emblem), verdict and review (summary, areas, findings, expansions), triage, tech stack, controls and help, access markers, annex Markdown with song pairings, dates and build, and asset links (toy URL, share card, still, loop).

- [x] Audit the current JSON and YAML exports against that list; name every gap
- [x] Define the blog bundle schema in docs/inventory/schema.md, stable enough for a model to rely on
- [x] Fill the gaps in the desk's export (one bundle per toy, JSON and YAML)
- [ ] Verify by re-ingesting one bundle: every field a blog entry needs is present and non-empty for a signed-off toy

## Summary of Changes

The audit found two gaps: no asset links, and unchanged annexes exporting as null. The desk now has a Blog bundle button (feedback.js's exported blogBundle(id)): the full schema-3 record plus links (page, card, still, loop, only for files hubdata proves exist) plus the annex resolved from the toy's annex.json when unedited. hubdata.mjs writes noCard and noLoop lists alongside noPage and noStill; desk.config passes them through.

schema.md documents the bundle and its use. Verified in the live desk: Pop's bundle carries all four links, a 674-word annex and a verdict and summary entered through the desk (keep, and the review text); Whip (no page) gets empty links; no console errors. The YAML diff briefs and Export all are unchanged.
