// The shapes of the route files the bake writes.

// route.json: the line's length, the map's size, the stations and the named places.
export interface RouteMeta {
  // Route length in metres.
  L: number;
  // Map columns along the line.
  NS: number;
  // Map rows across the line.
  NT: number;
  // Row spacing growth: row j sits 8 j + b j² metres out.
  b: number;
  // Station name and route metres.
  stations: [string, number][];
  // Route metres, metres out, kind, name.
  places: [number, number, string, string][];
  // Aerial map columns, near and far; absent, the loader uses 5 m and 10 m columns.
  aer?: [number, number];
  // The building records' route-metre step; absent, 1.2 m.
  bs?: number;
  // Cities along the line, from and to in route metres.
  cities?: [number, number][];
  // A city's extra blocks start at this record.
  cityAt?: number;
}

// tunnels.json: start and end in route metres, and the name.
export type Tunnel = [number, number, string];

// line.json: rail bridges, roads over the line and the curvature.
export interface LineData {
  // Start and end in route metres, kind, name.
  rail: [number, number, number, string][];
  // Centre in route metres, width, skew, class.
  over: [number, number, number, number][];
  // Curvature in 1 / m, one sample every ds metres.
  curve: { ds: number; k: number[] };
}

// One aerial map: RGBA bytes, width and height.
export interface Aerial {
  px: Uint8Array<ArrayBuffer>;
  w: number;
  h: number;
}

// ride.json: what the engine needs to know about this line, by hand.
export interface RidePack {
  // Scenic bookmarks, in route metres.
  views?: [string, number][];
  // Display names for stations whose map name is long.
  names: Record<string, string>;
  // The terminus at route metre 0: the hall, the yard, the throat.
  terminus: string;
  // The far end; the train always stops there.
  end: string;
  // The start in route metres, at speed.
  start: number;
  // Town stations and rural halts; all others are villages.
  major: string[];
  halts: string[];
  // The three stretches: big lake to plain, plain to mountain lake.
  // Each entry is a station and metres past it.
  stretches: [string, number][];
  // The dense city field round the terminus, in route metres.
  city: { from: number; to: number; lights: number; reach: number };
  // Cities along the line, in route metres: their light warms the night sky.
  // glow scales it; 1 is a capital.
  cities?: { from: number; to: number; glow: number }[];
  // Far-shore lights by sector: up to metre, share lit, tone, hillside share.
  // The last sector has no end (null).
  sectors: [number | null, number, 'white' | 'warm' | 'sodium', number][];
  // The motorway's lit stretch in route metres.
  motorway: [number, number];
  // More lit stretches, where only the mapped motorway's own lamps burn.
  motorwayLit?: [number, number][];
  // A car ferry across the lake, past a station; null for none.
  ferry: { station: string; offset: number } | null;
  // A few lights across the water, at a station or a fixed metre; null for none.
  farLights: { station: string; at: number } | null;
  // The sound clips' folder, relative to the page; absent, 'sound/'.
  sound?: string;
  // Stop chances per lap by station kind; absent, 0.4, 0.12 and 0.2.
  stops?: { major: number; halt: number; other: number };
  // True when the line has walls.json: noise walls in 4 m sections.
  walls?: boolean;
  // True when the line has gantries.json: sign gantries over the roads.
  gantries?: boolean;
  // Stations under a train shed: an iron and glass vault over the platform.
  sheds?: string[];
  // Underground stations: a concrete hall round the platform, lit at any hour.
  underground?: string[];
  // Train liveries along the line: from a route metre on, 'swiss', 'ns' or 'sncb'.
  liveries?: [number, string][];
  // The railway whose mark the pane carries: 'ns', 'nmbs'; absent, the Swiss one.
  train?: string;
  // True for piers under the long rail bridges.
  piers?: boolean;
  // True when the line has trench.json: concrete walls where the track runs in a cutting.
  trench?: boolean;
}
