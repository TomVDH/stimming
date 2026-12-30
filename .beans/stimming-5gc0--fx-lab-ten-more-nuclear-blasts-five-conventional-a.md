---
# stimming-5gc0
title: 'FX lab: ten more nuclear blasts, five conventional and five crazy (fxlab/nukes)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T00:42:43Z
updated_at: 2026-12-25T10:19:44Z
---

Tom, 2026-12-24: '10 more blasts -- 5 conventional and 5 crazy -- suggest first', then 'Build all ten'. They join the five of stimming-i4o3 on the same page, fxlab/nukes/. Own files only; one blast at a time, each looked at through the whole shot and pushed.

- [x] Page takes fifteen blasts; a second shot file
- [x] Shallow underwater burst in a lagoon
- [x] Surface burst on a reef
- [x] Airdrop over tundra in winter
- [ ] Night tower shot, high-speed camera
- [ ] Small burst in a forest, from a trench
- [ ] Burst on the Moon
- [ ] Burst inside a thunderstorm
- [ ] Deep-ocean burst, from below
- [ ] Burst in a gas giant's clouds
- [ ] A shot as a paper diorama
- [ ] Frame rate, console, tests, summary

## Rework first (Tom, 2026-12-25)

Tom, 2026-12-24, on the blasts: 'most of these suck kind of'. New blasts wait. The page is now shaderbench/nukes/.

- [x] The smoke no longer fills in and thins out: the two noise sets join as in shared/billows-fx. The cover's swing falls from 4.75 to 0.54 % (dawn), 2.46 to 0.41 % (tundra), 1.47 to 0.53 % (lagoon), 6.79 to 1.74 % (buried).
- [x] Desert dawn (Tom's pick): a thick stem with a dust skirt, a deep dome that swells as it climbs, deeper lobes, and the cloud fills the frame. cloud.js has two new uniforms, uGirth and uSkirt; they change nothing in the other shots.
- [x] Tom's verdict on desert dawn: yes, sea next
- [x] Open sea, the blast: a thick stem, a cap that spreads wide under the lid, deeper lobes, a closer frame
- [x] Open sea, the low clouds: a true volume on the shared cloud deck's shapes (clouddeck.ts), drawn at part size; the old height field is gone
- [x] Tom, 2026-12-25: 'can we consult scientific papers on the propagation of gases in explosions incl nukes etc ot get this accurate'. Dawn and sea follow the sources below; the other blasts do not yet.
- [x] Night to the same sources: 40 kt at 600 m is regime 3 (576 ft/kt^1/3), so the sea's stem starts apart and joins early. A half moon behind the camera lights the late cloud; the low deck starts behind the blast, and a second deck stands at 6.5 km, over the cloud.
- [x] Checked against the three.js skills (shaders, performance, textures, postprocessing, fundamentals): a change of blast now builds its shaders with compileAsync and keeps the programs both blasts share
- [x] Night again (Tom, 2026-12-25: 'Not yet'): one stem from the sea to the cap, no second lump; the moon stands behind the cloud and edges it with silver
- [x] Tom's verdict on night: yes, tundra next (2026-12-25)
- [x] Tundra to the same sources: 40 kt at 600 m, as the night burst, so the same measured rise and width. New place: a snow plain with frozen lakes and white hills, seen from 700 m up, with the sun 5 degrees high from the right. The shock lifts a low wall of snow; the stem is lifted snow.
- [ ] Tom's verdict on tundra, then reef, lagoon and buried to the same sources

### Sources for the clouds

- Glasstone and Dolan, The Effects of Nuclear Weapons (1977), chapter 2, read in a web transcription: rise of a 1 Mt cloud (table 2.12), stem widths (2.17), the mist ring's life (2.50).
- Jodoin, Krupcale and Moresco, ORNL/TM-2022/2454 (2023): a cloud widens 0.10 to 0.22 m for each metre it climbs, from tests of 1 to 29 kt.
- Moresco, A Vorticity Description of the Nuclear Cloud, ORNL/TM-2021/2110 (2022), figure 10: top and radius against time, Tesla, 7 kt, 91 m tower. Read off the plot.
- Spriggs, Neuscamman, Nasstrom and Knight, Fallout Cloud Regimes, LLNL-JRNL-813959 (2020): the cloud's form by scaled burst height. Dawn (105 ft/kt^1/3) is regime 5, dust all through; sea (826) is regime 2, two stems that start apart.
- Not read: Jodoin's 1994 thesis (DTIC refuses), the 2026 Nagasaki simulation (Springer was down).
