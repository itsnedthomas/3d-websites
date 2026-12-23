import { notFound } from 'next/navigation';
import { listEnquiries } from '@/lib/enquiries';
import { SITE } from '@/lib/site';
import { TIMES } from '@/lib/hall/types';

export const dynamic = 'force-dynamic';
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** The restaurant's side. It has no sign-in yet, so it only opens on your own computer. */
export default async function Enquiries() {
  if (process.env.NODE_ENV === 'production') notFound();
  const all = await listEnquiries();
  return (
    <main className="inbox">
      <div className="mark">{SITE.name}</div>
      {all.length === 0 ? (
        <p>No requests yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>From</th>
              <th>When</th>
              <th>Table</th>
              <th>Party</th>
              <th>Note</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {all.map((e) => (
              <tr key={e.id}>
                <td>
                  <b>{e.name}</b>
                  <br />
                  {e.email}
                  <br />
                  {e.phone}
                </td>
                <td>
                  {day(e.date)}
                  <br />
                  {e.time}
                </td>
                <td>{e.table}</td>
                <td>{e.party}</td>
                <td>{e.note}</td>
                <td>
                  <a href={`/?light=${TIMES.lunch.includes(e.time) ? 'lunch' : 'evening'}&party=${e.party}&table=${e.table}`}>
                    See Table
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
