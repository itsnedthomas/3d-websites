'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { SITE } from '@/lib/site';
import { createHall, type Hall } from '@/lib/hall/engine';
import { EVENTS, GUESTS, type EventKind, type Facts, type LoadAsset, type SeatInfo } from '@/lib/hall/types';

type Sent = { state: 'form' } | { state: 'sending' } | { state: 'sent' } | { state: 'failed'; message: string };
export type SendEnquiry = (enquiry: Record<string, unknown>) => Promise<void>;

const tone = (clear: number) => (clear >= 0.7 ? 'ok' : clear >= 0.4 ? 'mid' : 'low');
const percent = (n: number) => `${Math.round(n * 100)}%`;
const fromUrl = () => {
  const q = new URLSearchParams(location.search),
    event = EVENTS.find((e) => e.id === q.get('event'))?.id ?? 'wedding',
    n = Number(q.get('guests')) || GUESTS.start;
  return { event, guests: Math.min(GUESTS.max, Math.max(GUESTS.min, Math.round(n / GUESTS.step) * GUESTS.step)) };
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
    hall = useRef<Hall | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const [event, setEvent] = useState<EventKind>('wedding'),
    [guests, setGuests] = useState(GUESTS.start),
    [facts, setFacts] = useState<Facts | null>(null);
  const [best, setBest] = useState(false),
    [seat, setSeat] = useState<SeatInfo | null>(null),
    [hover, setHover] = useState<{ seat: SeatInfo; x: number; y: number } | null>(null);
  const [asking, setAsking] = useState(false),
    [sent, setSent] = useState<Sent>({ state: 'form' });

  useEffect(() => {
    const start = fromUrl();
    let gone = false;
    setEvent(start.event);
    setGuests(start.guests);
    createHall({
      element: stage.current!,
      load,
      ...start,
      onFacts: setFacts,
      onSeat: setSeat,
      onHover: (s, x, y) => setHover(s ? { seat: s, x, y } : null),
    })
      .then((h) => {
        if (gone) return h.dispose();
        hall.current = h;
        Object.assign(window, { __hall: h });
        setReady(true);
      })
      .catch((e: unknown) => {
        console.error(e);
        if (!gone) setError('The room could not load. Refresh the page, or try another browser.');
      });
    return () => {
      gone = true;
      hall.current?.dispose();
      hall.current = null;
    };
  }, [load]);
  useEffect(() => {
    if (ready && location.protocol !== 'file:') history.replaceState(null, '', `?event=${event}&guests=${guests}`);
  }, [ready, event, guests]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (asking) setAsking(false);
      else hall.current?.stand();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [asking]);

  const pick = (id: EventKind) => {
    setEvent(id);
    hall.current?.setEvent(id);
  };
  const count = (n: number) => {
    setGuests(n);
    hall.current?.setGuests(n);
  };
  const summary = facts
    ? [
        ['Event', EVENTS.find((e) => e.id === facts.event)!.label],
        ['Guests', facts.guests],
        ['Average Clear View', percent(facts.averageClear)],
        ...(facts.danceFloor === null ? [] : [['Dance Floor', facts.danceFloor ? 'Fits' : 'No Room']]),
      ]
    : [];
  const submit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      setSent({ state: 'sending' });
      try {
        await send({ name: f.get('name'), email: f.get('email'), date: f.get('date'), event, guests });
        setSent({ state: 'sent' });
      } catch (x) {
        setSent({ state: 'failed', message: x instanceof Error ? x.message : 'That did not send. Please try again.' });
      }
    },
    [event, guests, send],
  );

  return (
    <main className={`page ${event === 'cinema' ? 'dark' : ''} ${seat ? 'inside' : ''}`}>
      <div ref={stage} className="stage" />
      <header>
        <div className="mark">{SITE.name}</div>
        <button
          className="button primary"
          onClick={() => {
            setSent({ state: 'form' });
            setAsking(true);
          }}
        >
          Send This Layout
        </button>
      </header>
      {!seat && ready && !best && <p className="hint">Click any seat to see the view from it</p>}

      <div className="bar dock">
        <div className="segments" role="group" aria-label="Event">
          {EVENTS.map((e) => (
            <button key={e.id} aria-pressed={event === e.id} onClick={() => pick(e.id)}>
              {e.label}
            </button>
          ))}
        </div>
        <label>
          Guests{' '}
          <input
            type="range"
            min={GUESTS.min}
            max={GUESTS.max}
            step={GUESTS.step}
            value={guests}
            onChange={(e) => count(+e.target.value)}
          />
          <b>{guests}</b>
        </label>
        <button
          className="button"
          aria-pressed={best}
          onClick={() => {
            setBest(!best);
            hall.current?.setBest(!best);
          }}
        >
          Best Seats
        </button>
      </div>
      {best && !seat && facts && (
        <div className="bar above key">
          <span>
            <i className="ok" />
            Clear
          </span>
          <span>
            <i className="mid" />
            Partly Blocked
          </span>
          <span>
            <i className="low" />
            Mostly Blocked
          </span>
          <span>
            Average <b>{percent(facts.averageClear)}</b>
          </span>
        </div>
      )}
      {seat && (
        <div className="bar above seat">
          <b>
            {seat.group}, Seat {seat.number}
          </b>
          {seat.top ? (
            <span className="pill">Facing The Room</span>
          ) : (
            <>
              <span className="pill">{Math.round(seat.distance)} m</span>
              <span className={`pill ${tone(seat.clear)}`}>{percent(seat.clear)} Clear View</span>
            </>
          )}
          <button className="button" onClick={() => hall.current?.stand()}>
            Back To The Room
          </button>
        </div>
      )}
      {hover && !seat && (
        <div className="tip" style={{ transform: `translate(${Math.min(hover.x + 14, innerWidth - 230)}px, ${hover.y - 44}px)` }}>
          <b>{hover.seat.group}</b>
          <span className="pill">Seat {hover.seat.number}</span>
          {!hover.seat.top && <span className={`pill ${tone(hover.seat.clear)}`}>{percent(hover.seat.clear)} Clear</span>}
        </div>
      )}

      {asking && (
        <aside className="panel" aria-label="Send this layout">
          <button className="close" aria-label="Close" onClick={() => setAsking(false)}>
            &times;
          </button>
          <h2>{sent.state === 'sent' ? (demo ? 'What the venue receives' : 'Sent to the venue') : 'Your event'}</h2>
          <dl>
            {summary.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {sent.state === 'sent' ? (
            <p>{demo ? 'Demo only: nothing was sent.' : 'They have your date, your guest numbers and this exact layout.'}</p>
          ) : (
            <form onSubmit={submit}>
              <label>
                Your name
                <input name="name" required maxLength={80} autoComplete="name" />
              </label>
              <label>
                Your email
                <input name="email" type="email" required maxLength={120} autoComplete="email" />
              </label>
              <label>
                Your date
                <input name="date" type="date" required min={new Date().toISOString().slice(0, 10)} />
              </label>
              {sent.state === 'failed' && (
                <p className="problem" role="alert">
                  {sent.message}
                </p>
              )}
              <button className="button primary" disabled={sent.state === 'sending'}>
                {sent.state === 'sending' ? 'Sending' : 'Send To The Venue'}
              </button>
            </form>
          )}
        </aside>
      )}
      <div className={`loading ${ready ? 'gone' : ''}`}>{error || SITE.name}</div>
    </main>
  );
}
