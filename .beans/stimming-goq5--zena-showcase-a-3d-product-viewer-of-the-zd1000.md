---
# stimming-goq5
title: 'Zena: Showcase, a 3D product viewer of the ZD1000'
status: todo
type: feature
priority: normal
tags:
    - shelf:link
    - lane:claude
    - toy:drone
created_at: 2026-12-18T18:47:59Z
updated_at: 2026-12-18T18:48:09Z
parent: stimming-vk1p
---

Design with Tom before building.

Tom, 2026-12-18: a 3D interactive viewer of the drone, almost a product demo, with its props, its camera and all its highlights. A link-only mode under the hub (`drone/zd1000/`, stimming-yjm9).

An orbit viewer on a studio turntable. Hotspot cards anchor to named parts of `drone/airframe.js`:
- Rotors: eight, coaxial X8; spin-up on tap; haze discs
- Frame: carbon fibre body
- Gimbal camera: a live preview through `drone/feed.js`
- Battery and charging pad: a self-dock loop (finds the pad, lands, recharges)
- Comms: satcom and 4G/5G antennas, secured links
- Payload bay: up to 40 kg
- Sensors: 4K, multispectral, thermal or IR
- Landing gear: VTOL from tight spaces
An exploded view pulls the parts apart. The turntable turns slowly when idle.

The model is a low-poly placeholder (stimming-dwji). Name the parts in code so a later model swaps in with no new hotspot code.

## ZenaTech's claims (vendor marketing, not checked independently)

- 8 rotors, VTOL, carbon fibre body, about 1 h flight on LiPo
- About 40 kg payload; patented foldable-wing design
- AI and ML autonomy; finds its charging pad and recharges; lands itself on low battery
- Satcom and 4G/5G links with layered security
- 4K camera, multispectral imaging, thermal or IR sensors
- Uses: ISR, border patrol, critical cargo (temperature-controlled medical supplies), agriculture, inspection
- Each card says the figure is ZenaTech's own

Sources: https://www.zenatech.com/zenadrone-1000/ · https://www.zenadrone.com/military-industry · https://www.defenseadvancement.com/company/zenadrone/zenadrone-1000/ · https://www.tipranks.com/news/company-announcements/zenatech-unveils-advanced-zenadrone-1000-for-defense-and-commercial-use

## Checklist

- [ ] Design talk with Tom
- [ ] Name the airframe parts in `airframe.js`
- [ ] Orbit, zoom and idle turntable
- [ ] Hotspots and claim cards
- [ ] Rotor spin-up
- [ ] Exploded view
- [ ] Feed preview
- [ ] Reduced motion: no turntable, no spin-up
- [ ] 1280 x 800, 375 x 812, 812 x 375; clean console
- [ ] Tom looks
