import { notFound } from 'next/navigation';
import { listEnquiries } from '@/lib/enquiries';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** The venue's side. It has no sign-in yet, so it only opens on your own computer. */
export default async function Enquiries() {
  if (process.env.NODE_ENV === 'production') notFound();
  const all = await listEnquiries();
  return (
    <main className="inbox">
      <div className="mark">{SITE.name}</div>
      {all.length === 0 ? (
        <p>No enquiries yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>From</th>
              <th>Event</th>
              <th>Date</th>
              <th>Guests</th>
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
                </td>
                <td>{e.event[0].toUpperCase() + e.event.slice(1)}</td>
                <td>{day(e.date)}</td>
                <td>{e.guests}</td>
                <td>
                  <a href={`/?event=${e.event}&guests=${e.guests}`}>Open Layout</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
