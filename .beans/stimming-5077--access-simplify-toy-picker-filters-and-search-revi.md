---
# stimming-5077
title: 'Access: clean toy filters and search review states'
status: completed
type: task
priority: normal
created_at: 2026-12-02T09:15:38Z
updated_at: 2026-12-05T20:15:00Z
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

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (542323b). Any open live check moved to stimming-yg2v.
