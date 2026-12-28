#!/usr/bin/env node
// Export OSM building footprints for Downtown Vancouver as GeoJSON (WGS 84),
// ready for tools/van-buildings/lidar/build.py. Reuses the Overpass fetch and
// geometry helpers from ../lift.mjs.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildingColour,
  fetchOverpass,
  openWay,
  parseOsmColour,
  shadeHex,
  stitchRings,
} from '../lift.mjs';

const DEFAULT_BBOX = { south: 49.274, west: -123.146, north: 49.296, east: -123.095 };
const DEFAULT_OUT = new URL('./footprints-downtown.geojson', import.meta.url).pathname;

function parseBbox(text) {
  const [south, west, north, east] = String(text).split(',').map((n) => Number(n.trim()));
  if ([south, west, north, east].some((n) => !Number.isFinite(n))) {
    throw new Error('--bbox needs four numbers: south,west,north,east');
  }
  return { south, west, north, east };
}

function parseArgs(argv) {
  const opts = { bbox: { ...DEFAULT_BBOX }, out: DEFAULT_OUT, input: null, saveJson: null, endpoints: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    const eq = raw.startsWith('--') ? raw.indexOf('=') : -1;
    const key = eq >= 0 ? raw.slice(0, eq) : raw;
    const inline = eq >= 0 ? raw.slice(eq + 1) : null;
    const value = () => (inline != null ? inline : argv[++i]);
    switch (key) {
      case '--bbox': opts.bbox = parseBbox(value()); break;
      case '--out': opts.out = path.resolve(value()); break;
      case '--input': opts.input = path.resolve(value()); break;
      case '--save-json': opts.saveJson = path.resolve(value()); break;
      case '--endpoint': opts.endpoints.push(value()); break;
      case '--help': case '-h': opts.help = true; break;
      default: throw new Error(`Unknown option: ${raw}`);
    }
  }
  return opts;
}

function pointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    if ((a.lat > lat) !== (b.lat > lat)
      && lon < ((b.lon - a.lon) * (lat - a.lat)) / (b.lat - a.lat) + a.lon) {
      inside = !inside;
    }
  }
  return inside;
}

function ringToCoords(ring) {
  return [...ring, ring[0]].map((p) => [Number(p.lon.toFixed(7)), Number(p.lat.toFixed(7))]);
}

function feature(osm, name, tags, outer, holes) {
  const color = buildingColour(tags);
  const roofColour = parseOsmColour(tags['roof:colour']) ?? shadeHex(color, 0.9);
  return {
    type: 'Feature',
    properties: {
      osm,
      name: name || null,
      building: tags.building || null,
      color,
      roof_color: roofColour,
      'addr:housenumber': tags['addr:housenumber'] || null,
      'addr:street': tags['addr:street'] || null,
      wikidata: tags.wikidata || null,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [ringToCoords(outer), ...holes.map(ringToCoords)],
    },
  };
}

function buildFeatures(elements) {
  const features = [];
  for (const el of elements) {
    if (!el?.tags || (el.type !== 'way' && el.type !== 'relation')) continue;

    if (el.type === 'way') {
      const ring = openWay(el.geometry);
      if (ring.length < 3) continue;
      features.push(feature(`way/${el.id}`, el.tags.name, el.tags, ring, []));
      continue;
    }

    const members = (el.members || []).filter((m) => m.type === 'way' && Array.isArray(m.geometry));
    const outerRings = stitchRings(members.filter((m) => m.role === 'outer' || !m.role).map((m) => m.geometry));
    const innerRings = stitchRings(members.filter((m) => m.role === 'inner').map((m) => m.geometry));
    if (outerRings.length === 0) continue;

    for (const outer of outerRings) {
      const holes = innerRings.filter((h) => h.length >= 3 && pointInRing(h[0].lon, h[0].lat, outer));
      features.push(feature(`relation/${el.id}`, el.tags.name, el.tags, outer, holes));
    }
  }
  return features;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  if (opts.help) {
    process.stdout.write('Usage: node tools/van-buildings/lidar/footprints.mjs [--bbox S,W,N,E] [--out f.geojson]\n');
    return;
  }

  let response;
  if (opts.input) {
    response = await readFileJson(opts.input);
  } else {
    response = await fetchOverpass(opts.bbox, { ...opts, levelHeight: 3.2, defaultHeight: 8 });
    if (opts.saveJson) await writeFile(opts.saveJson, JSON.stringify(response));
  }

  const features = buildFeatures(response.elements || []);
  const fc = { type: 'FeatureCollection', features };
  await writeFile(opts.out, JSON.stringify(fc));
  console.log(`Wrote ${features.length} footprints to ${opts.out}`);
  console.log('© OpenStreetMap contributors, ODbL 1.0');
}

const readFileJson = (p) => readFile(p, 'utf8').then(JSON.parse);

const isMain = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
  });
}

export { buildFeatures, feature, parseArgs, parseBbox };
