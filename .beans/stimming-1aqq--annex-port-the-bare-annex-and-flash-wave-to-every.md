---
# stimming-1aqq
title: 'Annex: port the bare annex and Flash wave to every toy page'
status: todo
type: task
priority: normal
created_at: 2026-11-30T09:14:49Z
updated_at: 2026-12-06T07:24:54Z
parent: stimming-0cau
---

Tom, 2026-11-30: "Yes, port it". The shared shell gives every toy page an annex under the stage: the Flash wave transition, the title Intro, again with the series line, and one line, "Musings are always around the corner somewhere....". No content parts yet. Source: accesslab/panels/annex.js and docs/plans/annex.md.

- [x] Read the shell: page build, the parked section.about, the bar's About hook
- [x] shared/annex.js and shared/annex.css: wave, title, bare page
- [x] Wire into the shell for every toy
- [ ] Reduced motion: a plain scroll, no wave
- [x] No per-frame work at rest; the toy stops when the annex covers it
- [x] Check on Pin art and Pop field
- [x] Docs: docs/plans/annex.md, DESIGN.md if a line turns false

2026-11-30: built. The wave ends in a coarse emblem that sharpens to the real one (Tom asked for this during the port). Checked in the pane on Pin art and Pop field: stills at 60%, 95% and 100% of the scroll, the landing frames, the rest state. Not checked: reduced motion, the smooth scroll of About and Back (the pane does not run it), any other toy, a narrow window, motion as a whole. The reduced motion item stays open until it is checked. Follow-ups: the series icon; pins/index.html still has the pilot rule .about { display: grid; }.

2026-11-30, Tom's notes on the live page: the pill and link were off brand; the layout wanted more horizontality and the series icons; the footer should be the new menu's, with its rainbow cloud. Done: Back is slab caps with a flash box hover; name left and series (name and icon) right; Flemish name and motto side by side; the foot is one row with the menu's footer line and maker's mark; the menu's cloud shader runs at the annex's foot, read from dial.js at first open. Checked at rest on Pop field. Not checked: the cloud in motion, a narrow window.

2026-11-30: the one line is now one of 20 (Tom: quotes about musings and little backstories arriving sometimes, sometimes soon, but not yet). A random one per page load, a new one at each opening. Claude wrote 19; Tom's own is the first. Checked on Pop field: the line changes at each opening.

2026-11-30: the maker's chip had no hover in the annex (Tom). The hover rules from the menu are now in shared/annex.css. Checked in the pane: the chip lights on a pointer.

2026-11-30: Tom: the chip must be the dial's, with the words "yet another" on hover; ported from shared/menu/dial.css. Tom: "dont like this alignment at all"; the title now has one text edge (the name's), the emblem in its own column, and the series at the right end of row two. Claude's reading of the alignment ask; Tom has not seen it yet. Checked on Pop field at rest and with the pointer on the chip.

2026-11-30, four more notes from Tom, all done: the way back stands above the title and reads Back to toy, its arrow in the toy's ink; no scroll to the annex until the intro has gone; gutter alignment (every row starts at the left gutter, the series and the chip end at the right one); the foot is laid out as on the main page. Checked on Pop field: the page does not scroll during the intro; left edges all at one x and right edges all at one x; the rest state by eye.

2026-11-30: Tom: "made with the help of ai does not appear on the annex pages". The note is out of the annex's foot.

2026-11-30: Tom asks for attribution lists per toy. Built: the annex lists the credits page's rows that name the toy under Used in (what, by, licence), read at first open; no second copy of the data. Checked on Pop field: four rows (GSAP, culori, simplex-noise, webgl-noise). Not done: the credits page's statement on AI and its general section; they wait for Tom's words.

2026-11-30: Tom on the attribution list: the heading can be a lot larger, and no verbose "by" lines. Now: a large slab caps heading; each entry is the name (a link) and the short licence, in one run. Checked on Pop field.

2026-11-30: Tom: "just hide that segment for now". Claude's reading: the annex's Attributions list. It is off by a flag, SHOW_ATTR; the code stays.

2026-11-30: Tom asks for a suggested audio pairing with a Spotify embed and links for Apple Music and others. Built: a pairing field in annex.json; the annex shows the piece, links to Spotify, Apple Music and YouTube (a search link where none is given), and Play here, which loads Spotify's player only on a click. Checked on Pop field with a dummy pairing (Pop Muzik by M): the block, the three links, the player after a click. Not done: a real pairing for any toy; those are Tom's picks.

2026-11-30: Tom on the pairing block: far more understated and less flashy; the annex is also a bit of a personal blog. Now one small muted line with plain text links and a small player (80 px) on Listen here. Checked on Pop field at rest; the player after a click is not checked in this form.

2026-11-30: Tom: the pairing "integrated here" (the title block), and the Flemish name, phonetic and motto layout done way better. Now two columns under the name: left the Flemish name (large) with its sound, then the motto on two lines; right the series with its icon, then the music note with plain links. Checked at rest on Pop field at 816 px wide; not checked wider, narrower, or on a toy with a long Flemish name.

2026-11-30: Tom threw out the phrase "Pairs well with" and asked for an album cover and a preview player in the Signal style. Now: the piece and artist, a Play control (slab caps, toy ink, ink fill while playing), three plain links, and the cover at the right gutter with a progress bar at its foot. The cover and a 30 s preview come from Apple's public lookup by the song id in the apple link; Spotify's embedded player is gone. Checked on Pop field: the cover loads, Play starts the preview and the progress moves, Pause stops it.

2026-11-30: Tom: the transition must not replay on scrolling in or back, and the music must not stop; and the title cleaned up: English name large, Dutch name in Iosevka under it with some padding, the motto where the translation was. Done. The annex's wave and landing play once for each page load, then the page scrolls plainly. Checked on Pop field: down, up (no wave, the stage is in normal flow), down again (no animation); the stack by eye at 816 px.

2026-11-30: Tom: be wiser with the English name's size; the emblem at its former size spans both names; less air between them. The names now take their size from the emblem (0.66 and 0.25 of its side). Found: fitName in shared/annex.js, written by another session on Tom's word (grow the name to fill its line), had been swept into commit d5bdc99d; it made the name very large. It now only shrinks a name that is too long. Checked on Pop field at 1057 px: the emblem is 95 px, the two names span 100 px.

2026-11-30: Tom: less vertical padding, so the emblem can be larger. The emblem is now clamp(76px, 10.5vw, 124px); the names sit close together and are 0.54 and 0.2 of its side. Checked on Pop field at 1057 px: emblem 111 px, names 119 to 211.

2026-11-30: Tom drew an arrow from the motto to the top right. The motto now stands at the right gutter, level with the two names; the series and the music sit under it. Checked on Pop field at 1057 px, at rest.

2026-11-30: Tom showed Sorting sounds: the motto ran over the long name and the phonetic line broke in two. Fixed: the motto wraps inside a capped column with air to its left; the name shrinks to the room left of the motto; the phonetic line never breaks and drops whole to a new line if it must. Checked on Sorting sounds at 1057 px: name 191 to 590, motto 616 to 996, no overlap.

2026-11-30: Tom: the quip much smaller; the rubric (series) in a prominent spot; try a subtle divider under the top block. Now: the series sits top right on the row of Back to toy, larger; the motto is 14 px in the aside above the music; a hairline that fades to the right parts the title block from the content. A stray brace from this edit broke the local page for a minute (Tom saw it); it was fixed before the commit. Checked on Pop field at 1057 px.

2026-11-30: Tom: the rubric top-aligned with the title, the quip under it; the audio under the logo on the left, in a different layout with a wave, Signal style, in Iosevka. Done: the aside (series, then motto) is top right; the audioscape is a slab caps strip at the left with cover, kicker, piece, Play, a 56-bar drawn wave that fills with the toy's ink, and links. Checked on Pop field at 1057 px: the strip, Play, and the wave's fill after 3 s.

2026-11-30: Tom: the audio strip goes under the divider; show a couple of divider styles; the strip had mixed type sizes. Done: the strip is under the divider, all at 12 px; four dividers behind a preview switch, ?divider=1..4. Checked all four on Pop field. Open: Tom's pick; then remove the other three and the switch.

2026-11-30: Tom: "the faucets are dripping for leaky condo"; no display when no song was picked; all of Claude's suggestions are off; "do soda popinski for pop field". Done: tarpwrap/annex.json carries The Faucets Are Dripping (Malvina Reynolds, her own 1960 recording); pop/annex.json carries Soda Popinski (Javelin, 2009) in place of the dummy. Claude chose the recording and the artist in both cases; Tom named only the titles. Checked: both strips show with cover and Play; Pin art, with no song, shows no strip.

2026-11-30: Tom: the rubric showed ahead of the reveal; it now cuts in with the title's lines, after the Dutch name (checked by pausing the animations: hidden at 0.5 s, shown at 1.3 s). Tom: the rubric icon a little smaller; it is now clamp(36px, 4vw, 50px), was up to 64 px.

2026-11-30: Tom: the Spotify, Apple Music and YouTube links as icons. Done with three marks from Simple Icons 13.21.0 (CC0), inlined as paths in shared/annex.js; a row in CREDITS.md and an entry on the credits page. Checked on Pop field: three icons, each with its link and label.

2026-11-30: Tom: the Pause button was misaligned: its filled box stuck out to the left of the words above. Now the box starts on the strip's edge and the words above start on the same edge as the word inside the box (measured on Pop field: kicker and play glyph both at 132.8 px, box at 125.8 px).

2026-11-30: Tom: the music links as open-app links. Spotify and Apple Music now try the app first and fall back to the web page after 0.9 s; YouTube stays a web link. Checked on Pop field: the app addresses are right (spotify:search:..., music://music.apple.com/...). NOT tested: a real click, since it would start an app on Tom's machine; so the launch, the browser's permission prompt and the fallback are unverified.

2026-11-30: Tom: the song's label on top of the strip, with 25 varied labels; the Stimmings wordmark above the foot's left part. Done: TUNES holds 25 labels (Tom's three first; none claims a fact about how the toy was made); one is picked at random per page load. The foot's left part has the shell's wordmark over the licence line, as a link to the menu, with the shell's wave on a pointer. Checked on Pop field: the label on top at the gutter, the wordmark's left edge on the licence line's edge.

2026-11-30: Tom: the footer wordmark keeps the menu's styling, tilt and slant. Measured on Pop field: the nine letters carry the menu's weights (800, 500, 900, 600, 700, 400, 800, 600, 500), tilts (-8, 6, -3, 4, -5, 7, -4, 3, -6 degrees) and lifts. One of the footer's own rules had turned the letters into flex boxes; they are inline blocks again, as on the menu.

2026-11-30: Tom: show the divider types; put the attribution list back in for a trial, to close out. SHOW_ATTR is true again. Captures of the four dividers and of the list on Pop field are in docs/qa/annex/. Open: Tom's divider pick and his verdict on the list.

2026-11-30: Tom: switch off the white flash boxes in the annex title's entrance for now; the Attributions heading smaller, the song label a little larger, both the same size. Done: FLASH = false (the emblem and lines keep their beats with no white box); both headings are 14 px slab caps in the toy's ink. Checked on Pop field by pausing the entrance at 60, 650 and 950 ms: no white fill at any point. Open: Tom also wrote "also footer stimmings wordmark" with no verb; not acted on.

2026-11-30: Tom: tech tags and main libraries in the top part, not as slop. Done: one slab caps line under the names: the house tech tag as in the intro, then the renderer and the toy's code libraries from the credits page, parted by slashes. Checked on Pop field: [3D] three.js / GSAP / culori / simplex-noise.

2026-11-30: Tom: "take tech tags off for now". The keycap tag is off by a flag, SHOW_TAG; the line keeps the library names. Claude's reading: only the tag goes, the names stay.

2026-11-30: Tom: the footer wordmark's letters were spread apart. Cause: the footer's rule for its text spans (a 5 px gap) also reached the mark. The mark has its own gap again, 0.01em, as on the menu. Measured on Pop field: the mark is 112 px wide at 25 px type; the letters' tilted boxes now overlap a little, as they do on the menu.

2026-11-30: Tom: the annex footer quite a bit taller, so there is negative space and nothing feels crowded. The foot now has clamp(88px, 14vw, 180px) of air above it and clamp(40px, 5.5vw, 72px) under it, and more room between the wordmark and the licence line. Measured on Pop field at 1057 px: the foot is 283 px tall, was about 110.

2026-11-30: Tom picks divider 1, the fading line. The other three and the ?divider= switch are removed.

2026-11-30: Tom: three varieties of the attribution list. Built behind a preview switch, ?attr=1..3: the run, a sentence, a ledger; captures in docs/qa/annex/. Tom: if the foot has the same gutter as the top, round the bottom corners. Measured: 8 px at the left, right and foot, 8 px above the stage; the annex's bottom corners are now 18 px, as the stage's. Checked on Pop field.

2026-11-30: Tom picks list 3, the ledger: full width, with the owner, and the version right beside the name. Done; the other two kinds and the ?attr= switch are removed. Checked on Pop field: GSAP 3.13.0, culori 4.0.1, simplex-noise 4.0.3, webgl-noise (no version on the credits page), each with its owner and licence.

2026-11-30: Tom: GSAP Standard License is GSAP SL; shorten things to keep the ledger tight. Done: a table of short licence names (the full name is the tooltip and stays on the credits page); the owner is cut to its first name, with et al. for and contributors. Checked on Pop field: GSAP 3.13.0 GreenSock GSAP SL; culori 4.0.1 Dan Burzo et al. MIT.

2026-11-30: Tom: a centred fleuron between the last part and the foot, three varieties; and take off the tech badge or row. Done: three fleurons behind ?fleuron=1..3 (asterism, the toy's emblem between hairlines, a floral heart), captures in docs/qa/annex/; the tech line is off by a flag, SHOW_TECH. Open: Tom's fleuron pick.

2026-11-30, five notes from Tom, all done: the fleuron is one wire shape that morphs under a pointer; the footer's controls have Bar v3's control size (44 px, 13 px sides), in the annex and in the menu's footer, and DESIGN.md says so as a project rule; the footer's words stand on the bottom line with the chip (measured: text bottom 876, chip bottom 875); the divider is the ledger's dotted line; the space above and under the divider is equal (measured 32 px and 32 px on Pop field). Not looked at: the menu's footer after its change.

2026-11-30: Tom: the footer's white flash box was way too tall next to Bar v3's. The control stays 44 px, but its white box now sits 6 px in from the top and foot (32 px), as Bar v3's does. Same for Back to toy. The menu's footer already had the 6 px inset. Not hovered in the pane: Tom was using the tab.

2026-11-30: Tom: get rid of the divider line for now. The dotted line is transparent; its space stays, so the song strip keeps its place.

2026-11-30: Tom: the i key fast-tracked through the annex transition; and the emblem looked blurry as it took over from the pixel picture. Fixes: shared/annex.js catches the About click before the bar's own jump and scrolls down at a set pace (1.4 s, eased); the emblem's steps change its box size, not a scale (a scaled mask is drawn at the small size and blown up). Checked by freezing the entrance: the emblem's box is 376 px at the start, 322, 215, then 108 at rest, with no scale. The pace itself is not seen: the pane was hidden, so animation frames were throttled.

2026-11-30: Tom took 12 song labels off; 13 stay (his three, then ten). Lines 7, 8, 13, 15, 16, 18 to 23 and 25 of the old list are gone.

2026-11-30: the ?lorem placeholder articles (shared/annex-lorem.js, bean stimming-wx2h) are handed to this annex work by the Border Run session, on Tom's word. To scrap later: delete the file and its two lines in shared/annex.js.

2026-11-30: Tom's song for Rose window: Tan m'abelis, Ensemble Céladon (his Apple Music link). rosewindow/annex.json added.

2026-11-30: Tom's song for Star Chart: Heat Death, Kodomo (his Apple Music link). It replaces Noveria (Sam Hulick), set earlier by another session.

Parked 2026-12-06, docs/plans/equalize.md
