# citylab/

Workbench for Megacity Procedural (`shared/megacity/`). `noindex`.

- One model on a turntable, with rows for kind, variant, crane count, LOD, night or studio light, paint, turn and swing.
- LOD Full shows the model as built; 0, 1 and 2 show it folded, in the city's shader, with its triangle count.
- A vehicle kind opens on a line-up of all ten. The Atmos kind shows each prop live, and has no LODs.
- The Cars kind shows the shared cars (`shared/vehicles/`) on the turntable; the Paint row recolours them; no LODs. The sedan, hatchback and small van stand there twice: as the toys have them, and with the curved body on trial. A newer kind stands there once. The Paint row leaves the clown truck's steel alone.
- The Near kind shows the near kit (`shared/megacity/near/`): Block, Side wall, Facade, Street, Lot, Cones. They stand still and have no LODs, paint or turntable. The Side wall's screen rooms flicker unless motion is reduced. Night lights their lamps in Leaky condo's palette.
- Leaky condo (`tarpwrap/`) is the reference toy. Its own city choices are in `tarpwrap/city.js`.
