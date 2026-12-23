import { notFound } from 'next/navigation';
import { listEnquiries } from '@/lib/enquiries';
import { PLANS } from '@/lib/hall/types';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** The owner's side. It has no sign-in yet, so it only opens on your own computer. */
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
              <th>Day</th>
              <th>Desk</th>
              <th>Plan</th>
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
                <td>{day(e.date)}</td>
                <td>{e.desk}</td>
                <td>{PLANS.find((p) => p.id === e.plan)?.label}</td>
                <td>{e.note}</td>
                <td>
                  <a href={`/?plan=${e.plan}&desk=${e.desk}`}>See Desk</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
