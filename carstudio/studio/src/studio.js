import {
  CanvasTexture, GridHelper, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, ShadowMaterial, SRGBColorSpace, Vector3
} from 'three';
import { detail, setDetail } from 'detail-level';
import { makeStone, STONE } from './stone.js';
import { makeTracer, RAYS } from './trace.js';

const $ = id => document.getElementById(id);
const press = (button, value) => button.setAttribute('aria-pressed', String(value));
const colors = {
  '0a4638':'Phthalo green', '182022':'Graphite', '9aadaf':'Silver mist',
  'e4decf':'Ivory', '782d32':'Garnet', '1b4367':'Ocean blue'
};
const views = {
  hero:[.68,.245,1], front:[1,0,0], rear:[-1,0,0], left:[0,0,-1],
  right:[0,0,1], top:[0,1,.00001], under:[0,-1,.00001], rear3:[-.7,.22,1]
};

export function mountStudio(api) {
  const {state, renderer, scene, orbit, person, pad, key, sky, keyFrom, kick, model} = api;
  const perspective = orbit.object, ortho = new OrthographicCamera(-1,1,1,-1,.01,300);
  const canvas = renderer.domElement;
  const ground = pad.material;
  const shadow = new ShadowMaterial({color:0x141b1c,opacity:.26});
  const grid = new GridHelper(18,72,0x64736b,0x64736b);
  grid.position.y = .002;
  grid.material.transparent = true;
  grid.material.opacity = .23;
  scene.add(grid);
  const clay = new MeshStandardMaterial({color:0xb6b7b4,roughness:.72});
  const wire = new MeshBasicMaterial({color:0x102b29, wireframe:true});
  const stripe = new MeshStandardMaterial({roughness:.3});
  stripe.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 reflected = reflect(-normalize(vViewPosition), normal);
      float bands = sin((reflected.x + reflected.y * .45) * 29.);
      float aa = max(.015, fwidth(bands));
      outgoingLight = vec3(mix(.024, 1.9, smoothstep(-aa, aa, bands)));
      #include <opaque_fragment>`);
  };
  const backdrop = document.createElement('canvas');
  backdrop.width = 1024; backdrop.height = 768;
  const background = new CanvasTexture(backdrop);
  background.colorSpace = SRGBColorSpace;
  const materials = new WeakMap();
  let inspecting = false, notice, saved, lastSignal, lastReverse;
  state.surface = 'paint';
  state.rays = 'fast';
  state.floor = 'plain';
  const stone = makeStone();
  const tracer = makeTracer({renderer,scene,key,sky,model,original:o => materials.get(o) ?? o.material,
    clay:() => inspecting && state.surface === 'clay' ? clay : null});
  // Lines and stripes show the shape only, so they take no rays.
  const rayed = () => state.rays !== 'fast' && !api.driving() && !(inspecting && ($('isolate').checked || ['wire','stripe'].includes(state.surface)));
  function rays() {
    if (!rayed()) return tracer.off();
    tracer.step(orbit.object,pad.visible);
    $('raynote').textContent = tracer.busy ? `Rays ${tracer.count} of 400` : 'Rays done';
  }
  function choose() {
    tracer.set(RAYS[state.rays]);
    $('raynote').hidden = state.rays === 'fast';
    if (state.rays !== 'fast') { tracer.reads(shadow); tracer.reads(clay); tracer.reads(stone); }
    surface();
  }
  state.detail = String(detail);

  function message(text) {
    clearTimeout(notice);
    $('message').textContent = text;
    $('message').hidden = false;
    notice = setTimeout(() => $('message').hidden = true, 2400);
  }

  function lighting() {
    api.light();
    person.visible = false;
    const night = state.light === 'night';
    document.body.classList.toggle('night', night);
    const ctx = backdrop.getContext('2d');
    const wash = ctx.createLinearGradient(0,0,0,768);
    const tones = night ? ['#15191d','#393d40','#303539','#14171a'] : ['#d3d6d6','#f3f3ef','#e4e5e2','#c9cdcc'];
    [0,.44,.63,1].forEach((x,i) => wash.addColorStop(x,tones[i]));
    ctx.fillStyle = wash; ctx.fillRect(0,0,1024,768);
    background.needsUpdate = true;
    scene.background = background;
    scene.fog = null;
    pad.material = state.floor === 'stone' ? stone : shadow;
    // The stone draws first, so the dark spot under the car lies on it.
    pad.renderOrder = state.floor === 'stone' ? -2 : 0;
    shadow.opacity = night ? .45 : .14;
    if (!night) {
      keyFrom.set(3,10,2.5);
      key.intensity = 2.65;
      sky.intensity = .58;
      sky.groundColor.set(0x857e78);
      scene.environmentIntensity = .78;
    }
    model().lights($('lamps').selectedIndex);
    kick();
  }

  function surface() {
    let triangles = 0;
    const style = inspecting ? state.surface : 'paint';
    const alternate = {clay,wire,stripe}[style];
    model().group.traverse(o => {
      if (!o.isMesh) return;
      if (!materials.has(o)) materials.set(o,o.material);
      const original = materials.get(o);
      const contact = o.renderOrder === -1, effect = o.renderOrder === 3;
      const glass = original.name === 'glass';
      o.visible = !(inspecting && (($('glass').checked && glass) ||
        ($('isolate').checked && original !== model().steel)));
      if (effect && alternate) o.visible = false;
      o.material = alternate && !contact && !effect ? alternate : original;
      if (state.rays !== 'fast') tracer.reads(original);
      if (o.visible && !contact && !effect) triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
    });
    $('stats').textContent = Math.round(triangles).toLocaleString('en') + ' triangles';
    $('photo').hidden = !inspecting || !$('photo').hasAttribute('src');
    sync();
    kick();
  }
  function sync() {
    const above = orbit.object.position.y > .015;
    const groundVisible = above && !(inspecting && ($('isolate').checked || state.surface === 'wire'));
    pad.visible = groundVisible;
    grid.visible = above && inspecting && $('grid').checked;
    const contact = model().group.children.find(o => o.renderOrder === -1);
    // The rays make their own dark under the car.
    if (contact) contact.visible = groundVisible && !rayed();
  }
  function rebuild() {
    const at = orbit.object.position.clone(), to = orbit.target.clone();
    api.build();
    orbit.object.position.copy(at);
    orbit.target.copy(to);
    lighting(); surface();
  }
  function updateButtons() {
    for (const row of document.querySelectorAll('#studio [data-option]')) {
      for (const b of row.children) press(b, b.value === state[row.dataset.option]);
    }
    $('paint').style.setProperty('--paint','#'+state.paint);
    $('paint').querySelector('b').textContent = colors[state.paint] || '#'+state.paint.toUpperCase();
    $('paint').querySelector('small').textContent = {metal:'Metallic',gloss:'Gloss',pearl:'Pearl'}[state.finish];
    $('custom').value = '#'+state.paint;
    for (const b of $('colors').querySelectorAll('button')) press(b,b.value === state.paint);
  }
  function panel(show) {
    $('sheet').hidden = !show;
    document.body.classList.toggle('panel',show);
    $('settings').setAttribute('aria-expanded',String(show));
    api.resize();
  }
  function mode(inspect,show) {
    inspecting = inspect;
    press($('beauty'),!inspect); press($('inspect'),inspect);
    $('sheet').querySelector('h2').textContent = inspect ? 'Inspect model' : 'Studio settings';
    $('surface').hidden = !inspect;
    $('appearance').hidden = inspect;
    $('sheet').scrollTop = 0;
    panel(show);
    surface();
  }
  function level(k) {
    if (k === detail) return;
    setDetail(k);
    state.detail = String(k);
    updateButtons();
    rebuild();
  }
  for (const row of document.querySelectorAll('#studio [data-option]')) {
    row.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      const option = row.dataset.option;
      if (option === 'detail') return level(+b.value);
      state[option] = b.value;
      if (option === 'finish') rebuild();
      if (option === 'light') lighting();
      if (option === 'surface') surface();
      if (option === 'rays') choose();
      if (option === 'floor') { lighting(); tracer.floor(state.floor === 'stone' ? STONE : null); surface(); }
      updateButtons();
    };
  }
  function repaint(hex) {
    state.paint = hex;
    model().steel.color.set('#'+hex);
    updateButtons(); kick();
  }
  for (const [value,name] of Object.entries(colors)) {
    const b = document.createElement('button');
    b.setAttribute('aria-label',name);
    b.title = name; b.value = value;
    b.style.setProperty('--paint','#'+value);
    b.onclick = () => repaint(value);
    $('custom').before(b);
  }
  $('custom').oninput = e => repaint(e.target.value.slice(1));
  $('beauty').onclick = () => mode(false,false);
  $('inspect').onclick = () => mode(true,true);
  $('settings').onclick = () => panel($('sheet').hidden);
  $('close').onclick = () => { panel(false); $('settings').focus(); };
  $('paint').onclick = () => mode(false,true);
  $('drive').onclick = api.start;
  $('reverse').onchange = e => { api.BACK.value = Number(e.target.checked); kick(); };
  $('lamps').onchange = lighting;
  $('signals').onchange = e => { state.signal = e.target.value; kick(); };
  $('plate').onchange = e => { state.plate = e.target.value; rebuild(); };
  for (const id of ['glass','isolate','grid']) $(id).onchange = surface;
  function windows() {
    $('windows').checked = api.paneTo.every(Boolean);
    $('windows').indeterminate = !$('windows').checked && api.paneTo.some(Boolean);
    Array.from($('paneset').children).forEach((b,i)=>press(b,api.paneTo[i] === 1));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) api.PANES.value.fromArray(api.paneTo);
    kick();
  }
  ['Front left','Front right','Rear left','Rear right'].forEach((name,i) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => { api.paneTo[i] ^= 1; windows(); };
    $('paneset').append(b);
  });
  $('windows').onchange = e => { api.paneTo.fill(+e.target.checked); windows(); };

  function clearPhoto() {
    URL.revokeObjectURL($('photo').src);
    $('photo').removeAttribute('src');
    $('overlay').hidden = $('photo').hidden = true;
    $('file').value = '';
  }
  $('file').onchange = e => {
    const [file] = e.target.files;
    if (!file) return;
    clearPhoto();
    $('photo').src = URL.createObjectURL(file);
    $('photo').hidden = $('overlay').hidden = false;
  };
  $('photo').onerror = () => {clearPhoto(); message('Cannot read this image. Try a JPEG or PNG.');};
  // The first dirt compiles behind the clean car, and then the car takes the slider's last place.
  let soil = null;
  $('grime').oninput = () => {
    const put = () => { api.grime.value = $('grime').value / 100; kick(); };
    (soil ??= api.grime.ready(api.renderer, scene, api.orbit.object)).then(put, put);
  };
  $('opacity').oninput = e => $('photo').style.opacity = e.target.value / 100;
  $('remove').onclick = clearPhoto;

  const aspect = () => canvas.clientWidth / canvas.clientHeight;
  function resize() {
    perspective.aspect = aspect();
    perspective.updateProjectionMatrix();
    Object.assign(ortho,{left:-aspect(),right:aspect(),top:1,bottom:-1});
    ortho.updateProjectionMatrix();
    if ($('view').value !== 'custom') frame($('view').value);
  }
  function rotate(on) {
    orbit.autoRotate = on;
    orbit.autoRotateSpeed = .9;
    if (on) $('view').value = 'custom';
    press($('spin'),on); kick();
  }
  function project(flat) {
    const next = flat ? ortho : perspective;
    const current = orbit.object;
    if (next !== current) {
      const direction = current.position.clone().sub(orbit.target);
      const scale = Math.tan(perspective.fov * Math.PI / 360);
      if (flat) ortho.zoom = 1 / (direction.length()*scale);
      else direction.setLength(1 / (ortho.zoom*scale));
      next.position.copy(orbit.target).add(direction);
      api.setCamera(next);
    }
    $('ortho').checked = flat;
    $('lens').disabled = flat;
    next.updateProjectionMatrix(); orbit.update(); kick();
  }
  function lens(mm) {
    $('lens').value = mm;
    $('millimetres').value = mm+' mm';
    perspective.fov = Math.atan(12 / mm)*360/Math.PI;
    perspective.updateProjectionMatrix(); kick();
  }
  function frame(name) {
    const driver = name === 'driver';
    const cam = orbit.object;
    if (driver) {
      project(false); lens(25);
      perspective.position.set(-.056,1.128,-.344);
      orbit.target.set(1.8,.825,-.23);
    } else {
      const direction = new Vector3(...views[name]).normalize();
      const end = name === 'front' || name === 'rear';
      const width = end ? 1.04 : 2.27;
      const fill = aspect() < .82 ? .87 : .79;
      const half = Math.max(end ? 1.12 : 1.53, width/(aspect()*fill));
      const distance = half/Math.tan(perspective.fov*Math.PI/360);
      orbit.target.set(0,.68,0);
      cam.position.copy(orbit.target).addScaledVector(direction,distance);
      ortho.zoom = 1/half;
      ortho.updateProjectionMatrix();
    }
    orbit.update(); kick();
  }
  function preset(name) {
    rotate(false);
    if (name === 'hero') { project(false); lens(62); }
    else if ($('view').dataset.last === 'driver') lens(62);
    $('view').value = $('view').dataset.last = name;
    frame(name);
  }
  function free() { if (!api.driving()) { $('view').value = 'custom'; rotate(false); } }
  orbit.addEventListener('start',free);
  $('view').onchange = e => preset(e.target.value);
  $('home').onclick = () => preset('hero');
  $('spin').onclick = () => rotate(!orbit.autoRotate);
  $('lens').oninput = e => { free();lens(+e.target.value); };
  $('ortho').onchange = e => {free();project(e.target.checked);};
  function zoom(factor) {
    free();
    if (orbit.object === ortho) {
      ortho.zoom = Math.max(.04,Math.min(25,ortho.zoom*factor));ortho.updateProjectionMatrix();
    } else perspective.position.sub(orbit.target).divideScalar(factor).add(orbit.target);
    orbit.update();kick();
  }
  $('minus').onclick = () => zoom(.82);
  $('plus').onclick = () => zoom(1/.82);
  function snapshot() {
    return {position:orbit.object.position.toArray(),target:orbit.target.toArray(),
      mm:+$('lens').value,flat:orbit.object === ortho,zoom:ortho.zoom};
  }
  function recall(view) {
    free(); lens(view.mm); project(view.flat);
    orbit.object.position.fromArray(view.position); orbit.target.fromArray(view.target);
    ortho.zoom = view.zoom; ortho.updateProjectionMatrix(); orbit.update(); kick();
  }
  const storageKey = 'sedan:camera:1';
  try {saved = JSON.parse(localStorage.getItem(storageKey));} catch {}
  $('recall').disabled = !saved;
  $('save').onclick = () => {
    saved = snapshot(); $('recall').disabled = false;
    try {localStorage.setItem(storageKey,JSON.stringify(saved)); message('Camera view saved');}
    catch {message('View saved for this session');}
  };
  $('recall').onclick = () => recall(saved);
  $('capture').onclick = () => {
    api.draw();
    canvas.toBlob(blob => {
      if (!blob) return message('Capture failed. Try a smaller window.');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `sedan-${$('view').value}-lod${detail}.png`;
      link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    });
  };
  function hide(on) {
    panel(false); $('studio').hidden = on;
    $('restore').hidden = !on;
  }
  $('hide').onclick = () => hide(true);
  $('restore').onclick = () => hide(false);
  addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'Escape') {
      if (api.driving()) api.end();
      else hide(false);
      return;
    }
    if (api.driving() || e.target.matches('input,select')) return;
    if (/^[012]$/.test(e.key)) level(+e.key);
    if (e.code === 'KeyR') preset('hero');
    if (e.code === 'KeyH') hide(!$('studio').hidden);
  });
  let lastCamera;
  function leave() {
    tracer.off();
    lastCamera = snapshot(); lastSignal = state.signal; lastReverse = api.BACK.value;
    api.BACK.value = 0;
    rotate(false); project(false);
    document.body.classList.remove('panel');
    $('photo').hidden = true;
    grid.visible = false; pad.material = ground; pad.visible = true;
    orbit.maxDistance = 1000;
    api.resize();
  }
  function resume() {
    state.signal = lastSignal; api.BACK.value = lastReverse;
    perspective.near = .012;
    orbit.maxDistance = 65;
    lighting(); surface(); windows(); panel(!$('sheet').hidden);
    recall(lastCamera);
  }
  perspective.near = .012; perspective.far = 360;
  orbit.minDistance = .07; orbit.maxDistance = 65; orbit.minZoom = .04; orbit.maxZoom = 25;
  orbit.enableDamping = false;
  updateButtons(); windows(); lighting(); surface(); preset('hero');
  globalThis.lab.tracer = tracer;
  return {resize,leave,resume,sync,rays,tracing:() => rayed() && tracer.busy};
}
