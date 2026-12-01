---
# stimming-3xgy
title: 'Menu: viewport meta so phones draw the menu at device width'
status: scrapped
type: bug
priority: normal
created_at: 2026-11-30T03:29:22Z
updated_at: 2026-11-30T03:29:38Z
---

The menu (index.html) has no <meta name="viewport">. Phones draw it at 980 px and scale it down; text shrinks to about 5 px. Tom's yes, 2026-11-29: "Yes, add it".

## Reasons for Scrapping

Not a fault on the site. docs/menu.md: the Pages build adds the doctype and the viewport, and the published menu has width=device-width. Only the local dev server serves the bare fragment. Tested with the tag added in the live page: the menu and dial read correctly at 375 x 812.
