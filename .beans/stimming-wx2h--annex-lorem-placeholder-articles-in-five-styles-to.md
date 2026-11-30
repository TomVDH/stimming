---
# stimming-wx2h
title: 'Annex: ?lorem placeholder articles in five styles (to scrap)'
status: completed
type: task
priority: normal
created_at: 2026-11-30T21:27:44Z
updated_at: 2026-11-30T22:14:57Z
---

Tom, 2026-11-30: "I'd like a lorem ipsum made for the annex (in a variety of 5 styles -- at least 600 words) with images or stills in there (like a blog) -- pick 5 toys for which we'll do this -- we can see the lorem ipsum by adding ?lorem to the URL (we will scrap all of this later)".

- [x] shared/annex-lorem.js: a seeded lorem source and five article shapes; scoped styles; the toy's still, its share card, crops and two related stills
- [x] Five toys: Train Ride (magazine essay), Star Chart (photo essay), Pin art (build log), Frietkot (interview), Subway (field notes); 609 to 710 words each
- [x] shared/annex.js: one hook; with ?lorem the article takes the place of the one line
- [x] Checked in the pane: all five mount, no broken pictures; looked at the essay, the field notes and the interview

## Summary of Changes

?lorem placeholder articles for five toys. To scrap: delete shared/annex-lorem.js and its two lines in shared/annex.js.

Tom, 2026-11-30: "can the blog gutter width pls follow the gutter of the site thanks". The article now spans the annex column (the site's gutter): no 720 px measure, no hero or wide picture breaking out, the fact box flush right inside, the field notes' margin notes in a third column. Checked: column, title, rule, article, hero and attributions share both edges (59 to 965 px at 1024); nothing in the interview or field notes passes them.
