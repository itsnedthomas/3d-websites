export type EventKind = 'wedding' | 'cinema' | 'conference';
export const EVENTS: { id: EventKind; label: string }[] = [
  { id: 'wedding', label: 'Wedding' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'conference', label: 'Conference' },
];
export const GUESTS = { min: 40, max: 104, step: 8, start: 80 };

/** One seat, and how much of the stage you can see from it. */
export interface Seat {
  x: number;
  y: number;
  z: number;
  /** Which way the person faces, in radians. */
  angle: number;
  group: string;
  number: number;
  /** The seat appears once there are at least this many guests. */
  from: number;
  top: boolean;
  clear: number;
  distance: number;
}
export interface SeatInfo {
  group: string;
  number: number;
  top: boolean;
  clear: number;
  distance: number;
}
export interface Facts {
  event: EventKind;
  guests: number;
  averageClear: number;
  danceFloor: boolean | null;
}

/** Loads a model file by name. The app fetches it, the portable page has it built in. */
export type LoadAsset = (name: string) => Promise<ArrayBuffer>;
