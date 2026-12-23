'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createHall, STOPS, type Hall } from '@/lib/hall/engine';
import { Walk } from './Walk';
import { SITE } from '@/lib/site';
import { TABLES } from '@/lib/hall/layouts';
import { LIGHTS, PARTY, TIMES, type LightKind, type LoadAsset } from '@/lib/hall/types';

type Sent =
  { state: 'form' } | { state: 'sending' } | { state: 'sent'; date: string; time: string } | { state: 'failed'; message: string };
export type SendEnquiry = (enquiry: Record<string, unknown>) => Promise<void>;

const people = (n: number) => `${n} ${n === 1 ? 'Person' : 'People'}`;
const longDate = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const place = (t: (typeof TABLES)[number]) =>
  t.toWindow < 3 ? 'Window Table' : t.toKitchen < 3 ? 'By The Kitchen' : `${t.toWindow.toFixed(0)} m From The Window`;
const fromUrl = () => {
  const q = new URLSearchParams(location.search),
    n = Number(q.get('party')) || PARTY.start,
    t = Number(q.get('table'));
  return {
    light: LIGHTS.find((l) => l.id === q.get('light'))?.id ?? 'lunch',
    party: Math.min(PARTY.max, Math.max(PARTY.min, Math.round(n))),
    table: TABLES[t - 1] ? t - 1 : null,
  };
};
const fetchAsset: LoadAsset = async (name) => {
  const r = await fetch(`/assets/${name}`);
  if (!r.ok) throw new Error(`Could not load ${name}`);
  return r.arrayBuffer();
};
const postEnquiry: SendEnquiry = async (enquiry) => {
  const r = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(enquiry),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? 'That did not send. Please try again.');
};

export function HallPage({
  load = fetchAsset,
  send = postEnquiry,
  demo = false,
}: {
  load?: LoadAsset;
  send?: SendEnquiry;
  demo?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null),
    hall = useRef<Hall | null>(null),
    labels = useRef<(HTMLButtonElement | null)[]>([]);
  const pages = useRef<HTMLDivElement>(null),
    inRoom = useRef(false);
  /** `room` is the open room at the end of the page, `over` is when the words at the top sit on something dark. */
  const [room, setRoom] = useState(false),
    [over, setOver] = useState(false);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const [light, setLight] = useState<LightKind>('lunch'),
    [party, setParty] = useState(PARTY.start);
  /** `sitting` is the table you are at now, `chosen` is the last one you sat at. */
  const [sitting, setSitting] = useState<number | null>(null),
    [chosen, setChosen] = useState<number | null>(null);
  const [asking, setAsking] = useState(false),
    [sent, setSent] = useState<Sent>({ state: 'form' });

  useEffect(() => {
    const start = fromUrl();
    let gone = false;
    if (start.table !== null) scrollTo(0, document.documentElement.scrollHeight);
    // each part of the page rests for as long as it is taller than the screen, and the camera moves between them
    const place = () => {
      const parts = [...pages.current!.children] as HTMLElement[],
        y = scrollY,
        h = innerHeight;
      for (let i = 0; i < parts.length; i++) {
        const from = parts[i].offsetTop,
          to = from + Math.max(0, parts[i].offsetHeight - h);
        if (y <= to) {
          if (y >= from || i === 0) return i;
          const last = parts[i - 1],
            left = last.offsetTop + Math.max(0, last.offsetHeight - h);
          return i - 1 + (y - left) / (from - left);
        }
      }
      return STOPS;
    };
    const onScroll = () => {
      const p = place();
      hall.current?.scrollTo(p);
      setOver(p > 0.42);
    };
    addEventListener('scroll', onScroll, { passive: true });
    // a new window size changes how long the page is, so stay in the room if you were in it
    const onResize = () => {
      if (inRoom.current) scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      onScroll();
    };
    addEventListener('resize', onResize);
    setLight(start.light);
    setParty(start.party);
    createHall({
      element: stage.current!,
      load,
      light: start.light,
      party: start.party,
      at: place(),
      onRoom: (open, l) => {
        inRoom.current = open;
        setRoom(open);
        if (open) setLight(l);
        else setAsking(false);
      },
      labels: () => labels.current,
      onTable: (t) => {
        setSitting(t);
        if (t !== null) setChosen(t);
      },
    })
      .then((h) => {
        if (gone) return h.dispose();
        hall.current = h;
        Object.assign(window, { __hall: h });
        setReady(true);
        onScroll();
        if (start.table !== null) h.sitAt(start.table);
      })
      .catch((e: unknown) => {
        console.error(e);
        if (!gone) setError('The room could not load. Refresh the page, or try another browser.');
      });
    return () => {
      gone = true;
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      hall.current?.dispose();
      hall.current = null;
    };
  }, [load]);
  useEffect(() => {
    if (ready && location.protocol !== 'file:')
      history.replaceState(
        null,
        '',
        room ? `?light=${light}&party=${party}${chosen === null ? '' : `&table=${chosen + 1}`}` : location.pathname,
      );
  }, [ready, room, light, party, chosen]);
  // the page stays still while you look around from a table
  useEffect(() => {
    if (sitting === null) return;
    const stay = (e: WheelEvent) => e.preventDefault();
    addEventListener('wheel', stay, { passive: false });
    return () => removeEventListener('wheel', stay);
  }, [sitting]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (asking) setAsking(false);
      else hall.current?.stand();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [asking]);

  const pick = (id: LightKind) => {
    setLight(id);
    hall.current?.setLight(id);
  };
  const count = (n: number) => {
    setParty(n);
    hall.current?.setParty(n);
  };
  const ask = () => {
    setSent({ state: 'form' });
    setAsking(true);
  };
  /** Goes straight to a part of the page, without walking past everything on the way. */
  const go = (stop: number) => {
    const part = pages.current!.children[stop] as HTMLElement;
    hall.current?.scrollTo(stop, !(room && stop === STOPS));
    scrollTo({ top: part.offsetTop, behavior: 'instant' });
  };
  const tryTable = (i: number) => {
    hall.current?.sitAt(i);
    scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  };
  const at = sitting === null ? null : TABLES[sitting],
    table = chosen === null ? null : TABLES[chosen],
    tooSmall = !!table && table.seats < party;
  const summary = [
    ['Table', table ? `Table ${table.number}, Seats ${table.seats}` : 'Not Chosen Yet'],
    ...(table ? [['Where', place(table)]] : []),
    ['Party', people(party)],
    ...(sent.state === 'sent'
      ? [
          ['Date', longDate(sent.date)],
          ['Time', sent.time],
        ]
      : []),
  ];
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!table || tooSmall) return;
    const f = new FormData(e.currentTarget),
      date = String(f.get('date')),
      time = String(f.get('time'));
    setSent({ state: 'sending' });
    try {
      await send({
        name: f.get('name'),
        email: f.get('email'),
        phone: f.get('phone'),
        note: f.get('note'),
        date,
        time,
        table: table.number,
        party,
      });
      setSent({ state: 'sent', date, time });
    } catch (x) {
      setSent({ state: 'failed', message: x instanceof Error ? x.message : 'That did not send. Please try again.' });
    }
  };

  return (
    <main
      className={`page ${(room ? light === 'evening' || at : over) ? 'dark' : ''} ${room ? 'room' : ''} ${at ? 'inside' : ''}`}
    >
      <div ref={stage} className="stage" />
      {TABLES.map((t, i) => (
        <button
          key={t.number}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className={`badge ${t.seats < party ? 'small' : ''}`}
          aria-label={`Sit at table ${t.number}, seats ${t.seats}, ${place(t)}`}
          tabIndex={at || !room ? -1 : 0}
          onClick={() => hall.current?.sitAt(i)}
        >
          {t.number}
          <span>{t.seats < party ? `Seats ${t.seats}, Too Small` : `Seats ${t.seats}, ${place(t)}`}</span>
        </button>
      ))}
      <header>
        <nav aria-label="Main">
          <a href="#menu" onClick={(e) => (e.preventDefault(), go(2))}>
            Menu
          </a>
          <a href="#find-us" onClick={(e) => (e.preventDefault(), go(4))}>
            Find Us
          </a>
        </nav>
        <a className="mark" href="#top" onClick={(e) => (e.preventDefault(), go(0))}>
          {SITE.name}
        </a>
        <button className="button primary" onClick={room ? ask : () => go(STOPS)}>
          {room ? 'Request A Table' : 'Book A Table'}
        </button>
      </header>
      <Walk ref={pages} onTable={tryTable} />
      {room && !at && ready && (
        <p className="hint">Click a table to see what it is like to sit there. The people are just for atmosphere</p>
      )}

      <div className="bar dock" inert={!room}>
        <div className="segments" role="group" aria-label="Time of day">
          {LIGHTS.map((l) => (
            <button key={l.id} aria-pressed={light === l.id} onClick={() => pick(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
        <label>
          Party Of{' '}
          <input type="range" min={PARTY.min} max={PARTY.max} step={1} value={party} onChange={(e) => count(+e.target.value)} />
          <b>{party}</b>
        </label>
      </div>
      {at && (
        <div className="bar above seat">
          <b>Table {at.number}</b>
          <span className="pill ok">{place(at)}</span>
          {at.seats < party ? (
            <span className="pill low">Too Small For {party}</span>
          ) : (
            <span className="pill">Seats {at.seats}</span>
          )}
          <button className="button" onClick={() => hall.current?.otherSide()}>
            Other Side
          </button>
          <button className="button" onClick={() => hall.current?.stand()}>
            Back To The Room
          </button>
        </div>
      )}

      {asking && (
        <aside className="panel" aria-label="Request a table">
          <button className="close" aria-label="Close" onClick={() => setAsking(false)}>
            &times;
          </button>
          <h2>{sent.state === 'sent' ? (demo ? 'What the restaurant receives' : 'Request sent') : 'Request a table'}</h2>
          <dl>
            {summary.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {sent.state === 'sent' ? (
            <p>
              {demo
                ? 'Demo only: nothing was sent.'
                : 'This is a request, not a confirmed booking. We will email you to confirm.'}
            </p>
          ) : !table ? (
            <p>Click a table in the room first, then come back here.</p>
          ) : tooSmall ? (
            <p className="problem" role="alert">
              Table {table.number} seats {table.seats}. Choose a bigger table, or a smaller party.
            </p>
          ) : (
            <form onSubmit={submit}>
              <div className="pair">
                <label>
                  Date
                  <input name="date" type="date" min={today()} required />
                </label>
                <label>
                  Time
                  <select name="time" key={light} defaultValue={TIMES[light][2]}>
                    {TIMES[light].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Your name
                <input name="name" required maxLength={80} autoComplete="name" />
              </label>
              <label>
                Your email
                <input name="email" type="email" required maxLength={120} autoComplete="email" />
              </label>
              <label>
                Your phone
                <input name="phone" type="tel" required maxLength={30} autoComplete="tel" />
              </label>
              <label>
                Allergies, or anything else (optional)
                <input name="note" maxLength={300} />
              </label>
              {sent.state === 'failed' && (
                <p className="problem" role="alert">
                  {sent.message}
                </p>
              )}
              <button className="button primary" disabled={sent.state === 'sending'}>
                {sent.state === 'sending' ? 'Sending' : `Request Table ${table.number}`}
              </button>
            </form>
          )}
        </aside>
      )}
      <div className={`loading ${ready ? 'gone' : ''}`}>{error || SITE.name}</div>
    </main>
  );
}
