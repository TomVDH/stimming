#!/usr/bin/env node
// Lift Downtown Vancouver building volumes from OpenStreetMap into one GLB.
//
// This is deliberately NOT a Google Maps scraper. Google's Maps Platform terms
// forbid exporting or extracting Google Maps Content or building 3D models from
// it (https://developers.google.com/maps/documentation/tile/policies). The OSM
// data used here is open (ODbL 1.0); keep the attribution with any output.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT = path.join(HERE, 'out', 'downtown-vancouver-buildings.glb');
const DEFAULT_BBOX = { south: 49.274, west: -123.146, north: 49.296, east: -123.095 };
const DEFAULT_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const ATTRIBUTION = '© OpenStreetMap contributors, ODbL 1.0';
const EARTH_RADIUS_M = 6371008.8;
const LEVEL_HEIGHT_M = 3.2;
const DEFAULT_HEIGHT_M = 8;

// ---------------------------------------------------------------------------
// Small utilities

const rad = (deg) => (deg * Math.PI) / 180;

function round(n, digits = 3) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

// glTF COLOR_0 is linear; OSM colours are sRGB.
function srgbToLinear(c) {
  const n = c / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

function hexToRgb(value) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value).trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('');
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}

const NAMED_COLOURS = {
  black: '#1f1f1f', white: '#f2f0eb', grey: '#9a9a9a', gray: '#9a9a9a',
  silver: '#c0c0c0', brown: '#8b6f52', tan: '#d2b48c', beige: '#d8cbb8',
  red: '#a94438', brick: '#9c5a45', blue: '#5e7ea3', green: '#6f8c6a',
  yellow: '#d6c36a', orange: '#c98a4b', glass: '#8fa3b5',
  concrete: '#a8a6a0', stone: '#b8b0a2',
};

function parseOsmColour(value) {
  if (!value) return null;
  const text = String(value).trim().toLowerCase();
  if (NAMED_COLOURS[text]) return NAMED_COLOURS[text];
  const rgb = hexToRgb(text);
  return rgb ? `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}` : null;
}

function shadeHex(hex, factor) {
  return `#${hexToRgb(hex).map((c) => clampByte(c * factor).toString(16).padStart(2, '0')).join('')}`;
}

function linearColour(hex) {
  return hexToRgb(hex).map((c) => Math.round(srgbToLinear(c) * 255));
}

const BUILDING_PALETTE = [
  [/^(house|detached|residential|terrace|apartments|dormitory|bungalow|semidetached_house|townhouse|duplex)$/, '#d6c8b4'],
  [/^(commercial|retail|office|supermarket|mall|kiosk)$/, '#aab8c5'],
  [/^(hotel|motel|hostel)$/, '#c8b7a6'],
  [/^(church|cathedral|chapel|mosque|synagogue|temple|religious)$/, '#c7b7a2'],
  [/^(industrial|warehouse|garage|garages|hangar|manufacture|service)$/, '#b4b1a8'],
  [/^(school|university|college|hospital|civic|public|government|library|museum|train_station|transportation)$/, '#c4b9af'],
  [/^(parking)$/, '#9fa3a6'],
  [/^(roof|carport|shed|hut)$/, '#b0a99f'],
];

function buildingColour(tags) {
  const explicit = parseOsmColour(tags['building:colour']);
  if (explicit) return explicit;
  const type = String(tags.building ?? '').toLowerCase();
  for (const [pattern, hex] of BUILDING_PALETTE) if (pattern.test(type)) return hex;
  return '#bdb6ac';
}

// ---------------------------------------------------------------------------
// CLI

function usage() {
  return `Lift OpenStreetMap building volumes for Downtown Vancouver into one GLB.

Usage:
  node tools/van-buildings/lift.mjs [options]

Options:
  --bbox S,W,N,E          Area south,west,north,east (default: Downtown Vancouver)
  --out PATH              Output .glb (default: tools/van-buildings/out/downtown-vancouver-buildings.glb)
  --input PATH            Read a saved Overpass JSON response instead of fetching
  --save-json PATH        Also save the raw Overpass JSON response
  --endpoint URL          Overpass endpoint; repeat to set the failover list
  --level-height N        Metres per building level when height is absent (default: ${LEVEL_HEIGHT_M})
  --default-height N      Metres when neither height nor levels are tagged (default: ${DEFAULT_HEIGHT_M})
  --limit N               Build at most N footprints (handy for a quick test)
  --help                  Show this help

Data: OpenStreetMap, ODbL 1.0 — © OpenStreetMap contributors.
Output coordinates: local metres, origin at the bbox centre; +X east, +Y up, +Z south.
`;
}

function parseBbox(text) {
  const parts = String(text).split(',').map((s) => Number(s.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error('--bbox needs four numbers: south,west,north,east');
  }
  const [south, west, north, east] = parts;
  if (south < -90 || north > 90 || west < -180 || east > 180 || south >= north || west >= east) {
    throw new Error('--bbox is out of range or inverted');
  }
  return { south, west, north, east };
}

function parseArgs(argv) {
  const opts = {
    bbox: { ...DEFAULT_BBOX },
    out: DEFAULT_OUT,
    input: null,
    saveJson: null,
    endpoints: [],
    levelHeight: LEVEL_HEIGHT_M,
    defaultHeight: DEFAULT_HEIGHT_M,
    limit: Infinity,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    const eq = raw.startsWith('--') ? raw.indexOf('=') : -1;
    const key = eq >= 0 ? raw.slice(0, eq) : raw;
    const inline = eq >= 0 ? raw.slice(eq + 1) : null;
    const value = () => {
      if (inline != null) return inline;
      i += 1;
      if (i >= argv.length) throw new Error(`${key} needs a value`);
      return argv[i];
    };
    const number = () => {
      const n = Number(value());
      if (!Number.isFinite(n)) throw new Error(`${key} needs a number`);
      return n;
    };

    switch (key) {
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--bbox':
        opts.bbox = parseBbox(value());
        break;
      case '--out':
        opts.out = path.resolve(value());
        break;
      case '--input':
        opts.input = path.resolve(value());
        break;
      case '--save-json':
        opts.saveJson = path.resolve(value());
        break;
      case '--endpoint':
        opts.endpoints.push(value());
        break;
      case '--level-height':
        opts.levelHeight = number();
        if (opts.levelHeight < 1 || opts.levelHeight > 10) throw new Error('--level-height must be 1..10');
        break;
      case '--default-height':
        opts.defaultHeight = number();
        if (opts.defaultHeight < 1 || opts.defaultHeight > 100) throw new Error('--default-height must be 1..100');
        break;
      case '--limit': {
        opts.limit = Math.floor(number());
        if (opts.limit < 1) throw new Error('--limit must be at least 1');
        break;
      }
      default:
        throw new Error(`Unknown option: ${raw}`);
    }
  }

  if (opts.endpoints.length === 0) opts.endpoints = [...DEFAULT_ENDPOINTS];
  return opts;
}

// ---------------------------------------------------------------------------
// Overpass

function overpassQuery(bbox) {
  const { south, west, north, east } = bbox;
  const box = `${south},${west},${north},${east}`;
  return `[out:json][timeout:90];
(
  way["building"](${box});
  relation["building"](${box});
);
out geom;`;
}

async function fetchOverpass(bbox, opts) {
  const query = overpassQuery(bbox);
  const errors = [];

  for (let round = 1; round <= 3; round += 1) {
    for (const endpoint of opts.endpoints) {
      const host = (() => {
        try { return new URL(endpoint).host; } catch { return endpoint; }
      })();
      process.stderr.write(`Overpass ${host} (try ${round}/3)... `);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'van-buildings-lift/1.0 (OpenStreetMap ODbL; footprint-to-GLB)',
          },
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(120_000),
        });
        const text = await response.text();

        if (!response.ok) {
          process.stderr.write(`HTTP ${response.status}\n`);
          errors.push(`${host}: HTTP ${response.status}`);
          continue;
        }

        let json;
        try {
          json = JSON.parse(text);
        } catch {
          const preview = text.replace(/\s+/g, ' ').slice(0, 120);
          throw new Error(`not JSON (${preview})`);
        }
        if (!Array.isArray(json.elements)) {
          throw new Error(json.remark || 'response has no elements array');
        }

        process.stderr.write(`${json.elements.length} elements\n`);
        return json;
      } catch (error) {
        const message = error?.name === 'TimeoutError' ? 'timed out' : (error?.message || String(error));
        process.stderr.write(`${message}\n`);
        errors.push(`${host}: ${message}`);
      }
    }
    if (round < 3) await sleep(2000 * 2 ** (round - 1));
  }

  throw new Error(`All Overpass attempts failed:\n  ${errors.join('\n  ')}`);
}

// ---------------------------------------------------------------------------
// OSM geometry -> local rings

function samePoint(a, b) {
  return Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lon - b.lon) < 1e-7;
}

function openWay(geometry) {
  const pts = (geometry || [])
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
    .map((p) => ({ lat: p.lat, lon: p.lon }));
  if (pts.length > 1 && samePoint(pts[0], pts[pts.length - 1])) pts.pop();
  // Drop consecutive duplicates, which break area and triangulation.
  const out = [];
  for (const p of pts) {
    if (out.length === 0 || !samePoint(out[out.length - 1], p)) out.push(p);
  }
  if (out.length > 1 && samePoint(out[0], out[out.length - 1])) out.pop();
  return out;
}

// Member segments keep their closing point so a one-way ring is already closed.
function cleanSegment(geometry) {
  const pts = (geometry || [])
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
    .map((p) => ({ lat: p.lat, lon: p.lon }));
  const out = [];
  for (const p of pts) {
    if (out.length === 0 || !samePoint(out[out.length - 1], p)) out.push(p);
  }
  return out;
}

// Stitch relation member ways end-to-end into closed rings.
function stitchRings(geometries) {
  const segments = geometries.map(cleanSegment).filter((s) => s.length >= 2);
  const used = new Array(segments.length).fill(false);
  const rings = [];

  for (let i = 0; i < segments.length; i += 1) {
    if (used[i]) continue;
    used[i] = true;
    let chain = segments[i].slice();

    let progressed = true;
    while (progressed && !samePoint(chain[0], chain[chain.length - 1])) {
      progressed = false;
      for (let j = 0; j < segments.length; j += 1) {
        if (used[j]) continue;
        const seg = segments[j];
        const chainStart = chain[0];
        const chainEnd = chain[chain.length - 1];

        if (samePoint(chainEnd, seg[0])) {
          chain = chain.concat(seg.slice(1));
        } else if (samePoint(chainEnd, seg[seg.length - 1])) {
          chain = chain.concat(seg.slice().reverse().slice(1));
        } else if (samePoint(chainStart, seg[seg.length - 1])) {
          chain = seg.slice(0, -1).concat(chain);
        } else if (samePoint(chainStart, seg[0])) {
          chain = seg.slice().reverse().concat(chain.slice(1));
        } else {
          continue;
        }
        used[j] = true;
        progressed = true;
      }
    }

    if (chain.length >= 4 && samePoint(chain[0], chain[chain.length - 1])) {
      rings.push(chain.slice(0, -1));
    }
  }
  return rings;
}

function signedArea(points) {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    sum += points[j].x * points[i].z - points[i].x * points[j].z;
  }
  return sum / 2;
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    if ((a.z > point.z) !== (b.z > point.z)
      && point.x < ((b.x - a.x) * (point.z - a.z)) / (b.z - a.z) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function toLocalRing(points, project) {
  const ring = points.map((p) => project(p.lat, p.lon));
  // Collapse points that became identical at metre scale.
  const cleaned = [];
  for (const p of ring) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.z - prev.z) > 0.01) cleaned.push(p);
  }
  if (cleaned.length > 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (Math.hypot(first.x - last.x, first.z - last.z) <= 0.01) cleaned.pop();
  }
  return cleaned;
}

function normalisePolygons(polygons) {
  const out = [];
  for (const poly of polygons) {
    const outer = poly.outer;
    if (outer.length < 3) continue;
    let area = signedArea(outer);
    if (Math.abs(area) < 0.5) continue;
    if (area < 0) {
      outer.reverse();
      area = -area;
    }
    const holes = [];
    for (const hole of poly.holes) {
      if (hole.length < 3) continue;
      let holeArea = signedArea(hole);
      if (Math.abs(holeArea) < 0.25 || Math.abs(holeArea) >= area) continue;
      if (holeArea > 0) hole.reverse();
      holes.push(hole);
    }
    out.push({ outer, holes, area });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tags -> height, colour, label

function parseLength(value) {
  if (value == null) return null;
  const text = String(value).trim().toLowerCase().replace(/,/g, '.');
  const match = /^(-?\d+(?:\.\d+)?)/.exec(text);
  if (!match) return null;
  let n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  if (/(^|[^a-z])(ft|feet|foot)('|$|\b)/.test(text) || text.endsWith("'")) n *= 0.3048;
  else if (/(^|[^a-z])(in|inch|inches)("|$|\b)/.test(text) || text.endsWith('"')) n *= 0.0254;
  return n;
}

function resolveHeight(tags, opts) {
  const taggedHeight = parseLength(tags.height ?? tags['building:height']);
  const levels = parseLength(tags['building:levels']);
  const roofLevels = parseLength(tags['roof:levels']);

  let height;
  let source;
  if (taggedHeight != null && taggedHeight > 0.5 && taggedHeight <= 700) {
    height = taggedHeight;
    source = 'height';
  } else if (levels != null && levels > 0) {
    height = (levels + (roofLevels != null && roofLevels > 0 ? roofLevels : 0)) * opts.levelHeight + 1;
    source = 'levels';
  } else {
    height = opts.defaultHeight;
    source = 'default';
  }

  let minHeight = parseLength(tags.min_height);
  if (minHeight == null) {
    const minLevel = parseLength(tags['building:min_level']);
    if (minLevel != null && minLevel > 0) minHeight = minLevel * opts.levelHeight;
  }
  if (minHeight == null || !Number.isFinite(minHeight) || minHeight < 0) minHeight = 0;
  if (minHeight >= height - 0.5) minHeight = 0;

  return {
    height,
    minHeight,
    source,
    levels: levels != null && levels > 0 ? levels : null,
  };
}

function featureLabel(type, id, tags) {
  if (tags.name) return String(tags.name);
  const number = tags['addr:housenumber'];
  const street = tags['addr:street'];
  if (number && street) return `${number} ${street}`;
  return `Building ${type}/${id}`;
}

// ---------------------------------------------------------------------------
// Mesh building

function triangulatePolygon(poly) {
  // ShapeUtils.triangulateShape returns indices into outer followed by each hole.
  const contour = poly.outer.map((p) => new Vector2(p.x, p.z));
  const holes = poly.holes.map((hole) => hole.map((p) => new Vector2(p.x, p.z)));
  const points = contour.concat(...holes);
  let faces;
  try {
    faces = ShapeUtils.triangulateShape(contour, holes);
  } catch {
    return { points, faces: [] };
  }
  return { points, faces };
}

function buildBuildingMesh(polygons, colours, minHeight, height) {
  const positions = [];
  const normals = [];
  const coloursOut = [];
  const indices = [];
  let vertexCount = 0;

  const addVertex = (x, y, z, nx, ny, nz, colour) => {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    coloursOut.push(colour[0], colour[1], colour[2], 255);
    return vertexCount++;
  };

  const addTriangle = (a, b, c) => {
    indices.push(a, b, c);
  };

  for (const poly of polygons) {
    // Walls, including courtyard walls (holes are clockwise, so the same
    // outward-normal formula faces into the courtyard).
    for (const ring of [poly.outer, ...poly.holes]) {
      for (let i = 0; i < ring.length; i += 1) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 1e-4) continue;
        const nx = dz / len;
        const nz = -dx / len;

        const v0 = addVertex(a.x, minHeight, a.z, nx, 0, nz, colours.wall);
        const v1 = addVertex(a.x, height, a.z, nx, 0, nz, colours.wall);
        const v2 = addVertex(b.x, minHeight, b.z, nx, 0, nz, colours.wall);
        const v3 = addVertex(b.x, height, b.z, nx, 0, nz, colours.wall);
        addTriangle(v0, v1, v2);
        addTriangle(v2, v1, v3);
      }
    }

    // Flat top and bottom caps.
    const { points, faces } = triangulatePolygon(poly);
    for (const face of faces) {
      const pa = points[face[0]];
      const pb = points[face[1]];
      const pc = points[face[2]];
      // Y component of (pb-pa) x (pc-pa). Positive faces +Y.
      let crossY = (pb.y - pa.y) * (pc.x - pa.x) - (pb.x - pa.x) * (pc.y - pa.y);
      if (Math.abs(crossY) < 1e-7) continue;
      let b = pb;
      let c = pc;
      if (crossY < 0) {
        b = pc;
        c = pb;
        crossY = -crossY;
      }

      // Top cap.
      const t0 = addVertex(pa.x, height, pa.y, 0, 1, 0, colours.top);
      const t1 = addVertex(b.x, height, b.y, 0, 1, 0, colours.top);
      const t2 = addVertex(c.x, height, c.y, 0, 1, 0, colours.top);
      addTriangle(t0, t1, t2);

      // Bottom cap, reverse winding so it faces -Y.
      const b0 = addVertex(pa.x, minHeight, pa.y, 0, -1, 0, colours.bottom);
      const b1 = addVertex(c.x, minHeight, c.y, 0, -1, 0, colours.bottom);
      const b2 = addVertex(b.x, minHeight, b.y, 0, -1, 0, colours.bottom);
      addTriangle(b0, b1, b2);
    }
  }

  if (indices.length === 0) return null;

  const useUint32 = vertexCount > 65535;
  const positionsOut = new Float32Array(positions);
  // glTF accessor min/max must match the stored float32 values exactly.
  const boundsOut = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (let i = 0; i < positionsOut.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positionsOut[i + axis];
      if (value < boundsOut.min[axis]) boundsOut.min[axis] = value;
      if (value > boundsOut.max[axis]) boundsOut.max[axis] = value;
    }
  }
  return {
    positions: positionsOut,
    normals: new Float32Array(normals),
    colours: new Uint8Array(coloursOut),
    indices: useUint32 ? new Uint32Array(indices) : new Uint16Array(indices),
    indexComponentType: useUint32 ? 5125 : 5123,
    vertexCount,
    triangleCount: indices.length / 3,
    bounds: boundsOut,
  };
}

// ---------------------------------------------------------------------------
// OSM elements -> building meshes

function makeProjection(bbox) {
  const lat0 = (bbox.south + bbox.north) / 2;
  const lon0 = (bbox.west + bbox.east) / 2;
  const mPerDegLat = rad(1) * EARTH_RADIUS_M;
  const mPerDegLon = Math.cos(rad(lat0)) * rad(1) * EARTH_RADIUS_M;
  return {
    origin: { lat: lat0, lon: lon0 },
    project: (lat, lon) => ({
      x: (lon - lon0) * mPerDegLon,
      z: -(lat - lat0) * mPerDegLat,
    }),
  };
}

function extractFeatures(elements, project) {
  const features = [];
  const skipped = { noGeometry: 0, degenerate: 0, tooSmall: 0 };

  for (const el of elements) {
    if (!el || !el.tags || (el.type !== 'way' && el.type !== 'relation')) continue;
    let rawPolygons = [];

    if (el.type === 'way') {
      if (!Array.isArray(el.geometry) || el.geometry.length < 3) {
        skipped.noGeometry += 1;
        continue;
      }
      const ring = openWay(el.geometry);
      if (ring.length < 3) {
        skipped.degenerate += 1;
        continue;
      }
      rawPolygons.push({ outer: ring, holes: [] });
    } else {
      const members = (el.members || []).filter((m) => m.type === 'way' && Array.isArray(m.geometry));
      if (members.length === 0) {
        skipped.noGeometry += 1;
        continue;
      }
      const outerRings = stitchRings(members.filter((m) => m.role === 'outer' || !m.role).map((m) => m.geometry));
      const innerRings = stitchRings(members.filter((m) => m.role === 'inner').map((m) => m.geometry));
      if (outerRings.length === 0) {
        skipped.degenerate += 1;
        continue;
      }
      const localOuters = outerRings
        .map((r) => toLocalRing(r, project))
        .filter((r) => r.length >= 3);
      const localInners = innerRings
        .map((r) => toLocalRing(r, project))
        .filter((r) => r.length >= 3);
      rawPolygons = localOuters.map((outer) => ({ outer, holes: [] }));
      // Attach each courtyard to the smallest outer ring that contains it.
      rawPolygons.sort((a, b) => Math.abs(signedArea(a.outer)) - Math.abs(signedArea(b.outer)));
      for (const inner of localInners) {
        const host = rawPolygons.find((p) => pointInRing(inner[0], p.outer));
        if (host) host.holes.push(inner);
      }
    }

    if (el.type === 'way') {
      rawPolygons = rawPolygons
        .map((p) => ({ outer: toLocalRing(p.outer, project), holes: [] }))
        .filter((p) => p.outer.length >= 3);
    }

    const polygons = normalisePolygons(rawPolygons);
    if (polygons.length === 0) {
      skipped.degenerate += 1;
      continue;
    }
    const totalArea = polygons.reduce((sum, p) => sum + p.area, 0);
    if (totalArea < 1) {
      skipped.tooSmall += 1;
      continue;
    }

    features.push({
      type: el.type,
      id: el.id,
      tags: el.tags,
      polygons,
      area: totalArea,
    });
  }

  features.sort((a, b) => (a.type === b.type ? a.id - b.id : a.type === 'relation' ? -1 : 1));
  return { features, skipped };
}

function buildModel(elements, bbox, opts) {
  const { origin, project } = makeProjection(bbox);
  const { features, skipped } = extractFeatures(elements, project);
  const buildings = [];
  const stats = {
    features: features.length,
    built: 0,
    skipped,
    heightSources: { height: 0, levels: 0, default: 0 },
    vertices: 0,
    triangles: 0,
    minHeight: Infinity,
    maxHeight: -Infinity,
  };

  for (const feature of features) {
    if (buildings.length >= opts.limit) break;
    const { tags } = feature;
    const dims = resolveHeight(tags, opts);
    const wallHex = buildingColour(tags);
    const roofHex = parseOsmColour(tags['roof:colour']) ?? shadeHex(wallHex, 0.9);
    const colours = {
      wall: linearColour(wallHex),
      top: linearColour(roofHex),
      bottom: linearColour(shadeHex(wallHex, 0.72)),
    };

    const geometry = buildBuildingMesh(feature.polygons, colours, dims.minHeight, dims.height);
    if (!geometry) {
      stats.skipped.degenerate += 1;
      continue;
    }

    const osm = `${feature.type}/${feature.id}`;
    const extras = {
      osm,
      height_m: round(dims.height, 2),
      min_height_m: round(dims.minHeight, 2),
      height_source: dims.source,
    };
    if (tags.name) extras.name = String(tags.name);
    if (tags['addr:housenumber']) extras['addr:housenumber'] = String(tags['addr:housenumber']);
    if (tags['addr:street']) extras['addr:street'] = String(tags['addr:street']);
    if (tags.building) extras.building = String(tags.building);
    if (dims.levels != null) extras['building:levels'] = dims.levels;
    if (tags['roof:shape']) extras['roof:shape'] = String(tags['roof:shape']);
    if (tags.wikidata) extras.wikidata = String(tags.wikidata);

    buildings.push({
      name: featureLabel(feature.type, feature.id, tags),
      osm,
      extras,
      geometry,
    });

    stats.built += 1;
    stats.heightSources[dims.source] += 1;
    stats.vertices += geometry.vertexCount;
    stats.triangles += geometry.triangleCount;
    stats.minHeight = Math.min(stats.minHeight, dims.minHeight);
    stats.maxHeight = Math.max(stats.maxHeight, dims.height);
  }

  return { origin, buildings, stats };
}

// ---------------------------------------------------------------------------
// GLB writer (glTF 2.0, untextured vertex-coloured meshes)

function buildGlb(model, bbox) {
  const { origin, buildings } = model;
  const binChunks = [];
  let byteLength = 0;
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];
  const materials = [{
    name: 'OSM building (vertex colours)',
    pbrMetallicRoughness: {
      baseColorFactor: [1, 1, 1, 1],
      metallicFactor: 0,
      roughnessFactor: 0.9,
    },
  }];

  const align4 = () => {
    const pad = (4 - (byteLength % 4)) % 4;
    if (pad > 0) {
      binChunks.push(Buffer.alloc(pad));
      byteLength += pad;
    }
  };

  const addBufferView = (typedArray, target) => {
    align4();
    const offset = byteLength;
    const bytes = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    binChunks.push(bytes);
    byteLength += bytes.byteLength;
    bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: bytes.byteLength,
      target,
    });
    return bufferViews.length - 1;
  };

  const addAccessor = (typedArray, type, componentType, count, extra = {}, target = 34962) => {
    const bufferView = addBufferView(typedArray, target);
    accessors.push({ bufferView, componentType, count, type, ...extra });
    return accessors.length - 1;
  };

  for (const building of buildings) {
    const g = building.geometry;
    const position = addAccessor(g.positions, 'VEC3', 5126, g.vertexCount, {
      min: g.bounds.min,
      max: g.bounds.max,
    });
    const normal = addAccessor(g.normals, 'VEC3', 5126, g.vertexCount);
    const colour = addAccessor(g.colours, 'VEC4', 5121, g.vertexCount, { normalized: true });
    const index = addAccessor(g.indices, 'SCALAR', g.indexComponentType, g.indices.length, {}, 34963);
    const meshIndex = meshes.length;
    meshes.push({
      name: building.name,
      primitives: [{
        attributes: { POSITION: position, NORMAL: normal, COLOR_0: colour },
        indices: index,
        material: 0,
      }],
      extras: building.extras,
    });
    nodes.push({
      name: `${building.name} [${building.osm}]`,
      mesh: meshIndex,
      extras: building.extras,
    });
  }

  const rootIndex = nodes.length;
  nodes.push({
    name: 'Downtown Vancouver buildings (OpenStreetMap)',
    children: nodes.map((_, i) => i),
    extras: {
      source: 'OpenStreetMap',
      attribution: ATTRIBUTION,
      license: 'ODbL 1.0',
      origin,
      bbox,
      units: 'metres',
      coordinateSystem: 'local tangent plane: +X east, +Y up, +Z south',
      buildingCount: buildings.length,
    },
  });

  align4();
  const gltf = {
    asset: {
      version: '2.0',
      generator: 'van-buildings-lift 1.0 (OpenStreetMap -> GLB)',
      copyright: ATTRIBUTION,
      extras: { license: 'ODbL 1.0', source: 'https://www.openstreetmap.org/copyright' },
    },
    scene: 0,
    scenes: [{ name: 'Downtown Vancouver buildings', nodes: [rootIndex] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength }],
  };

  const jsonBytes = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonBytes.byteLength % 4)) % 4;
  const jsonChunk = Buffer.concat([jsonBytes, Buffer.alloc(jsonPad, 0x20)]);
  const bin = Buffer.concat(binChunks);

  const total = 12 + 8 + jsonChunk.byteLength + 8 + bin.byteLength;
  const glb = Buffer.alloc(total);
  let offset = 0;
  glb.writeUInt32LE(0x46546c67, offset); offset += 4; // 'glTF'
  glb.writeUInt32LE(2, offset); offset += 4;
  glb.writeUInt32LE(total, offset); offset += 4;
  glb.writeUInt32LE(jsonChunk.byteLength, offset); offset += 4;
  glb.writeUInt32LE(0x4e4f534a, offset); offset += 4; // 'JSON'
  jsonChunk.copy(glb, offset); offset += jsonChunk.byteLength;
  glb.writeUInt32LE(bin.byteLength, offset); offset += 4;
  glb.writeUInt32LE(0x004e4942, offset); offset += 4; // 'BIN\0'
  bin.copy(glb, offset);

  return { glb, gltf };
}

// ---------------------------------------------------------------------------
// Main

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error('Run with --help for usage.');
    process.exitCode = 1;
    return;
  }
  if (opts.help) {
    process.stdout.write(usage());
    return;
  }

  let response;
  if (opts.input) {
    response = JSON.parse(await readFile(opts.input, 'utf8'));
    process.stderr.write(`Read ${response.elements?.length ?? 0} elements from ${opts.input}\n`);
  } else {
    response = await fetchOverpass(opts.bbox, opts);
    if (opts.saveJson) {
      await mkdir(path.dirname(opts.saveJson), { recursive: true });
      await writeFile(opts.saveJson, JSON.stringify(response));
      process.stderr.write(`Saved raw Overpass JSON to ${opts.saveJson}\n`);
    }
  }
  if (!Array.isArray(response.elements)) throw new Error('Input is not an Overpass JSON response');

  const model = buildModel(response.elements, opts.bbox, opts);
  if (model.buildings.length === 0) throw new Error('No buildings with usable geometry were found');

  const { glb, gltf } = buildGlb(model, opts.bbox);
  await mkdir(path.dirname(opts.out), { recursive: true });
  await writeFile(opts.out, glb);

  const s = model.stats;
  const skipped = Object.entries(s.skipped)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}=${n}`)
    .join(', ');
  console.log(`Wrote ${opts.out}`);
  console.log(`  ${s.built} buildings  ${s.triangles.toLocaleString('en-US')} triangles  ${s.vertices.toLocaleString('en-US')} vertices  ${(glb.byteLength / 1024 / 1024).toFixed(2)} MB`);
  console.log(`  heights: ${s.heightSources.height} from height, ${s.heightSources.levels} from levels, ${s.heightSources.default} default; range ${round(s.minHeight, 1)}-${round(s.maxHeight, 1)} m`);
  console.log(`  glTF: ${gltf.nodes.length} nodes, ${gltf.meshes.length} meshes, ${gltf.bufferViews.length} bufferViews`);
  if (skipped) console.log(`  skipped: ${skipped}`);
  console.log(`  ${ATTRIBUTION}`);
}

const isMain = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
  });
}

export {
  ATTRIBUTION,
  DEFAULT_BBOX,
  DEFAULT_OUT,
  buildingColour,
  buildBuildingMesh,
  buildGlb,
  buildModel,
  extractFeatures,
  fetchOverpass,
  makeProjection,
  normalisePolygons,
  openWay,
  overpassQuery,
  parseArgs,
  parseBbox,
  parseLength,
  parseOsmColour,
  resolveHeight,
  shadeHex,
  signedArea,
  stitchRings,
};
