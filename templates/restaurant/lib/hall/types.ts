/** The same room at two times of day. Nothing moves between them, only the light. */
export type LightKind = 'lunch' | 'evening';
export const LIGHTS: { id: LightKind; label: string }[] = [
  { id: 'lunch', label: 'Lunch' },
  { id: 'evening', label: 'Evening' },
];
/** The biggest table seats four. */
export const PARTY = { min: 1, max: 4, start: 2 };
/** Made up until the restaurant gives its real hours. */
export const TIMES: Record<LightKind, string[]> = {
  lunch: ['12:00', '12:30', '13:00', '13:30', '14:00'],
  evening: ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30'],
};

export interface Table {
  number: number;
  x: number;
  z: number;
  seats: 2 | 4;
  width: number;
  /** People shown there, for atmosphere. */ shown: number;
  toWindow: number;
  toKitchen: number;
}
export interface Seat {
  x: number;
  z: number;
  /** Which way the person faces, in radians. */ angle: number;
  table: number;
  place: number;
  shown: boolean;
}

/** Loads a model file by name. The app fetches it, the portable page has it built in. */
export type LoadAsset = (name: string) => Promise<ArrayBuffer>;
