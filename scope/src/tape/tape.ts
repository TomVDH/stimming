/* ---------- the tape: a song on the scope's own voice ---------- */
// Every note plays a curve as its waveform, as Pen mode plays a shape.
// The shape runs one lap per cycle: x to the left ear, y to the right.
// Each voice is a soft analogue tone: a few harmonics, no harsh edges.
// The left ear gets the tone; the right ear gets it a quarter turn on.
// One note draws a circle; a chord ties a steady Lissajous rosette.
// The main scope plays the sung line; each mini in the ring plays one part, up to three notes.
// The drums are a falling sine ring and soft bursts of noise.
// Gentle harmonics keep every figure round: sharp upper partials draw squares and diamonds.
import { reduced } from '../../../shared/stim.js';
import { sound } from '../../../shared/stim.js';
import { clamp, drifting, TAU } from '../util.ts';
import { type LoadedSong, type NoteTuple, type PartSpec, type PartState, type PartWithNotes, type SongSpec, type Tape, type TapeChunk, type Vec2, type Vec3 } from '../types.ts';
import { feedFull, tapeBus } from './mix.ts';
import { game } from '../state.ts';
import { ensureChain, sync } from '../sound/sound.ts';
import { IK, pt } from '../signal/traces.ts';
import { SPIN_T, SR } from '../signal/space.ts';
import { changed } from '../signal/beam.ts';
import { HZ, kit, now, SIN, store, ui } from '../main.ts';
import { poke } from '../loop.ts';
import { stir } from '../sound/duck.ts';
import { artDim, noteOf, paintHud } from '../hud.ts';
import { inst, MAXSEG } from '../crt/shaders.ts';
export const TONES: Record<string, number[]> = {
  soft: [1, 0.1], warm: [1, 0.2, 0.05], saw: [1, 0.25, 0.08],
  square: [1, 0, 0.12], tri: [1, 0, -0.06], bass: [1, 0.25, 0.05],
};
// Twelve minis: the ring without its corners. Fourteen: the ring without its side middles.
// Clockwise from the top left; the drums take the middle three of the bottom row.
export const R12: Vec2[] = [[-2, 4], [0, 4], [2, 4], [4, 2], [4, 0], [4, -2], [2, -4], [0, -4], [-2, -4], [-4, -2], [-4, 0], [-4, 2]];
export const R14: Vec2[] = [[-4, 4], [-2, 4], [0, 4], [2, 4], [4, 4], [4, 2], [4, -2], [4, -4], [2, -4], [0, -4], [-2, -4], [-4, -4], [-4, -2], [-4, 2]];
// Ten minis in an even ring: three top, three bottom, two each side.
// The INVISIBLE portrait: a man in a beret, saluting. Denser marks are brighter.
export const SNAKE = [
  '                                                 . :.                   ..... ... .... .........   .',
  '                                          ..    .  ---=++*%#++=====-::      .        .. .. ....... .',
  '                                                 *#*+=+*#**+-----::-======.  .       ....  ........',
  '                                       ..      # .:=**#+-.   :.:-.    :::-=    .. .....   ..........',
  '                                       .     %=-::+#*-.    ..---.---       .....  .  . ...... ..  ..',
  '                                    ......  #=---*#+:  ......:--::=:.  ..    ...                  ..',
  '                                    .. ..  #*==+*#-  +=   .....:::::    . .  ....   ...      . .....',
  '                         ...        .. .  #*+++*+=*%@@*+%+ ..   ...:          . ...     .      ... .',
  '                         ...  . .  .. . .%***#%@@%%%*%@@@+                 .-       .     .       ..',
  '                         ..........  .. ##@@%#@@@@@@%@@#            .:-: ..  -       ..     ..',
  '                         . .......     @@@@##@@@@@#=++=.      .:..==+++-.    +      ..        .',
  '                         .....      @@@@@@%%%@%##*:.    .-=+++=-=++====-.    -. ..       ..   .',
  '                                 %@@@@%@@%#%*++==-.:-=+++++==-=++++=----=:  -+  .  ... .     .   .',
  '                .        . .. *@@@#%@@#**++=-:.   .::---=--:-+=--:::::::-:  :*. ....  ..   ..   . .',
  '              ....     .   #@@@@@%%@#+++++#- ##++- .....  -+-.    .-..-==: .-+.     ..  ..     . .',
  '           .     ......*%@@@@@@@%********%#-#@@++-:-::.  +#-:.::------===: :=*..        ..        .',
  '                .   #@@@@@@@@@#++****++- #+:*@@#+-.     *@@------========: :==::  .',
  '            .  .#@@@@@@%@@@@%*++**+++=::.=@%-@@%=. ::=#@@@*:---====+=====. ---           ..    .....',
  '   ..          @@###%%%%%%#*+**+==+-----::@@-*@%*+@@@#+@@@-==---========- :=:-:  .     .      ..:. .',
  '..  %@#  :-:----...-+*#*++++++=-==..:---:=+*-.%@-%@@=::#=--=-.:-====--=-     =-.        .       .',
  '*#%#*=  :::=====++++============---:----.=++-:+**@@*+****+....:-=-=+=::.     .=:.      .      .  ...',
  '*+=-:. .-::.=====+=+=========------::::..=+=+---*@%**====-:::--:...-+:       .---  .   .        .',
  '::....:::-:::-----===-=+*+=::===--::::..+*=.--.:+@#*-.:=-::::---:...=:        .--:         ..     --',
  '...:::::..::::::     .-==*+:.--=-=-::-::+#-:==:.-*#*::#%+-----====:::.    :+:::-::::::.    .  ..:---',
  ':.............   -= :::==+=:..:--=--:-:.=+-=.#+-::+*:-*=-:...:----:..    . ----::-::.::::.    ---::.',
  '..::::::::::.  -%++*+=::..  ..:--=-::::.  ++ *@+-.:--+#*=--:. .....    .-:  :-::--:. .:::-:::::--:::',
  ':::::::::..  :*@=-:-====+=-::::..:-=-  .=%#-  @@%-  :==-:.  ...      .---:   :-:::::::...::-::::::-:',
  '::::::..   :*@@+--  .   .:-=+==-:    :#%%%+-   +@@#-. ...    .     .-=---:     .:::-:-:...::::::::::',
  '::.:.   :+%%##* +. ....    .:-=+***++%%#*+=-. ...=%@#=:         .:-===-::         .    .:--:      .:',
  '....  =%%%#==+- =  ........     .....:==-:--.  :-..=#%%*=.....:-====----:          :::.:-:.::::.',
  '.... .%#=.-==::-: ..............           ::  .---::+#= .-.....:-=---::               ...',
  '..     :-  ..:--:.:.......................  .   :---:::: :+:::. .-::--::',
  '. ...           ...................  .........   ---::--=. :::..---::--.',
  '.............. .  .  ............     .........   :-::-:-: .:. -:::::::',
  '......... ................. ....        ..  .. .   -:-:::-. . .-:::::-',
  '......... ...........                    ...        --:::: :....::::::',
  '................  .....                   .::....    :::- .:... :::-:                              .',
  '............. ....   ..                     ......    --- .:.:: .:-:',
  '..................    .                         ..     -: .....  --               ::  .',
  '.......  .........                                      .........-.               .:  : .- ====:',
  '.....................                                    ...::...           :-     =-=+=..--. :-:',
  '.......  .... ..  .                                       .::::.            .-:  .=:     -   : ::',
  '....... ........                                           .::.              .- .-       .. .=-',
  '.................                                           ..                               :: .',
];
// The YAKUZA portrait: a man in a pale suit, looking down.
export const KIRYU = [
  '.......  .................  ....:.. ...... ....                   :-::::...................:::::::::',
  '           ............    ...... .........                        .-----------::--:--::::.:::::::::',
  '    .               ..   .:..............                            ....::---:..::::::-:..:::::::::',
  '    ..    ..      ..  .. ...    ..                                   .:.....:-:..:::::::....::::::::',
  '                      .. ..:...  ...                                  --:....::.............::::::::',
  '                     ::.....::..  ...                                 :--:...::...:.........::::..::',
  '          .          .: :    ...                                      .--..:--:.............::::.:::',
  '                       +@@+.                                          :-::::-::.............::::::::',
  '                       %@@@@@+:                                       :-::::::::...........:::::::::',
  '                       @@@@@@@@@%+======++**#**++++=-                 --:......:::.........::::::::.',
  '                       @@@@@@@@@@@@@@@@@@%%%##**++++=.               :-:. .......::........:::::....',
  '                      :@@@@@@@@@%%%%#####*****+++====.              .:::. ..................::...::.',
  '                      #@@@@@@@%%%%%%##%%#####**++====            ..:--::. ......... .......::.......',
  '                      :*@@@@@@%%%@%%%%%%%%#*+++++===--.         --:===-............... . ..:........',
  '                      +%:-*%@@@#@@#%@##%%#*+*#%#++======-     .==.:=+=:..:::.::::::::::. ...........',
  '                      @@*.   -+*@%+%%####*+*+=-:.::----=+:    == .:==:..      ..........  ..........',
  '                      %@@#=.   .=*=-:         ....:--====-   :+=.:---:....::.... . ....   ..........',
  '                .-==++%@@@@##%%#%@%:..:. .   ::.:-=++====-  :==-===*+==-::::::::::.::::   ..........',
  '   .--==++*##%%%%%%%%%%%@@@@@@@@@@*---=+*++++==++++++==-:. :==++= -#*+++=----::::::::::::::::::.....',
  '*%%%%%%###%%%#%%%%%%%%%%%@@@@%%@@%=-===*#%%%%##**++==-:....-::.:  :#*++++=-===------::::::::::::::::',
  '%########%%%%%%%%%%%%%%%%@@%#+#@@*----=+++**+++++=-::..::.:::-: . :#*++++=-========----------:::::::',
  '%%%%%%%%%%%%%%%%%%%%%%%%%%@@##@@@*---:.-==+++==--:::::--..:::-:.. :#*++++=-=================-------:',
  '######%%%%%%%%%%%%%%%%%@@ +@@@@@#=-=-. -=======---------..:-::: . -#*+++*=-=========================',
  '%###%%%%%%%%%%%%%%%%%%@@=  @@@%*:..:--=++=====---------: :--..... =#*+***=-=========================',
  '%###%%%%%%%%%%%%%%%%%@@%   *%%%@#%#==========---::---:  .--::..   *#++***============++++++++++++===',
  '%#*##%%%%%%%###%%%%%%@@     %%*#*+------:--=--:::--.   :--::::.   ##++***===========+++++++++++++++*',
  '@#*##%%%%%%%###%%%%%@@:     =%+==---:.:::---:::-:.  .::--:::::.  -#*++***+========++=+++++++++++=+*+',
  '@%**#%%@@@%%###%%%%@@=   .   #@@#**+=--------::...::::::::::::.  *#++**+*+==========+++++++++==++***',
  '-@#+#%@@@@%%###%%%@@+   ..    *@%#%#*++=--:.......::::::::::..  .#*++**+*+-=========+++++++=+*#%%%@@',
  ' *@**%@@@@%####%%@@+ .  .. .    .:-=-:::.   ...  .::-::::::.:.  .#*++*++**===========+++===+*%@@%@@-',
  '- *#=#@@@@%###%%@@+.:  :.. .        ..:-===:.::::---:::::::::   .#*++*+++*===========+++===*%@%%@@:',
  '+-.:-=#@@@@%*#%@@*.:  ::.....   ...... .-+##=:-+*#*-...:::::     *++**+=+*===========+++==+#%%#@*..=',
  '+-:..:=%@@%#**%@*.:  :-..::..    :::::.:-+#%+::*%@#:.-==-:.      +*++++=+*===========++==-=##*#- =#%',
  '*+--:.:=#@%%##%+ .         ..    ..::::=++**+--*%%*+#%%#**-  .   -*++++==++==========++=--=*==.-#@@@',
  '*+==-:.:=#%%%#:   ..:=+*#%#: ::    ....:-=====-+#####****+--::.  :*+++===++==========++=====:.-#@@@@',
  '+==--:. :+#%%#=+%@@%%@@@@@@-  -.   .....::-=====*#*+++=-.:==----::+*++====++=======-=======..:==*%@@',
  '==--:::. :*###%@%*++*#%%%@%+        .:::::::---=+****-      .=---:-++==============-===----+*##**#%@',
  '----::::. :***##*+=+*#%%%%%*:     ..  :::::::::-=+**#=       %#=--:++---==---====------:+%@@@@@@@%#%',
  '===--::::. .++*##+==+*##%%@%+      ....::::::::::-=+#*      =%*=---+**=---------------:.#@@@@@@@@@%%',
  '++=-::::::.  =*#%#=-=*###%%%#:     ...:..-::::::::-+*- ::.. #%+----=+****++===------::.-%@@@@@@@@@@@',
  '*=-::::::...  =*#%*--+####%%%+      .::-..--:::::-+*=.:-::. *@+:---:=+*******+=-----:. =@@@@@@%%@@@@',
  '=-.::::::.... .+*##+:=*###%%%#-     .::-: .-::::.-+=:==-::  *@+::--.::-+*****+::----:. +@@@@@@@%%%%%',
  '::::::::.....  :=*##=-+####%%#+.    .:::=: :::::.-=--=-.:   *@=::--:-=+****#*-.:-::::. -%@@@@@@@@@@%',
  ':::::::......   -=*##=-+####%%*-.   ..::#*  :::..:--::...   *@=::::::=+****#+:.::::::. -#%@@@@@@@@%%',
  ':::::::.....    .-=*#*--*###%%#=:    ...::.  ::..:--   ..   *@+.:::::-=+**##=.:::::::. +##%@@@@@@@%%',
  '::::::.....       :=*#*-=*###%%*-.    ..:::.  ....:-.  .--:.+@+:::::::=++*#*. ::::::: .%%##%@@@@@@%%',
];
export const R10: Vec2[] = [[-2, 4], [0, 4], [2, 4], [4, 2], [4, -2], [2, -4], [0, -4], [-2, -4], [-4, -2], [-4, 2]];
export const SONGS: Record<string, SongSpec> = {
  stars: {
    url: 'messages.mid',
    main: { tracks: ['Strings MAIN VOCALS'], tone: 'warm', env: 'pad' },
    // The ring runs clockwise from the top left, the busiest parts first.
    // Levels: bright and high parts sit lower, so the mix stays easy on the ear.
    // The three drums sit in the middle of the bottom row.
    parts: [
      { tracks: ['Synthesizer MAIN SAW CHORDS'], tone: 'saw', env: 'pad' },
      { tracks: ['Bass Guitar MAIN FART BASS'], tone: 'saw', env: 'pad' },
      { tracks: ['Synthesizer BASS SLINE'], tone: 'bass', env: 'pad', lv: 2.2 },
      { tracks: ['Smooth Synth MAIN CHORDS'], tone: 'tri', env: 'pad' },
      { tracks: ['Rhodes MAIN CHORDS'], tone: 'soft', env: 'pluck', decay: 1.2, lv: 0.8 },
      { tracks: ['Synthesizer VOCAL WAW SAW'], tone: 'saw', env: 'pad', lv: 0.8 },
      { tracks: ['Synthesizer SOLO BIT'], tone: 'tri', env: 'pad', lv: 0.6 },
      { tracks: ['Steel Drums MAIN'], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.55 },
      { tracks: ['Scifi MAIN'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['909 Drum Kit HI', '909 Drum Kit OPEN'], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['909 Drum Kit SNS', 'Electric Drum Kit EXTRAS'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit KICKS', 'Electric Drum Kit TOMS', '2023 Drum Kit TOMS'], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Synthesizer MAIN TRI HIG NOTES'], tone: 'tri', env: 'pad', lv: 0.55 },
      { tracks: ['Vibraphone MAIN SHORTS'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.6 },
      { tracks: ['Synthesizer SQUARE LICKS'], tone: 'square', env: 'pad', lv: 0.6 },
      { tracks: ['Xylophone MAIN'], tone: 'soft', env: 'pluck', decay: 0.25, lv: 0.5 },
    ],
    kit: 'messages-kit',
    title: 'Messages from the Stars', artist: 'The Rah Band · arr. Wezz', year: 1983, label: 'TMT Records',
  },
  // Das Model, codeword MODEL: the site's own render is its full mix (O); it starts on the scope voice like every song.
  // Eight minis in an even ring; the kick and the snare split one drum track.
  model: {
    url: 'model.mid', mp3: 'model.mp3',
    // The smooth synth carries the tune; it takes the main scope.
    main: { tracks: ['Smooth Synth (Classic)'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Bass (Classic)'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Triangle'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Muted E-Guitar'], tone: 'warm', env: 'pluck', decay: 0.3 },
      { tracks: ['Koto'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.6 },
      { tracks: ['Electric Drum Kit'], keys: [47], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit'], skip: [47], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Flute (Classic)'], tone: 'soft', env: 'pad', lv: 0.7 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
    ],
    kit: 'model-kit',
    title: 'Das Model', artist: 'Kraftwerk · arr. gurkin4', year: 1978, label: 'Kling Klang / EMI',
  },
  // An Online Sequencer export writes each note at kit note + 24 (off), volumes to 50 (velDiv).
  // Its notes sound an octave above their MIDI numbers, so the scope voice lifts them (octUp).
  // MONDAY: Blue Monday; doubled tracks share a mini; the 909 kit maps GM notes back to kit notes.
  monday: {
    url: 'monday.mid', kit: 'monday-kit', velDiv: 50, off: 24, octUp: 12, snap: true,
    title: 'Blue Monday', artist: 'New Order', year: 1983, label: 'Factory Records',
    // The electric piano plays the vocal line; it sings on the main scope.
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      // The sequenced bass rides the iconic beat: each note strikes and dies, so it stays on the beat.
      { tracks: ['Synth Bass (Classic)'], tone: 'bass', env: 'pluck', decay: 0.12, lv: 2 },
      // The riff is written as 27 ms notes; a short ring keeps its 16ths crisp.
      // It strikes at once while the kick's punch builds, so it sits 12 ms late to land with it.
      { tracks: ['Sitar', 'Church Organ (Classic)', 'Acoustic Gtr (Classic)'], tone: 'warm', env: 'pluck', decay: 0.1, lag: 0.012 },
      { tracks: ['Pop Synth (Classic)'], tone: 'soft', env: 'pad', lv: 0.8 },
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Scifi'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Smooth Synth (Classic)'], tone: 'tri', env: 'pad', lv: 0.8 },
      // The song is its drums: they sit well forward, the later beats most of all.
      { tracks: ['909 Drum Kit'], keys: [42, 46, 49, 59], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.8 },
      { tracks: ['909 Drum Kit'], keys: [37, 38, 39], drum: 'snare', env: 'hit', decay: 0.12, lv: 1.6 },
      { tracks: ['909 Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 2.2 },
      { tracks: ['909 Drum Kit'], keys: [41, 43, 45, 47, 48, 50], drum: 'kick', env: 'hit', decay: 0.18, lv: 2 },
      { tracks: ['Muted E-Guitar', 'Bass Guitar (Classic)'], tone: 'bass', env: 'pad', lv: 1.2 },
      { tracks: ['8-Bit Sine'], tone: 'soft', env: 'pad', lv: 0.5 },
    ],
    full: {
      'Scifi': ['sample', 0.3, 7, 0], 'Sitar': ['sample', -0.2, 22, 0], 'Pop Synth (Classic)': ['sample', 0.2, 30, 0],
      'Church Organ (Classic)': ['sample', 0.1, 28, 0], 'Acoustic Gtr (Classic)': ['sample', -0.1, 1, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0],
      '8-Bit Sine': ['sine8', 0.1], '8-Bit Sawtooth': ['saw8', 0.2],
      '909 Drum Kit': ['sample', 0, 42, 0, 24, { 35: 5, 36: 4, 38: 8, 41: 9, 43: 10, 45: 11, 47: 12, 48: 13, 50: 14, 37: 15, 39: 16, 42: 18, 46: 20, 49: 21, 59: 22 },
        { 35: 1.4, 45: 2, 38: 1.8, 42: 1.8 }],
    },
  },
  // AROUND: an Online Sequencer export.
  around: {
    url: 'around.mid', kit: 'around-kit', velDiv: 50, off: 24, octUp: 12,
    title: 'You Spin Me Round', artist: 'Dead or Alive', year: 1984, label: 'Epic Records',
    // The electric piano carries the tune; it takes the main scope.
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
    pos: R10,
    parts: [
      { tracks: ['Smooth Synth (Classic)'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Grand Piano (Classic)'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Harpsichord'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Slap Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Electric Drum Kit'], keys: [42, 44, 46, 49], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [38, 39, 40, 41], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit'], keys: [35, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Ragtime Piano'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.7 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
    ],
    full: { 'Electric Drum Kit': ['sample', 0, 31, 0, 24] },
  },
  // PLASTIC: an Online Sequencer export; doubled tracks share a mini; twelve minis, no corners.
  plastic: {
    url: 'plastic.mid', kit: 'plastic-kit', velDiv: 50, off: 24, octUp: 12, snap: true,
    // Doubled tracks are dropped, so each part plays once.
    drop: ['Muted E-Guitar', 'Violin (Classic)', '8-Bit Triangle'],
    title: 'Plastic Love', artist: 'Mariya Takeuchi', year: 1984, label: 'Moon Records',
    // The 8-bit square carries the tune; it takes the main scope and sings one note at a time.
    main: { tracks: ['8-Bit Square'], tone: 'warm', env: 'pad' },
    pos: R14,
    parts: [
      { tracks: ['Electric Guitar'], tone: 'warm', env: 'pluck', decay: 0.4 },
      { tracks: ['Koto', 'Dist. Guitar (Classic)'], tone: 'warm', env: 'pluck', decay: 0.4 },
      { tracks: ['Grand Piano'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['8-Bit Sine', '8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Violin'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Electric Drum Kit'], keys: [42, 44, 46, 49, 51, 56, 57, 76], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [38, 40], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2023 Drum Kit', 'Electric Drum Kit'], keys: [27, 36], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit', 'Electric Drum Kit 2'], keys: [41, 43, 45, 47, 48, 50], drum: 'kick', env: 'hit', decay: 0.18 },
      { tracks: ['Pizzicato', 'Cello'], tone: 'warm', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Elec. Piano (Classic)': ['sample', -0.15, 0, 0], 'Grand Piano': ['sample', 0.15, 41, 0], 'Violin (Classic)': ['sample', 0, 11, 0],
      'Synth Pluck (Classic)': ['sample', 0.1, 6, 0], 'Electric Guitar': ['sample', -0.25, 4, 0], 'Muted E-Guitar': ['sample', 0.25, 35, 0],
      'Trombone (Classic)': ['sample', 0.1, 10, 0], 'Koto': ['sample', 0.3, 33, 0], 'Pizzicato': ['sample', -0.3, 20, 0],
      'Dist. Guitar (Classic)': ['sample', -0.2, 38, 0], 'Cello': ['sample', -0.1, 45, 0], 'Violin': ['sample', 0.1, 46, 0], 'Bass': ['sample', 0, 48, 0],
      '8-Bit Triangle': ['tri', 0], '8-Bit Square': ['square', -0.2], '8-Bit Sine': ['sine8', 0.1], '8-Bit Sawtooth': ['saws', 0.2],
      'Electric Drum Kit': ['sample', 0.1, 31, 0, 24], 'Electric Drum Kit 2': ['sample', -0.1, 31, 0, 24], '2023 Drum Kit': ['sample', 0, 53, 0, 24],
    },
  },
  // WHIRLING: a partial arrangement; the song ends with its last note.
  whirling: {
    url: 'whirling.mid', kit: 'whirling-kit',
    title: 'Whirling-In-Rags 8 AM', artist: 'British Sea Power · arr. fallh0und', year: 2019, label: 'ZA/UM',
    main: { tracks: ['Jazz Guitar'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Distortion Guitar'], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Acoustic Guitar'], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Grand Piano'], tone: 'soft', env: 'pluck', decay: 1 },
      { tracks: ['Rhodes'], tone: 'soft', env: 'pluck', decay: 1.2, lv: 0.8 },
      { tracks: ['Violin'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Cello'], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Electric Drum Kit'], keys: [54], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [50], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Electric Drum Kit'], keys: [48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Trombone'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Lucent Choir'], tone: 'soft', env: 'pad', lv: 0.7 },
      { tracks: ['Bass', 'Muted E-Guitar'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Bass': ['sample', 0, 48, 0], 'Jazz Guitar': ['sample', 0, 32, 0], 'Acoustic Guitar': ['sample', -0.2, 58, 0],
      'Grand Piano': ['sample', 0.15, 41, 0], 'Distortion Guitar': ['sample', 0.2, 44, 0], 'Violin': ['sample', -0.1, 46, 0],
      'Rhodes': ['sample', -0.3, 62, 0], 'Cello': ['sample', -0.2, 45, 0], 'Trombone': ['sample', 0.1, 51, 0], 'Lucent Choir': ['sample', 0, 59, 0],
    },
  },
  // DOTA: the full arrangement; the doubled guitars share the main scope, four minis.
  dota: {
    url: 'dota.mid', kit: 'dota-kit',
    title: 'DotA', artist: 'Basshunter · arr. Blubbpaule', year: 2006, label: 'Warner Music Sweden',
    // The voice track sings on the main scope; the pluck and the sawtooth split by register.
    main: { tracks: ['Voice'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Pluck (Classic)'], range: [77, 127], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synth Pluck (Classic)'], range: [74, 76], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synth Pluck (Classic)'], range: [0, 73], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['EDM Kit (E)'], keys: [56], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['EDM Kit (E)'], keys: [40], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['EDM Kit (E)'], keys: [43, 47, 53], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Sawtooth Beat'], range: [0, 51], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['Sawtooth Beat'], range: [52, 127], tone: 'saw', env: 'pad', lv: 0.5 },
    ],
    full: { 'EDM Kit (E)': ['sample', 0, 60, 0], 'Synth Pluck (Classic)': ['sample', 0.15, 6, 0], 'Sawtooth Beat': ['saws', -0.1], 'Voice': ['square', 0] },
  },
  // SOVIET: one piano track; the main scope sings its top line, eight minis split the rest by register.
  soviet: {
    url: 'soviet.mid', kit: 'soviet-kit',
    title: 'Soviet March', artist: 'James Hannigan · Red Alert 3', year: 2008, label: 'Electronic Arts',
    main: { tracks: ['Elec. Piano (Classic)'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Elec. Piano (Classic)'], range: [88, 127], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [80, 87], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [75, 79], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [70, 74], tone: 'soft', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [65, 69], tone: 'warm', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [60, 64], tone: 'warm', env: 'pluck', decay: 0.8 },
      { tracks: ['Elec. Piano (Classic)'], range: [54, 59], tone: 'warm', env: 'pad', lv: 1.2 },
      { tracks: ['Elec. Piano (Classic)'], range: [0, 53], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
  },
  // KINO: the lead guitar's top line on the main scope; guitars and bass split by register into twelve minis.
  kino: {
    url: 'kino.mid', kit: 'kino-kit',
    title: 'Группа крови (Blood Type)', artist: 'Кино (Kino) · arr. 166femm', year: 1988, label: 'Self-released (magnitizdat)',
    // The lead guitar plays four-note chords: the main voice sings all four.
    main: { tracks: ['Distortion Guitar'], tone: 'saw', env: 'pad', poly: 4 },
    pos: R12,
    parts: [
      // The acoustic strums up to seven notes: five register minis hold them all.
      { tracks: ['Acoustic Guitar'], range: [79, 127], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [74, 78], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [69, 73], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [64, 68], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Acoustic Guitar'], range: [0, 63], tone: 'warm', env: 'pluck', decay: 0.5 },
      { tracks: ['Smooth Synth'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['2013 Drum Kit'], keys: [50, 52], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['2023 Drum Kit'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2013 Drum Kit'], keys: [43], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['2013 Drum Kit'], keys: [56, 57, 60], drum: 'hat', env: 'hit', decay: 0.3, lv: 0.4 },
      { tracks: ['Bass Guitar'], range: [46, 127], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['Bass Guitar'], range: [0, 45], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: {
      'Acoustic Guitar': ['sample', -0.2, 58, 0], 'Distortion Guitar': ['sample', 0.15, 44, 0], 'Bass Guitar': ['sample', 0, 54, 0],
      'Smooth Synth': ['sample', 0.2, 52, 0], '2013 Drum Kit': ['sample', 0, 40, 0], '2023 Drum Kit': ['sample', 0, 53, 0],
    },
  },
  // TOCCATA: an organ piece for orchestra; the top line on the main scope, the full ring split by register.
  toccata: {
    url: 'toccata.mid', kit: 'toccata-kit',
    title: 'Toccata and Fugue in D minor, BWV 565', artist: 'J. S. Bach · arr. Drake', year: 'c. 1704', label: 'public domain',
    main: { tracks: ['Violin', 'Strings'], tone: 'warm', env: 'pad' },
    // The violin doubles the strings note for note, so the strings take eleven registers.
    parts: [
      { tracks: ['Strings'], range: [90, 127], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [84, 89], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [79, 83], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [75, 78], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [71, 74], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [67, 70], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [63, 66], tone: 'warm', env: 'pad', lv: 0.8 },
      { tracks: ['Strings'], range: [59, 62], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [55, 58], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [50, 54], tone: 'warm', env: 'pad', lv: 1 },
      { tracks: ['Strings'], range: [0, 49], tone: 'bass', env: 'pad', lv: 1.3 },
      { tracks: ['Brass'], range: [70, 127], tone: 'saw', env: 'pad', lv: 0.6 },
      { tracks: ['Brass'], range: [0, 69], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Violin (Classic)'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Vibraphone'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.6 },
      { tracks: ['Concert Harp'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
    ],
    full: {
      'Strings': ['sample', 0, 47, 0], 'Violin': ['sample', -0.2, 46, 0], 'Brass': ['sample', 0.2, 61, 0],
      'Violin (Classic)': ['sample', -0.3, 11, 0], 'Vibraphone': ['sample', 0.3, 34, 0], 'Concert Harp': ['sample', 0.25, 18, 0],
    },
  },
  // CHOPIN: one piano; the right hand's top line on the main scope, eight minis by register.
  // Its aside, a small note, runs up the left edge.
  chopin: {
    url: 'chopin.mid', kit: 'chopin-kit', aside: '<3 BYY',
    title: 'Minute Waltz, Op. 64 No. 1', artist: 'Frédéric Chopin · arr. BrayKen2010', year: 1847, label: 'public domain',
    main: { tracks: ['Grand Piano'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Grand Piano'], range: [92, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [87, 91], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [82, 86], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [78, 81], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [74, 77], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [69, 73], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [62, 68], tone: 'soft', env: 'pluck', decay: 1, lv: 0.8 },
      { tracks: ['Grand Piano'], range: [0, 61], tone: 'bass', env: 'pluck', decay: 1, lv: 1.3 },
    ],
    full: { 'Grand Piano': ['sample', 0, 41, 0] },
  },
  // INVISIBLE: the e-piano's top line on the main scope; the drums take the bottom.
  // At 5 s an ASCII portrait pixelates in over the scopes, holds 9 s and fades.
  invisible: {
    url: 'invisible.mid', kit: 'invisible-kit',
    title: 'Invisible', artist: 'Duran Duran · arr. horsecel', year: 2021, label: 'Tape Modern · BMG',
    art: { rows: SNAKE, at: 5, hold: 9 },
    main: { tracks: ['Electric Piano'], tone: 'soft', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Electric Piano'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.8 },
      { tracks: ['Synthesizer'], tone: 'saw', env: 'pad', lv: 0.6 },
      { tracks: ['8-Bit Square'], tone: 'square', env: 'pad', lv: 0.5 },
      { tracks: ['Pop Synth'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['2023 Drum Kit'], keys: [39], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['2023 Drum Kit'], keys: [45], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['2023 Drum Kit'], keys: [55, 60], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Slap Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
    ],
    full: { 'Electric Piano': ['sample', 0, 43, 0], '2023 Drum Kit': ['sample', 0, 53, 0], 'Slap Bass': ['sample', 0, 29, 0],
      'Pop Synth': ['sample', 0.15, 57, 0], 'Synthesizer': ['saws', -0.2], '8-Bit Square': ['square', 0.2] },
  },
  // YAKUZA: the brass sings the vocal line on the main scope; strings and piano split by register.
  // At 5 s an ASCII portrait pixelates in over the scopes, holds 9 s and fades.
  yakuza: {
    url: 'yakuza.mid', kit: 'yakuza-kit',
    title: 'ばかみたい (Baka Mitai)', artist: 'Takaya Kuroda · arr. RiceLover423', year: 2015, label: 'Sega · Yakuza 0',
    art: { rows: KIRYU, at: 5, hold: 9 },
    main: { tracks: ['Brass'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Strings'], range: [84, 127], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Grand Piano'], range: [80, 127], tone: 'soft', env: 'pluck', decay: 1, lv: 0.7 },
      { tracks: ['Strings'], range: [0, 83], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Jazz Guitar'], tone: 'soft', env: 'pluck', decay: 0.8, lv: 0.7 },
      { tracks: ['Acoustic Guitar'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.7 },
      { tracks: ['Trombone'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Electric Drum Kit'], keys: [54, 56, 57, 58, 61], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Electric Drum Kit'], keys: [47, 48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.5 },
      { tracks: ['Electric Drum Kit'], keys: [49, 50, 52], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Bass Guitar'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Grand Piano'], range: [0, 79], tone: 'soft', env: 'pluck', decay: 1, lv: 0.7 },
      { tracks: ['8-Bit Triangle'], tone: 'tri', env: 'pad', lv: 0.6 },
    ],
    full: { 'Electric Drum Kit': ['sample', 0, 31, 0], 'Strings': ['sample', 0, 47, 0], 'Grand Piano': ['sample', 0.15, 41, 0], 'Brass': ['sample', 0.1, 61, 0],
      'Bass Guitar': ['sample', 0, 54, 0], 'Jazz Guitar': ['sample', -0.2, 32, 0], 'Acoustic Guitar': ['sample', 0.2, 58, 0], 'Trombone': ['sample', -0.1, 51, 0],
      '8-Bit Triangle': ['tri', 0] },
  },
  // DENTAKU: the synth melody and the trombone vocal take turns; both sing on the main scope.
  dentaku: {
    url: 'dentaku.mid', kit: 'dentaku-kit',
    title: '電卓 (Dentaku)', artist: 'Kraftwerk · arr. anonymous', year: 1981, label: 'Kling Klang · EMI',
    main: { tracks: ['Synthesizer', 'Trombone (Classic)'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Synth Pluck (Classic)'], range: [73, 127], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
      { tracks: ['Synthesizer', 'Smooth Synth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Drum Kit'], keys: [44, 47, 48], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Drum Kit'], keys: [52], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Drum Kit'], keys: [40, 54], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Synth Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Synth Pluck (Classic)'], range: [0, 72], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.7 },
    ],
    full: { 'Drum Kit': ['sample', 0, 2, 0], 'Synth Pluck (Classic)': ['sample', -0.15, 6, 0], 'Trombone (Classic)': ['sample', 0.1, 10, 0],
      'Synth Bass': ['sample', 0, 56, 0], 'Smooth Synth': ['sample', 0.2, 52, 0],
      'Synthesizer': ['saws', -0.2], '8-Bit Sawtooth': ['saws', 0.2] },
  },
  // TOUR: the synth pluck's tune on the main scope; the breathing is left out of the file.
  // The arrangement is 100 beats; it plays twice.
  tour: {
    url: 'tour.mid', kit: 'tour-kit', loop: [100 * 60 / 130, 2],
    title: 'Tour de France', artist: 'Kraftwerk · arr. Arustyteakettle', year: 1983, label: 'Kling Klang · EMI',
    main: { tracks: ['Synth Pluck (Classic)'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [4, 2], [4, -2], [2, -4], [-2, -4], [-4, -2], [-4, 2]],
    parts: [
      { tracks: ['Scifi'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['Smooth Synth (Classic)'], range: [60, 127], tone: 'tri', env: 'pad', lv: 0.7 },
      { tracks: ['Smooth Synth (Classic)'], range: [0, 59], tone: 'tri', env: 'pad', lv: 0.7 },
      { tracks: ['Drum Kit'], keys: [40, 50, 51], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Drum Kit'], keys: [44, 48], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Drum Kit'], keys: [39, 42], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['Bass Guitar (Classic)'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Triangle', 'Grand Piano (Classic)'], tone: 'tri', env: 'pad', lv: 0.6 },
    ],
    full: { 'Drum Kit': ['sample', 0, 2, 0], 'Smooth Synth (Classic)': ['sample', 0.1, 3, 0], 'Scifi': ['sample', -0.2, 7, 0],
      'Synth Pluck (Classic)': ['sample', 0.2, 6, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Grand Piano (Classic)': ['sample', 0, 8, 0],
      '8-Bit Triangle': ['tri', 0] },
  },
  // TASCHENRECHNER: the 8-bit square's tune on the main scope; bass and sawtooth on top, the drums below.
  taschenrechner: {
    url: 'taschenrechner.mid', kit: 'taschenrechner-kit',
    title: 'Taschenrechner', artist: 'Kraftwerk · arr. anonymous', year: 1981, label: 'Kling Klang · EMI',
    main: { tracks: ['8-Bit Square'], tone: 'warm', env: 'pad' },
    pos: [[-2, 4], [2, 4], [-3, -4], [0, -4], [3, -4]],
    parts: [
      { tracks: ['8-Bit Sawtooth'], tone: 'saw', env: 'pad', lv: 0.5 },
      { tracks: ['Synth Bass'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['8-Bit Drum Kit'], keys: [45], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['8-Bit Drum Kit'], keys: [43], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['8-Bit Drum Kit'], keys: [44], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
    ],
    full: { '8-Bit Drum Kit': ['sample', 0, 39, 0], 'Synth Bass': ['sample', 0, 56, 0], '8-Bit Square': ['square', -0.2], '8-Bit Sawtooth': ['saws', 0.2] },
  },
  // AUTOBAHN: the lead lines take turns on the main scope; the cello carries the doubled strings, by register.
  // The pizzicato and the classic cello double the cello note for note; they play in the full mix only.
  autobahn: {
    url: 'autobahn.mid', kit: 'autobahn-kit',
    title: 'Autobahn', artist: 'Kraftwerk · arr. richz', year: 1974, label: 'Philips · Kling Klang',
    main: { tracks: ['Violin (Classic)', 'Flute (Classic)', 'Electric Guitar', 'Sitar', 'Trombone (Classic)'], tone: 'warm', env: 'pad' },
    pos: R14,
    parts: [
      { tracks: ['Cello'], range: [84, 127], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [77, 83], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [72, 76], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [67, 71], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [62, 66], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [55, 61], tone: 'warm', env: 'pad', lv: 0.6 },
      { tracks: ['Cello'], range: [0, 54], tone: 'bass', env: 'pad', lv: 1.2 },
      { tracks: ['Bass Guitar (Classic)', 'Slap Bass', '8-Bit Triangle'], tone: 'bass', env: 'pad', lv: 1.4 },
      { tracks: ['808 Drum Kit'], keys: [47, 48, 50, 51], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['808 Drum Kit'], keys: [39, 40, 41], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['808 Drum Kit'], keys: [42, 43, 44, 45], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      { tracks: ['Koto', 'Concert Harp'], tone: 'soft', env: 'pluck', decay: 0.5, lv: 0.7 },
      { tracks: ['Music Box'], tone: 'soft', env: 'pluck', decay: 0.6, lv: 0.6 },
      { tracks: ['Violin (Classic)', 'Flute (Classic)', 'Electric Guitar', 'Sitar', 'Trombone (Classic)'], tone: 'warm', env: 'pad', lv: 0.6 },
    ],
    full: { '808 Drum Kit': ['sample', 0, 36, 0], 'Pizzicato': ['sample', -0.3, 20, 0], 'Cello': ['sample', 0.1, 45, 0], 'Cello (Classic)': ['sample', -0.1, 12, 0],
      'Music Box': ['sample', 0.25, 26, 0], 'Violin (Classic)': ['sample', 0.15, 11, 0], 'Bass Guitar (Classic)': ['sample', 0, 5, 0], 'Slap Bass': ['sample', 0, 29, 0],
      'Koto': ['sample', -0.25, 33, 0], 'Sitar': ['sample', 0.2, 22, 0], 'Trombone (Classic)': ['sample', -0.15, 10, 0], 'Flute (Classic)': ['sample', 0.1, 23, 0],
      'Electric Guitar': ['sample', -0.2, 4, 0], 'Concert Harp': ['sample', 0, 18, 0], '8-Bit Triangle': ['tri', 0] },
  },
  // ANNA: one electric piano; its tune sings on the main scope, its bass on two minis below.
  // The arrangement is 24 beats; it plays twice.
  anna: {
    url: 'anna.mid', kit: 'anna-kit', loop: [24 * 60 / 110, 2],
    title: 'Boten Anna', artist: 'Basshunter · arr. anonymous', year: 2006, label: 'Warner Music Sweden',
    main: { tracks: ['Elec. Piano (Classic)'], range: [63, 127], tone: 'warm', env: 'pad' },
    pos: [[-3, -4], [3, -4]],
    parts: [
      { tracks: ['Elec. Piano (Classic)'], range: [0, 47], tone: 'bass', env: 'pluck', decay: 0.4, lv: 1.4 },
      { tracks: ['Elec. Piano (Classic)'], range: [48, 62], tone: 'soft', env: 'pluck', decay: 0.4, lv: 0.9 },
    ],
    full: { 'Elec. Piano (Classic)': ['sample', 0, 0, 0] },
  },
  // BEAT: doubled tracks share a mini; the drums take the bottom three.
  beat: {
    url: 'beat.mid', kit: 'beat-kit',
    title: 'Smalltown Boy', artist: 'Bronski Beat · arr. Wezz', year: 1984, label: 'London Records',
    main: { tracks: ['Synth Pluck VOCAL'], tone: 'warm', env: 'pad' },
    pos: R12,
    parts: [
      { tracks: ['Bass Guitar MAIN', 'Synth Bass MAIN', 'Pop Synth BASS'], tone: 'bass', env: 'pad', lv: 1.6 },
      { tracks: ['Smooth Synth MAIN', 'Clean Guitar M'], tone: 'tri', env: 'pad', lv: 0.8 },
      { tracks: ['Pop Synth M'], tone: 'saw', env: 'pad', lv: 0.7 },
      { tracks: ['Scifi MAIN'], tone: 'soft', env: 'pad', lv: 0.6 },
      { tracks: ['Xylophone MAIN'], tone: 'soft', env: 'pluck', decay: 0.25, lv: 0.5 },
      { tracks: ['Violin L'], tone: 'warm', env: 'pad', lv: 0.7 },
      { tracks: ['Electric Drum Kit H', '909 Drum Kit H'], drum: 'hat', env: 'hit', decay: 0.05, lv: 0.3 },
      { tracks: ['909 Drum Kit SNARE', '2013 Drum Kit SNARE', 'Electric Drum Kit SNARE'], drum: 'snare', env: 'hit', decay: 0.12, lv: 0.85 },
      // The kick clicks at 320 Hz and drops to a 48 Hz thud within 12 ms, so it lands on the beat.
      { tracks: ['Electric Drum Kit KICK', '909 Drum Kit KICK'], drum: 'kick', env: 'hit', decay: 0.25, lv: 1.2, sweep: [320, 48, 0.012] },
      { tracks: ['Electric Drum Kit TOM'], drum: 'kick', env: 'hit', decay: 0.18 },
      { tracks: ['Electric Drum Kit TAM'], drum: 'hat', env: 'hit', decay: 0.08, lv: 0.35 },
      { tracks: ['Flute VOCAL', '8-Bit Sine VOCAL'], tone: 'soft', env: 'pad', lv: 0.6 },
    ],
  },
};
// Chunks of CH seconds; control steps every millisecond.
// The main voice starts at MAIN_START on its bar, -5 dB, in every song.
// The main figure fills MAIN_SCALE divisions, inside the ring of minis.
export const MAIN_START = 10 ** (-5 / 20);
export const CH = 3, CR = 1000, MAIN_SCALE = 2.6, MAIN_MIX = 0.55, PART_MIX = 0.15;
// Sixteen slots ring the face edge, two divisions apart, clockwise from top left.
export const MINI_POS: Vec2[] = [[-4, 4], [-2, 4], [0, 4], [2, 4], [4, 4], [4, 2], [4, 0], [4, -2], [4, -4], [2, -4], [0, -4], [-2, -4], [-4, -4], [-4, -2], [-4, 0], [-4, 2]], MINI_R = 0.85;
// The mini traces stop at the inner edge of the volume ring, about 0.085 divisions inside the bezel.
export const MINI_MASK = MINI_R * 1.1 - 0.085;
// The bezels fade in over 0.8 s when the song starts and out over 0.5 s.
export const bezel = { on: false, t: -1e9, n: 0, pos: MINI_POS };
export const bezelMoving = (t: number) => !reduced() && t - bezel.t < (bezel.on ? 0.8 : 0.5);
// Minis keep every MS-th sample for the beam.
export const MS = 2;
export const songCache: Record<string, LoadedSong> = {};
// A small reader for a type 0 or 1 MIDI file: notes in seconds, by track name.
export function readMidi(buf: ArrayBuffer) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  const ntrk = dv.getUint16(10), div = dv.getUint16(12), tempo: [number, number][] = [], raw: { name: string; notes: NoteTuple[] }[] = [];
  let p = 14;
  for (let n = 0; n < ntrk; n++) {
    let q = p + 8, tick = 0, run = 0, name = '';
    const end = q + dv.getUint32(p + 4), on = new Map<number, [number, number]>(), notes: NoteTuple[] = [];
    p = end;
    const vlq = () => { let v = 0, b; do { b = u8[q++]; v = v * 128 + (b & 127); } while (b & 128); return v; };
    const close = (key: number, at: number) => { const o = on.get(key); if (o) { on.delete(key); notes.push([o[0], at - o[0], key % 128, o[1]]); } };
    while (q < end) {
      tick += vlq();
      const b = u8[q];
      if (b === 0xff) {
        const ty = u8[q + 1]; q += 2;
        const l = vlq();
        if (ty === 3) name = String.fromCharCode(...u8.subarray(q, q + l)).trim();
        if (ty === 0x51) tempo.push([tick, (u8[q] << 16) | (u8[q + 1] << 8) | u8[q + 2]]);
        q += l; continue;
      }
      if (b === 0xf0 || b === 0xf7) { q++; q += vlq(); continue; }
      if (b & 128) { run = b; q++; }
      const st = run & 0xf0, key = (run & 15) * 128 + u8[q], vel = u8[q + 1];
      q += st === 0xc0 || st === 0xd0 ? 1 : 2;
      if (st === 0x90 && vel) { close(key, tick); on.set(key, [tick, vel]); }
      else if (st === 0x80 || st === 0x90) close(key, tick);
    }
    raw.push({ name, notes });
  }
  tempo.sort((a, b) => a[0] - b[0]);
  if (!tempo.length || tempo[0][0]) tempo.unshift([0, 500000]);
  const sec = (tk: number) => {
    let s = 0, i = 0;
    for (; i + 1 < tempo.length && tempo[i + 1][0] <= tk; i++) s += (tempo[i + 1][0] - tempo[i][0]) * tempo[i][1];
    return (s + (tk - tempo[i][0]) * tempo[i][1]) / div / 1e6;
  };
  const tracks = new Map<string, NoteTuple[]>();
  let dur = 0;
  for (const tr of raw) {
    const list = tracks.get(tr.name) || [];
    for (const [t0, d, k, v] of tr.notes) { const t = sec(t0), e = sec(t0 + d); list.push([t, e, k, v / 127]); dur = Math.max(dur, e); }
    tracks.set(tr.name, list);
  }
  return { tracks, dur: dur + 1, beat: tempo[0][1] / 1e6 };
}
export const SNAP = 0.15;
// Each part keeps its notes in milliseconds, sorted by start.
// A part may keep only some keys, skip some, or keep a pitch range, to split one track.
export const msNotes = (tracks: Map<string, NoteTuple[]>, names: string[], p?: PartSpec): NoteTuple[] => names.flatMap(nm => tracks.get(nm) || [])
  .filter(([, , k]) => (!p?.keys || p.keys.includes(k)) && (!p?.skip || !p.skip.includes(k)) && (!p?.range || (k >= p.range[0] && k <= p.range[1])))
  .map(([t, e, k, v]): NoteTuple => [Math.round(t * CR), Math.max(Math.round(t * CR) + 1, Math.round(e * CR)), k, v]).sort((a, b) => a[0] - b[0] || a[2] - b[2])
  // Layered tracks repeat a note; one copy plays, so copies do not comb or flam.
  .filter((x, i, a) => !i || a[i - 1][0] !== x[0] || a[i - 1][2] !== x[2]);
export async function loadSong(id: string): Promise<LoadedSong> {
  if (songCache[id]) return songCache[id];
  const S = SONGS[id], res = await fetch(S.url);
  if (!res.ok) throw new Error(`no ${S.url}`);
  const midi = readMidi(await res.arrayBuffer()), { tracks, beat } = midi;
  // A song with from starts there: earlier notes drop, the rest move back.
  if (S.from) {
    for (const [nm, list] of tracks) tracks.set(nm, list.filter(x => x[0] >= S.from!).map(([a, b, k, v]): NoteTuple => [a - S.from!, b - S.from!, k, v]));
    midi.dur -= S.from;
  }
  // A looped song repeats its notes every loop[0] seconds, loop[1] times in all.
  if (S.loop) {
    const [L, times] = S.loop;
    for (const list of tracks.values()) {
      const one = list.slice();
      for (let r = 1; r < times; r++) for (const [a, b, k, v] of one) list.push([a + L * r, b + L * r, k, v]);
    }
    midi.dur = L * times + 1;
  }
  const dur = midi.dur, n = Math.ceil(dur * CR);
  // A snapped song pulls each note within SNAP of a 16th onto the grid, so spread chords land on the beat.
  if (S.snap) {
    const g = beat / 4;
    for (const list of tracks.values()) for (const x of list) {
      const q = Math.round(x[0] / g) * g, dt = q - x[0];
      if (Math.abs(dt) <= SNAP * g) { x[0] = q; x[1] += dt; }
    }
  }
  // Volumes scale to the 0..76 range the other songs use.
  for (const name of S.drop || []) tracks.delete(name);
  const vk = 76 / (S.velDiv || 76);
  if (vk !== 1) for (const list of tracks.values()) for (const x of list) x[3] = Math.min(1, x[3] * vk);
  const lift = (p: PartSpec, list: NoteTuple[]): NoteTuple[] => (S.octUp && !p.drum ? list.map(([a, b, k, v]): NoteTuple => [a, b, Math.min(127, k + S.octUp!), v]) : list);
  // Across the scope voice a note plays once: the main voice first, then the parts in ring order.
  // A part whose notes another part already plays drops them, so layered tracks never comb.
  const seen = new Set<string>(), once = (p: PartSpec, list: NoteTuple[]) => (p.drum ? list : list.filter(([a, , k]) => { const id = `${a}:${k}`; if (seen.has(id)) return false; seen.add(id); return true; }));
  // The main voice sings its top note only: just those notes count as taken, so the rest of a chord reaches the minis.
  // The main voice takes the same note filters as a part: keys, skip and range.
  const mainAll = lift(S.main, msNotes(tracks, S.main.tracks, S.main));
  // One sweep in start order: a note stays if fewer than POLY sounding notes sit above it when it starts.
  // Notes that start together are taken highest first, so a chord's lower notes never count as the top.
  const poly = S.main.poly || 1, mainNotes: NoteTuple[] = [];
  let act: NoteTuple[] = [];
  for (const x of [...mainAll].sort((a, b) => a[0] - b[0] || b[2] - a[2])) {
    act = act.filter(y => y[1] > x[0]);
    if (act.filter(y => y[2] > x[2]).length < poly) mainNotes.push(x);
    act.push(x);
  }
  for (const [a, , k] of mainNotes) seen.add(`${a}:${k}`);
  // A part's lag, in seconds, delays its notes in the scope voice.
  const lag = (p: PartSpec, list: NoteTuple[]): NoteTuple[] => (p.lag ? list.map(([a, b, k, v]): NoteTuple => [a + Math.round(p.lag! * CR), b + Math.round(p.lag! * CR), k, v]) : list);
  const parts = S.parts.map(p => ({ ...p, notes: lag(p, once(p, lift(p, msNotes(tracks, p.tracks, p)))) }));
  // The full mix reads every note of every track, sorted by start.
  const all = [...tracks].flatMap(([tr, list]) => list.map(([t, e, k, v]) => ({ t, e, k, v, tr }))).sort((a, b) => a.t - b.t);
  // Each track knows its mini, so the full mix can follow the mini's volume.
  const trackPart: Record<string, number> = {};
  S.main.tracks.forEach(tr => { trackPart[tr] = -1; });
  S.parts.forEach((p, m) => p.tracks.forEach(tr => { trackPart[tr] ??= m; }));
  return (songCache[id] = { dur, n, parts, all, trackPart, kit: S.kit, pos: S.pos || MINI_POS, title: S.title, artist: S.artist, aside: S.aside, art: S.art, year: S.year, label: S.label, full: S.full, mp3: S.mp3, startFull: S.startFull, off: S.off, main: { ...S.main, notes: mainNotes } });
}
// A part voice: up to SLOTS notes, lowest in slot 0, each with its own envelope.
// DETUNE 1 keeps each figure still: a roll smears chords into a filled square.
export const SLOTS = 4, DETUNE = 1;
// The main voice's right channel keeps the note's pitch and changes its harmonic recipe by pitch class.
// Harmonics belong to the note, so the key holds, yet each note ties its own knot.
export const MAIN_HARM: Vec3[] = [[1, 0, 0], [0.6, 0.5, 0], [0.5, 0, 0.5], [0.4, 0.4, 0.3], [0.7, 0.3, 0], [0.5, 0.2, 0.4],
  [0.3, 0.7, 0], [0.6, 0, 0.3], [0.4, 0.5, 0.2], [0.8, 0, 0.2], [0.3, 0.3, 0.5], [0.5, 0.5, 0.5]];
export function partState(p: PartWithNotes, i: number, kf: (tau: number) => number): PartState {
  const H = TONES[p.tone!] || TONES.soft, norm = 1 / H.reduce((a, h) => a + Math.abs(h), 0);
  return { p, q: 0, act: [], minEnd: Infinity, lv: p.lv || 1, kD: kf(p.decay || 0.3), kS: p.sweep?.[2] ? kf(p.sweep[2]) : 0, noise: 1 + i, lx: 0, ly: 0, H, norm,
    slots: Array.from({ length: SLOTS }, () => ({ note: null, f: 0, target: 0, a: 0, ph: 0, ph2: 0.25, vel: 0 })), x: 0, y: 0 };
}
// Loudness levelling: each path's level is measured per chunk before it plays, and gained toward LOUD_RMS.
// The level rises fast and falls slowly, so a quiet intro is not pumped up; the gain stays within 0.15x to 3x.
export const LOUD_RMS = 0.08;
export function meanSq(A: Float32Array, B: Float32Array) {
  let e = 0;
  for (let i = 0; i < A.length; i += 8) e += A[i] * A[i] + B[i] * B[i];
  return e / (2 * Math.ceil(A.length / 8));
}
export function level(T: Tape, k: string, rms: number) {
  if (rms < 1e-4) return;
  T.loud ||= {}; T.norm ||= {};
  const first = !T.loud[k], L0 = T.loud[k] || rms;
  T.loud[k] = rms > L0 ? 0.5 * L0 + 0.5 * rms : 0.92 * L0 + 0.08 * rms;
  T.norm[k] = clamp(LOUD_RMS / T.loud[k], 0.15, 3);
  const g = T.bus?.[k === 's' ? 'sNorm' : 'mNorm'];
  if (g && first) g.gain.setValueAtTime(T.norm[k], g.context.currentTime);
  else if (g) g.gain.setTargetAtTime(T.norm[k], g.context.currentTime, 1);
}
// The tape renders its next chunk a slice at a time, BUDGET samples per frame.
// The voice state carries across, so joins stay smooth.
export const BUDGET = 4000;
// With Hide idle minis on, a mini fades in over 0.8 s as it wakes and out over 0.5 s as it sleeps.
export const QUIET = 5;
// A fade ramps both buses down over TAPE_OUT seconds, then stops the sources.
export const TAPE_OUT = 0.5;
// Each mini draws its part's shape at every beam step, as the main beam does.
// A peak follower scales each shape to fill its circle; it may run past the edge.
// The bezel masks all outside it: those segments carry no light.
// Brightness follows the spot's speed; the minis fade in with their bezels.
export const MINI_FILL = 1.15;
// Wave mode: each mini draws its left channel, about three cycles, centred on a rising zero crossing.
// The trace shows the part's real loudness and runs edge to edge, clipped by the bezel.
export const WAVE_MS = 0.02, WAVE_PTS = 140, WAVE_GAIN = 1.6, WAVE_KEY = 'stimming.scope.miniwave';
// A Catmull-Rom spline through the stored samples: the beam bends, as a real beam does.
export function spline(A: Float32Array, fi: number) {
  const i = fi | 0, t = fi - i, n = A.length - 1;
  const p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[Math.min(n, i + 1)], p3 = A[Math.min(n, i + 2)];
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
// Each mini's light per frame rises in 0.1 s and falls over 0.6 s, so it never breathes with each note.
// A ceiling stops any mini outshining a small steady circle, so nothing strobes.
export const MINI_EASE = 0.6;

// The bezels, readouts and minis fade out while a song's art shows.
export const bezelAlpha = (t: number) => (reduced() ? +bezel.on : bezel.on ? clamp((t - bezel.t) / 0.8) : 1 - clamp((t - bezel.t) / 0.5)) * (1 - artDim(t));
export const sine = (ph: number) => { const x = ph * 4096, i = x | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (x - i); };
// The active notes at control step c, sorted by pitch, fill the slots.
// A pad dips and swells on a new note; a pluck or a hit strikes.
export function partStep(P: PartState, c: number) {
  const N = P.p.notes;
  let grew = false;
  while (P.q < N.length && N[P.q][0] <= c) { const x = N[P.q++]; P.act.push(x); P.minEnd = Math.min(P.minEnd, x[1]); grew = true; }
  if (P.minEnd <= c) { P.act = P.act.filter(x => x[1] > c); P.minEnd = P.act.reduce((m, x) => Math.min(m, x[1]), Infinity); grew = true; }
  if (!grew) return;
  P.act.sort((a, b) => a[2] - b[2]);
  const n = P.p.drum ? Math.min(1, P.act.length) : P.act.length;
  for (let s = 0; s < SLOTS; s++) {
    // The main voice sings its top POLY notes; one by default, so it draws one clean knot.
    const top = P.isMain ? P.p.poly || 1 : 0;
    const v = P.slots[s], x = s >= n ? null : P.p.drum ? (s ? null : P.act[n - 1]) : top ? (s < top && n - 1 - s >= 0 ? P.act[n - 1 - s] : null) : P.act[s];
    if (x === v.note) continue;
    if (x) {
      const f = HZ[x[2]];
      v.target = f; v.f = P.p.drum === 'kick' ? f * 3 : f;
      // A kick with a sweep falls from its first pitch to its second, whatever the key.
      // Its third value is the fall time in seconds.
      if (P.p.sweep) { v.f = P.p.sweep[0]; v.target = P.p.sweep[1] / 0.6; }
      v.a = P.p.env === 'pad' ? v.a * 0.3 : x[3];
      // A struck note restarts its cycle, so its first peak lands on the beat.
      if (P.p.env !== 'pad') { v.ph = 0; v.ph2 = 0.25; }
      v.vel = x[3];
      if (P.isMain) v.h = MAIN_HARM[x[2] % 12];
    }
    v.note = x;
  }
}
// The tone at phase ph: its harmonics, summed and scaled to a peak near one.
export function toneAt(P: PartState, ph: number) {
  const H = P.H;
  let y = 0;
  for (let h = 0; h < H.length; h++) if (H[h]) y += H[h] * sine(((h + 1) * ph) % 1);
  return y * P.norm;
}
// One sample of one part: it sets the spot P.x, P.y in full scale units.
export function partSample(P: PartState, rate: number, k: { A: number; R: number; K: number }) {
  const env = P.p.env, drum = P.p.drum;
  let x = 0, y = 0;
  for (const v of P.slots) {
    if (!v.f) continue;
    if (v.note) { if (env === 'pad') v.a += (v.vel - v.a) * k.A; else v.a -= v.a * P.kD; }
    else v.a -= v.a * (env === 'pad' ? k.R : P.kD);
    if (v.a < 1e-4) continue;
    if (drum === 'kick') v.f += (v.target * 0.6 - v.f) * (P.kS || k.K);
    v.ph = (v.ph + v.f / rate) % 1;
    if (drum) {
      // The kick is a ring that shrinks as its pitch falls; the snare and hat are soft noise.
      P.noise = (P.noise * 16807) % 2147483647; const r1 = P.noise / 1073741823.5 - 1;
      P.noise = (P.noise * 16807) % 2147483647; const r2 = P.noise / 1073741823.5 - 1;
      P.lx += (r1 - P.lx) * 0.3; P.ly += (r2 - P.ly) * 0.3;
      const cx = sine(v.ph), cy = sine((v.ph + 0.25) % 1);
      if (drum === 'kick') { x += v.a * cx; y += v.a * cy; }
      else if (drum === 'snare') { x += v.a * (0.6 * cx + 0.9 * P.lx); y += v.a * (0.6 * cy + 0.9 * P.ly); }
      else { x += v.a * 1.4 * P.lx; y += v.a * 1.4 * P.ly; }
    } else {
      v.ph2 = (v.ph2 + v.f * DETUNE / rate) % 1;
      x += v.a * toneAt(P, v.ph);
      if (v.h) { const h = v.h; y += v.a * (h[0] * sine((v.ph + 0.25) % 1) + h[1] * sine((2 * v.ph + 0.25) % 1) + h[2] * sine((3 * v.ph + 0.25) % 1)) / (h[0] + h[1] + h[2]); }
      else y += v.a * toneAt(P, v.ph2);
    }
  }
  P.x = x; P.y = y;
}
export function renderStep(T: Tape, budget: number) {
  const S = T.song!, rate = T.rate, len = Math.round(CH * rate), nm = T.parts!.length;
  let W = T.work;
  if (!W) {
    W = T.work = { i: 0, L: new Float32Array(len), R: new Float32Array(len), AL: new Float32Array(len), AR: new Float32Array(len),
      M: T.parts!.map((): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] => [new Float32Array(Math.ceil(len / MS)), new Float32Array(Math.ceil(len / MS))]),
      // The readouts keep each voice's lowest note every 10 ms; index nm is the main voice.
      K: Array.from({ length: T.parts!.length + 1 }, () => new Uint8Array(CH * 100)) };
  }
  const t0 = T.next * CH, k = T.k!, end = Math.min(len, W.i + budget), main = T.main!;
  for (let i = W.i; i < end; i++) {
    const c = Math.min(S.n - 1, Math.floor((t0 + i / rate) * CR));
    if (c !== T.lastC) {
      T.lastC = c; partStep(main, c);
      for (const P of T.parts!) partStep(P, c);
      const ki = Math.floor((c - Math.round(t0 * CR)) / 10);
      if (ki >= 0 && ki < CH * 100) [...T.parts!, main].forEach((P, m) => { W.K[m][ki] = P.slots[0].note?.[2] || 0; });
    }
    partSample(main, rate, k);
    W.L[i] = main.x; W.R[i] = main.y;
    // Each part plays from its own stored buffer through its own gain, so its volume is live.
    const al = MAIN_MIX * main.x, ar = MAIN_MIX * main.y;
    for (let m = 0; m < nm; m++) {
      const P = T.parts![m];
      partSample(P, rate, k);
      if (i % MS === 0) { W.M[m][0][i / MS] = P.x; W.M[m][1][i / MS] = P.y; }
    }
    W.AL[i] = al; W.AR[i] = ar;
  }
  W.i = end;
  if (end < len) return false;
  T.chunks.set(T.next, { L: W.L, R: W.R, AL: W.AL, AR: W.AR, M: W.M, K: W.K, rate });
  // The scope voice's loudness: the main voice plus each part at its base level.
  let e = meanSq(W.AL, W.AR);
  W.M.forEach(([X, Y], m) => { const l = T.parts![m].lv * PART_MIX; e += l * l * meanSq(X, Y); });
  level(T, 's', Math.sqrt(e));
  T.work = null; T.next++;
  return true;
}
// The tape keeps two chunks ahead and drops the old ones.
export function feedTape(t: number) {
  if (!game.tape!.t0) return;
  const s = t - game.tape!.t0, j = Math.floor(s / CH), me = game.tape!;
  if (s > me.song!.dur) { setTimeout(() => { if (game.tape === me) changed(); }, 0); return; }
  if (me.next <= j + 2 && me.next * CH < me.song!.dur && renderStep(me, BUDGET)) playChunk(me.next - 1);
  feedFull(j);
  for (const i of me.chunks.keys()) if (i < j - 1) me.chunks.delete(i);
}
export function tapeIn(ac: AudioContext) {
  if (game.tapeLp?.context !== ac) { game.tapeLp = ac.createBiquadFilter(); game.tapeLp.type = 'lowpass'; game.tapeLp.frequency.value = 6000; game.tapeLp.Q.value = 0.5; game.tapeLp.connect(ensureChain(ac).in); }
  return game.tapeLp;
}
// Chunk j plays at a fixed offset from one audio anchor, so the joins are seamless.
export function playChunk(j: number, full = false) {
  const ch = full ? game.tape?.full.get(j) : game.tape?.chunks.get(j), ac = kit.live(), A = game.tape?.anchor;
  if (!ch?.AL || !ac || A?.ac !== ac || ch.played === ac) return;
  const at = A.a0 + j * CH;
  if (at + CH <= ac.currentTime) return;
  ch.played = ac;
  const buf = ac.createBuffer(2, ch.AL.length, ch.rate!);
  buf.copyToChannel(ch.AL, 0); buf.copyToChannel(ch.AR!, 1);
  const src = ac.createBufferSource(); src.buffer = buf; src.connect(full ? tapeBus(ac, true) : mainGain(ac));
  const when = Math.max(at, ac.currentTime), off = Math.max(0, ac.currentTime - at);
  src.start(when, off);
  game.tape!.srcs.add(src); src.onended = () => game.tape?.srcs.delete(src);
  if (full) return;
  // The minis: each part's stored shape is its sound, at half rate, through its own gain.
  (ch as TapeChunk).M.forEach(([X, Y], m) => {
    const pb = ac.createBuffer(2, X.length, ch.rate! / MS);
    pb.copyToChannel(X, 0); pb.copyToChannel(Y, 1);
    const ps = ac.createBufferSource(); ps.buffer = pb; ps.connect(partGain(ac, m));
    ps.start(when, off);
    game.tape!.srcs.add(ps); ps.onended = () => game.tape?.srcs.delete(ps);
  });
}
// The main voice has its own live gain, set by scrolling on the main scope.
export function mainGain(ac: AudioContext) {
  if (game.tape!.mg0?.context !== ac) { const g = ac.createGain(); g.gain.value = game.tape!.mainVol ?? 1; g.connect(tapeBus(ac, false)); game.tape!.mg0 = g; }
  return game.tape!.mg0;
}
// A mini's level: its part level times the volume set on it, from 0 to 1.
export const partLevel = (m: number) => game.tape!.parts![m].lv * PART_MIX * (game.tape!.vol[m] ?? 1);
export function partGain(ac: AudioContext, m: number) {
  game.tape!.pg ||= [];
  if (game.tape!.pg[m]?.context !== ac) { const g = ac.createGain(); g.gain.value = partLevel(m); g.connect(tapeBus(ac, false)); game.tape!.pg[m] = g; }
  return game.tape!.pg[m];
}
// Sound on: the tape joins at the current song time.
export function hearTape() {
  if (!game.tape?.t0 || !sound.on) return;
  const ac = kit.live();
  if (!ac) { if (kit.ac) kit.ac.addEventListener('statechange', hearTape, { once: true }); return; }
  if (game.tape.anchor?.ac === ac) return;
  game.tape.anchor = { ac, a0: ac.currentTime - (now() - game.tape.t0) };
  for (const j of game.tape.chunks.keys()) playChunk(j);
  for (const j of game.tape.full.keys()) playChunk(j, true);
}
export function muteTape() {
  if (!game.tape) return;
  for (const s of game.tape.srcs) { try { s.stop(); } catch (err) { /* the source already stopped */ } }
  game.tape.srcs.clear(); game.tape.anchor = null;
  for (const ch of game.tape.chunks.values()) ch.played = null;
  for (const ch of game.tape.full.values()) ch.played = null;
}
export function setSoundAuto(v: boolean) { game.autoSound = true; sound.set(v); game.autoSound = false; }
export async function startTape(id: string) {
  const rate = kit.ac?.sampleRate || 48000;
  const me: Tape = game.tape = { id, t0: 0, fullOn: !!SONGS[id].startFull, mainVol: SONGS[id].mainVol ?? MAIN_START, next: 0, lastC: -1, work: null, chunks: new Map(), srcs: new Set(), anchor: null, prev: null, mprev: [], mpk: [], mg: [], mlit: [], live: [], lastRead: [], full: new Map(), bus: null, vol: [], volT: [], rate };
  me.wasMuted = !sound.on;
  if (!sound.on) setSoundAuto(true);
  paintHud(); game.dirty = true; sync();
  try { me.song = await loadSong(id); } catch (err) { console.warn('scope: song failed', id, err); if (game.tape === me) changed(); return; }
  if (game.tape !== me) return;
  const kf = (tau: number) => 1 - Math.exp(-1 / (tau * rate));
  me.k = { A: kf(0.01), R: kf(0.08), K: kf(0.04) };
  me.main = partState(me.song.main, 0, kf);
  me.main.isMain = true;
  me.mainK = MAIN_SCALE / 5;
  me.main.spin = drifting() ? TAU / SPIN_T : 0;
  me.parts = me.song.parts.map((p, i) => partState(p, i + 1, kf));
  renderStep(me, Infinity); renderStep(me, Infinity);
  bezel.on = true; bezel.t = now(); bezel.n = me.parts.length; bezel.pos = me.song.pos;
  me.t0 = now();
  paintHud(); hearTape(); poke();
}
export function readoutsMoved(t: number) {
  if (!game.tape?.t0 || t - game.readT < 0.1) return false;
  game.readT = t;
  const s = t - game.tape.t0, j = Math.floor(s / CH), ch = game.tape.chunks.get(j);
  if (!ch?.K) return false;
  const ki = clamp(Math.floor((s - j * CH) * 100), 0, CH * 100 - 1);
  const reads = ch.K.map((K, m) => {
    const k = K[ki], p = m < game.tape!.parts!.length ? game.tape!.parts![m].p : null;
    // A mini wakes on its first note and sleeps after QUIET seconds without one.
    if (p) {
      const L = game.tape!.live[m] || (game.tape!.live[m] = { on: false, t: -1e9, last: -1e9 });
      if (k) { L.last = t; if (!L.on) { L.on = true; L.t = t; } }
      else if (L.on && t - L.last > QUIET) { L.on = false; L.t = t; }
    }
    // A readout holds its last note while its mini is awake, so it never blinks.
    if (p?.drum) return '';
    if (k) game.tape!.lastRead[m] = `${noteOf(HZ[k])} ${Math.round(HZ[k])}`;
    return !p || !autoHide() || game.tape!.live[m]?.on ? game.tape!.lastRead[m] || '' : '';
  });
  // A mini with no note now is silent; its steady dot is drawn on the HUD.
  const quiet = ch.K.slice(0, game.tape.parts!.length).map(K => (K[ki] ? 0 : 1)).join('');
  const moved = reads.join() !== game.tape.reads?.join() || quiet !== game.tape.quiet || game.tape.live.some(L => L && t - L.t < 0.8);
  game.tape.quiet = quiet;
  game.tape.reads = reads;
  return moved;
}
export const autoHide = () => !!ui.setting('autohide')?.value;
export function miniAlpha(m: number, t: number) {
  if (!autoHide()) return game.tape ? bezelAlpha(t) : 0;
  const L = game.tape?.live[m];
  if (!L) return 0;
  const a = reduced() ? +L.on : L.on ? clamp((t - L.t) / 0.8) : 1 - clamp((t - L.t) / 0.5);
  return a * bezelAlpha(t);
}
// Stop fades the song out to an empty, silent face.
export function stopTape() {
  if (!game.tape) return;
  endTape(true);
  if (game.mode === 'pen') game.pen = null; else game.knot = null;
  changed();
}
export function endTape(fade = false) {
  if (!game.tape) return;
  // Sound goes back off after the fade, unless another song has started by then.
  if (game.tape.wasMuted) setTimeout(() => { if (!game.tape && sound.on) setSoundAuto(false); }, (fade ? TAPE_OUT : 0) * 1000 + 100);
  const B = game.tape.bus, ac = B?.ac;
  if (fade && ac && ac.state === 'running') {
    const at = ac.currentTime;
    for (const g of [B.scope.gain, B.mix.gain]) { g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(0, at + TAPE_OUT); }
    for (const s of game.tape.srcs) { try { s.stop(at + TAPE_OUT + 0.02); } catch (err) { /* the source already stopped */ } }
  } else muteTape();
  game.tape = null;
  stir();
  if (bezel.on) { bezel.on = false; bezel.t = now(); }
  paintHud();
}
// The beam reads the main voice: left drives x, right drives y.
// Brightness follows the beam's speed, as in Pen mode.
export function tapeSample(t: number) {
  let x = 0, y = 0;
  const s = t - game.tape!.t0, j = Math.floor(s / CH), ch = game.tape!.t0 ? game.tape!.chunks.get(j) : null;
  if (ch) {
    const i = Math.min(ch.L.length - 1, Math.max(0, Math.floor((s - j * CH) * ch.rate)));
    // A slow peak follower keeps stacked notes inside MAIN_SCALE divisions.
    const pk = Math.max(Math.abs(ch.L[i]), Math.abs(ch.R[i]));
    game.tape!.mainPk = Math.max(pk, (game.tape!.mainPk || 1) * (1 - 0.5 / SR));
    const g = 5 * game.tape!.mainK! / Math.max(1, game.tape!.mainPk);
    x = ch.L[i] * g; y = ch.R[i] * g;
  }
  pt[0] = (game.CX + clamp(x, -5, 5) * game.DIV) * game.K;
  pt[1] = (game.CY + clamp(y, -5, 5) * game.DIV) * game.K;
  const pv = game.tape!.prev || (game.tape!.prev = [pt[0], pt[1]]);
  const v = Math.hypot(pt[0] - pv[0], pt[1] - pv[1]) * SR;
  pv[0] = pt[0]; pv[1] = pt[1]; game.shown = null;
  // Light follows the beam's travel with a near-zero floor: no cusp can overheat and bloom into a square.
  // A trace that shrinks to the centre between notes dims, so its resting spot cannot either.
  const r = Math.hypot(x, y);
  return IK * game.sigma * Math.max(v, 30) * (0.03 + 0.97 * clamp(r / 0.3));
}
export function miniWaves(t: number, n: number) {
  let o = n;
  const s = t - game.tape!.t0, j = Math.floor(s / CH), ch = game.tape!.chunks.get(j);
  if (!ch) return 0;
  const srate = ch.rate / MS, at = (s - j * CH) * srate, win20 = WAVE_MS * srate;
  for (let m = 0; m < game.tape!.parts!.length && o + WAVE_PTS < MAXSEG; m++) {
    const fade = miniAlpha(m, t);
    if (!fade) continue;
    const A = ch.M[m][0], P0 = game.tape!.song!.pos[m], cx = (game.CX + P0[0] * game.DIV) * game.K, cy = (game.CY + P0[1] * game.DIV) * game.K, r = MINI_R * game.DIV * game.K, rm = MINI_MASK * game.DIV * game.K;
    // The sweep shows about three cycles: rising crossings in the last 20 ms give the period.
    let cross = 0;
    for (let i = Math.max(1, Math.floor(at - win20)); i < Math.min(A.length, at); i++) if (A[i - 1] < 0 && A[i] >= 0) cross++;
    const win = cross >= 3 ? 3 * win20 / cross : win20;
    // The trigger, a rising zero crossing, sits at the middle; the wave spreads both ways.
    let trig = Math.max(1, Math.floor(at - 1.5 * win));
    for (let i = Math.floor(at - win / 2); i > trig; i--) if (A[i - 1] < 0 && A[i] >= 0) { trig = i; break; }
    const i0 = Math.max(0, trig - win / 2);
    let pk = 0;
    for (let q = 0; q <= WAVE_PTS; q++) pk = Math.max(pk, Math.abs(A[Math.min(A.length - 1, Math.floor(i0 + q / WAVE_PTS * win))]));
    // A fixed scale: the trace's height is the part's own loudness.
    const g = WAVE_GAIN, quiet = pk < 0.01;
    // A silent mini draws nothing here; its centre dot lives on the HUD.
    if (quiet) continue;
    let px = 0, py = 0;
    for (let q = 0; q <= WAVE_PTS; q++) {
      const u = q / WAVE_PTS, v = quiet ? 0 : spline(A, Math.min(A.length - 1, i0 + u * win));
      const X = cx + (u * 2 - 1) * r * 1.15, Y = cy + v * g * r;
      if (q) {
        // The bezel masks the trace: a segment with an end outside it carries no light.
        const out = Math.hypot(X - cx, Y - cy) > rm || Math.hypot(px - cx, py - cy) > rm;
        const e = out ? 0 : fade * IK * game.sigma * Math.hypot(X - px, Y - py) * (quiet ? 0.5 : 1.5), k5 = o * 5;
        inst[k5] = px; inst[k5 + 1] = py; inst[k5 + 2] = X; inst[k5 + 3] = Y; inst[k5 + 4] = e;
        o++;
      }
      px = X; py = Y;
    }
  }
  return o - n;
}
export function toggleWave() {
  if (!game.tape?.t0) return;
  game.miniWave = !game.miniWave; store.set(WAVE_KEY, game.miniWave ? '1' : '0');
  paintHud(); poke();
}
export function miniDraw(t1: number, n: number) {
  if (!game.tape?.t0) return 0;
  if (game.miniWave) return miniWaves(t1 + n / SR, n);
  let o = n;
  const dt = n / SR, kE = 1 - Math.exp(-dt / MINI_EASE), kUp = 1 - Math.exp(-dt / 0.1);
  for (let m = 0; m < game.tape.parts!.length; m++) {
    const P0 = game.tape.song!.pos[m], cx = (game.CX + P0[0] * game.DIV) * game.K, cy = (game.CY + P0[1] * game.DIV) * game.K, r = MINI_R * game.DIV * game.K, rm = MINI_MASK * game.DIV * game.K, fade = miniAlpha(m, t1);
    if (!fade) continue;
    // The snare and hat bursts draw at half light.
    const noisy = game.tape.parts![m].p.drum === 'hat' || game.tape.parts![m].p.drum === 'snare';
    const o0 = o;
    let raw = 0;
    for (let k = 1; k <= n && o < MAXSEG - 1; k++) {
      const s = t1 + k / SR - game.tape.t0, j = Math.floor(s / CH), ch = game.tape.chunks.get(j);
      if (!ch) continue;
      const A = ch.M[m], fi = clamp((s - j * CH) * ch.rate / MS, 0, A[0].length - 1);
      const lx = spline(A[0], fi), ly = spline(A[1], fi), pk = Math.max(Math.abs(lx), Math.abs(ly));
      // The peak rises at once and falls over about a second.
      // The size eases toward it over about 0.4 s, so no shape jumps.
      game.tape.mpk[m] = Math.max(pk, (game.tape.mpk[m] || 0) * (1 - 1 / SR));
      const gt = MINI_FILL / Math.max(0.05, game.tape.mpk[m]);
      game.tape.mg[m] = game.tape.mg[m] ? game.tape.mg[m] + (gt - game.tape.mg[m]) * (2.5 / SR) : gt;
      const g = game.tape.mg[m], x = cx + lx * g * r, y = cy + ly * g * r;
      const pv = game.tape.mprev[m] || (game.tape.mprev[m] = [x, y]);
      const v = Math.hypot(x - pv[0], y - pv[1]) * SR;
      const out = Math.hypot(x - cx, y - cy) > rm || Math.hypot(pv[0] - cx, pv[1] - cy) > rm;
      // A trace near the centre dims, so a resting or shrinking burst cannot pile into a hot square.
      const near = 0.03 + 0.97 * clamp(Math.hypot(x - cx, y - cy) / (0.12 * r));
      const e = out || pk < 0.01 ? 0 : IK * game.sigma * Math.max(v, 30) * (noisy ? 0.3 : 0.6) * near / SR, q = o * 5;
      raw += e;
      inst[q] = pv[0]; inst[q + 1] = pv[1]; inst[q + 2] = x; inst[q + 3] = y; inst[q + 4] = e;
      pv[0] = x; pv[1] = y; o++;
    }
    // The limiter: ease the frame's light, cap it, and scale this mini's segments to match.
    const cap = IK * game.sigma * TAU * r * 150 * 0.6 * dt;
    const tgt = Math.min(raw, cap), L0 = game.tape.mlit[m] || 0;
    const L = game.tape.mlit[m] = L0 + (tgt - L0) * (tgt > L0 ? kUp : kE);
    const sc = raw > 0 ? fade * L / raw : 0;
    for (let q = o0; q < o; q++) inst[q * 5 + 4] *= sc;
  }
  return o - n;
}
