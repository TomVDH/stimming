import type * as THREE_NS from 'three';
import { pixelRatio, onQuality } from '../../shared/stim.js';
import { clamp, lerp } from './util.ts';
import { type SoapSpec, type StageRay, type VoxelHit } from './types.ts';
import { game } from './state.ts';
import { BD, BW } from './pieces.ts';
import { panel, ui } from './main.ts';
import { rgb } from './colour.ts';
import { DIM, owner } from './bar.ts';
import { D2R, K, NY, type Piece, SCORE, SY, SZ, type Vec3 } from './values.ts';
export const bl: { on: number; depth: number; to: number; pos: Vec3; X: Vec3; Y: Vec3 } = { on: 0, depth: SCORE, to: SCORE, pos: [0, 0, 0], X: [1, 0, 0], Y: [0, 1, 0] };
// The camera looks down at 34 degrees from the front right.
export const EL = 34 * D2R, AZ = 26 * D2R, FOV = 30, SW = 70;
// vSoap: x fresh cut, y thinness, z groove shading.
// vRest: the point's place in the bar before any cut.
export const SOAP_PARS = `
uniform vec3 uSub;
uniform float uWrap;
uniform float uTrans;
uniform float uCutRough;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uSpeck;
uniform vec2 uSpeckK;
uniform float uMode;
uniform float uChalk;
uniform float uClear;
uniform float uGlow;
varying vec3 vSoap;
varying vec3 vRest;
varying vec2 vChat;
float soapHash( vec3 p ) {
	p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
	p += dot( p, p.yxz + 33.33 );
	return fract( ( p.x + p.y ) * p.z );
}
float soapNoise( vec3 p ) {
	vec3 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	float a = mix( mix( soapHash( i ), soapHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( soapHash( i + vec3( 0.0, 1.0, 0.0 ) ), soapHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y );
	float b = mix( mix( soapHash( i + vec3( 0.0, 0.0, 1.0 ) ), soapHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( soapHash( i + vec3( 0.0, 1.0, 1.0 ) ), soapHash( i + vec3( 1.0 ) ), f.x ), f.y );
	return mix( a, b, f.z );
}
// The soap's own colour at a point in the bar.
vec3 soapBase( vec3 r ) {
	vec3 c = uA;
	if ( uMode > 1.5 ) {
		// Marbling: bands folded by noise run through the bar.
		float w = r.x * 0.22 + r.z * 0.12 + r.y * 0.1 + 2.4 * soapNoise( r * 0.12 ) + 0.7 * soapNoise( r * 0.36 + 7.0 );
		float b = sin( w * 3.1 );
		c = mix( uA, uB, smoothstep( 0.35, 0.75, b ) );
		c = mix( c, uC, smoothstep( 0.7, 0.95, - b ) * 0.8 );
	} else if ( uMode > 0.5 ) {
		// Three poured layers with slightly wavy seams.
		float y = r.y / ${NY}.0 + 0.03 * ( soapNoise( vec3( r.x * 0.15, 0.0, r.z * 0.15 ) + 3.0 ) - 0.5 );
		c = mix( uB, uA, smoothstep( 0.325, 0.345, y ) );
		c = mix( c, uC, smoothstep( 0.66, 0.68, y ) );
	}
	// Flecks sit in tiny cells all through the bar.
	if ( uSpeckK.x > 0.0 ) {
		vec3 g = r * uSpeckK.y, gi = floor( g );
		vec3 j = vec3( soapHash( gi + 1.7 ), soapHash( gi + 4.3 ), soapHash( gi + 9.1 ) );
		float d = length( fract( g ) - 0.25 - 0.5 * j );
		float on = step( 1.0 - uSpeckK.x, soapHash( gi ) );
		c = mix( c, uSpeck, on * ( 1.0 - smoothstep( 0.14, 0.24, d ) ) );
	}
	return c;
}
vec3 soapScatter( vec3 L, vec3 lit, vec3 raw, vec3 N, vec3 V, vec3 base ) {
	float ndl = dot( N, L );
	float wrap = max( 0.0, ( ndl + uWrap ) / ( 1.0 + uWrap ) ) - max( 0.0, ndl );
	vec3 col = lit * wrap * mix( base, uSub, 0.55 );
	vec3 H = normalize( L + N * 0.4 );
	// Clear soaps pass some light even where they are thick.
	float tr = pow( saturate( dot( V, - H ) ), 3.0 ) * ( vSoap.y + 0.04 * uTrans ) * uTrans;
	col += raw * tr * mix( base, uSub, 0.4 );
	return col * RECIPROCAL_PI;
}
`;
// The old skin is dull and mottled; a fresh cut is clean and brighter.
// Grooves sink to a deeper tone.
export const SOAP_COLOR = `
	vec3 soapC = soapBase( vRest );
	float soapM = soapNoise( vRest * 1.3 + 5.0 );
	vec3 soapSkin = mix( soapC, vec3( 1.0 ), uChalk ) * ( 0.97 + 0.03 * soapM );
	diffuseColor.rgb = mix( soapSkin, soapC * 1.08, vSoap.x );
	diffuseColor.rgb *= mix( mix( uSub, vec3( 0.55 ), 0.35 ), vec3( 1.0 ), vSoap.z );
	// A clear soap deepens toward its sub tone where light travels far.
	diffuseColor.rgb = mix( diffuseColor.rgb, mix( uSub * 0.7, diffuseColor.rgb * 1.15, smoothstep( 0.0, 0.6, vSoap.y ) ), uClear );
	// Knife chatter: lopsided ridges across each blade cut, wobbled by noise.
	// Ridges finer than about six pixels fade out.
	float soapChatK = step( 0.001, vChat.y ) * ( 1.0 - smoothstep( 0.15, 0.35, fwidth( vChat.x ) ) );
	float soapPh = vChat.x + 0.35 * soapNoise( vRest * 0.9 + 11.0 );
	float soapW = 6.2832 * soapPh;
	float soapChat = 0.5 + 0.4 * ( sin( soapW ) + 0.35 * sin( 2.0 * soapW ) );
	diffuseColor.rgb *= 1.0 - 0.18 * soapChatK * ( 1.0 - soapChat );
`;
// The ridge height bends the normal, as a bump map does.
// The slope is exact, so fine ridges never break into pixel blocks.
// Height scales with pitch, so every ridge has the same slope.
export const SOAP_CHAT = `
	float soapDh = 0.06 * vChat.y * soapChatK * 2.513 * ( cos( soapW ) + 0.7 * cos( 2.0 * soapW ) );
	vec3 soapPx = dFdx( - vViewPosition ), soapPy = dFdy( - vViewPosition );
	vec3 soapR1 = cross( soapPy, normal ), soapR2 = cross( normal, soapPx );
	float soapDet = dot( soapPx, soapR1 ) * faceDirection;
	vec3 soapG = sign( soapDet ) * soapDh * ( dFdx( soapPh ) * soapR1 + dFdy( soapPh ) * soapR2 );
	normal = normalize( abs( soapDet ) * normal - soapG );
`;
// Light scattered inside glows softly at grazing edges and thin parts.
export const SOAP_RIM = `
	float soapNV = saturate( dot( normal, normalize( vViewPosition ) ) );
	totalEmissiveRadiance += uSub * pow( 1.0 - soapNV, 3.0 ) * ( 0.25 + vSoap.y ) * uGlow;
`;
// The mat is one flat green-grey slab.
// Its grid is cut into it as gaps; the print is drawn in the shader.
export const MAT: Vec3 = [0.36, 0.05, 165], MAT_GAP: Vec3 = [0.17, 0.02, 165];
export const MAT_PARS = `
uniform vec3 uBase;
uniform vec3 uGap;
uniform vec2 uHalf;
varying vec2 vMat;
// Gaps w wide every step units, antialiased by their size on screen.
// A grid finer than a few pixels fades, so it never shimmers.
float matGrid( vec2 p, float step, float w ) {
	vec2 q = p / step, fw = max( fwidth( q ), vec2( 1e-5 ) );
	vec2 d = abs( fract( q + 0.5 ) - 0.5 ), hw = vec2( 0.5 * w / step );
	vec2 l = 1.0 - smoothstep( hw - fw, hw + fw, d );
	return max( l.x, l.y ) * ( 1.0 - smoothstep( 0.08, 0.3, max( fw.x, fw.y ) ) );
}
vec3 matColor( vec2 p ) {
	vec2 a = abs( p );
	// A heavy border gap frames the grid inside a solid margin.
	float m = max( a.x - ( uHalf.x - 1.4 ), a.y - ( uHalf.y - 1.4 ) ), fm = max( fwidth( m ), 1e-5 );
	float inner = 1.0 - smoothstep( - fm, fm, m );
	float border = 1.0 - smoothstep( 0.11 - fm, 0.11 + fm, abs( m ) );
	float g = matGrid( p, 2.0, 0.09 ) * inner;
	return mix( uBase, uGap, clamp( g + border, 0.0, 1.0 ) );
}
`;
// A tall cleaver: taller than the bar, so it cuts right down to the mat.
export const BLADE_H = 10.5;
// The picture keeps at least this strip clear at the top and the foot.
export const CLEAR_MIN = 56;
export function onPlane(r: StageRay, a: number, F: number): Vec3 | null {
  const d = r.d[a];
  if (Math.abs(d) < 1e-6) return null;
  const t = (F - r.o[a]) / d;
  if (t <= 0) return null;
  return [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t];
}
// Walks along the ray to the piece's first cell.
// t is how far along the ray the hit lies.
export function voxelHit(r: StageRay, pc: Piece): VoxelHit | null {
  const o = r.o, d = r.d;
  let t0 = 0, t1 = Infinity, ax = -1;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < 0 || o[a] > DIM[a]) return null; continue; }
    let ta = -o[a] / d[a], tb = (DIM[a] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    if (ta > t0) { t0 = ta; ax = a; }
    if (tb < t1) t1 = tb;
  }
  if (t0 > t1 || ax < 0) return null;
  const ci = [0, 0, 0], step = [0, 0, 0], tMax = [0, 0, 0], tDel = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    ci[a] = clamp(Math.floor(o[a] + d[a] * (t0 + 1e-6)), 0, DIM[a] - 1);
    step[a] = d[a] > 0 ? 1 : -1;
    tMax[a] = Math.abs(d[a]) < 1e-9 ? Infinity : ((d[a] > 0 ? ci[a] + 1 : ci[a]) - o[a]) / d[a];
    tDel[a] = Math.abs(d[a]) < 1e-9 ? Infinity : Math.abs(1 / d[a]);
  }
  let last = ax, tc = t0;
  for (let guard = 0; guard < 128; guard++) {
    if (owner[ci[0] + SY * ci[1] + SZ * ci[2]] === pc.id) {
      const sg = -step[last];
      return { a: last, sg, F: sg > 0 ? ci[last] + 1 : ci[last], t: tc };
    }
    const m = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : tMax[1] < tMax[2] ? 1 : 2;
    if (tMax[m] > t1) return null;
    tc = tMax[m];
    ci[m] += step[m];
    if (ci[m] < 0 || ci[m] >= DIM[m]) return null;
    last = m;
    tMax[m] += tDel[m];
  }
  return null;
}

export function soapMaterial(v: SoapSpec, side: THREE_NS.Side) {
  const col = (c: Vec3) => new game.THREE.Color().setRGB(...rgb(c), game.THREE.SRGBColorSpace);
  const [L, C, h] = v.a, sp = v.speck || [0, 1];
  const m = new game.THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: v.rough, metalness: 0, specularIntensity: v.spec,
    sheen: v.sheen, sheenRoughness: 0.6, sheenColor: col([Math.min(0.97, L + 0.1), C * 0.4, h]),
    // A thin waxy coat gives the broad, soft sheen.
    clearcoat: v.wax ?? 0.3, clearcoatRoughness: 0.42, side,
  });
  // Glycerin is truly clear; light through it takes the soap's tint.
  if (v.glass) {
    m.transmission = v.glass;
    m.thickness = 7;
    m.ior = 1.47;
    m.attenuationColor = col(v.sub);
    m.attenuationDistance = 9;
  }
  const u = {
    uSub: { value: col(v.sub) }, uWrap: { value: v.wrap }, uTrans: { value: v.trans }, uCutRough: { value: Math.min(v.rough * 0.55, 0.3) },
    uA: { value: col(v.a) }, uB: { value: col(v.b || v.a) }, uC: { value: col(v.c || v.a) }, uSpeck: { value: col(v.sp || v.a) },
    uSpeckK: { value: new game.THREE.Vector2(sp[0], sp[1]) }, uMode: { value: v.mode }, uChalk: { value: v.chalk },
    uClear: { value: v.clear || 0 }, uGlow: { value: v.glow ?? 0.35 },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSoap;\nattribute vec3 aRest;\nattribute vec2 aChat;\nvarying vec3 vSoap;\nvarying vec3 vRest;\nvarying vec2 vChat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSoap = aSoap;\n\tvRest = aRest;\n\tvChat = aChat;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SOAP_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SOAP_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor * ( 0.9 + 0.25 * soapM ), uCutRough, vSoap.x );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + SOAP_CHAT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SOAP_RIM)
      .replace('#include <transmission_fragment>', game.THREE.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;', 'material.thickness = thickness * ( 1.0 - 0.85 * vSoap.y );'))
      .replace('#include <lights_fragment_begin>', soapLights());
  };
  m.customProgramCacheKey = () => (v.glass ? 'soap-glass' : 'soap');
  return m;
}
// Wrap light and light through thin parts join each direct light.
export function soapLights() {
  const call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  return game.THREE.ShaderChunk.lights_fragment_begin
    .replace('IncidentLight directLight;', 'IncidentLight directLight;\nvec3 soapRaw = vec3( 0.0 );')
    .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tsoapRaw = directLight.color;')
    .split(call).join(call + '\n\t\treflectedLight.directDiffuse += soapScatter( directLight.direction, directLight.color, soapRaw, geometryNormal, geometryViewDir, material.diffuseColor );');
}
export function matMaterials() {
  const lin = (c: Vec3) => new game.THREE.Color().setRGB(...rgb(c), game.THREE.SRGBColorSpace);
  const top = new game.THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const u = { uBase: { value: lin(MAT) }, uGap: { value: lin(MAT_GAP) }, uHalf: { value: new game.THREE.Vector2(BW / 2, BD / 2) } };
  top.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvMat = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + MAT_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb = matColor( vMat );');
  };
  top.customProgramCacheKey = () => 'mat';
  const edge = new game.THREE.MeshStandardMaterial({ color: lin(MAT_GAP), roughness: 0.95, metalness: 0 });
  return { top, edge };
}
export function bladeGeometry() {
  const s = new game.THREE.Shape();
  s.moveTo(-8, 0);
  s.lineTo(2.6, 0);
  s.quadraticCurveTo(4, 0.3, 4, 2);
  s.lineTo(4, BLADE_H);
  s.lineTo(-8, BLADE_H);
  s.closePath();
  const g = new game.THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -0.05);
  // Bright honed edge and spine bevel; the flat darkens upward.
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = y < 0.32 || y > BLADE_H - 0.1 ? 1 : lerp(1, 0.6, clamp((y - 0.3) / (BLADE_H - 0.4)));
    col[i * 3] = k; col[i * 3 + 1] = k * 1.01; col[i * 3 + 2] = k * 1.03;
  }
  g.setAttribute('color', new game.THREE.BufferAttribute(col, 3));
  return g;
}
export function aimAt(d: number) {
  game.camera.position.set(game.tgt.x + d * Math.cos(EL) * Math.sin(AZ), game.tgt.y + d * Math.sin(EL), game.tgt.z + d * Math.cos(EL) * Math.cos(AZ));
  game.camera.lookAt(game.tgt);
  game.camera.updateMatrixWorld();
}
// The camera backs off until the bar and its landing room fit.
export function fit(w: number, h: number) {
  game.camera.aspect = w / h;
  game.camera.updateProjectionMatrix();
  const k = clamp((w / h - 0.8) / 0.98), X = lerp(10.5, 14, k), Z0 = -6.5, Z1 = lerp(8.5, 8, k);
  // The shell says how much of the stage its bar covers.
  const c = ui.cover();
  game.clearTop = Math.max(CLEAR_MIN, c.top);
  game.clearFoot = Math.max(CLEAR_MIN, c.bottom);
  const yTop = Math.min(0.92, 1 - (2 * game.clearTop) / h), yFoot = Math.min(0.92, 1 - (2 * game.clearFoot) / h);
  let lo = 8, hi = 300;
  for (let it = 0; it < 28; it++) {
    const d = (lo + hi) / 2;
    aimAt(d);
    let ok = true;
    for (const x of [-X, X]) for (const y of [0, 8.6]) for (const z of [Z0, Z1]) {
      game.vtmp.set(x, y, z).project(game.camera);
      if (Math.abs(game.vtmp.x) > 0.95 || game.vtmp.y > yTop || game.vtmp.y < -yFoot) ok = false;
    }
    if (ok) hi = d; else lo = d;
  }
  aimAt(hi);
}
// Budget caps drawing-buffer pixels, so big screens keep their frame rate.
export function fitRenderer(cap: number, onSize: (w: number, h: number) => void, budget: number) {
  const apply = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    game.renderer.setPixelRatio(pixelRatio(w, h, { maxDpr: cap, budget, low: game.lowDpr }));
    game.renderer.setSize(w, h, false);
    onSize(w, h);
  };
  new ResizeObserver(apply).observe(panel);
  addEventListener('perf-low', apply);
  // A new quality setting clears the slow-frame step and re-fits the renderer.
  onQuality(() => { game.lowDpr = false; game.slow = 0; apply(); });
  apply();
}
// A ray from a screen point, in the stage's cell units.
export function rayAt(cx: number, cy: number): StageRay {
  const r = panel.getBoundingClientRect();
  game.ndc.set(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2);
  game.ray.setFromCamera(game.ndc, game.camera);
  const o = game.ray.ray.origin, d = game.ray.ray.direction, sp = game.stage.position;
  return { o: [(o.x - sp.x) / K, (o.y - sp.y) / K, (o.z - sp.z) / K], d: [d.x, d.y, d.z] };
}
