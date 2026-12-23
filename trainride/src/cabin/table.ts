import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { canvas, stage } from '../setup.ts';
import { S } from '../ride/ride.ts';
import { W } from './window.ts';
import { eyeT, REACH } from '../view/frame.ts';
import { crema, print, ticketPrint, walnut } from './tableArt.ts';

// Cabin coordinates are metres. The wall is z=0, positive z faces the passenger.
const halfPi = Math.PI/2;
const smooth = (v:number) => THREE.MathUtils.smoothstep(v,0,1);
const enamel = (color:number, shine=36) => new THREE.MeshPhongMaterial({color,shininess:shine,specular:0x55504a});
function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x=0,y=0,z=0) {
  const m = new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function turned(profile:number[][]) {
  return new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),64);
}
function plate(width:number, depth:number, radius:number, thick:number) {
  const w=width/2, d=depth/2, r=radius, s=new THREE.Shape();
  s.moveTo(-w+r,-d);
  s.lineTo(w-r,-d); s.quadraticCurveTo(w,-d,w,-d+r);
  s.lineTo(w,d-r); s.quadraticCurveTo(w,d,w-r,d);
  s.lineTo(-w+r,d); s.quadraticCurveTo(-w,d,-w,d-r);
  s.lineTo(-w,-d+r); s.quadraticCurveTo(-w,-d,-w+r,-d);
  const g = new THREE.ExtrudeGeometry(s,{depth:thick,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2,curveSegments:6});
  const uv=g.attributes.uv, p=g.attributes.position;
  for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/width+.5,p.getY(i)/depth+.5);
  return g.rotateX(-halfPi);
}
function makeTable() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44,1,.012,3);
  const hinge = new THREE.Group(), service = new THREE.Group(), cup = new THREE.Group();
  hinge.name='table';
  scene.add(hinge); hinge.add(service); service.add(cup);
  const steel = enamel(0x999a98,62), rubber = enamel(0x24252a), china = enamel(0xeee9dc,105);
  const line = enamel(0x31434d,70);
  // Reuse the cabin reflection already rendered for the window.
  function glaze(m: THREE.MeshPhongMaterial, reflectivity: number) {
    m.envMap = W.tRoom.value;
    m.combine = THREE.AddOperation;
    m.reflectivity = reflectivity;
  }
  glaze(china,.035); glaze(steel,.115); glaze(line,.055);
  const veneer = new THREE.MeshPhongMaterial({map:walnut(),shininess:26,specular:0x24211f});
  // Aluminium edge band, dark impact strip, and a radiused veneer top.
  part(hinge,plate(.562,.331,.035,.018),rubber,0,-.025,.17);
  part(hinge,plate(.564,.333,.035,.005),steel,0,-.014,.17);
  part(hinge,plate(.555,.324,.032,.006),veneer,0,-.0075,.17);
  const brackets = new THREE.Group();
  scene.add(brackets);
  for (const x of [-.181,.181]) {
    // Fixed saddles behind the pivot and two countersunk mounting screws.
    part(brackets,plate(.086,.063,.007,.008).rotateX(halfPi),rubber,x,.006,-.021);
    part(brackets,plate(.081,.058,.006,.006).rotateX(halfPi),steel,x,.006,-.013);
    for (const off of [-.028,.028]) {
      part(brackets,new THREE.CylinderGeometry(.0035,.0035,.002,12).rotateX(halfPi),rubber,x+off,.023,-.005);
    }
    part(hinge,new THREE.CylinderGeometry(.009,.009,.082,16).rotateZ(halfPi),steel,x,0,.004);
    part(hinge,new THREE.CylinderGeometry(.0095,.0095,.04,16).rotateZ(halfPi),rubber,x,0,.004);
    part(hinge,plate(.038,.039,.004,.001),steel,x,.0001,.021);
    for(const off of [-.01,.01]) {
      part(hinge,new THREE.CylinderGeometry(.003,.003,.001,10),rubber,x+off,.003,.031);
    }
  }
  // Soft contact shadows are baked in object space, not a second shadow render.
  const ao=print(128,128,c=>{
    const g=c.createRadialGradient(64,64,19,64,64,64);
    g.addColorStop(0,'#140800f5'); g.addColorStop(.46,'#140800a5'); g.addColorStop(1,'#14080000');
    c.fillStyle=g; c.fillRect(0,0,128,128);
  });
  function shade(parent:THREE.Object3D,w:number,d:number,x:number,y:number,z:number) {
    return part(parent,new THREE.PlaneGeometry(w,d).rotateX(-halfPi),
      new THREE.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false}),x,y,z);
  }
  cup.position.set(-.115,0,.166);
  cup.name='coffee';
  shade(cup,.256,.233,.008,.0005,.009);
  shade(cup,.204,.20,0,.0008,.006);
  part(cup,turned([[0,.002],[.044,.002],[.065,.006],[.089,.016],[.094,.018],[.094,.021],
    [.09,.022],[.066,.013],[.051,.009],[.044,.008],[0,.008]]),china);
  part(cup,new THREE.TorusGeometry(.088,.0013,6,64).rotateX(halfPi),line,0,.021);
  shade(cup,.134,.134,.002,.009,.003);
  const mug = new THREE.Group(); cup.add(mug); mug.position.y=.009;
  part(mug,turned([[0,0],[.031,0],[.033,.004],[.033,.008],[.042,.014],[.048,.025],[.052,.04],
    [.055,.085],[.056,.094],[.055,.096],[.052,.096],[.051,.094],[.049,.045],[.039,.019],[0,.014]]),china);
  const handle = new THREE.CatmullRomCurve3([[-.051,.076],[-.078,.078],[-.088,.064],[-.083,.045],[-.064,.029],[-.044,.026]]
    .map(([x,y])=>new THREE.Vector3(x,y,0)));
  part(mug,new THREE.TubeGeometry(handle,22,.006,10,false),china);
  for(const h of [.081,.085]) part(mug,new THREE.TorusGeometry(.055,h>.082?.0016:.0007,6,64).rotateX(halfPi),line,0,h);
  // A fired red tile and white cross on the front of the cup.
  const crest=print(96,96,c=>{
    c.fillStyle='#b62318'; c.fillRect(0,0,96,96);
    c.fillStyle='#fff8ed'; c.fillRect(18,39,60,18); c.fillRect(39,18,18,60);
  });
  part(mug,new THREE.CylinderGeometry(.0543,.0524,.026,14,1,true,-.245,.49),
    new THREE.MeshPhongMaterial({map:crest}),0,.052);
  const liquid = part(mug,new THREE.CircleGeometry(.0515,64).rotateX(-halfPi),
    new THREE.MeshPhongMaterial({map:crema(),shininess:125,specular:0xbba993}),0,.086);
  glaze(liquid.material as THREE.MeshPhongMaterial,.055);
  // A sprung, recessed reading lamp switch with a printed bulb.
  const switchTop=print(128,128,c=>{
    c.fillStyle='#22252b'; c.fillRect(0,0,128,128);
    c.strokeStyle='#fff6cb'; c.lineWidth=6; c.lineCap='round';
    c.beginPath(); c.arc(64,55,24,Math.PI*.74,Math.PI*2.26);
    c.lineTo(75,84); c.lineTo(53,84); c.closePath(); c.stroke();
    c.fillStyle=c.strokeStyle; c.fillRect(54,91,20,5);
  });
  const button = new THREE.Group(); button.name='lamp'; hinge.add(button); button.position.set(.216,0,.079);
  part(button,new THREE.CylinderGeometry(.027,.029,.005,40),steel,0,.002);
  const cap=new THREE.MeshPhongMaterial({map:switchTop,emissiveMap:switchTop,emissive:0xffc467});
  part(button,new THREE.CylinderGeometry(.023,.024,.004,40).rotateY(-halfPi),cap,0,.006);
  const paper = new THREE.PlaneGeometry(.227,.101,32,8);
  const p=paper.attributes.position;
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i)/.1135, v=p.getY(i)/.0505;
    p.setZ(i,.004*u*u + .002*Math.sin(u*5+v)*u + .005*Math.pow(Math.max(0,u-v-1),2));
  }
  paper.computeVertexNormals();
  const ticket=part(service,paper,new THREE.MeshLambertMaterial({map:ticketPrint(),alphaTest:.5,side:THREE.DoubleSide}));
  ticket.name='ticket';
  const paperShade=print(256,128,c=>{
    c.filter='blur(4px)'; c.fillStyle='#190904'; c.fillRect(10,11,236,106);
  });
  const shadow=part(service,new THREE.PlaneGeometry(.246,.122),
    new THREE.MeshBasicMaterial({map:paperShade,transparent:true,opacity:.76,depthWrite:false}),.11,.0006,.208);
  shadow.rotation.set(-halfPi,0,.14);
  const sky=new THREE.HemisphereLight(0xfff7e8,0x906649);
  const daylight=new THREE.DirectionalLight(0xfff6e4);
  const reading=new THREE.PointLight(0xffd49e,0,1.4);
  reading.position.set(.04,.05,.33);
  scene.add(sky,daylight,reading);
  const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
  function pick(e:PointerEvent) {
    const rect=canvas.getBoundingClientRect();
    ndc.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    ray.setFromCamera(ndc,camera);
    let obj:THREE.Object3D|null=ray.intersectObject(hinge,true)[0]?.object ?? null;
    while(obj && !obj.name) obj=obj.parent;
    return obj?.name;
  }
  const rest=new THREE.Vector3(.108,.001,.205), raised=new THREE.Vector3();
  const flat=new THREE.Quaternion().setFromEuler(new THREE.Euler(-halfPi,0,.14));
  const upright=new THREE.Quaternion();
  const tilt=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-.065);
  function draw(renderer:THREE.WebGLRenderer, fold:number, lift:number, wave:number, day:number) {
    const tan=W.uTan.value;
    camera.aspect=tan.x/tan.y;
    camera.fov=2*Math.atan(tan.y)*180/Math.PI;
    camera.position.copy(W.uEye.value);
    camera.rotation.y=W.uYaw.value;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=-W.uTable.value;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    hinge.position.set(-.035,-.05-.86*tan.y,.028);
    hinge.scale.setScalar(Math.min(1,2.32*tan.x));
    brackets.position.copy(hinge.position);
    brackets.scale.copy(hinge.scale);
    hinge.rotation.x=(1-fold)*halfPi;
    liquid.rotation.z=wave;
    liquid.rotation.x=wave*.38;
    const fraction=smooth((fold-.64)/.36);
    service.visible=fraction>0;
    service.position.set(0,(1-fraction)*.076,(1-fraction)*.66);
    const depth=Math.max(.088/tan.y,.16/tan.x)*hinge.scale.x;
    raised.set(0,-.65*W.uTable.value*tan.y*depth,-depth);
    hinge.updateMatrixWorld();
    service.worldToLocal(camera.localToWorld(raised));
    upright.copy(camera.quaternion).multiply(tilt);
    ticket.position.lerpVectors(rest,raised,lift);
    ticket.quaternion.slerpQuaternions(flat,upright,lift);
    shadow.visible=lift<.05;
    sky.intensity=.53+day*1.13+W.uStnK.value*.2;
    daylight.position.copy(W.uSunW.value); daylight.position.y=Math.max(.4,daylight.position.y);
    daylight.intensity=.18+day*(1.95-W.uRain.value*.6)+W.uOppL.value;
    // The ticket comes between the window and the passenger's reading light.
    reading.position.lerpVectors(lampHome,camera.position,lift);
    reading.intensity=lit ? .38-.2*lift : 0;
    cap.emissiveIntensity=lit?1.8:.25;
    const auto=renderer.autoClear;
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,camera);
    renderer.autoClear=auto;
  }
  const lampHome=reading.position.clone();
  return {draw,pick};
}

let table:ReturnType<typeof makeTable>|undefined;
let open=false, lit=false, inspect=false, fold=0, lift=0, last=0, tapped=0;
export function toggleTable() {
  table ??= makeTable();
  open=!open;
  if (open) eyeT.set(-.07,-.05,REACH.far);
  if (!open) {
    lit=inspect=false; W.uReading.value=0;
    stage.classList.remove('tr-pick');
  }
  return open;
}
export function tableHit(e:PointerEvent, activate:boolean) {
  if (!table || !open || fold<.95) return false;
  const hit=inspect ? 'ticket' : table.pick(e);
  if (!activate) { stage.classList.toggle('tr-pick',!!hit && hit!=='table'); return !!hit; }
  if (hit==='ticket') inspect=!inspect;
  if (hit==='lamp') { lit=!lit; W.uReading.value=Number(lit); }
  if (hit==='coffee') tapped=performance.now();
  return !!hit;
}
export function updateTable() {
  if (!table || (!open && !fold)) return;
  const now=performance.now(), dt=reduced()?1:Math.min(.1,(now-last)/1000);
  last=now;
  fold=THREE.MathUtils.clamp(fold+(open?dt:-dt)*1.65,0,1);
  lift=THREE.MathUtils.clamp(lift+(inspect?dt:-dt)*3.1,0,1);
  W.uTable.value=.49*smooth(fold)*THREE.MathUtils.smoothstep(W.uEye.value.z,.48,.98);
  const outside=S.outside[1];
  outside.projectionMatrix.elements[9]=-W.uTable.value;
  outside.projectionMatrixInverse.copy(outside.projectionMatrix).invert();
}
export function drawTable(renderer:THREE.WebGLRenderer) {
  if (!table || !fold || W.uTop.value) return;
  const t=(last-tapped)/1000, x=S.camX;
  const wave = reduced()?0:Math.min(1,S.speed/22)*(.041*Math.sin(x*.51)+.019*Math.sin(x*1.63))
    +.105*Math.exp(-t*2.5)*Math.sin(t*16);
  table.draw(renderer,smooth(fold),smooth(lift),wave,S.day*(1-S.tunnel));
}
