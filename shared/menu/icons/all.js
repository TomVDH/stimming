// Every menu icon module, in the order the menu draws them.
import * as i_pool from './pool.js';
import * as i_putty from './putty.js';
import * as i_scope from './scope.js';
import * as i_walker from './walker.js';
import * as i_sand from './sand.js';
import * as i_fire from './fire.js';
import * as i_magnet from './magnet.js';
import * as i_moire from './moire.js';
import * as i_aquarium from './aquarium.js';
import * as i_pendulum from './pendulum.js';
import * as i_harp from './harp.js';
import * as i_glass from './glass.js';
import * as i_tesseract from './tesseract.js';
import * as i_soap from './soap.js';
import * as i_zipper from './zipper.js';
import * as i_bubbles from './bubbles.js';
import * as i_rain from './rain.js';
import * as i_top from './top.js';
import * as i_plasma from './plasma.js';
import * as i_marble from './marble.js';
import * as i_lava from './lava.js';
import * as i_chladni from './chladni.js';
import * as i_snow from './snow.js';
import * as i_viaduct from './viaduct.js';
import * as i_trails from './trails.js';
import * as i_sonar from './sonar.js';
import * as i_chamber from './chamber.js';
import * as i_window from './window.js';
import * as i_bread from './bread.js';
import * as i_frietkot from './frietkot.js';
import * as i_chocolate from './chocolate.js';
import * as i_motorway from './motorway.js';
import * as i_observatory from './observatory.js';
import * as i_deepvent from './deepvent.js';
import * as i_bz from './bz.js';
import * as i_peapod from './peapod.js';
import * as i_spectrogram from './spectrogram.js';
import * as i_sorting from './sorting.js';
import * as i_doubleslit from './doubleslit.js';
import * as i_contour from './contour.js';
import * as i_piwalk from './piwalk.js';
import * as i_jellyfish from './jellyfish.js';
import * as i_wreckingball from './wreckingball.js';
import * as i_tablecloth from './tablecloth.js';
import * as i_fakecash from './fakecash.js';
import * as i_dichroic from './dichroic.js';
import * as i_supercon from './supercon.js';
import * as i_eventhorizon from './eventhorizon.js';
import * as i_glowworm from './glowworm.js';
import * as i_rosewindow from './rosewindow.js';
import * as i_starchart from './starchart.js';
import * as i_whiteout from './whiteout.js';
import * as i_interchange from './interchange.js';
import * as i_humpyard from './humpyard.js';
import * as i_greenwave from './greenwave.js';
import * as i_fruit from './fruit.js';
import * as i_forge from './forge.js';
import * as i_milkcrown from './milkcrown.js';
import * as i_stirbar from './stirbar.js';
import * as i_chromatography from './chromatography.js';
import * as i_traffic from './traffic.js';
import * as i_hurricane from './hurricane.js';
import * as i_shiplaunch from './shiplaunch.js';
import * as i_pickle from './pickle.js';
import * as i_leafshadows from './leafshadows.js';
import * as i_desirepaths from './desirepaths.js';
import * as i_opal from './opal.js';
import * as i_gasgiant from './gasgiant.js';
import * as i_steelworks from './steelworks.js';
import * as i_steelline from './steelline.js';
import * as i_lavacoast from './lavacoast.js';
import * as i_wheat from './wheat.js';
import * as i_eclipse from './eclipse.js';
import * as i_cloudbottle from './cloudbottle.js';
import * as i_tide from './tide.js';
import * as i_hookloop from './hookloop.js';
import * as i_geoboard from './geoboard.js';
import * as i_wavemachine from './wavemachine.js';
import * as i_epicycles from './epicycles.js';
import * as i_albedo from './albedo.js';
import * as i_jethover from './jethover.js';
import * as i_volcano from './volcano.js';
import * as i_calving from './calving.js';
import * as i_waterwheel from './waterwheel.js';
import * as i_spillway from './spillway.js';
import * as i_chemgarden from './chemgarden.js';
import * as i_lanterns from './lanterns.js';
import * as i_drone from './drone.js';
import * as i_degauss from './degauss.js';
import * as i_fibrelamp from './fibrelamp.js';
import * as i_dewweb from './dewweb.js';
import * as i_tornado from './tornado.js';
import * as i_canal from './canal.js';
import * as i_broodsnijder from './broodsnijder.js';
import * as i_tarpwrap from './tarpwrap.js';
import * as i_flarestack from './flarestack.js';
import * as i_beer from './beer.js';
import * as i_windfarm from './windfarm.js';
import * as i_nvg from './nvg.js';
import * as i_spark from './spark.js';
import * as i_stone from './stone.js';
import * as i_foghorn from './foghorn.js';
import * as i_ice from './ice.js';
import * as i_phaeton from './phaeton.js';
import * as i_eastvan from './eastvan.js';
import * as i_ascent from './ascent.js';
import * as i_postcard from './postcard.js';
import * as i_wires from './wires.js';
import * as i_subway from './subway.js';
import * as i_rainstick from './rainstick.js';
import * as i_windmap from './windmap.js';
import * as i_washline from './washline.js';
import * as i_fireworks from './fireworks.js';
import * as i_launch from './launch.js';
import * as i_railgun from './railgun.js';
import * as i_bismuth from './bismuth.js';
import * as i_flametest from './flametest.js';
import * as i_meteor from './meteor.js';
import * as i_rubens from './rubens.js';
import * as i_lichtenberg from './lichtenberg.js';
import * as i_vortex from './vortex.js';
import * as i_dijkstra from './dijkstra.js';
import * as i_trainride from './trainride.js';
import * as i_benelux from './benelux.js';
import * as i_foil from './foil.js';
import * as i_sequin from './sequin.js';
import * as i_oilslick from './oilslick.js';
import * as i_ink from './ink.js';
import * as i_glow from './glow.js';
import * as i_shadyos from './shadyos.js';
import * as i_flock from './flock.js';
import * as i_coil from './coil.js';
import * as i_frost from './frost.js';
import * as i_harmono from './harmono.js';
import * as i_flap from './flap.js';
import * as i_dandelion from './dandelion.js';
import * as i_musicbox from './musicbox.js';
import * as i_tvtree from './tvtree.js';
import * as i_orbits from './orbits.js';
import * as i_eyes from './eyes.js';
import * as i_balloons from './balloons.js';
import * as i_morpher from './morpher.js';
import * as i_pop from './pop.js';
import * as i_fidget from './fidget.js';
import * as i_domino from './domino.js';
import * as i_pins from './pins.js';
import * as i_galaxy from './galaxy.js';
import * as i_prism from './prism.js';
import * as i_schlieren from './schlieren.js';
import * as i_purr from './purr.js';
import * as i_steelwool from './steelwool.js';
import * as i_crossing from './crossing.js';
import * as i_fireflies from './fireflies.js';
import * as i_meshball from './meshball.js';
import * as i_cuttle from './cuttle.js';
import * as i_turing from './turing.js';
import * as i_washer from './washer.js';
import * as i_windtunnel from './windtunnel.js';
import * as i_carwash from './carwash.js';
import * as i_cauldron from './cauldron.js';
import * as i_ramen from './ramen.js';
import * as i_depanneur from './depanneur.js';
import * as i_carpark from './carpark.js';
import * as i_rupert from './rupert.js';
import * as i_calaeno from './calaeno.js';
import * as i_planetarium from './planetarium.js';
import * as i_deepfield from './deepfield.js';
import * as i_doner from './doner.js';
import * as i_ladder from './ladder.js';
import * as i_boomerang from './boomerang.js';
import * as i_pottery from './pottery.js';
import * as i_press from './press.js';
import * as i_lathe from './lathe.js';
import * as i_sharpener from './sharpener.js';
import * as i_tiltmaze from './tiltmaze.js';
import * as i_crossroads from './crossroads.js';
import * as i_sorter from './sorter.js';
import * as i_scramble from './scramble.js';
import * as i_kintsugi from './kintsugi.js';
import * as i_honey from './honey.js';
import * as i_bowl from './bowl.js';
import * as i_terrarium from './terrarium.js';
import * as i_kaleido from './kaleido.js';
import * as i_ferro from './ferro.js';
import * as i_icebreach from './icebreach.js';
import * as i_sonder from './sonder.js';
import * as i_neon from './neon.js';

export const icons = {
  "pool": i_pool,
  "putty": i_putty,
  "scope": i_scope,
  "walker": i_walker,
  "sand": i_sand,
  "fire": i_fire,
  "magnet": i_magnet,
  "moire": i_moire,
  "aquarium": i_aquarium,
  "pendulum": i_pendulum,
  "harp": i_harp,
  "glass": i_glass,
  "tesseract": i_tesseract,
  "soap": i_soap,
  "zipper": i_zipper,
  "bubbles": i_bubbles,
  "rain": i_rain,
  "top": i_top,
  "plasma": i_plasma,
  "marble": i_marble,
  "lava": i_lava,
  "chladni": i_chladni,
  "snow": i_snow,
  "viaduct": i_viaduct,
  "trails": i_trails,
  "sonar": i_sonar,
  "chamber": i_chamber,
  "window": i_window,
  "bread": i_bread,
  "frietkot": i_frietkot,
  "chocolate": i_chocolate,
  "motorway": i_motorway,
  "observatory": i_observatory,
  "deepvent": i_deepvent,
  "bz": i_bz,
  "peapod": i_peapod,
  "spectrogram": i_spectrogram,
  "sorting": i_sorting,
  "doubleslit": i_doubleslit,
  "contour": i_contour,
  "piwalk": i_piwalk,
  "jellyfish": i_jellyfish,
  "wreckingball": i_wreckingball,
  "tablecloth": i_tablecloth,
  "fakecash": i_fakecash,
  "dichroic": i_dichroic,
  "supercon": i_supercon,
  "eventhorizon": i_eventhorizon,
  "glowworm": i_glowworm,
  "rosewindow": i_rosewindow,
  "starchart": i_starchart,
  "whiteout": i_whiteout,
  "interchange": i_interchange,
  "humpyard": i_humpyard,
  "greenwave": i_greenwave,
  "fruit": i_fruit,
  "forge": i_forge,
  "milkcrown": i_milkcrown,
  "stirbar": i_stirbar,
  "chromatography": i_chromatography,
  "traffic": i_traffic,
  "hurricane": i_hurricane,
  "shiplaunch": i_shiplaunch,
  "pickle": i_pickle,
  "leafshadows": i_leafshadows,
  "desirepaths": i_desirepaths,
  "opal": i_opal,
  "gasgiant": i_gasgiant,
  "steelworks": i_steelworks,
  "steelline": i_steelline,
  "lavacoast": i_lavacoast,
  "wheat": i_wheat,
  "eclipse": i_eclipse,
  "cloudbottle": i_cloudbottle,
  "tide": i_tide,
  "hookloop": i_hookloop,
  "geoboard": i_geoboard,
  "wavemachine": i_wavemachine,
  "epicycles": i_epicycles,
  "albedo": i_albedo,
  "jethover": i_jethover,
  "volcano": i_volcano,
  "calving": i_calving,
  "waterwheel": i_waterwheel,
  "spillway": i_spillway,
  "chemgarden": i_chemgarden,
  "lanterns": i_lanterns,
  "drone": i_drone,
  "degauss": i_degauss,
  "fibrelamp": i_fibrelamp,
  "dewweb": i_dewweb,
  "tornado": i_tornado,
  "canal": i_canal,
  "broodsnijder": i_broodsnijder,
  "tarpwrap": i_tarpwrap,
  "flarestack": i_flarestack,
  "beer": i_beer,
  "windfarm": i_windfarm,
  "nvg": i_nvg,
  "spark": i_spark,
  "stone": i_stone,
  "foghorn": i_foghorn,
  "ice": i_ice,
  "phaeton": i_phaeton,
  "eastvan": i_eastvan,
  "ascent": i_ascent,
  "postcard": i_postcard,
  "wires": i_wires,
  "subway": i_subway,
  "rainstick": i_rainstick,
  "windmap": i_windmap,
  "washline": i_washline,
  "fireworks": i_fireworks,
  "launch": i_launch,
  "railgun": i_railgun,
  "bismuth": i_bismuth,
  "flametest": i_flametest,
  "meteor": i_meteor,
  "rubens": i_rubens,
  "lichtenberg": i_lichtenberg,
  "vortex": i_vortex,
  "dijkstra": i_dijkstra,
  "trainride": i_trainride,
  "benelux": i_benelux,
  "foil": i_foil,
  "sequin": i_sequin,
  "oilslick": i_oilslick,
  "ink": i_ink,
  "glow": i_glow,
  "shadyos": i_shadyos,
  "flock": i_flock,
  "coil": i_coil,
  "frost": i_frost,
  "harmono": i_harmono,
  "flap": i_flap,
  "dandelion": i_dandelion,
  "musicbox": i_musicbox,
  "tvtree": i_tvtree,
  "orbits": i_orbits,
  "eyes": i_eyes,
  "balloons": i_balloons,
  "morpher": i_morpher,
  "pop": i_pop,
  "fidget": i_fidget,
  "domino": i_domino,
  "pins": i_pins,
  "galaxy": i_galaxy,
  "prism": i_prism,
  "schlieren": i_schlieren,
  "purr": i_purr,
  "steelwool": i_steelwool,
  "crossing": i_crossing,
  "fireflies": i_fireflies,
  "meshball": i_meshball,
  "cuttle": i_cuttle,
  "turing": i_turing,
  "washer": i_washer,
  "windtunnel": i_windtunnel,
  "carwash": i_carwash,
  "cauldron": i_cauldron,
  "ramen": i_ramen,
  "depanneur": i_depanneur,
  "carpark": i_carpark,
  "rupert": i_rupert,
  "calaeno": i_calaeno,
  "planetarium": i_planetarium,
  "deepfield": i_deepfield,
  "doner": i_doner,
  "ladder": i_ladder,
  "boomerang": i_boomerang,
  "pottery": i_pottery,
  "press": i_press,
  "lathe": i_lathe,
  "sharpener": i_sharpener,
  "tiltmaze": i_tiltmaze,
  "crossroads": i_crossroads,
  "sorter": i_sorter,
  "scramble": i_scramble,
  "kintsugi": i_kintsugi,
  "honey": i_honey,
  "bowl": i_bowl,
  "terrarium": i_terrarium,
  "kaleido": i_kaleido,
  "ferro": i_ferro,
  "icebreach": i_icebreach,
  "sonder": i_sonder,
  "neon": i_neon,
};
