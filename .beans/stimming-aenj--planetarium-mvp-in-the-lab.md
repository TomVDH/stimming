---
# stimming-aenj
title: 'Planetarium: MVP in the Lab'
status: in-progress
type: feature
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-14T20:11:25Z
parent: stimming-f492
blocked_by:
    - stimming-gp9l
    - stimming-2gks
---


Build what `docs/plans/planetarium.md` gives as the MVP.
A Lab toy in TypeScript from its first commit, series `outthere`. Sound muted by default. Under 2.5 MB.
The reference toy for the catalog kit.

## Steps (docs/plans/planetarium.md, MVP)

- [x] 1. Scaffold and kit: page, backend pick, bar (World, Turn, Info), tray with Earth and Saturn, grey spheres in side light; the kit (stimming-2gks); Tom judges the card, the ⊕ mark and the orbit mark
- [x] 2. The camera: four stops, night-side swing, sway, glide in, rail, L; Tom judges in motion on grey spheres
- [x] 3. Earth's surface: guide maps (Tom's yes per file), relief, oceans with sun glint, night lights
- [ ] 4. Earth's air and clouds: air rim, cloud shell and its shadows, backlit crescent at the long lens
- [ ] 5. The Moon: sub-view, map, crater relief at the terminator, true distance on Earth's pull back, Moons ribbon, tap on its point
- [x] 6. Saturn's bands and storm: flow map, jets, storm, turn
- [x] 7. Saturn's rings: profile, lit and dark faces, grain glitter, shadows both ways, blade at the long lens; moons as named points
- [ ] 8. The taps: Earth lightning and aurora; Saturn storm oval; Moon impact
- [ ] 9. Finish: turn clock; article for the three bodies; Dev rows; frame loop, reduced motion, ladder; both backends; phone sizes
- [ ] 10. Docs and Lab entry: toy doc; toys.json entry and Lab tile in their own menu bean after stimming-gy43, Tom's yes; Limb icon

## Notes

- 2026-12-06: Star Chart's card.* and article.* hold uncommitted edits. Tom: scaffold first; the kit lands when those files are clean.

- 2026-12-06: step 1 scaffold committed (Tom approved): page, backend, bar (World, Turn), tray, grey test globes. Info, the card, ⊕ and the orbit mark land with the kit. The 30° grid on the test globes goes with the surfaces.

- 2026-12-06: step 1 kit half committed (Tom: yes): the catalog kit (stimming-2gks), Info (I: card, again the article, Escape shuts), the compare mark, the orbit mark, the turn clock on T. On phones the card rows cross the globe (Star Chart placement). Tom asked for the icon next.

- 2026-12-06: step 10 part: the Lab entry and the Limb icon (stimming-6ke7), Tom's picks. The favicon waits for Tom's tools/favicons.mjs run.

- 2026-12-06: step 2 committed (Tom: yes): Star Chart's zoom ported (followers, sticky stops, magnets, rail, L, wheel, pinch), four stops with the night-side swing, the sway, the glide in after the intro, a small drag turn. Stop framing is in Dev rows. Saturn's ring face on the full view waits for step 7.

- 2026-12-06: step 3 built, waiting for Tom's look: four NASA maps (Tom: yes to all; both January and July, blended by season), 616 KB. Sea mask from the July map's flat deep-ocean blue, in the relief map's alpha. Dev rows: Season, Glint, Relief. Tom asked for free rotation round the world (not Star Chart's small drag); that follows step 3.

- 2026-12-06: step 3 committed (Tom: 'Yes, commit it'). Next: free rotation, the camera orbits the world, the Sun stays put, the view stays where left (Tom's picks).

- 2026-12-06: free orbit committed (Tom: 'Yes, commit it'): the drag orbits the eye at every zoom, the Sun stays put, the view stays where left; L and the rail ease it home. Zoomed in, the height stays within ±20° wide and ±11° at the long lens (Tom: no swivel round the poles). Next: step 4, air (Rayleigh) then clouds.

- 2026-12-06: plain orbit and zoom by default (Tom: 'more traditional zoom and orbit controls for now'); the crest views wait under Dev › Zoom › Views. Next: Earth's air.

- 2026-12-06: Earth's air after Hillaire (2020): transmittance and multiple-scatter tables on the CPU; Earth's material takes per-channel haze and sunlight reddened by the air; the shell draws the limb. Tom: 'realistically applied haze and atmosphere ... scientific and three graphics conventions'. Next: the Sun with a flare, then HD maps, then clouds.

- 2026-12-06: the Sun: a true-size disc in the scene and Star Chart's flare over the frame; size, glare and gain follow the world's distance; the world hides it; Earth's air dims and reddens it at the limb. Tom: 'a sun in the scene ... a nice flare (e.g. star chart) ... commensurate with the distance'. Next: HD maps (Tom's pick), relief, clouds.

- 2026-12-06: Earth's maps at 4096 × 2048 (1.8 MB) from the same NASA sources; no new download. Tom: 'also more hd texture'.

- 2026-12-06: Earth's clouds from noise, no map: two domain-warped fields cross-fade every 3 days; latitude sets the mean cover (rain belt by season, dry subtropics and deserts, storm tracks); winds carry the fields; six storms twist the coarse octaves. Optical depth to reflectance; shadows 6 km down; glint, relief and city lights hide under cloud; cloud tops take less haze. Dev › Earth › Clouds. Step 4 stays open: a cloud shell with parallax and the backlit crescent at the long lens. Tom: 'Yes, clouds next'.

- 2026-12-06: the noise clouds looked fake (Tom: 'clouds look fake and weird'). NASA's Blue Marble (2002) cloud map replaces them, with Tom's yes: 2048 × 1024, 430 KB as WebP; maps now 2.2 MB. Reflectance, shadows, glint and lights under cloud, and the haze over cloud tops stay. The storms and the drift go.

- 2026-12-06: coasts (Tom: 'alpha blending between continents and ocean not so good'). The relief grey was inverted (sea 255), so the bump put a rim on every coast and read mountains as pits; the sea mask marked shelves (Persian Gulf, India's west coast) as land. New relief map: GEBCO the right way up; land mask from GEBCO height 0 plus the July colour, box-averaged to 4096. 225 KB, was 545 KB.

- 2026-12-06: the sea's glint is mottled: wind noise scales the sea's roughness 0.45 to 2 in patches. Tom: 'ocean lets improve a little bit'.

- 2026-12-06, step 5 in part (Tom: 'lets get the moon in here', 'Yes, get both'): the Moon from NASA's CGI Moon Kit, LROC colour and a LOLA normal map; Lommel-Seeliger dust; Earth and the Moon at true scale, today's phase, near side to Earth; Moons ribbon on M; Moon Relief Dev row. Tom kept both bodies in each other's sky ('Keep both, true sky'). Open in step 5: the tap on the Moon's point.

- 2026-12-06, aurora (Tom: 'volumetric and raymarched aurorae', then 'Yes, aurora'): a 56-sample ray-marched shell, 95 to 330 km, on the IGRF-14 ovals; green, red and violet emission by height; night side only; Dev Aurora row.

- 2026-12-06, sound (Tom: 'have the space rumble from star chart here'): Star Chart's space rumble in src/sound.ts, muted by default, the Sun's root, Star Chart's levels and hall; cut after 90 s idle.

- 2026-12-06: Thunderstorms (Tom: 'Yes, storms'). `src/world/storms.ts`: 3° storm cells, more over land, cloud and tropics; bursts every 1.5 to 6 s, a 0.2 s flickering glow in the cloud. Screen time, fades with the pace, off under reduced motion. Dev row Earth > Lightning. Both backends checked in a hidden tab; Tom to judge in motion.

- 2026-12-06: step 6 committed (Tom: 'should we merge into main planetariium'). Saturn's bands from a stable fluid on Cassini's jets (`world/flow.ts`, `bands.ts`, `saturn.ts`): two flow maps cross-fade every 3 true days, the hexagon at 77° N stands still, spiral vortices at both poles. The real lean stays (Tom: 'saturns realitic lean pls'). The rings are built (`rings.ts`, `ringdata.ts`) and hidden until step 7.

- 2026-12-06: storms only on fronts (Tom: 'can thunderstors pls ot be radom and so dense and only appear in cloud storn frotns'). `world/storms.ts`: a storm needs thick cloud brighter than its region; about a fifth as many; a slow field turns whole systems on and off over a minute; bursts every 2 to 7 s.

- 2026-12-06: step 7, the rings, committed (Tom: 'Yes, commit'). `world/rings.ts` on Saturn's globe: the slab's lit and unlit faces, grain and glitter, the planet's shadow on the rings and the rings' on the clouds. Still open in step 7: the moons as named points on the pull back.

- 2026-12-06: step 7 done: Saturn's moons as named points on the pull back (Tom: 'Yes, commit'). `world/satellites.ts`, `ui/points.ts`: seven moons on true orbits, lit dots, small names that give way to the rings.
