---
# stimming-c5mp
title: 'Share card: the wordmark crash after the rename to Stimmings'
status: completed
type: bug
created_at: 2026-11-30T09:53:19Z
updated_at: 2026-11-30T09:53:19Z
---

The rename gave the wordmark nine letters; accesslab/share-card.js had eight tilts and threw, so no card drew. The ninth letter reuses the table.

## Summary of Changes

REST is read modulo its length.
