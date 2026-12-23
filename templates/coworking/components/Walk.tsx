import type { Ref } from 'react';
import type { Plan } from '@/lib/hall/types';
import { PRICES, SITE } from '@/lib/site';

/** The words that pass over the room as you scroll. One part for each stop on the camera's route, in the same order. */
export function Walk({
  ref,
  onDesk,
  onPlan,
}: {
  ref: Ref<HTMLDivElement>;
  onDesk(desk: number): void;
  onPlan(plan: Plan): void;
}) {
  return (
    <div className="walk" ref={ref}>
      <section id="top" className="hero">
        <h1>{SITE.headline}</h1>
        <p>{SITE.intro}</p>
      </section>

      <section id="desks" className="low">
        <div className="card words">
          <h2>24 desks, one bright room</h2>
          <p>Every desk has a number. Half look out at the street, and half look back into the room.</p>
          <button className="button" onClick={() => onDesk(5)}>
            Try A Window Desk
          </button>
        </div>
      </section>

      <section id="meeting-room" className="low right">
        <div className="card words">
          <h2>A glass room for six</h2>
          <p>At the back, with a door to close, a big table and a screen on the wall.</p>
        </div>
      </section>

      <section id="prices" className="aside">
        <div className="card">
          <h2>Prices</h2>
          <ul className="prices">
            {PRICES.map((p) => (
              <li key={p.id}>
                <b>{p.name}</b>
                {p.price === null ? (
                  <i className="gap">Price To Add</i>
                ) : (
                  <i>
                    £{p.price} <small>{p.per}</small>
                  </i>
                )}
                <span>{p.detail}</span>
                <button className="button" onClick={() => onPlan(p.id)}>
                  {p.id === 'day' ? 'Pick A Desk For A Day' : 'Pick A Desk By The Month'}
                </button>
              </li>
            ))}
          </ul>
          <h3>Opening Times</h3>
          <p>
            {SITE.days}, {SITE.hours}
          </p>
        </div>
      </section>

      <section id="find-us" className="visit">
        <h2>Come and see it</h2>
        <dl>
          <div>
            <dt>Open</dt>
            <dd>{SITE.days}</dd>
            <dd>{SITE.hours}</dd>
          </div>
          <div>
            <dt>Address</dt>
            {(SITE.address ?? []).map((l) => (
              <dd key={l}>{l}</dd>
            ))}
            {!SITE.address && <dd className="gap">Address To Add</dd>}
          </div>
          <div>
            <dt>Say Hello</dt>
            {SITE.phone && <dd>{SITE.phone}</dd>}
            {SITE.email && <dd>{SITE.email}</dd>}
            {!SITE.phone && !SITE.email && <dd className="gap">Phone And Email To Add</dd>}
          </div>
        </dl>
        <small>{SITE.note}</small>
      </section>

      <section id="pick" className="end" aria-label="Pick your desk" />
    </div>
  );
}
