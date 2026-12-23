/** What people can ask for. Neither changes the room. */
export type Plan = 'day' | 'month';
export const PLANS: { id: Plan; label: string }[] = [
  { id: 'day', label: 'Day Pass' },
  { id: 'month', label: 'Monthly' },
];
/** Open 8 till 6. The slider moves the sun between these two hours. */
export const HOURS = { open: 8, close: 18, start: 10 };
/** 13.5 becomes 13:30 */
export const clock = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
/** Monday to Friday. `date` is like 2027-01-04. */
export const isWeekday = (date: string) => ![0, 6].includes(new Date(`${date}T12:00Z`).getUTCDay());

export interface Desk {
  number: number;
  /** The middle of the desk top. */ x: number;
  z: number;
  /** Looking out at the street, or back into the room. */ facesWindow: boolean;
  /** Metres. */ toWindow: number;
  toCoffee: number;
  /** Someone sits there, for atmosphere. */ shown: boolean;
}
export interface Seat {
  x: number;
  z: number;
  /** Which way the person faces, in radians. */ angle: number;
}

/** Loads a model file by name. The app fetches it, the portable page has it built in. */
export type LoadAsset = (name: string) => Promise<ArrayBuffer>;
