import type { EventKind, Seat } from './types';
import { GUESTS } from './types';

export const HALL = { width: 17, length: 26, height: 5.6 };
export const FRONT = -HALL.length / 2;
export const SCREEN = { width: 10.4, height: 10.4 / 2.39, y: 2.72 };
export const EYE = 1.22;

export interface Table {
  x: number;
  z: number;
  from: number;
  long?: number;
}
export interface Step {
  y: number;
  z: number;
  from: number;
}
export interface Layout {
  seats: Seat[];
  tables: Table[];
  steps: Step[];
}

/** What people are there to look at, in each setup. */
export const FOCUS: Record<EventKind, { x: number; y: number; z: number; w: number; h: number }> = {
  wedding: { x: 0, y: 1.15, z: -10.6, w: 3, h: 0.7 },
  cinema: { x: 0, y: SCREEN.y - 0.1, z: FRONT + 0.5, w: SCREEN.width * 0.92, h: SCREEN.height * 0.9 },
  conference: { x: 0, y: SCREEN.y - 0.1, z: FRONT + 0.5, w: SCREEN.width * 0.92, h: SCREEN.height * 0.9 },
};

/** The dance floor fits behind three rows of tables, and not behind four. */
export const DANCE = { z: 8.2, width: 6, depth: 4, upTo: 80 };

/**
 * Every seat has a fixed place, and joins once there are enough guests.
 * So adding guests only ever adds at the back: nobody already seated moves.
 */
export function plan(event: EventKind): Layout {
  const seats: Seat[] = [],
    tables: Table[] = [],
    steps: Step[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    lookX: number,
    lookZ: number,
    group: string,
    number: number,
    from: number,
    top = false,
  ) => seats.push({ x, y, z, angle: Math.atan2(lookX - x, lookZ - z), group, number, from, top, clear: 1, distance: 0 });

  if (event === 'wedding') {
    tables.push({ x: 0, z: -9.9, from: 0, long: 5.9 });
    for (let i = 0; i < 8; i++) add((i - 3.5) * 0.72, 0, -10.62, (i - 3.5) * 0.72, 0, 'Top Table', i + 1, 0, true);
    const columns = [0, -4.9, 4.9];
    for (let t = 0; 8 + (t + 1) * 8 <= GUESTS.max; t++) {
      const x = columns[t % 3],
        z = -6 + Math.floor(t / 3) * 4.15,
        from = 8 + t * 8;
      tables.push({ x, z, from: from + 1 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        add(x + Math.cos(a) * 1.3, 0, z + Math.sin(a) * 1.3, x, z, `Table ${t + 1}`, i + 1, from + i + 1);
      }
    }
  } else {
    const cinema = event === 'cinema';
    const perRow = cinema ? 12 : 14,
      aisle = cinema ? 0.95 : 1,
      gap = cinema ? 0.95 : 0.66,
      firstZ = cinema ? -4.6 : -5.2,
      depth = cinema ? 1.72 : 1.28;
    for (let n = 0; n < GUESTS.max; n++) {
      const row = Math.floor(n / perRow),
        place = n % perRow;
      const side = place % 2 ? 1 : -1,
        out = Math.floor(place / 2);
      const x = side * (aisle + out * gap),
        y = cinema ? row * 0.27 : 0,
        z = firstZ + row * depth;
      const number = side < 0 ? perRow / 2 - out : perRow / 2 + 1 + out;
      add(x, y, z, cinema ? 0 : x * 0.75, cinema ? -40 : -11, `Row ${String.fromCharCode(65 + row)}`, number, n + 1);
      if (cinema && place === 0) steps.push({ y, z, from: n + 1 });
    }
  }
  return { seats, tables, steps };
}

/** For every occupied seat, how much of the stage is not hidden by someone's head or shoulders. */
export function measureViews(seats: Seat[], event: EventKind, guests: number) {
  const focus = FOCUS[event],
    present = seats.filter((s) => s.from <= guests),
    others = present.filter((s) => !s.top);
  for (const seat of present) {
    if (seat.top) {
      seat.clear = 1;
      seat.distance = 0;
      continue;
    }
    const ey = seat.y + EYE;
    let open = 0,
      total = 0;
    for (let a = 0; a < 9; a++)
      for (let b = 0; b < 4; b++) {
        const dx = focus.x + (a / 8 - 0.5) * focus.w - seat.x,
          dy = focus.y + (b / 3 - 0.5) * focus.h - ey,
          dz = focus.z - seat.z;
        const length = Math.hypot(dx, dy, dz);
        const blocked = others.some((o) => {
          if (o === seat) return false;
          const ox = o.x - seat.x,
            oz = o.z - seat.z,
            along = (ox * dx + (o.y + 1.2 - ey) * dy + oz * dz) / length;
          if (along < 0.35 || along > length) return false;
          const k = along / length,
            aside = Math.hypot(ox - dx * k, oz - dz * k),
            height = ey + dy * k - o.y;
          if (height > 1.06) return height < 1.33 && aside < 0.115;
          return height > 0.5 && aside < 0.24;
        });
        total++;
        if (!blocked) open++;
      }
    seat.clear = open / total;
    seat.distance = Math.hypot(focus.x - seat.x, focus.z - seat.z);
  }
}
