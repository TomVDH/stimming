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
