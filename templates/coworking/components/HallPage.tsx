'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createHall, STOPS, type Hall } from '@/lib/hall/engine';
import { Walk } from './Walk';
import { SITE } from '@/lib/site';
import { DESKS } from '@/lib/hall/layouts';
import { clock, HOURS, isWeekday, PLANS, type LoadAsset, type Plan } from '@/lib/hall/types';

type Sent = { state: 'form' } | { state: 'sending' } | { state: 'sent'; date: string } | { state: 'failed'; message: string };
export type SendEnquiry = (enquiry: Record<string, unknown>) => Promise<void>;

const longDate = (d: string) =>
  new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const fromWindow = (d: (typeof DESKS)[number]) => `${d.toWindow.toFixed(1)} m From The Window`;
const faces = (d: (typeof DESKS)[number]) => (d.facesWindow ? 'Faces The Street' : 'Faces The Room');
const planName = (p: Plan) => PLANS.find((x) => x.id === p)!.label;
const fromUrl = () => {
  const q = new URLSearchParams(location.search),
    h = Number(q.get('time')) || HOURS.start,
    d = Number(q.get('desk'));
  return {
    plan: PLANS.find((p) => p.id === q.get('plan'))?.id ?? 'day',
    hour: Math.min(HOURS.close, Math.max(HOURS.open, Math.round(h * 2) / 2)),
    desk: DESKS[d - 1] ? d - 1 : null,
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
  /** `room` is the open room at the end of the page. */
  const [room, setRoom] = useState(false);
  const [ready, setReady] = useState(false),
    [error, setError] = useState('');
  const [plan, setPlan] = useState<Plan>('day'),
    [hour, setHour] = useState(HOURS.start);
  /** `sitting` is the desk you are at now, `chosen` is the last one you sat at. */
  const [sitting, setSitting] = useState<number | null>(null),
    [chosen, setChosen] = useState<number | null>(null);
  const [asking, setAsking] = useState(false),
    [sent, setSent] = useState<Sent>({ state: 'form' });

  useEffect(() => {
    const start = fromUrl();
    let gone = false;
    if (start.desk !== null) scrollTo(0, document.documentElement.scrollHeight);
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
      hall.current?.scrollTo(place());
    };
    addEventListener('scroll', onScroll, { passive: true });
    // a new window size changes how long the page is, so stay in the room if you were in it
    const onResize = () => {
      if (inRoom.current) scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      onScroll();
    };
    addEventListener('resize', onResize);
    setPlan(start.plan);
    setHour(start.hour);
    createHall({
      element: stage.current!,
      load,
      hour: start.hour,
      at: place(),
      onRoom: (open) => {
        inRoom.current = open;
        setRoom(open);
        if (!open) setAsking(false);
      },
      labels: () => labels.current,
      onDesk: (t) => {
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
        if (start.desk !== null) h.sitAt(start.desk);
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
        room ? `?plan=${plan}&time=${hour}${chosen === null ? '' : `&desk=${chosen + 1}`}` : location.pathname,
      );
  }, [ready, room, plan, hour, chosen]);
  // the page stays still while you look around from a desk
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

  const move = (h: number) => {
    setHour(h);
    hall.current?.setHour(h);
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
  const tryDesk = (i: number) => {
    hall.current?.sitAt(i);
    scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  };
  const at = sitting === null ? null : DESKS[sitting],
    desk = chosen === null ? null : DESKS[chosen];
  const summary = [
    ['Desk', desk ? `Desk ${desk.number}` : 'Not Chosen Yet'],
    ...(desk
      ? [
          ['Where', fromWindow(desk)],
          ['Outlook', faces(desk)],
        ]
      : []),
    ['Plan', planName(plan)],
    ...(sent.state === 'sent' ? [[plan === 'day' ? 'Day' : 'Starting', longDate(sent.date)]] : []),
  ];
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!desk) return;
    const f = new FormData(e.currentTarget),
      date = String(f.get('date'));
    if (!isWeekday(date)) return setSent({ state: 'failed', message: 'We are open Monday to Friday. Please choose a weekday.' });
    setSent({ state: 'sending' });
    try {
      await send({
        name: f.get('name'),
        email: f.get('email'),
        phone: f.get('phone'),
        note: f.get('note'),
        date,
        desk: desk.number,
        plan,
      });
      setSent({ state: 'sent', date });
    } catch (x) {
      setSent({ state: 'failed', message: x instanceof Error ? x.message : 'That did not send. Please try again.' });
    }
  };

  return (
    <main className={`page ${room ? 'room' : ''} ${at ? 'inside' : ''}`}>
      <div ref={stage} className="stage" />
      {DESKS.map((d, i) => (
        <button
          key={d.number}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className={`badge ${chosen === i ? 'chosen' : ''}`}
          aria-label={`Sit at desk ${d.number}, ${fromWindow(d)}, ${faces(d)}`}
          tabIndex={at || !room ? -1 : 0}
          onClick={() => hall.current?.sitAt(i)}
        >
          {d.number}
          <span>{fromWindow(d)}</span>
        </button>
      ))}
      <header>
        <nav aria-label="Main">
          <a href="#prices" onClick={(e) => (e.preventDefault(), go(3))}>
            Prices
          </a>
          <a href="#find-us" onClick={(e) => (e.preventDefault(), go(4))}>
            Find Us
          </a>
        </nav>
        <a className="mark" href="#top" onClick={(e) => (e.preventDefault(), go(0))}>
          {SITE.name}
        </a>
        <button className="button primary" onClick={room ? ask : () => go(STOPS)}>
          {room ? (desk ? `Ask For Desk ${desk.number}` : 'Ask For A Desk') : 'Pick A Desk'}
        </button>
      </header>
      <Walk ref={pages} onDesk={tryDesk} onPlan={(p) => (setPlan(p), go(STOPS))} />
      {room && !at && ready && (
        <p className="hint">Pick a desk to see what it is like to sit there. The people are just for atmosphere</p>
      )}

      <div className="bar dock" inert={!room}>
        <div className="segments" role="group" aria-label="Plan">
          {PLANS.map((p) => (
            <button key={p.id} aria-pressed={plan === p.id} onClick={() => setPlan(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <label>
          Daylight At{' '}
          <input
            type="range"
            min={HOURS.open}
            max={HOURS.close}
            step={0.5}
            value={hour}
            aria-valuetext={clock(hour)}
            onChange={(e) => move(+e.target.value)}
          />
          <b>{clock(hour)}</b>
        </label>
      </div>
      {at && (
        <div className="bar above seat">
          <b>Desk {at.number}</b>
          <span className="pill ok">{fromWindow(at)}</span>
          <span className="pill">{faces(at)}</span>
          <button className="button" onClick={() => hall.current?.nextDesk()}>
            Next Desk
          </button>
          <button className="button" onClick={() => hall.current?.stand()}>
            Back To The Room
          </button>
        </div>
      )}

      {asking && (
        <aside className="panel" aria-label="Ask for a desk">
          <button className="close" aria-label="Close" onClick={() => setAsking(false)}>
            &times;
          </button>
          <h2>{sent.state === 'sent' ? (demo ? 'What the owner receives' : 'Request sent') : 'Ask for a desk'}</h2>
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
                : 'This is a request, not a confirmed booking. We will email you to say if the desk is free.'}
            </p>
          ) : !desk ? (
            <p>Click a desk in the room first, then come back here.</p>
          ) : (
            <form onSubmit={submit}>
              <label>
                {plan === 'day' ? 'Which day' : 'Starting on'}
                <input name="date" type="date" min={today()} required />
              </label>
              <label>
                Your name
                <input name="name" required maxLength={80} autoComplete="name" />
              </label>
              <label>
                Your email
                <input name="email" type="email" required maxLength={120} autoComplete="email" />
              </label>
              <label>
                Your phone (optional)
                <input name="phone" type="tel" maxLength={30} autoComplete="tel" />
              </label>
              <label>
                Anything we should know (optional)
                <input name="note" maxLength={300} />
              </label>
              {sent.state === 'failed' && (
                <p className="problem" role="alert">
                  {sent.message}
                </p>
              )}
              <button className="button primary" disabled={sent.state === 'sending'}>
                {sent.state === 'sending' ? 'Sending' : `Ask For Desk ${desk.number}`}
              </button>
            </form>
          )}
        </aside>
      )}
      <div className={`loading ${ready ? 'gone' : ''}`}>{error || SITE.name}</div>
    </main>
  );
}
