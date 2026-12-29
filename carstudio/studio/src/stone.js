import { Color, MeshStandardMaterial } from 'three';

// White sandstone: large honed slabs with thin joints. Everything comes from the place on the floor, in metres.
export const STONE = { tone: new Color(0.36, 0.345, 0.32), rough: 0.62 };

const ROCK = /* glsl */`
varying vec3 vStone;
float stoneHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float stoneNoise( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); return mix( mix( stoneHash( i ), stoneHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( stoneHash( i + vec2( 0.0, 1.0 ) ), stoneHash( i + 1.0 ), f.x ), f.y ); }
float stoneCloud( vec2 p ) { float s = 0.0, a = 0.5; for ( int i = 0; i < 4; i ++ ) { s += a * stoneNoise( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + 17.3; a *= 0.5; } return s / 0.9375; }
const vec2 SLAB = vec2( 1.5, 1.5 );
// xy: the place inside the slab, turned its own way. z: the way to the joint. w: the slab's own number.
vec4 stoneSlab( vec2 p ) { float row = floor( p.y / SLAB.y ); vec2 i = vec2( floor( p.x / SLAB.x ), row ), f = p - i * SLAB, e = min( f, SLAB - f ); float n = stoneHash( i + 71.0 ); return vec4( ( n > 0.75 ? f : n > 0.5 ? SLAB - f : n > 0.25 ? f.yx : ( SLAB - f ).yx ) + 40.0 * n, min( e.x, e.y ), n ); }
float stoneBeds( vec2 q ) { float y = q.y + 0.55 * stoneCloud( q * vec2( 0.8, 1.1 ) ) + 0.05 * stoneCloud( q * 6.0 ); return 0.6 * stoneNoise( vec2( q.x * 0.8, y * 11.0 ) ) + 0.4 * stoneNoise( vec2( q.x * 1.7 + 9.0, y * 31.0 ) ); }
// The height in metres. Detail smaller than a pixel goes flat.
float stoneHigh( vec2 p, float px ) {
  vec4 s = stoneSlab( p ); vec2 q = s.xy; float h = 0.0;
  h += 0.00045 * stoneNoise( q * 700.0 ) * ( 1.0 - smoothstep( 0.0004, 0.0014, px ) );
  h += 0.0006 * stoneNoise( q * 210.0 ) * ( 1.0 - smoothstep( 0.0014, 0.005, px ) );
  h += 0.0010 * stoneBeds( q ) * ( 1.0 - smoothstep( 0.004, 0.02, px ) );
  h += 0.0022 * stoneCloud( q * 5.0 );
  float pit = stoneNoise( q * 170.0 + 5.0 ) * stoneNoise( q * 19.0 ); h -= 0.0022 * smoothstep( 0.70, 0.80, pit ) * ( 1.0 - smoothstep( 0.003, 0.01, px ) );
  return h - 0.004 * ( 1.0 - smoothstep( 0.0012, 0.0045, s.z ) ) * ( 1.0 - smoothstep( 0.004, 0.012, px ) );
}
`;

export function makeStone() {
  const m = new MeshStandardMaterial({ name: 'stone', color: 0xffffff, roughness: STONE.rough, metalness: 0, transparent: true });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vStone;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvStone = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROCK}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 stoneAt = vStone.xz; vec4 slab = stoneSlab( stoneAt ); float stonePx = max( length( fwidth( stoneAt ) ), 1e-5 );
  float beds = stoneBeds( slab.xy ), cloud = stoneCloud( slab.xy * 1.3 ), rust = smoothstep( 0.56, 0.8, stoneCloud( slab.xy * vec2( 0.8, 3.2 ) + 31.0 ) );
  float far = smoothstep( 0.006, 0.03, stonePx );
  vec3 stoneTone = mix( vec3( 0.56, 0.535, 0.488 ), vec3( 0.455, 0.408, 0.335 ), mix( smoothstep( 0.2, 0.85, beds ), 0.45, 0.35 * far ) * 0.85 );
  stoneTone *= 0.93 + 0.14 * cloud; stoneTone *= 0.95 + 0.10 * stoneNoise( slab.xy * 330.0 ) * stoneNoise( slab.xy * 120.0 ) * 2.0; stoneTone *= 0.96 + 0.08 * slab.w; stoneTone = mix( stoneTone, stoneTone * vec3( 1.03, 0.90, 0.72 ), 0.8 * rust );
  // Single grains: clear quartz, and a few dark ones.
  float grain = stoneHash( floor( slab.xy * 1400.0 ) ), grainNear = 1.0 - smoothstep( 0.0004, 0.0016, stonePx );
  stoneTone *= 1.0 + grainNear * ( 0.22 * ( grain - 0.5 ) - 0.5 * step( 0.985, grain ) );
  float joint = 1.0 - smoothstep( 0.0014, 0.0014 + max( 0.0016, stonePx ), slab.z ); joint *= min( 1.0, 0.003 / max( stonePx, 0.003 ) );
  float pitTone = smoothstep( 0.70, 0.80, stoneNoise( slab.xy * 170.0 + 5.0 ) * stoneNoise( slab.xy * 19.0 ) );
  diffuseColor.rgb = stoneTone * ( 1.0 - 0.72 * joint ) * ( 1.0 - 0.35 * pitTone );
  // The floor melts into the wall far away.
  diffuseColor.a = 1.0 - smoothstep( 5.0, 15.0, length( stoneAt ) );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + 0.18 * ( beds - 0.5 ) + 0.25 * joint + 0.2 * pitTone - 0.18 * grainNear * step( 0.9, grain ), 0.3, 1.0 );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float e = max( stonePx * 0.7, 0.0003 ), h0 = stoneHigh( stoneAt, stonePx ), hx = stoneHigh( stoneAt + vec2( e, 0.0 ), stonePx ) - h0, hz = stoneHigh( stoneAt + vec2( 0.0, e ), stonePx ) - h0;
  normal = normalize( mat3( viewMatrix ) * normalize( vec3( - hx / e, 2.2, - hz / e ) ) ); }`);
  };
  m.customProgramCacheKey = () => 'stone';
  return m;
}
