// Dépanneur: one shift of a corner store, in the snow.
import { pageReady, reduced, stage as mark } from '../../shared/stim.js';
import { HemisphereLight, SpotLight } from 'three/webgpu';
import { intro as playIntro } from '../../shared/intro.js';
import { LAMPS } from './measures.ts';
import { NOTE, SHOTS } from './shots.ts';
import { createView } from './view.ts';
import { blown, createOpening, type Opening } from './opening.ts';
import { createReel, type Reel } from './reel.ts';
import { slowTV } from '../../shared/slowtv.js';
import { nudgeToy, type NudgeSpec } from '../../shared/nudge.js';
import { createStreet } from './scene/street.ts';
import { sillCat } from './scene/cat.ts';
import { passingLights } from './scene/traffic.ts';
import { loadBrick } from './scene/brick.ts';
import { createRooms, ROOMV, type Rooms } from './scene/rooms.ts';
import { createShop } from './scene/shop.ts';
import { shiftPeople } from './scene/people.ts';
import { chimney } from './scene/chimney.ts';
import { createSnow, inside } from './snow/grid.ts';
import { createSurface } from './snow/surface.ts';
import { LOOK, snowLook } from './snow/look.ts';
import { createFlakes } from './snow/flakes.ts';
import { createWeather, WX } from './snow/weather.ts';
import { DARK, OPEN, stateAt } from './night/shift.ts';
import { streetSound } from './night/sound.ts';
import { CITY, createSky, SKYV } from './sky.ts';
import { drawSkyline } from './scene/skyline.ts';
import { createFog, RUSHV } from './fog.ts';
import { breath } from '../../shared/breath.js';
import { GIV, LEVEL } from './light.ts';
import { GLOW, bakedFront, bakedRows, carSites, loadBaked } from './scene/baked.ts';
import { createShovel } from './snow/shovel.ts';
import { createInput } from './input.ts';
import { createNote } from './ui/note.ts';
import { createBar, H, readPosters, shift, showTime } from './ui/bar.ts';

// Keep the passing car off the street for now.
const TRAFFIC = false;

const introDone = document.querySelector('.intro') ? playIntro({ ready: pageReady(60000) }) : Promise.resolve();
mark('build');
let reel: Reel | null = null, onWake = () => {}, woke = false;
// This listener stands before Slow TV's: the press that ends the reel must not shovel.
addEventListener('pointerdown', () => { woke = !!reel?.on; }, { capture: true });
// Left alone, the corner plays its quiet frames. The clock starts after the opening.
const tv = reduced() ? null : slowTV({
  toy: 'depanneur', armOnInput: true, sound: { calm: 1 },
  onCalm: () => reel?.start(), onSleep: () => sound.sync(), onWake: () => onWake(),
});
const bar = createBar([...tv?.devRows() ?? [], ...bakedRows(() => H.wake())]);
const sound = streetSound(document.getElementById('stage')!, tv);

try {
  const shotOf = (id: unknown) => SHOTS.find(s => s.id === id) ?? SHOTS[0];
  let shot = shotOf(bar.setting('view')?.value);
  const [view, , baked] = await Promise.all([createView(document.getElementById('view') as HTMLCanvasElement, shot), loadBrick(), loadBaked().catch(err => { console.error(err); return null; })]);
  // Each part stands on its own, and the intro draws in between.
  const shop = createShop(() => view.wake());
  await breath();
  const snow = createSnow();
  await breath();
  const look = await snowLook(view.renderer), surface = createSurface(snow, look, view.renderer), shovel = createShovel(snow, look);
  await breath();
  const street = createStreet(look);
  await breath();
  H.posters = shop.posters;
  shop.posters(readPosters(bar));
  // K: three.js writes the light code of its first shader in other words than the rest. The ground shares its shader with nothing, so it goes first.
  view.scene.add(surface.group, street.group, shop.group, ...shovel.parts);
  shop.set(stateAt(OPEN));
  let rooms: Rooms | null = null, opening: Opening | null = null, note: ReturnType<typeof createNote> | null = null;
  const input = createInput(document.getElementById('stage')!, view.renderer.domElement, view.camera, snow, shovel, view.rig, () => view.wake());
  const still = reduced(), car = TRAFFIC && !still ? passingLights(view.scene) : undefined;
  const sky = createSky(view.scene), fog = createFog(view, sky, car);
  const flakes = createFlakes(sky, fog, snow, [...street.sites, ...baked ? carSites(baked) : street.roofs, ...shop.sills], view.backend === 'webgpu');
  // The fog's depth camera skips crystal and figure cards.
  view.camera.layers.enable(2);
  await breath();
  const people = shiftPeople(shop.group, snow, () => view.wake());
  flakes.glints.layers.set(2);
  view.scene.add(flakes.glints);
  const weather = createWeather(snow, surface, flakes, sky, fog, view.film, still);
  const cat = sillCat(view.scene, still, () => view.late()).then(cat => {
    view.onFrame(dt => { if (cat.watch(view.steady.position, dt)) view.wake(); });
    view.wake();
  }, err => console.error(err));
  const plume = chimney(view.scene, still, street.smoke);
  H.light = () => {
    plume?.relight();
    street.dim();
    rooms?.dim();
    shop.dim();
    // The near lamp on the side street shines into the lens.
    const { x, y, z } = LAMPS[2];
    view.lamp({ at: [x, y, z], col: [1, .8, .55], k: LEVEL.street.value });
    view.wake();
  };
  H.light();
  H.bounce = () => view.light(view.backend === 'webgpu' ? 'ssgi' : 'off');
  H.rooms = () => { rooms?.dim(); view.wake(); };
  H.film = () => view.film;
  H.look = film => view.filming(film);
  H.wake = () => view.wake();
  let landing = false;
  H.view = id => {
    // A change of view ends the opening.
    opening?.skip();
    note?.close(false);
    shot = shotOf(id);
    shovel.hide();
    // At the end of the opening the camera is already there.
    if (!landing) view.cut(shot);
  };
  const pick = (id: string) => (bar.setting('view') as { set(v: string, fire: boolean): void } | null)?.set(id, true);
  H.next = () => pick(SHOTS[(SHOTS.indexOf(shot) + 1) % SHOTS.length].id);
  H.home = () => { if (shot === SHOTS[0]) H.view(shot.id); else pick(SHOTS[0].id); };
  addEventListener('keydown', e => {
    const on = e.target as HTMLElement;
    if (e.key !== 'Home' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || on.closest?.('input, select, textarea, [role="dialog"], [role="radiogroup"], [role="slider"]')) return;
    e.preventDefault();
    H.home();
  });
  await breath();
  // Without its files the street keeps the old parts.
  const front = baked && bakedFront(street.group, [street.stairs, street.things, street.cars, shop.shell], shop.group, baked, view.backend === 'webgpu');
  // The old door has no hinge: without the Blender files it stays shut.
  const swingDoor = ({ angle, snow, reach }: { angle: number; snow: number; reach: number }) => {
    if (!front) return;
    shop.swing.rotation.y = front.door.rotation.y = angle;
    flakes.gust.set(snow, reach);
  };
  const dome = view.scene.children.find((o): o is HemisphereLight => o instanceof HemisphereLight);
  if (front) view.onFrame(() => {
    const { sign, neon } = stateAt(shift.hour);
    GLOW.sign.value = sign;
    GLOW.neon.value = neon;
    if (dome) GLOW.sky.value = dome.intensity;
    front.tell();
  });
  const ahead = view.camera.position.clone();
  view.filming(bar.setting('look')?.value === 'film');
  view.mist(fog);
  view.over(flakes.scene, flakes.size);
  const shadows: SpotLight['shadow'][] = [];
  view.scene.traverse(o => {
    if (o instanceof SpotLight && o.castShadow) {
      o.shadow.autoUpdate = false;
      shadows.push(o.shadow);
    }
  });
  let changed = true, shadowAge = 0, indoors = false, warm = 2;
  const blade = shovel.parts[0], lastBlade = blade.position.clone();
  let bladeVisible = false;
  let lastMinute = -1;
  // In the run-out the street slows to a stop.
  const pace = () => Math.max(0, 1 - (tv?.outMs ?? 0) / 18000);
  view.onFrame(dt => {
    dt *= pace();
    // Take the time after any slider seek, before automatic playback.
    const before = shift.hour;
    if (!still) shift.step(dt);
    const minute = Math.floor(shift.hour * 60 + 1e-8);
    if (minute !== lastMinute) {
      lastMinute = minute;
      SKYV.skHour = minute / 60;
      showTime(bar, SKYV.skHour);
      shop.set(stateAt(shift.hour));
    } else if (shift.hour >= 23 && shift.hour < OPEN + (DARK + 1) / 60) shop.set(stateAt(shift.hour));
    const { x, y, z } = view.camera.position, within = warm-- > 0 || inside(x, z) && y < 3;
    // The first frames draw the inside once: the cut to it then builds no shader.
    if (within !== indoors) {
      indoors = within;
      shop.inside(within);
      flakes.behind(within ? shop.group : null);
    }
    const walking = people(shift.hour, view.camera.position);
    flakes.frame(view.camera.position, view.camera.getWorldDirection(ahead), view.rig.focus);
    weather.step(dt);
    flakes.gust.step(dt);
    const wind = weather.wind.length();
    sound.step(wind, before, shift.hour, car?.step);
    plume?.step(dt, wind);
    rooms?.step(dt);
    const held = input.step(dt), box = shovel.step(dt);
    if (box) surface.upload(box);
    // Settling snow moves slowly. Walkers and the blade need live shadows.
    const moved = bladeVisible !== blade.visible || (blade.visible && !lastBlade.equals(blade.position));
    bladeVisible = blade.visible;
    lastBlade.copy(blade.position);
    const moving = walking || !!box || shovel.busy || moved;
    shadowAge += dt;
    if (moving || changed || shadowAge >= .5) {
      for (const shadow of shadows) shadow.needsUpdate = true;
      shadowAge = 0;
    }
    // Clear the last shadow when its caster leaves.
    changed = moving;
    // Snow falls all night; with reduced motion the frame rests.
    if ((!still && tv?.state !== 'sleep') || held || box || shovel.busy) view.wake();
  });
  // The console reads the scene from here.
  (window as unknown as { __dep: unknown }).__dep = { view, front, door: (t: number) => swingDoor(blown(t)), shop, snow, surface, shovel, look: LOOK, level: LEVEL, relight: () => H.light(), flakes, fog, weather, wx: WX, rush: RUSHV, gi: GIV, rooms: ROOMV, city: CITY, drawSkyline, flat: () => rooms, bounce: () => H.bounce() };
  // The inside compiles with the street: the first cut to it then builds no shader.
  shop.inside(true);
  flakes.behind(shop.group);
  indoors = true;
  // The flat's rooms compile with the street too: after the picture, their shader stops the page in Firefox for 2 s.
  let begun = () => {}, slow = false;
  const running = new Promise<void>(done => { begun = done; });
  const flat = createRooms(view.renderer, street.panes, still, async () => { if (slow) { await running; view.late(); } }).then(r => { rooms = r; view.wake(); }, err => console.error(err));
  // A file that is slow joins the running street.
  await Promise.race([Promise.all([cat, flat]), new Promise(done => setTimeout(done, 4000))]);
  slow = true;
  const cast = () => { for (const shadow of shadows) shadow.needsUpdate = true; };
  await view.start(cast);
  begun();
  cast();
  // The intro lifts when the stage holds a picture.
  view.render();
  mark('first-frame');
  // The opening ends on the first view, whatever view the last visit left.
  const stageEl = document.getElementById('stage')!, home = SHOTS[0];
  // In toys.json the lines wait for an event: this shows them after the opening.
  const hints = () => void globalThis.__stimToys?.then(all => nudgeToy((all?.depanneur?.nudge as NudgeSpec[] | undefined)?.map(n => ({ ...n, when: 'idle' as const }))));
  opening = createOpening(view, home, { word: stageEl.querySelector('.word'), dip: stageEl.querySelector('.dip'), storm: () => weather.spells.strike(12), neon: shop.neon, door: swingDoor }, still, () => {
    hints();
    landing = true;
    if (shot !== home) pick(home.id);
    landing = false;
    view.wake();
  });
  reel = createReel(view, stageEl.querySelector('.dip'), () => stateAt(shift.hour).open);
  onWake = () => {
    if (reel!.on) { reel!.stop(); view.cut(shot); }
    sound.sync();
    view.wake();
  };
  if (still) hints();
  // The opening keeps real time: slow frames do not stretch it.
  let clock = 0;
  view.onFrame(() => {
    const now = performance.now();
    const secs = clock ? Math.min(1.5, (now - clock) / 1000) : 0;
    clock = now;
    opening!.step(secs);
    reel!.step(secs * pace());
    // The opening, the article and an open sheet hold Slow TV back.
    if (opening!.on || note?.on || document.querySelector('.sg-sheet:not([hidden]):not(.sg-dev)')) tv?.touch();
  });
  // A click or a key skips it. The click does not reach the shovel.
  for (const type of ['pointerdown', 'pointermove', 'wheel'] as const) stageEl.addEventListener(type, e => {
    if (!opening!.on) {
      if (e.target === view.renderer.domElement && (type === 'pointermove' ? reel!.on : type === 'pointerdown' && woke)) e.stopPropagation();
      return;
    }
    e.stopPropagation();
    if (type === 'wheel') e.preventDefault();
    if (type !== 'pointermove') opening!.skip();
  }, { capture: true, passive: false });
  addEventListener('keydown', e => {
    if (opening!.on && !e.ctrlKey && !e.metaKey && !e.altKey && !['Tab', 'Shift'].includes(e.key)) opening!.skip();
  }, { capture: true });
  void Promise.resolve(introDone).then(() => {
    opening!.play();
    // The bar builds its sheets late.
    note = createNote(stageEl, () => !opening!.on, on => { shovel.hide(); view.cut(on ? NOTE : shot); view.wake(); });
  });
} catch (err) {
  // No WebGPU, no WebGL2 or no float targets: the stage says so.
  console.error(err);
  document.querySelector<HTMLElement>('.stage--depanneur .fail')?.removeAttribute('hidden');
  mark('first-frame');
}
