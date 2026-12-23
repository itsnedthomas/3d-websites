import type { Seat, Table } from './types';

/* Metres. The kitchen is at negative Z, the street windows are at positive Z. */
export const HALL = { width: 7, length: 14, height: 3.2 };
export const KITCHEN = -HALL.length / 2;
export const STREET = HALL.length / 2;
/** The counter between the kitchen and the room. */
export const PASS = { z: -4.4, from: -3.5, to: 1.9, depth: 0.6 };
export const EYE = 1.22;
export const TOP = { depth: 0.8, height: 0.747 };
const CHAIR = 0.69;

/** Fours down the left wall, twos down the middle and the right wall: 5 x 4 + 9 x 2 = 38 seats. */
export const TABLES: Table[] = [
  ...[5.2, 3.2, 1.2, -0.8, -2.8].map((z, i) => ({ x: -2.7, z, seats: 4 as const, width: 1.3, shown: [4, 3, 0, 4, 2][i] })),
  ...[4.2, 2.2, 0.2, -1.8].map((z, i) => ({ x: 0.35, z, seats: 2 as const, width: 0.75, shown: [2, 0, 2, 2][i] })),
  ...[5.2, 3.2, 1.2, -0.8, -2.8].map((z, i) => ({ x: 3, z, seats: 2 as const, width: 0.75, shown: [0, 2, 2, 0, 2][i] })),
].map((t, i) => ({ ...t, number: i + 1, toWindow: STREET - t.z, toKitchen: t.z - PASS.z }));

export const SEATS: Seat[] = TABLES.flatMap((t, table) =>
  Array.from({ length: t.seats }, (_, place) => {
    const across = t.seats === 4 ? place >> 1 : place,
      side = across ? 1 : -1,
      x = t.x + (t.seats === 4 ? (place % 2 ? 0.32 : -0.32) : 0);
    // fill opposite pairs first, so nobody faces an empty chair
    const order = t.seats === 4 ? [0, 2, 1, 3][place] : place;
    return { x, z: t.z + side * CHAIR, angle: side > 0 ? Math.PI : 0, table, place, shown: order < t.shown };
  }),
);
export const seatOf = (table: number, place: number) => SEATS.findIndex((s) => s.table === table && s.place === place);
/** Who sits with you: first the person opposite, then the person beside you. */
export const companions = (i: number) => {
  const s = SEATS[i];
  return (TABLES[s.table].seats === 4 ? [s.place ^ 2, s.place ^ 1, s.place ^ 3] : [s.place ^ 1]).map((p) => seatOf(s.table, p));
};
