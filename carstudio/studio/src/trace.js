import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, FloatType, GLSL3, Matrix4, Mesh, NearestFilter,
  NoBlending, OrthographicCamera, RGBAFormat, Scene, ShaderChunk, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget
} from 'three';

// Ray traced light for the Studio. The normal picture stays, and rays correct its light.
// The rays run on the graphics card. The picture gets cleaner while the camera stands still.
export const RAYS = { fast: 0, ao: 1, gi: 2, rtx: 3 };
// The painted floor of the plain studio is a middle grey for the rays.
const PLAIN = [0.25, 0.25, 0.245];
const DONE = 400, WIDE = 4096;

/** Sorts triangles into a tree of boxes. p: nine numbers for each triangle. */
export function tree(p, n) {
  const lo = new Float32Array(3 * n), hi = new Float32Array(3 * n), mid = new Float32Array(3 * n), ids = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    ids[i] = i;
    for (let a = 0; a < 3; a++) {
      const x = p[9 * i + a], y = p[9 * i + 3 + a], z = p[9 * i + 6 + a], q = 3 * i + a;
      lo[q] = Math.min(x, y, z); hi[q] = Math.max(x, y, z); mid[q] = (lo[q] + hi[q]) / 2;
    }
  }
  const BINS = 12, nodes = new Float32Array(16 * n + 16), box = new Float32Array(6 * BINS), many = new Uint32Array(BINS), right = new Float32Array(BINS), todo = [0, 0, n];
  let used = 1;
  const half = (b, o) => { const x = b[o + 3] - b[o], y = b[o + 4] - b[o + 1], z = b[o + 5] - b[o + 2]; return x < 0 ? 0 : x * y + y * z + z * x; };
  const run = new Float32Array(6), empty = b => { b[0] = b[1] = b[2] = Infinity; b[3] = b[4] = b[5] = -Infinity; };
  const grow = (b, o, c, q) => { for (let a = 0; a < 3; a++) { if (c[q + a] < b[o + a]) b[o + a] = c[q + a]; if (c[q + 3 + a] > b[o + 3 + a]) b[o + 3 + a] = c[q + 3 + a]; } };
  while (todo.length) {
    const count = todo.pop(), first = todo.pop(), at = todo.pop(), o = 8 * at;
    let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity; const c0 = [Infinity, Infinity, Infinity], c1 = [-Infinity, -Infinity, -Infinity];
    for (let i = first; i < first + count; i++) {
      const q = 3 * ids[i];
      if (lo[q] < ax) ax = lo[q]; if (lo[q + 1] < ay) ay = lo[q + 1]; if (lo[q + 2] < az) az = lo[q + 2];
      if (hi[q] > bx) bx = hi[q]; if (hi[q + 1] > by) by = hi[q + 1]; if (hi[q + 2] > bz) bz = hi[q + 2];
      for (let a = 0; a < 3; a++) { const v = mid[q + a]; if (v < c0[a]) c0[a] = v; if (v > c1[a]) c1[a] = v; }
    }
    nodes[o] = ax; nodes[o + 1] = ay; nodes[o + 2] = az; nodes[o + 4] = bx; nodes[o + 5] = by; nodes[o + 6] = bz;
    let best = Infinity, axis = -1, cut = 0;
    if (count > 2) for (let a = 0; a < 3; a++) {
      const wide = c1[a] - c0[a]; if (wide < 1e-9) continue;
      const k = BINS * 0.9999 / wide; many.fill(0);
      for (let b = 0; b < BINS; b++) { box[6 * b] = box[6 * b + 1] = box[6 * b + 2] = Infinity; box[6 * b + 3] = box[6 * b + 4] = box[6 * b + 5] = -Infinity; }
      for (let i = first; i < first + count; i++) {
        const q = 3 * ids[i], b = (mid[q + a] - c0[a]) * k | 0, w = 6 * b; many[b]++;
        for (let e = 0; e < 3; e++) { if (lo[q + e] < box[w + e]) box[w + e] = lo[q + e]; if (hi[q + e] > box[w + 3 + e]) box[w + 3 + e] = hi[q + e]; }
      }
      empty(run); let c = 0;
      for (let b = BINS - 1; b > 0; b--) { grow(run, 0, box, 6 * b); c += many[b]; right[b] = c ? c * half(run, 0) : Infinity; }
      empty(run); c = 0;
      for (let b = 0; b < BINS - 1; b++) { grow(run, 0, box, 6 * b); c += many[b]; const cost = c ? c * half(run, 0) + right[b + 1] : Infinity; if (cost < best) { best = cost; axis = a; cut = b; } }
    }
    const area = half(nodes.subarray(o, o + 8).length ? Float32Array.of(ax, ay, az, bx, by, bz) : run, 0);
    if (axis < 0 || (count <= 4 && best >= count * area)) {
      if (count <= 8) { nodes[o + 3] = first; nodes[o + 7] = count; continue; }
      axis = 0; cut = -1;
    }
    let m = first;
    if (cut < 0) m = first + (count >> 1);
    else {
      const k = BINS * 0.9999 / (c1[axis] - c0[axis]); let j = first + count - 1;
      while (m <= j) { if (((mid[3 * ids[m] + axis] - c0[axis]) * k | 0) <= cut) m++; else { const s = ids[m]; ids[m] = ids[j]; ids[j--] = s; } }
    }
    nodes[o + 3] = used; nodes[o + 7] = 0;
    todo.push(used, first, m - first, used + 1, m, first + count - m); used += 2;
  }
  return { ids, nodes: nodes.subarray(0, 8 * used), used };
}

// A direction as one whole number: two axes of 12 bits.
const packed = (x, y, z) => {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / s, v = y / s;
  if (z < 0) { const a = u; u = (1 - Math.abs(v)) * (a < 0 ? -1 : 1); v = (1 - Math.abs(a)) * (v < 0 ? -1 : 1); }
  return Math.round((u * 0.5 + 0.5) * 4095) * 4096 + Math.round((v * 0.5 + 0.5) * 4095);
};

const TOOLS = /* glsl */`
vec3 unpackN( float f ) { float a = floor( f / 4096.0 ); vec2 e = vec2( a, f - a * 4096.0 ) / 4095.0 * 2.0 - 1.0; vec3 n = vec3( e, 1.0 - abs( e.x ) - abs( e.y ) ); if ( n.z < 0.0 ) n.xy = ( 1.0 - abs( n.yx ) ) * vec2( n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0 ); return normalize( n ); }
float packN( vec3 n ) { n /= abs( n.x ) + abs( n.y ) + abs( n.z ); vec2 e = n.z < 0.0 ? ( 1.0 - abs( n.yx ) ) * vec2( n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0 ) : n.xy; e = floor( ( e * 0.5 + 0.5 ) * 4095.0 + 0.5 ); return e.x * 4096.0 + e.y; }
`;

const TRACE = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
#define ENVMAP_TYPE_CUBE_UV
#include <common>
#include <cube_uv_reflection_fragment>
${TOOLS}
layout( location = 0 ) out vec4 oDiffuse;
layout( location = 1 ) out vec4 oSheen;
layout( location = 2 ) out vec4 oCoat;
layout( location = 3 ) out vec4 oPlace;
uniform sampler2D tNodes, tTris, tSkin, tEnv, wDiffuse, wSheen, wCoat, wPlace;
uniform mat4 camWorld, wasView;
uniform vec4 lens; uniform vec2 wide;
uniform vec3 sunWay, sunLight, skyUp, skyDown, floorTone;
uniform float envPower, sunWide, floorOn, floorRough, floorReal, reach;
uniform int mode, turn, moved, flat_;
uint seed;
float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ( ( seed >> ( ( seed >> 28u ) + 4u ) ) ^ seed ) * 277803737u; return float( ( w >> 22u ) ^ w ) / 4294967296.0; }
ivec2 spot( int i ) { return ivec2( i % ${WIDE}, i / ${WIDE} ); }
struct Hit { float t; int tri; vec2 b; };
float boxed( vec3 o, vec3 inv, vec3 a, vec3 b, float far ) { vec3 x = ( a - o ) * inv, y = ( b - o ) * inv, m = min( x, y ), n = max( x, y ); float i = max( max( m.x, m.y ), max( m.z, 0.0 ) ), e = min( min( n.x, n.y ), min( n.z, far ) ); return i <= e ? i : 1e30; }
bool leaf( int first, int count, vec3 o, vec3 d, inout Hit h, bool any ) {
  for ( int i = first; i < first + count; i ++ ) {
    vec3 a = texelFetch( tTris, spot( 3 * i ), 0 ).xyz, u = texelFetch( tTris, spot( 3 * i + 1 ), 0 ).xyz, v = texelFetch( tTris, spot( 3 * i + 2 ), 0 ).xyz;
    vec3 p = cross( d, v ); float det = dot( u, p ); if ( abs( det ) < 1e-14 ) continue;
    vec3 s = ( o - a ) / det; float x = dot( s, p ); if ( x < 0.0 || x > 1.0 ) continue;
    vec3 q = cross( s, u ); float y = dot( d, q ); if ( y < 0.0 || x + y > 1.0 ) continue;
    float t = dot( v, q ); if ( t > 0.0 && t < h.t ) { h = Hit( t, i, vec2( x, y ) ); if ( any ) return true; }
  }
  return false;
}
/** Finds the first part on the ray. tri: -1 is nothing, -2 is the floor. */
Hit shoot( vec3 o, vec3 d, float far, bool any ) {
  Hit h = Hit( far, -1, vec2( 0.0 ) );
  if ( floorOn > 0.5 && d.y < 0.0 && o.y > 0.0 ) { float t = - o.y / d.y; if ( t < h.t ) { h = Hit( t, -2, vec2( 0.0 ) ); if ( any ) return h; } }
  vec3 inv = 1.0 / ( d + vec3( equal( d, vec3( 0.0 ) ) ) * 1e-12 );
  int stack[ 40 ], top = 0, at = 0;
  vec4 r0 = texelFetch( tNodes, ivec2( 0 ), 0 ), r1 = texelFetch( tNodes, ivec2( 1, 0 ), 0 );
  if ( boxed( o, inv, r0.xyz, r1.xyz, h.t ) > 1e29 ) return h;
  int kid = int( r0.w );
  for ( int guard = 0; guard < 600; guard ++ ) {
    vec4 a0 = texelFetch( tNodes, spot( 2 * kid ), 0 ), a1 = texelFetch( tNodes, spot( 2 * kid + 1 ), 0 ), b0 = texelFetch( tNodes, spot( 2 * kid + 2 ), 0 ), b1 = texelFetch( tNodes, spot( 2 * kid + 3 ), 0 );
    float ta = boxed( o, inv, a0.xyz, a1.xyz, h.t ), tb = boxed( o, inv, b0.xyz, b1.xyz, h.t );
    if ( ta < 1e29 && a1.w > 0.5 ) { if ( leaf( int( a0.w ), int( a1.w ), o, d, h, any ) ) return h; ta = 1e30; }
    if ( tb < 1e29 && b1.w > 0.5 ) { if ( leaf( int( b0.w ), int( b1.w ), o, d, h, any ) ) return h; tb = 1e30; }
    if ( ta < 1e29 && tb < 1e29 ) { bool near = ta <= tb; if ( top < 40 ) stack[ top ++ ] = int( near ? b0.w : a0.w ); kid = int( near ? a0.w : b0.w ); }
    else if ( ta < 1e29 ) kid = int( a0.w );
    else if ( tb < 1e29 ) kid = int( b0.w );
    else { if ( top == 0 ) break; kid = stack[ -- top ]; }
  }
  return h;
}
struct Skin { vec3 p, n, flatN, tone; float rough, metal, coat; };
Skin skinOf( Hit h, vec3 o, vec3 d ) {
  Skin s; s.p = o + d * h.t; s.coat = 0.0;
  if ( h.tri == -2 ) { s.p.y = 0.0; s.n = s.flatN = vec3( 0.0, 1.0, 0.0 ); s.tone = floorTone; s.rough = floorRough; s.metal = 0.0; return s; }
  vec4 a = texelFetch( tTris, spot( 3 * h.tri ), 0 ), u = texelFetch( tTris, spot( 3 * h.tri + 1 ), 0 ), v = texelFetch( tTris, spot( 3 * h.tri + 2 ), 0 ), k = texelFetch( tSkin, spot( h.tri ), 0 );
  s.p = a.xyz + u.xyz * h.b.x + v.xyz * h.b.y;
  s.flatN = normalize( cross( u.xyz, v.xyz ) ); if ( dot( s.flatN, d ) > 0.0 ) s.flatN = - s.flatN;
  s.n = normalize( unpackN( a.w ) * ( 1.0 - h.b.x - h.b.y ) + unpackN( u.w ) * h.b.x + unpackN( v.w ) * h.b.y ); if ( dot( s.n, s.flatN ) < 0.0 ) s.n = - s.n;
  s.tone = k.rgb * k.rgb; float bits = floor( k.a * 255.0 + 0.5 );
  s.coat = step( 128.0, bits ); bits = mod( bits, 128.0 ); s.metal = step( 64.0, bits ); s.rough = mod( bits, 64.0 ) / 63.0; return s;
}
vec3 sky( vec3 d, float rough ) { return textureCubeUV( tEnv, d, rough ).rgb * envPower; }
vec3 fill( vec3 d ) { return mix( skyDown, skyUp, 0.5 + 0.5 * d.y ) / PI; }
mat3 frameOf( vec3 n ) { float s = n.z < 0.0 ? -1.0 : 1.0, a = -1.0 / ( s + n.z ), b = n.x * n.y * a; return mat3( vec3( 1.0 + s * n.x * n.x * a, s * b, - s * n.x ), vec3( b, s + n.y * n.y * a, - n.y ), n ); }
vec3 spread( vec3 n, vec2 r ) { float k = sqrt( r.x ), a = 6.2831853 * r.y; return normalize( frameOf( n ) * vec3( k * cos( a ), k * sin( a ), sqrt( max( 0.0, 1.0 - r.x ) ) ) ); }
vec3 mirrorOf( vec3 v, vec3 n, vec3 flatN, float rough, vec2 r ) {
  float a = rough * rough, c = sqrt( ( 1.0 - r.x ) / ( 1.0 + ( a * a - 1.0 ) * r.x ) ), s = sqrt( max( 0.0, 1.0 - c * c ) ), t = 6.2831853 * r.y;
  vec3 d = reflect( v, frameOf( n ) * vec3( s * cos( t ), s * sin( t ), c ) ); float under = dot( d, flatN ); if ( under < 0.001 ) d -= ( under - 0.001 ) * 2.0 * flatN; return normalize( d );
}
float sunSeen( vec3 p, vec3 flatN ) { float k = sunWide * sqrt( rnd() ), a = 6.2831853 * rnd(); vec3 d = normalize( frameOf( sunWay ) * vec3( k * cos( a ), k * sin( a ), 1.0 ) ); if ( dot( d, flatN ) <= 0.0 ) return 0.0; return shoot( p + flatN * 5e-4, d, 40.0, true ).tri == -1 ? 1.0 : 0.0; }
/** The light that comes back along a ray that hit a part. */
vec3 lightFrom( Hit h, vec3 o, vec3 d ) {
  vec3 sum = vec3( 0.0 ), pass = vec3( 1.0 );
  for ( int b = 0; b < 2; b ++ ) {
    Skin s = skinOf( h, o, d ); vec3 matte = s.tone * ( 1.0 - s.metal ), shine = mix( vec3( 0.04 ), s.tone, s.metal ), up = s.p + s.flatN * 5e-4;
    float down = max( 0.0, dot( s.n, sunWay ) );
    if ( down > 0.0 ) sum += pass * matte / PI * sunLight * down * sunSeen( s.p, s.flatN );
    // The shine of the hit part is an estimate. A part near the ground sees less sky.
    sum += pass * shine * sky( reflect( d, s.n ), max( s.rough, 0.3 ) ) * ( h.tri == -2 ? 0.3 : 0.6 );
    pass *= matte; if ( max( pass.r, max( pass.g, pass.b ) ) < 0.01 ) return sum;
    o = up; d = spread( s.n, vec2( rnd(), rnd() ) ); if ( dot( d, s.flatN ) <= 0.0 ) return sum;
    h = shoot( o, d, 60.0, false );
    if ( h.tri == -1 ) return sum + pass * ( sky( d, 0.5 ) + fill( d ) );
  }
  Skin s = skinOf( h, o, d ); return sum + pass * s.tone * 0.35 * ( sky( s.n, 1.0 ) + fill( s.n ) );
}
void main() {
  ivec2 px = ivec2( gl_FragCoord.xy ); seed = uint( px.x ) * 1973u + uint( px.y ) * 9277u + 26699u; rnd(); vec2 own = vec2( rnd(), rnd() ), own2 = vec2( rnd(), rnd() ); seed += uint( turn ) * 7919u; rnd();
  vec2 ndc = gl_FragCoord.xy / wide * 2.0 - 1.0; vec3 o, d;
  if ( flat_ == 1 ) { o = ( camWorld * vec4( ( ndc - lens.zw ) * lens.xy, 0.0, 1.0 ) ).xyz; d = normalize( mat3( camWorld ) * vec3( 0.0, 0.0, -1.0 ) ); }
  else { o = camWorld[ 3 ].xyz; d = normalize( mat3( camWorld ) * vec3( ( ndc + lens.zw ) * lens.xy, -1.0 ) ); }
  Hit h = shoot( o, d, 1e4, false );
  if ( h.tri == -1 || ( h.tri == -2 && h.t > 90.0 ) ) { oDiffuse = oCoat = vec4( 0.0 ); oSheen = vec4( mode == 3 ? 0.0 : 1.0 ); oPlace = vec4( 0.0, 0.0, 0.0, -1.0 ); if ( h.tri == -2 && floorReal < 0.5 ) oSheen = vec4( 1.0 ); return; }
  Skin s = skinOf( h, o, d ); vec3 from = s.p + s.flatN * 5e-4; bool ground = h.tri == -2 && floorReal < 0.5;
  // Each pixel walks its own even pattern of directions.
  float k = float( turn % 4096 ); vec2 even = fract( own + k * vec2( 0.7548776662, 0.5698402910 ) ), even2 = fract( own2 + k * vec2( 0.7548776662, 0.5698402910 ) );
  vec3 way = spread( s.n, even ); vec3 diffuse = vec3( 0.0 ), sheen = vec3( 0.0 ), coat = vec3( 0.0 ); float sun = 1.0, open = 1.0;
  if ( dot( way, s.flatN ) > 0.0 ) {
    Hit g = shoot( from, way, mode == 1 ? reach : 60.0, false );
    if ( g.tri != -1 ) { open = min( 1.0, g.t / reach ); open *= open; if ( mode > 1 ) diffuse = min( lightFrom( g, from, way ), vec3( 6.0 ) ) - sky( way, 0.5 ) - fill( way ); }
  }
  if ( mode == 1 ) diffuse = sheen = vec3( open );
  else {
    float down = dot( s.n, sunWay ); sun = down > 0.0 ? sunSeen( s.p, s.flatN ) : 0.0;
    if ( ground ) { vec3 clear = sunLight * max( 0.0, down ) + PI * ( sky( s.n, 1.0 ) + fill( s.n ) ); sheen = max( vec3( 0.0 ), clear - sunLight * max( 0.0, down ) * ( 1.0 - sun ) + PI * diffuse ) / clear; }
    else if ( mode == 2 ) sheen = vec3( open );
    else {
      vec3 r = mirrorOf( d, s.n, s.flatN, s.rough, even2 ); Hit g = shoot( from, r, 60.0, false );
      if ( g.tri != -1 ) sheen = min( lightFrom( g, from, r ), vec3( 6.0 ) ) - sky( r, s.rough );
      if ( s.coat > 0.5 ) { r = mirrorOf( d, s.n, s.flatN, 0.09, vec2( rnd(), rnd() ) ); g = shoot( from, r, 60.0, false ); if ( g.tri != -1 ) coat = min( lightFrom( g, from, r ), vec3( 6.0 ) ) - sky( r, 0.09 ); }
    }
  }
  // The old rays of the same place stay in use.
  vec4 a = vec4( 0.0 ), b = vec4( 0.0 ), c = vec4( 0.0 ); float w = 0.0;
  if ( moved == 0 ) { a = texelFetch( wDiffuse, px, 0 ); b = texelFetch( wSheen, px, 0 ); c = texelFetch( wCoat, px, 0 ); w = 1.0; }
  else if ( moved == 1 ) {
    vec4 q = wasView * vec4( s.p, 1.0 ); vec2 size = vec2( textureSize( wPlace, 0 ) ), uv = ( q.xy / q.w * 0.5 + 0.5 ) * size - 0.5; ivec2 low = ivec2( floor( uv ) ); vec2 f = uv - floor( uv ); float near = 0.0025 * h.t + 0.002;
    if ( q.w > 0.0 ) for ( int i = 0; i < 4; i ++ ) {
      ivec2 e = ivec2( i & 1, i >> 1 ), at = low + e; if ( any( lessThan( at, ivec2( 0 ) ) ) || any( greaterThanEqual( at, ivec2( size ) ) ) ) continue;
      vec4 p = texelFetch( wPlace, at, 0 ); if ( p.w < 0.0 || abs( dot( p.xyz - s.p, s.n ) ) > near || dot( unpackN( p.w ), s.n ) < 0.9 ) continue;
      float z = ( e.x == 1 ? f.x : 1.0 - f.x ) * ( e.y == 1 ? f.y : 1.0 - f.y ) + 1e-4; a += z * texelFetch( wDiffuse, at, 0 ); b += z * texelFetch( wSheen, at, 0 ); c += z * texelFetch( wCoat, at, 0 ); w += z;
    }
    if ( w > 0.0 ) { a /= w; b /= w; c /= w; a.w = min( a.w, 40.0 ); c.w = min( c.w, 5.0 ); }
  }
  float n = ( w > 0.0 ? a.w : 0.0 ) + 1.0, m = ( w > 0.0 ? c.w : 0.0 ) + 1.0;
  float sheenN = mode == 3 && ! ground ? m : n;
  oDiffuse = vec4( mix( a.rgb, diffuse, 1.0 / n ), n );
  oSheen = vec4( mix( b.rgb, sheen, 1.0 / sheenN ), mix( b.a, sun, 1.0 / n ) );
  oCoat = vec4( mix( c.rgb, coat, 1.0 / m ), m );
  oPlace = vec4( s.p, packN( s.n ) );
}`;

// Takes the grain out of a young picture. It never mixes two surfaces.
const CLEAN = /* glsl */`
precision highp float; precision highp sampler2D;
${TOOLS}
layout( location = 0 ) out vec4 oDiffuse;
layout( location = 1 ) out vec4 oSheen;
layout( location = 2 ) out vec4 oCoat;
layout( location = 3 ) out vec4 oPlace;
uniform sampler2D wDiffuse, wSheen, wCoat, wPlace; uniform int stride;
void main() {
  ivec2 px = ivec2( gl_FragCoord.xy ), size = textureSize( wPlace, 0 ); vec4 p = texelFetch( wPlace, px, 0 ), a0 = texelFetch( wDiffuse, px, 0 ), b0 = texelFetch( wSheen, px, 0 ), c0 = texelFetch( wCoat, px, 0 ); oPlace = p; oDiffuse = a0; oSheen = b0; oCoat = c0;
  if ( p.w < 0.0 || a0.w > 220.0 ) return;
  vec3 n = unpackN( p.w ); vec4 a = a0, b = b0; vec3 c = c0.rgb; float w = 1.0, z = 1.0, step_ = 1e-4;
  for ( int i = 0; i < 4; i ++ ) { vec4 q = texelFetch( wPlace, clamp( px + ivec2( i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0 ), ivec2( 0 ), size - 1 ), 0 ); if ( q.w >= 0.0 ) step_ = i == 0 ? distance( q.xyz, p.xyz ) : min( step_, distance( q.xyz, p.xyz ) ); }
  for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) {
    if ( x == 0 && y == 0 ) continue; ivec2 at = px + ivec2( x, y ) * stride; if ( any( lessThan( at, ivec2( 0 ) ) ) || any( greaterThanEqual( at, size ) ) ) continue;
    vec4 q = texelFetch( wPlace, at, 0 ); if ( q.w < 0.0 ) continue;
    float k = exp( -0.35 * float( x * x + y * y ) ) * pow( max( 0.0, dot( unpackN( q.w ), n ) ), 48.0 ) * exp( - abs( dot( q.xyz - p.xyz, n ) ) / ( 0.6 * step_ * float( stride ) + 0.001 ) );
    a += k * texelFetch( wDiffuse, at, 0 ); b += k * texelFetch( wSheen, at, 0 ); w += k;
    float m = stride == 1 ? k : 0.0; c += m * texelFetch( wCoat, at, 0 ).rgb; z += m;
  }
  float raw = smoothstep( 40.0, 220.0, a0.w );
  oDiffuse = vec4( mix( a.rgb / w, a0.rgb, raw ), a0.w ); oSheen = mix( b / w, b0, raw ); oCoat = vec4( mix( c / z, c0.rgb, smoothstep( 10.0, 80.0, c0.w ) ), c0.w );
}`;

// The part of the Studio's own materials that reads the rays.
const READ = /* glsl */`
#include <common>
uniform highp sampler2D rayDiffuse, raySheen, rayCoat, rayPlace;
uniform float rayMode; uniform vec2 rayScale; uniform mat4 rayEye;
${TOOLS}
vec4 rayA = vec4( 0.0 ), rayB = vec4( 1.0 ), rayC = vec4( 0.0 );
void readRays( vec3 p, vec3 n ) {
  vec2 at = gl_FragCoord.xy * rayScale; ivec2 px = ivec2( floor( at ) ), size = textureSize( rayPlace, 0 ); float w = 0.0, wide = 1.5 * length( fwidth( p ) ) / max( rayScale.x, 0.2 ) + 0.0008; vec4 a = vec4( 0.0 ), b = a, c = a;
  for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) {
    ivec2 i = clamp( px + ivec2( x, y ), ivec2( 0 ), size - 1 ); vec4 q = texelFetch( rayPlace, i, 0 ); if ( q.w < 0.0 ) continue;
    vec2 off = max( vec2( 0.0 ), 1.3 - abs( vec2( i ) + 0.5 - at ) ); float d = dot( q.xyz - p, n ) / wide, k = off.x * off.y * ( pow( max( 0.0, dot( unpackN( q.w ), n ) ), 24.0 ) * exp( - d * d ) + 1e-5 ) + 1e-9;
    a += k * texelFetch( rayDiffuse, i, 0 ); b += k * texelFetch( raySheen, i, 0 ); c += k * texelFetch( rayCoat, i, 0 ); w += k;
  }
  if ( w > 0.0 ) { rayA = a / w; rayB = b / w; rayC = c / w; } else if ( rayMode < 1.5 ) rayA = vec4( 1.0 );
}
`;
const SHADOW = /getShadow\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \)/;
const BEGIN = `if ( rayMode > 0.5 ) readRays( ( rayEye * vec4( - vViewPosition, 1.0 ) ).xyz, normalize( mat3( rayEye ) * nonPerturbedNormal ) );\n` + ShaderChunk.lights_fragment_begin.replace(SHADOW, s => `( rayMode > 1.5 ? rayB.a : ${s} )`);
const MAPS = `#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
if ( rayMode > 0.5 ) {
  float shut = saturate( pow( saturate( dot( geometryNormal, geometryViewDir ) ) + rayB.r, exp2( -16.0 * material.roughness - 1.0 ) ) - 1.0 + rayB.r );
  if ( rayMode < 1.5 ) { irradiance *= rayA.r; iblIrradiance *= rayA.r; }
  else { iblIrradiance = max( vec3( 0.0 ), iblIrradiance + irradiance + PI * rayA.rgb ); irradiance = vec3( 0.0 ); }
  if ( rayMode < 2.5 ) { radiance *= shut; clearcoatRadiance *= mix( 1.0, shut, 0.7 ); }
  else { radiance = max( vec3( 0.0 ), radiance + rayB.rgb ); clearcoatRadiance = max( vec3( 0.0 ), clearcoatRadiance + rayC.rgb ); }
}
#endif`;

export function makeTracer({ renderer, scene, key, sky, model, original, clay }) {
  const shared = { rayDiffuse: { value: null }, raySheen: { value: null }, rayCoat: { value: null }, rayPlace: { value: null }, rayMode: { value: 0 }, rayScale: { value: new Vector2(1, 1) }, rayEye: { value: new Matrix4() } };
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new Scene(), sheet = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  sheet.frustumCulled = false; page.add(sheet);
  const pass = (fragmentShader, uniforms, defines = {}) => new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: NoBlending });
  const was = () => ({ wDiffuse: { value: null }, wSheen: { value: null }, wCoat: { value: null }, wPlace: { value: null } });
  const U = { ...was(), tNodes: { value: null }, tTris: { value: null }, tSkin: { value: null }, tEnv: { value: null }, camWorld: { value: new Matrix4() }, wasView: { value: new Matrix4() }, lens: { value: [1, 1, 0, 0] }, wide: { value: new Vector2() }, sunWay: { value: new Vector3() }, sunLight: { value: new Color() }, skyUp: { value: new Color() }, skyDown: { value: new Color() }, floorTone: { value: new Color(...PLAIN) }, envPower: { value: 1 }, sunWide: { value: 0.05 }, floorOn: { value: 1 }, floorRough: { value: 0.9 }, floorReal: { value: 0 }, reach: { value: 0.8 }, mode: { value: 0 }, turn: { value: 0 }, moved: { value: 2 }, flat_: { value: 0 } };
  const V = { ...was(), stride: { value: 1 } }, clean = pass(CLEAN, V), patched = new WeakSet();
  let trace = null, height = 0, rooms = [], old = null, now = 0, stir = 0, built = null, count = 0, mode = 0, view = '', light = '', scale = 1, slow = 0, seen = 0, painted = '', parts = [], base = null, owner = null;
  const size = new Vector2();

  /** Lets a material read the rays. Call it before the first picture of the material. */
  function reads(m) {
    if (patched.has(m) || !(m.isMeshStandardMaterial || m.isShadowMaterial) || (m.transparent && !m.isShadowMaterial && m.name !== 'stone')) return; patched.add(m);
    const own = m.onBeforeCompile, name = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      own.call(m, s, r); Object.assign(s.uniforms, shared);
      if (m.isShadowMaterial) {
        s.vertexShader = 'varying vec3 vRay;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvRay = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
        s.fragmentShader = 'varying vec3 vRay;\n' + s.fragmentShader.replace('#include <common>', READ).replace(/gl_FragColor = vec4\( color, opacity[^;]*;/, line => `${line}
  if ( rayMode > 0.5 ) { readRays( vRay, vec3( 0.0, 1.0, 0.0 ) ); float shade = 1.0 - saturate( dot( rayB.rgb, vec3( 0.3333 ) ) ); gl_FragColor = rayMode < 1.5 ? vec4( color, 1.0 - ( 1.0 - gl_FragColor.a ) * ( 1.0 - 0.55 * shade ) ) : vec4( color, 0.86 * shade ); }`);
      } else s.fragmentShader = s.fragmentShader.replace('#include <common>', READ).replace('#include <lights_fragment_begin>', BEGIN).replace('#include <lights_fragment_maps>', MAPS);
    };
    m.customProgramCacheKey = () => `${name}|rays`; m.needsUpdate = true;
  }

  const sheetOf = (data, type) => { const rows = Math.ceil(data.length / 4 / WIDE), all = new data.constructor(4 * WIDE * rows); all.set(data); const t = new DataTexture(all, WIDE, rows, RGBAFormat, type); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
  /** Reads the car as triangles. Clear parts let the light through, so they stay out. */
  function read(group) {
    const start = performance.now(); parts = []; let n = 0; group.updateMatrixWorld(true);
    group.traverse(o => {
      if (!o.isMesh || o.renderOrder === -1 || o.renderOrder === 3) return; const m = original(o);
      if (Array.isArray(m) || m.transparent || !m.isMeshStandardMaterial) return;
      const g = o.geometry, k = (g.index ?? g.attributes.position).count / 3; parts.push([o, m, g, k]); n += k;
    });
    const P = new Float32Array(9 * n), N = new Float32Array(3 * n), K = new Float32Array(3 * n), W = new Uint8Array(n), p = new Vector3(), q = new Matrix4(); let at = 0;
    for (const [part, [o, m, g, k]] of parts.entries()) {
      const a = g.attributes.position, b = g.attributes.normal, c = m.vertexColors ? g.attributes.color : null, i = g.index; q.copy(o.matrixWorld);
      for (let f = 0; f < k; f++, at++) {
        let red = 0, green = 0, blue = 0;
        for (let e = 0; e < 3; e++) {
          const v = i ? i.getX(3 * f + e) : 3 * f + e; p.fromBufferAttribute(a, v).applyMatrix4(o.matrixWorld); P[9 * at + 3 * e] = p.x; P[9 * at + 3 * e + 1] = p.y; P[9 * at + 3 * e + 2] = p.z;
          p.fromBufferAttribute(b, v).transformDirection(q); N[3 * at + e] = packed(p.x, p.y, p.z); if (c) { red += c.getX(v) / 3; green += c.getY(v) / 3; blue += c.getZ(v) / 3; }
        }
        if (!c) red = green = blue = 1; K[3 * at] = red; K[3 * at + 1] = green; K[3 * at + 2] = blue; W[at] = part;
      }
    }
    const { ids, nodes, used } = tree(P, n), T = new Float32Array(12 * n); base = new Float32Array(3 * n); owner = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const f = ids[i], a = 9 * f, b = 12 * i;
      for (let e = 0; e < 3; e++) { T[b + e] = P[a + e]; T[b + 4 + e] = P[a + 3 + e] - P[a + e]; T[b + 8 + e] = P[a + 6 + e] - P[a + e]; T[b + 3 + 4 * e] = N[3 * f + e]; }
      base.set(K.subarray(3 * f, 3 * f + 3), 3 * i); owner[i] = W[f];
    }
    for (const k of ['tNodes', 'tTris']) U[k].value?.dispose();
    U.tNodes.value = sheetOf(nodes, FloatType); U.tTris.value = sheetOf(T, FloatType); tone();
    api.note = { triangles: n, boxes: used, ms: Math.round(performance.now() - start) };
  }
  /** Gives each triangle its colour, shine and coat. */
  function tone() {
    const n = owner.length, S = new Uint8Array(4 * n), plain = clay(), byte = v => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v))));
    const tones = parts.map(([, m]) => { const q = plain ?? m; return [q.color.r, q.color.g, q.color.b, (q.clearcoat > 0.3 ? 128 : 0) + (q.metalness > 0.5 ? 64 : 0) + Math.round(63 * Math.min(1, q.roughness))]; });
    for (let i = 0; i < n; i++) { const t = tones[owner[i]]; for (let e = 0; e < 3; e++) S[4 * i + e] = byte((plain ? 1 : base[3 * i + e]) * t[e]); S[4 * i + 3] = t[3]; }
    U.tSkin.value?.dispose(); U.tSkin.value = sheetOf(S, UnsignedByteType); painted = colour();
  }
  const colour = () => `${model().steel.color.getHex()}|${!!clay()}`;
  /** Slot 0 holds the coarse picture for a moving camera, slot 1 the fine one. */
  function room(slot, w, h) {
    if (rooms[slot]?.[0].width === w && rooms[slot][0].height === h) return rooms[slot];
    rooms[slot]?.forEach(t => { if (t === old) old = null; t.dispose(); });
    return rooms[slot] = [0, 1, 2, 3].map(() => new WebGLRenderTarget(w, h, { count: 4, type: FloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false, generateMipmaps: false }));
  }
  const from = (u, t) => ['wDiffuse', 'wSheen', 'wCoat', 'wPlace'].forEach((k, i) => { u[k].value = t.textures[i]; });
  const draw = (m, to) => { sheet.material = m; renderer.setRenderTarget(to); renderer.render(page, eye); };

  const api = {
    note: null, reads, U,
    get mode() { return mode; }, get count() { return count; }, get scale() { return scale; },
    get busy() { return mode > 0 && count < DONE; },
    set(m) { mode = m; count = 0; view = ''; shared.rayMode.value = 0; if (!m) { rooms.flat().forEach(t => t.dispose()); rooms = []; old = null; } },
    /** Forget the car. The next picture reads it again. */
    stale() { built = null; count = 0; },
    /** Gives the floor the colour and shine of a real material, or null for the painted floor. */
    floor(s) { if (s) U.floorTone.value.copy(s.tone); else U.floorTone.value.setRGB(...PLAIN); U.floorRough.value = s ? s.rough : 0.9; U.floorReal.value = s ? 1 : 0; count = 0; view = ''; },
    restart() { count = 0; view = ''; },
    off() { shared.rayMode.value = 0; },
    /** Sends the next rays. */
    step(camera, floor) {
      if (!mode) return; const group = model().group; if (built !== group) { read(group); built = group; view = ''; } else if (painted !== colour()) tone();
      const t = performance.now(), gap = t - seen; seen = t;
      // Slow frames make the rays coarser.
      if (count > 3 && gap < 1500 && t - stir > 900) { slow = 0.8 * slow + 0.2 * gap; if (slow > 90 && scale > 0.5 && count < 40) { scale = Math.max(0.5, scale - 0.25); slow = 0; } else if (slow < 35 && scale < 1 && count === 80) scale += 0.25; }
      renderer.getSize(size); const env = scene.environment, e = camera.projectionMatrix.elements; camera.updateMatrixWorld();
      if (!trace || height !== env.image.height) { height = env.image.height; const mip = Math.log2(height) - 2; trace?.dispose(); trace = pass(TRACE, U, { CUBEUV_TEXEL_WIDTH: 1 / (3 * Math.max(2 ** mip, 7 * 16)), CUBEUV_TEXEL_HEIGHT: 1 / height, CUBEUV_MAX_MIP: mip.toFixed(1) }); }
      const see = [...camera.matrixWorld.elements, ...e].map(v => v.toFixed(6)).join(), lit = [env.uuid, scene.environmentIntensity, key.intensity, key.color.getHex(), sky.intensity, sky.groundColor.getHex(), floor, mode, painted].join();
      const still = see === view, known = lit === light && view && old; if (still && known && count >= DONE) return;
      // A moving camera takes coarse rays, so the picture keeps up with the hand.
      if (known && !still) stir = t; const quick = t - stir < 180, k = quick ? Math.min(0.5, scale) : scale;
      const targets = room(quick ? 0 : 1, Math.max(2, Math.round(size.x * k)), Math.max(2, Math.round(size.y * k))), same = known && old, even = same && old.width === targets[0].width && old.height === targets[0].height;
      U.moved.value = !same ? 2 : still && even ? 0 : 1; count = !same || !still ? 1 : even ? count + 1 : Math.min(count, 40) + 1; view = see; light = lit; U.wide.value.set(targets[0].width, targets[0].height);
      U.camWorld.value.copy(camera.matrixWorld); U.flat_.value = camera.isOrthographicCamera ? 1 : 0; U.lens.value = [1 / e[0], 1 / e[5], camera.isOrthographicCamera ? e[12] : e[8], camera.isOrthographicCamera ? e[13] : e[9]];
      U.tEnv.value = env; U.envPower.value = scene.environmentIntensity; U.sunWay.value.copy(key.position).sub(key.target.position).normalize(); U.sunLight.value.copy(key.color).multiplyScalar(key.intensity); U.skyUp.value.copy(sky.color).multiplyScalar(sky.intensity); U.skyDown.value.copy(sky.groundColor).multiplyScalar(sky.intensity);
      U.floorOn.value = floor ? 1 : 0; U.mode.value = mode; U.turn.value++;
      const to = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      from(U, old ?? targets[now]); now = 1 - now; if (targets[now] === old) now = 1 - now; draw(trace, targets[now]); let last = old = targets[now];
      if (count < 240) for (const [i, k] of [1, 2, 4].entries()) { from(V, last); V.stride.value = k; const next = targets[2 + i % 2]; draw(clean, next); last = next; }
      renderer.setRenderTarget(to); renderer.shadowMap.autoUpdate = shadows;
      U.wasView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      shared.rayDiffuse.value = last.textures[0]; shared.raySheen.value = last.textures[1]; shared.rayCoat.value = last.textures[2]; shared.rayPlace.value = last.textures[3];
      shared.rayMode.value = mode; shared.rayEye.value.copy(camera.matrixWorld); const ratio = renderer.getPixelRatio(); shared.rayScale.value.set(last.width / (size.x * ratio), last.height / (size.y * ratio));
    }
  };
  return api;
}
