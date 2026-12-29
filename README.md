# Stimming

Small interactive desk toys for the office: one menu, and one self-contained page per toy.

- Live: <https://tomvdh.github.io/stimming/>
- Source: <https://github.com/TomVDH/stimming>

## Run and test locally

The site is static HTML, CSS and JavaScript. A local web server lets browser modules load correctly. Toys load pinned libraries from jsDelivr and cdnjs, so keep an internet connection while testing.

### First setup

Install Git, Node.js with npm, and Python 3. Then clone the repository and install its development tools:

```bash
git clone https://github.com/TomVDH/stimming.git
cd stimming
npm ci
```

Run `npm ci` again after pulling a change to `package-lock.json`. The browser site does not load code from `node_modules`; npm installs the local build and check tools.

### Start the development server

```bash
npm run dev
```

Open <http://localhost:8000/>. This server builds the TypeScript toys and shell modules, watches their source files, and serves the site. Keep the terminal open while using the site. Press Ctrl+C to stop it.

You can also serve the existing files without watching or rebuilding:

```bash
npm run build
python3 -m http.server 8000
```

Open <http://localhost:8000/>. Run the build again after changing TypeScript sources. To use another port with the development server, run `PORT=8001 npm run dev` and open <http://localhost:8001/>.

### Explore the site

| Address | View |
|---|---|
| `http://localhost:8000/` | The Signal Dial. Press R to deal another set. |
| `http://localhost:8000/?all` | The full main shelf |
| `http://localhost:8000/?lab` | The Lab |
| `http://localhost:8000/<toy-id>/` | A toy page, for example `/railgun/` |

Use the browser's Back button to return from a toy to the menu. Some graphics features need a recent browser and a supported GPU. Audio starts only after a user gesture. Test WebGPU toys in a browser that supports WebGPU.

### Build and checks

Run these from the repository root:

| Command | What it does |
|---|---|
| `npm run build` | Builds TypeScript toys and shell modules for static serving or publishing |
| `npm run check` | Type-checks the site, shared code and TypeScript toys |
| `npm test` | Runs the Node test suite |

The development server rebuilds TypeScript as source files change. Use `npm run build` when you want to check the production build output. Build output under toy `dist/` folders is generated and ignored by Git.

### Test a change in the browser

Open the changed page on `http://localhost:8000/`. For a visual change, check it at 1280 px, 375 × 812 px and 812 × 375 px. Try each changed control and gesture, then check the browser console for errors. Also check reduced motion in the operating system or browser settings. Background motion should stop when the page is hidden and when a toy is idle; sound should stop when you leave.

## Work on the project

Before changing code, read [ADJUDANT.md](ADJUDANT.md), [AGENTS.md](AGENTS.md), and the relevant standard or guide. Find or create a bean for the work with `beans`; its checklist tracks what is done. Toy guides are in [docs/guides](docs/guides/README.md). The library, source layout and renderer rules are in [docs/standards/code.md](docs/standards/code.md).

| Work | Start here |
|---|---|
| Change a toy | `docs/toys/<toy-id>.md` when present, then `docs/guides/update-toy.md` |
| Make a toy | `docs/guides/new-toy.md` |
| Port or split a TypeScript toy | `docs/standards/typescript.md` and the relevant guide |
| Change the menu or shared code | `docs/menu.md` or `shared/AGENTS.md`; these changes need their own bean and Tom's approval |
| Understand a renderer or library | `docs/stack.md` and `docs/standards/code.md` |

Keep a toy's HTML, styles and scripts in its own folder. TypeScript toys use `<toy-id>/src/` and build to an ignored `dist/` folder. Do not edit generated JavaScript when a TypeScript source exists. New toys start in the Lab; only Tom moves them to the main shelf or signs them off.

## Data and project tools

- `toys.json` is the source list for toys. `series.json` is the source list for series.
- `docs/inventory/<toy-id>.json` stores a toy's desk review. `node tools/inventory.mjs` rebuilds the combined `docs/inventory.json` file from those records.
- `node tools/readme-toys.mjs` refreshes the generated main-shelf list below from `toys.json`.
- `node tools/techtags.mjs --write` refreshes generated technology tags. Do not edit those tags by hand.
- `docs/` contains standards, toy notes, guides, plans and QA records. Follow the relevant file before changing a feature.

## Save and publish changes

Pull before you start, and keep unrelated work in the shared checkout intact:

```bash
git pull --ff-only
git status --short
```

Commit only through `tools/commit.sh`, passing the files you own. For a shared file, pass only your reviewed hunks. The script pushes the commit. Do not use `git add -A` or `git commit -a`.

Every push to `main` starts the GitHub Pages workflow. It runs `npm run build` and publishes the site at <https://tomvdh.github.io/stimming/>. Check the workflow and the live page after publishing. A feature branch is merged through a reviewed pull request; see [docs/standards/process.md](docs/standards/process.md).

## Project references

Rules for people and agents: [AGENTS.md](AGENTS.md). Terms: [GLOSSARY.md](GLOSSARY.md). Product direction: [PRODUCT.md](PRODUCT.md). Design rules: [DESIGN.md](DESIGN.md). Credits: [CREDITS.md](CREDITS.md).

## Main shelf

`node tools/readme-toys.mjs` writes this table from `toys.json`.

<!-- gen:toys -->
| Toy | Dutch | Motto |
|---|---|---|
| [Morpher](https://tomvdh.github.io/stimming/morpher/) | Vloeivorm | Having a bit of a shape crisis. |
| [Pop field](https://tomvdh.github.io/stimming/pop/) | Bubbelplastiek | Just one more. Obviously. |
| [Fidget board](https://tomvdh.github.io/stimming/fidget/) | Prutsbord | A meeting could have been an email. This helps. |
| [Domino Day](https://tomvdh.github.io/stimming/domino/) | Domino Day | Several hours of work. One excellent second. |
| [Pin art](https://tomvdh.github.io/stimming/pins/) | Spijkerbed | Please keep all faces inside the browser. |
| [Galaxy](https://tomvdh.github.io/stimming/galaxy/) | Heelal | A lot of stars for a Tuesday afternoon. |
| [Prism](https://tomvdh.github.io/stimming/prism/) | Prisma | White light has been keeping secrets. |
| [Kaleidoscope](https://tomvdh.github.io/stimming/kaleido/) | Caleidoscoop | Turn it until your thoughts catch up. |
| [Ferrofluid](https://tomvdh.github.io/stimming/ferro/) | Ferrofluïde | Magnets make it a little defensive. |
| [Neon Hum](https://tomvdh.github.io/stimming/neon/) | TL-lamp | The sound of a shop that's still open. |
| [Magnet balls](https://tomvdh.github.io/stimming/magnet/) | Magneetknikkers | They have attachment issues. |
| [Soap cutting](https://tomvdh.github.io/stimming/soap/) | Zeepsnijden | Clean slices. Questionable hygiene. |
| [Glass](https://tomvdh.github.io/stimming/glass/) | Ruitenbreker | The good part without the sweeping. |
| [Chladni plate](https://tomvdh.github.io/stimming/chladni/) | Zingend zand | Sand taking instructions from a noise. |
| [Pendulum wave](https://tomvdh.github.io/stimming/pendulum/) | Slingers | Give them a minute. They'll agree again. |
| [Caustic pool](https://tomvdh.github.io/stimming/pool/) | Zwembad | The bit you stare at instead of swimming. |
| [Heat putty](https://tomvdh.github.io/stimming/putty/) | Warme plasticine | Leave a handprint. Take no responsibility. |
| [Oscilloscope](https://tomvdh.github.io/stimming/scope/) | Oscilloscoop | Lines with something to say. |
| [Beach walker](https://tomvdh.github.io/stimming/walker/) | Strandbeest | All legs, no particular hurry. |
| [Fire](https://tomvdh.github.io/stimming/fire/) | Vuur | The oldest screen saver. |
| [Rain on glass](https://tomvdh.github.io/stimming/rain/) | Belgisch weer | Pick a drop. That's your horse now. |
| [TV tree](https://tomvdh.github.io/stimming/tvtree/) | Teeveeboom | Five hundred channels and still a tree. |
| [Balloon letters](https://tomvdh.github.io/stimming/balloons/) | Opgeblazen woorden | Big words, very little substance. |
| [Bubble wand](https://tomvdh.github.io/stimming/bubbles/) | Bellenblazer | Beautiful, briefly, then on your glasses. |
| [Lava lamp](https://tomvdh.github.io/stimming/lava/) | Lavalamp | Nobody in there has a deadline. |
| [Googly eyes](https://tomvdh.github.io/stimming/eyes/) | Wiebelogen | Suddenly everything has an opinion. |
| [Sonar](https://tomvdh.github.io/stimming/sonar/) | Sonar | Hello? Hello? Hello? |
| [Star trails](https://tomvdh.github.io/stimming/trails/) | Sterrensporen | A very long exposure to staying up late. |
| [AnnaOS](https://tomvdh.github.io/stimming/shadyos/) | LoucheOS | Everything is under control. Probably. |
| [Cloud chamber](https://tomvdh.github.io/stimming/chamber/) | Nevelkamer | Tiny things leaving very dramatic exits. |
| [Ink Water](https://tomvdh.github.io/stimming/ink/) | Inktwater | One drop. No taking it back. |
| [Window seat](https://tomvdh.github.io/stimming/window/) | Vensterplaats | The best part of the flight is looking out. |
| [Wind map](https://tomvdh.github.io/stimming/windmap/) | Windkaart | Turns out the air has places to be. |
| [Smoke ring cannon](https://tomvdh.github.io/stimming/vortex/) | Rookringkanon | A doughnut with somewhere to be. |
| [Dijkstra](https://tomvdh.github.io/stimming/dijkstra/) | Lichtvloed | Finding the way without asking for directions. |
| [Fireworks](https://tomvdh.github.io/stimming/fireworks/) | Vuurwerk | Money going up in a very pretty fashion. |
| [Frietkot](https://tomvdh.github.io/stimming/frietkot/) | Frietkot | The sauce is a serious decision. |
| [Railgun](https://tomvdh.github.io/stimming/railgun/) | Spoorkanon | A very persuasive way to move something. |
| [Train Ride](https://tomvdh.github.io/stimming/trainride/) | Treinrit | Watching the world go by is the itinerary. |
| [Soupe Nocturne](https://tomvdh.github.io/stimming/cauldron/) |  | The existence of Soup of the Day implies the existence of Soup of the Night. |
| [Mesh ball](https://tomvdh.github.io/stimming/meshball/) |  | Holding it together, one line at a time. |
| [Pressure washer](https://tomvdh.github.io/stimming/washer/) |  | The line between before and after is addictive. |
| [Spark wheel](https://tomvdh.github.io/stimming/spark/) | Vonkwieltje | A little friction goes a long way. |
| [Oil slick](https://tomvdh.github.io/stimming/oilslick/) | Olievlek | Something beautiful is leaking. |
| [Wind tunnel](https://tomvdh.github.io/stimming/windtunnel/) |  | Air has notes on your design. |
| [Schlieren candle](https://tomvdh.github.io/stimming/schlieren/) |  | Hot air finally showing its work. |
| [Lichtenberg burn](https://tomvdh.github.io/stimming/lichtenberg/) | Bliksemhout | A tree made by electricity in a hurry. |
| [Steel wool](https://tomvdh.github.io/stimming/steelwool/) |  | The kitchen scourer has other plans. |
| [East Van postcards](https://tomvdh.github.io/stimming/postcard/) |  | Greetings from under the power lines. |
| [Lit motorway](https://tomvdh.github.io/stimming/motorway/) | Verlichte snelweg | The long way home, in orange. |
| [Crinkle foil](https://tomvdh.github.io/stimming/foil/) | Kreukelfolie | You can hear this picture. |
| [Kintsugi](https://tomvdh.github.io/stimming/kintsugi/) |  | The cracks got the fancy treatment. |
| [Marbling](https://tomvdh.github.io/stimming/marble/) | Marmeren | Swirl first. Ask what it is later. |
| [Rupert's drop](https://tomvdh.github.io/stimming/rupert/) |  | Strong opinions about which end you touch. |
| [Singing bowl](https://tomvdh.github.io/stimming/bowl/) |  | You can't rush a good hum. |
| [Observatory](https://tomvdh.github.io/stimming/observatory/) | Sterrenwacht | Please hold while the past comes into focus. |
| [Night vision](https://tomvdh.github.io/stimming/nvg/) |  | The dark has gone a bit green. |
| [Plasma globe](https://tomvdh.github.io/stimming/plasma/) | Plasmabol | Touch glass. Summon tiny lightning. |
| [Snow globe](https://tomvdh.github.io/stimming/snow/) | Sneeuwbol | A small weather event of your own making. |
| [Tornado alley](https://tomvdh.github.io/stimming/tornado/) | Tornadosteeg | The sky has chosen violence. |
| [Subway](https://tomvdh.github.io/stimming/subway/) | Metro | Your train is approaching. Eventually. |
| [Harmonograph](https://tomvdh.github.io/stimming/harmono/) | Harmonograaf | A drawing made by things that can't sit still. |
| [East Van Alley](https://tomvdh.github.io/stimming/wires/) | Kraaiendraden | A perfectly good view if you look up. |
| [Contour map](https://tomvdh.github.io/stimming/contour/) | Hoogtekaart | Mountains, flattened for your convenience. |
| [Sorting sounds](https://tomvdh.github.io/stimming/sorting/) | Sorteerklanken | Please hold while the numbers get their lives together. |
| [Star Chart](https://tomvdh.github.io/stimming/starchart/) | Sterrenkaart | Pick a star. It's already old news. |
| [Fake Cash](https://tomvdh.github.io/stimming/fakecash/) | Vals geld | Money talks. This one's just for looking. |
| [Dichroic glass](https://tomvdh.github.io/stimming/dichroic/) | Dichroïsch glas | Can't settle on a colour. Fair enough. |
| [Fruit slice](https://tomvdh.github.io/stimming/fruit/) | Fruitsnee | All the satisfaction, none of the sticky counter. |
| [Opal turn](https://tomvdh.github.io/stimming/opal/) | Opaal | A little weather system inside a rock. |
| [Traffic wave](https://tomvdh.github.io/stimming/traffic/) | Spookfile | Nobody braked, and yet |
| [Jellyfish tank](https://tomvdh.github.io/stimming/jellyfish/) | Kwallentank | No brain, no hurry |
| [Pea pod](https://tomvdh.github.io/stimming/peapod/) | Peul | Pressure, then peas |
| [Leaf shadows](https://tomvdh.github.io/stimming/leafshadows/) | Bladerschaduw | The afternoon, slowed down |
| [Whiteout](https://tomvdh.github.io/stimming/whiteout/) | Sneeuwjacht | The hut is still there, probably |
| [Wave machine](https://tomvdh.github.io/stimming/wavemachine/) | Golfmachine | A wave with nowhere to be |
| [Beer pour](https://tomvdh.github.io/stimming/beer/) | Schuimkraag | Beer brewed with love, drink it with sense. |
| [Border Run](https://tomvdh.github.io/stimming/benelux/) | Grensrit |  |
| [Bread Machine](https://tomvdh.github.io/stimming/broodsnijder/) | Broodmachien |  |
| [Rose window](https://tomvdh.github.io/stimming/rosewindow/) | Roosvenster | A lot of glass showing off at once. |
| [Leaky condo](https://tomvdh.github.io/stimming/tarpwrap/) | Lekke flat |  |
| [Flare stack](https://tomvdh.github.io/stimming/flarestack/) |  |  |
| [S 4417 b](https://tomvdh.github.io/stimming/gasgiant/) | S 4417 b | There's a lot more down there. |
| [Glowworm cave](https://tomvdh.github.io/stimming/glowworm/) | Glimwormgrot | The ceiling has its own little stars. |
| [Music box](https://tomvdh.github.io/stimming/musicbox/) | Speeldoos | A little tune with a lot of turning. |
| [Ten seconds](https://tomvdh.github.io/stimming/launch/) | Hemelvaart | The last ten seconds take the longest. |
| [Tesseract](https://tomvdh.github.io/stimming/tesseract/) | Hyperkubus | A cube with more going on than it can explain. |
| [Turing skin](https://tomvdh.github.io/stimming/turing/) |  | Spots and stripes figuring themselves out. |
| [Deep Field](https://tomvdh.github.io/stimming/deepfield/) | Heelal | Every smudge is a city of suns. |
| [Stir vortex](https://tomvdh.github.io/stimming/stirbar/) | Roerkolk | A tiny whirlpool with a day job. |
| [Lathe](https://tomvdh.github.io/stimming/lathe/) |  |  |
| [Döner](https://tomvdh.github.io/stimming/doner/) |  |  |
| [Pottery wheel](https://tomvdh.github.io/stimming/pottery/) |  |  |
| [Hydraulic press](https://tomvdh.github.io/stimming/press/) |  |  |
| [Lonely light](https://tomvdh.github.io/stimming/crossroads/) |  |  |
| [Parcel sorter](https://tomvdh.github.io/stimming/sorter/) |  |  |
| [Tablecloth yank](https://tomvdh.github.io/stimming/tablecloth/) | Tafelkleedtruc | The dishes are feeling surprisingly optimistic. |
| [Wafer hunt](https://tomvdh.github.io/stimming/wafer/) | Wafeljacht | Someone hid doodles where the transistors live. |
| [Albedo](https://tomvdh.github.io/stimming/albedo/) | Albedo |  |
| [Planetarium](https://tomvdh.github.io/stimming/planetarium/) | Planetarium | Every world keeps its own hours. |
| [Ice breach](https://tomvdh.github.io/stimming/icebreach/) | IJsdoorbraak | Something big is coming through. |
| [Dépanneur](https://tomvdh.github.io/stimming/depanneur/) |  |  |
| [Pencil sharpener](https://tomvdh.github.io/stimming/sharpener/) |  |  |
| [Robot car park](https://tomvdh.github.io/stimming/carpark/) |  |  |
<!-- /gen:toys -->
