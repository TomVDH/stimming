---
# stimming-5077
title: 'Access: clean toy filters and search review states'
status: in-progress
type: task
priority: normal
created_at: 2026-12-02T09:15:38Z
updated_at: 2026-12-02T09:18:58Z
---

## Goal
Make the toy picker filter strip easier to scan. Let search find toys by name, ID or review state.

## Acceptance criteria
- [x] Keep All, Main, Lab, Unlisted and Untouched filters, with counts.
- [x] Present filters as one compact horizontal strip without slash separators.
- [x] Search saved, draft, started and untouched review states alongside names and IDs.
- [x] Rebuild state-search results when review data changes while the picker stays open.
- [x] Keep the selected shelf filter active during search.
- [x] Pass JS syntax, whitespace and Impeccable layout detector checks.
- [ ] Inspect the picker in the in-app browser at desktop and mobile sizes.
