// What a sign shows and where it hangs or stands, for any place. Pure: no three.js here. scene/boards.ts draws them.

/** What a board shows, from left to right as its reader sees it. A number is written out. */
export type Mark = 'left' | 'right' | 'up' | 'down' | 'train' | 'tram' | 'bus' | 'bike' | 'stairs' | number;
/** A board: its middle, the way that it looks, its size, and its marks. back holds the marks on its other side. hang is the ceiling that its rods reach. */
export interface Board { x: number; y: number; z: number; dx: number; dz: number; wide: number; high: number; marks: Mark[]; back?: Mark[]; hang: number }
/** A dark screen with lines of light: its middle, the way that it looks, and its size. rows is the count of its lines. */
export interface Screen { x: number; y: number; z: number; dx: number; dz: number; wide: number; high: number; rows: number; hang: number }
/** A sign on a post beside a road: what it shows, its foot, and the way that it looks. */
export interface RoadSign { kind: 'crossing' | 'closed' | 'cycle' | 'stop'; x: number; z: number; dx: number; dz: number }
