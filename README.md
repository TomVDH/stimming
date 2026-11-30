# Stimming

Small interactive desk toys for the office: one menu, and one self-contained page per toy.

- Live: <https://tomvdh.github.io/stimming/>
- Source: <https://github.com/TomVDH/stimming>

## Run locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. Libraries load from jsDelivr and cdnjs, so the toys need an internet connection.

| Address | View |
|---|---|
| `./` | The Clock: twelve toys on a dial. R deals twelve more. |
| `./?all` | The whole main shelf |
| `./?lab` | The Lab: toys that wait for their turn |

## Working on it

Rules for people and agents: [AGENTS.md](AGENTS.md). Terms: [GLOSSARY.md](GLOSSARY.md). Credits: [CREDITS.md](CREDITS.md).

## Main shelf

`node tools/readme-toys.mjs` writes this table from `toys.json`.

<!-- gen:toys -->
| Toy | Dutch | Motto |
|---|---|---|
| [Morpher](https://tomvdh.github.io/stimming/morpher/) | Vloeivorm | We always start somewhere |
| [Pop field](https://tomvdh.github.io/stimming/pop/) | Bubbelplastiek | One is none. |
| [Fidget board](https://tomvdh.github.io/stimming/fidget/) | Prutsbord | Your hands were busy anyway |
| [Domino Day](https://tomvdh.github.io/stimming/domino/) | Domino Day | Live from Leeuwarden, IYKYK. |
| [Pin art](https://tomvdh.github.io/stimming/pins/) | Spijkerbed | Everyone tried it with their face |
| [Galaxy](https://tomvdh.github.io/stimming/galaxy/) | Heelal | And off we fly at critical speed |
| [Prism](https://tomvdh.github.io/stimming/prism/) | Prisma | Light existed before the album cover came along. |
| [Kaleidoscope](https://tomvdh.github.io/stimming/kaleido/) | Caleidoscoop | Sensory stimulation is for all ages |
| [Ferrofluid](https://tomvdh.github.io/stimming/ferro/) | Ferrofluïde | Liquid that's up to something. |
| [Neon Hum](https://tomvdh.github.io/stimming/neon/) | TL-lamp | It's buzzing time somewhere... |
| [Magnet balls](https://tomvdh.github.io/stimming/magnet/) | Magneetknikkers | Opposites attract, apparently... |
| [Soap cutting](https://tomvdh.github.io/stimming/soap/) | Zeepsnijden | Rarely worth the lather. |
| [Glass](https://tomvdh.github.io/stimming/glass/) | Ruitenbreker | Shards bring luck, supposedly |
| [Chladni plate](https://tomvdh.github.io/stimming/chladni/) | Zingend zand | Sound, finally sitting still |
| [Pendulum wave](https://tomvdh.github.io/stimming/pendulum/) | Slingers | Mathematical harmony doesn't have to be ugly. |
| [Caustic pool](https://tomvdh.github.io/stimming/pool/) | Zwembad | No running by the pool |
| [Heat putty](https://tomvdh.github.io/stimming/putty/) | Warme plasticine | Warm hands, bad decisions |
| [Oscilloscope](https://tomvdh.github.io/stimming/scope/) | Oscilloscoop | Greetings from Düsseldorf |
| [Beach walker](https://tomvdh.github.io/stimming/walker/) | Strandbeest | The wind does the work |
| [Fire](https://tomvdh.github.io/stimming/fire/) | Vuur | Don't leave it unattended |
| [Rain on glass](https://tomvdh.github.io/stimming/rain/) | Belgisch weer | It's raining cats and dogs. |
| [TV tree](https://tomvdh.github.io/stimming/tvtree/) | Teeveeboom | Who has the remote? |
| [Balloon letters](https://tomvdh.github.io/stimming/balloons/) | Opgeblazen woorden | It's all hot air. |
| [Bubble wand](https://tomvdh.github.io/stimming/bubbles/) | Bellenblazer | Gone before you get attached |
| [Lava lamp](https://tomvdh.github.io/stimming/lava/) | Lavalamp | Slow is the whole point |
| [Googly eyes](https://tomvdh.github.io/stimming/eyes/) | Wiebelogen | They saw that |
| [Sonar](https://tomvdh.github.io/stimming/sonar/) | Sonar | Something down there answered. |
| [Star trails](https://tomvdh.github.io/stimming/trails/) | Sterrensporen | The sky turns whether you watch or not |
| [ShadyOS](https://tomvdh.github.io/stimming/shadyos/) | LoucheOS | Definitely not running anything in the background |
| [Cloud chamber](https://tomvdh.github.io/stimming/chamber/) | Nevelkamer | The universe leaves tracks on the way through |
| [Ink Water](https://tomvdh.github.io/stimming/ink/) | Inktwater | One drop and the whole glass changes its mind |
| [Window seat](https://tomvdh.github.io/stimming/window/) | Vensterplaats | Always worth the extra climb over two strangers |
| [Wind map](https://tomvdh.github.io/stimming/windmap/) | Windkaart | The air is never actually still |
| [Smoke ring cannon](https://tomvdh.github.io/stimming/vortex/) | Rookringkanon | Air, briefly convinced it has a shape |
| [Dijkstra](https://tomvdh.github.io/stimming/dijkstra/) | Lichtvloed | The shortest way is rarely the scenic one |
| [Fireworks](https://tomvdh.github.io/stimming/fireworks/) | Vuurwerk | Expensive noise that justifies itself in two seconds |
| [Frietkot](https://tomvdh.github.io/stimming/frietkot/) | Frietkot | Twice fried, non-negotiable. |
| [Railgun](https://tomvdh.github.io/stimming/railgun/) | Spoorkanon | Point, hold, reconsider your life choices. |
| [Train Ride](https://tomvdh.github.io/stimming/trainride/) | Treinrit | Nowhere to be, moving anyway |
| [Soup cauldron](https://tomvdh.github.io/stimming/cauldron/) |  | Toss it in and see what floats |
| [Mesh ball](https://tomvdh.github.io/stimming/meshball/) |  | The math holds together better than most things |
| [Pressure washer](https://tomvdh.github.io/stimming/washer/) |  | Years of grime, gone in one straight line |
| [Spark wheel](https://tomvdh.github.io/stimming/spark/) | Vonkwieltje | Hot steel doing its best firework impression |
| [Oil slick](https://tomvdh.github.io/stimming/oilslick/) | Olievlek | A parking-lot puddle with museum ambitions |
| [Wind tunnel](https://tomvdh.github.io/stimming/windtunnel/) |  | Every shape has an opinion about air |
| [Schlieren candle](https://tomvdh.github.io/stimming/schlieren/) |  | Heat you were never supposed to see |
| [Lichtenberg burn](https://tomvdh.github.io/stimming/lichtenberg/) | Bliksemhout | Lightning taking the path of least patience |
| [Steel wool](https://tomvdh.github.io/stimming/steelwool/) |  | Do not try this in a dry apartment |
| [East Van postcards](https://tomvdh.github.io/stimming/postcard/) |  | Wish you were here, bring an umbrella |
| [Lit motorway](https://tomvdh.github.io/stimming/motorway/) | Verlichte snelweg | Sodium orange all the way around Brussels |
| [Crinkle foil](https://tomvdh.github.io/stimming/foil/) | Kreukelfolie | Loudest material in any kitchen drawer |
| [Kintsugi](https://tomvdh.github.io/stimming/kintsugi/) |  | Broken once, louder about it ever since |
| [Marbling](https://tomvdh.github.io/stimming/marble/) | Marmeren | Combed water pretending to be stone |
| [Rupert's drop](https://tomvdh.github.io/stimming/rupert/) |  | Hammer-proof head, catastrophic tail. |
| [Singing bowl](https://tomvdh.github.io/stimming/bowl/) |  | Go slow or it refuses to sing |
| [Observatory](https://tomvdh.github.io/stimming/observatory/) | Sterrenwacht | Pointing glass at very old news |
| [Night vision](https://tomvdh.github.io/stimming/nvg/) |  | Everything looks suspicious in phosphor green |
| [Plasma globe](https://tomvdh.github.io/stimming/plasma/) | Plasmabol | Lightning that actually comes when called |
| [Snow globe](https://tomvdh.github.io/stimming/snow/) | Sneeuwbol | Shake violently for thirty seconds of peace |
| [Subway](https://tomvdh.github.io/stimming/subway/) | Metro | Mind the gap, enjoy the fluorescent flicker |
| [Car wash](https://tomvdh.github.io/stimming/carwash/) |  | Ten minutes of neon foam therapy |
| [Harmonograph](https://tomvdh.github.io/stimming/harmono/) | Harmonograaf | Two pendulums arguing politely in ink |
| [East Van Alley](https://tomvdh.github.io/stimming/wires/) | Kraaiendraden | Crows own the top line |
| [Contour map](https://tomvdh.github.io/stimming/contour/) | Hoogtekaart | Every hill is just stacked rings |
| [Sorting sounds](https://tomvdh.github.io/stimming/sorting/) | Sorteerklanken | Algorithms sound better than they read |
| [Star Chart](https://tomvdh.github.io/stimming/starchart/) | Sterrenkaart | Everything up there is further than it looks |
| [Fake Cash](https://tomvdh.github.io/stimming/fakecash/) | Vals geld | Printed to order. |
| [Dichroic glass](https://tomvdh.github.io/stimming/dichroic/) | Dichroïsch glas | Two colours, depending on how you stand |
| [Fruit slice](https://tomvdh.github.io/stimming/fruit/) | Fruitsnee | Sharp knife, zero dishes after |
| [Opal turn](https://tomvdh.github.io/stimming/opal/) | Opaal | Fire trapped in a very patient stone |
| [Traffic wave](https://tomvdh.github.io/stimming/traffic/) | Spookfile | Nobody braked, and yet |
| [Jellyfish tank](https://tomvdh.github.io/stimming/jellyfish/) | Kwallentank | No brain, no hurry |
| [Pea pod](https://tomvdh.github.io/stimming/peapod/) | Peul | Pressure, then peas |
| [Leaf shadows](https://tomvdh.github.io/stimming/leafshadows/) | Bladerschaduw | The afternoon, slowed down |
| [Whiteout](https://tomvdh.github.io/stimming/whiteout/) | Sneeuwjacht | The hut is still there, probably |
| [Wave machine](https://tomvdh.github.io/stimming/wavemachine/) | Golfmachine | A wave with nowhere to be |
| [Beer pour](https://tomvdh.github.io/stimming/beer/) | Schuimkraag | Beer brewed with love, drink it with sense. |
| [Border Run](https://tomvdh.github.io/stimming/benelux/) | Grensrit |  |
| [Bread Machine](https://tomvdh.github.io/stimming/broodsnijder/) | Broodmachien |  |
| [Rose window](https://tomvdh.github.io/stimming/rosewindow/) | Roosvenster |  |
| [Leaky condo](https://tomvdh.github.io/stimming/tarpwrap/) | Lekke flat |  |
| [Flare stack](https://tomvdh.github.io/stimming/flarestack/) |  |  |
<!-- /gen:toys -->
