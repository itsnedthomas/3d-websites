import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { TABLES } from './hall/layouts';
import { PARTY, TIMES } from './hall/types';

export const Enquiry = z
  .object({
    name: z.string().trim().min(1, 'Please add your name.').max(80),
    email: z.email('Please check your email address.').max(120),
    date: z.iso.date('Please choose a date.'),
    time: z.enum([...TIMES.lunch, ...TIMES.evening] as [string, ...string[]], 'Please choose a time.'),
    phone: z.string().trim().min(6, 'Please check your phone number.').max(30),
    note: z.string().trim().max(300).default(''),
    table: z.number().int().min(1).max(TABLES.length),
    party: z.number().int().min(PARTY.min).max(PARTY.max),
  })
  .refine((e) => e.date >= new Date(Date.now() - 864e5).toISOString().slice(0, 10), 'Please choose a date that has not passed.')
  .refine((e) => TABLES[e.table - 1].seats >= e.party, 'That table is too small for your party.');
export type SavedEnquiry = z.infer<typeof Enquiry> & { id: string; receivedAt: string };

/* Saved in a file on this computer, which is right for trying it out.
   Before going live, swap these two functions for a database or an email to the restaurant. */
const FILE = path.join(process.cwd(), 'data', 'enquiries.json');
export const listEnquiries = async (): Promise<SavedEnquiry[]> => {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
};
let queue: Promise<unknown> = Promise.resolve();
export function saveEnquiry(enquiry: z.infer<typeof Enquiry>) {
  const next = queue.then(async () => {
    const all = await listEnquiries();
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(
      FILE,
      JSON.stringify([{ ...enquiry, id: crypto.randomUUID(), receivedAt: new Date().toISOString() }, ...all], null, 2),
    );
  });
  queue = next.catch(() => {});
  return next;
}
