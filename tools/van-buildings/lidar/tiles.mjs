#!/usr/bin/env node
// List City of Vancouver LiDAR 2022 tiles overlapping a bounding box.
//
// The dataset is a table of 181 one-kilometre tiles (each a zipped LAS file)
// covering the City of Vancouver and UBC Endowment Lands. This script queries
// the Open Data portal for the tile index and prints the tiles whose extents
// overlap your area, plus the download URL for each.
//
// The download host sits behind Cloudflare bot protection, so the URLs are for
// opening in a browser, not for curl. See README.md in this folder.

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const API = 'https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/lidar-2022/records';
const DEFAULT_BBOX = { south: 49.274, west: -123.146, north: 49.296, east: -123.095 };
const HERE = path.dirname(fileURLToPath(import.meta.url));

function parseBbox(text) {
  const [south, west, north, east] = String(text).split(',').map((n) => Number(n.trim()));
  if ([south, west, north, east].some((n) => !Number.isFinite(n))) {
    throw new Error('--bbox needs four numbers: south,west,north,east');
  }
  return { south, west, north, east };
}

function parseArgs(argv) {
  const opts = { bbox: { ...DEFAULT_BBOX }, out: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    const eq = raw.startsWith('--') ? raw.indexOf('=') : -1;
    const key = eq >= 0 ? raw.slice(0, eq) : raw;
    const inline = eq >= 0 ? raw.slice(eq + 1) : null;
    const value = () => (inline != null ? inline : argv[++i]);
    switch (key) {
      case '--bbox': opts.bbox = parseBbox(value()); break;
      case '--out': opts.out = path.resolve(value()); break;
      case '--help': case '-h': opts.help = true; break;
      default: throw new Error(`Unknown option: ${raw}`);
    }
  }
  return opts;
}

async function fetchTiles() {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const url = `${API}?limit=100&offset=${offset}&select=name,lidar_url,geom`;
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`Open Data API HTTP ${response.status}`);
    const data = await response.json();
    const results = data.results || [];
    all.push(...results);
    if (all.length >= (data.total_count || 0)) break;
  }
  return all;
}

function tileExtent(tile) {
  const ring = tile.geom?.geometry?.coordinates?.[0] || [];
  const lats = ring.map((p) => p[1]);
  const lons = ring.map((p) => p[0]);
  return {
    west: Math.min(...lons), south: Math.min(...lats),
    east: Math.max(...lons), north: Math.max(...lats),
  };
}

function overlaps(t, bbox) {
  return !(t.north <= bbox.south || t.south >= bbox.north || t.east <= bbox.west || t.west >= bbox.east);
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
    process.stdout.write('Usage: node tools/van-buildings/lidar/tiles.mjs [--bbox S,W,N,E] [--out tiles.json]\n');
    return;
  }

  const tiles = (await fetchTiles())
    .map((t) => ({ name: t.name, url: t.lidar_url, ...tileExtent(t) }))
    .filter((t) => overlaps(t, opts.bbox))
    .sort((a, b) => (a.north === b.north ? a.west - b.west : b.north - a.north));

  console.log(`${tiles.length} LiDAR 2022 tile(s) overlap the area`);
  for (const t of tiles) {
    console.log(`${t.name}.zip  ${t.url}`);
    console.log(`    lat ${t.south.toFixed(4)}..${t.north.toFixed(4)}  lon ${t.west.toFixed(4)}..${t.east.toFixed(4)}`);
  }
  console.log('\nOpen each URL in a browser to download the zip; the host blocks scripted downloads.');
  console.log('Data: City of Vancouver, Open Government Licence - Vancouver.');

  if (opts.out) {
    await writeFile(opts.out, JSON.stringify(tiles, null, 2) + '\n');
    console.log(`Wrote ${opts.out}`);
  }
}

const isMain = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    console.error(error.stack || error.message || String(error));
    process.exitCode = 1;
  });
}

export { DEFAULT_BBOX, fetchTiles, parseArgs, parseBbox, tileExtent, overlaps };
