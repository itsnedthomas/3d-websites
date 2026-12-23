import type { Desk, Seat } from './types';

/* Metres. The meeting room and coffee bar are at negative Z, the street windows are at positive Z. */
export const HALL = { width: 9, length: 14, height: 3.4 };
export const BACK = -HALL.length / 2;
export const STREET = HALL.length / 2;
/** The glass room fills the back left corner. `x` is its side wall and `z` its front wall. */
export const MEETING = { x: 0.3, z: -3.7, middle: { x: -2.1, z: -5.35 }, table: { width: 2.5, depth: 1.1 } };
/** The coffee bar fills the back right corner. */
export const BAR = { z: -5.1, from: 1.35, to: 4.25, depth: 0.6 };
export const EYE = 1.22;
export const TOP = { width: 1.38, depth: 0.69, height: 0.74 };
const CHAIR = 0.95;

/** Three rows of eight: four desks either side of the aisle, in pairs that face each other. 3 x 8 = 24. */
const ROWS = [4.55, 1.45, -1.65],
  ACROSS = [-3.45, -2.05, 2.05, 3.45];
const TAKEN = [1, 2, 4, 5, 8, 10, 11, 13, 16, 18, 19, 21, 23, 24];
export const DESKS: Desk[] = ROWS.flatMap((row) =>
  // the side nearest the street looks back into the room, the other side looks out at the street
  [1, -1].flatMap((side) => ACROSS.map((x) => ({ x, z: row + side * 0.35, row, facesWindow: side < 0 }))),
).map(({ x, z, facesWindow }, i) => ({
  number: i + 1,
  x,
  z,
  facesWindow,
  toWindow: STREET - z,
  toCoffee: Math.hypot(Math.max(BAR.from - x, 0), z - BAR.z),
  shown: TAKEN.includes(i + 1),
}));
/** One seat for each desk, in the same order. */
export const SEATS: Seat[] = DESKS.map((d) => ({
  x: d.x,
  z: d.z + (d.facesWindow ? -1 : 1) * (CHAIR - 0.35),
  angle: d.facesWindow ? 0 : Math.PI,
}));
/** Six round the meeting table, three a side. The first four are taken. */
export const MEETING_SEATS: Seat[] = [
  [-0.75, 1],
  [0, -1],
  [0.75, 1],
  [-0.75, -1],
  [0, 1],
  [0.75, -1],
].map(([x, side]) => ({ x: MEETING.middle.x + x, z: MEETING.middle.z + side * 0.82, angle: side > 0 ? Math.PI : 0 }));
