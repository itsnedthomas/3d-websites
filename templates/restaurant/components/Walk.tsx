import type { Ref } from 'react';
import { MENU, SITE } from '@/lib/site';

/** The words that pass over the room as you scroll. One part for each stop on the camera's route, in the same order. */
export function Walk({ ref, onTable }: { ref: Ref<HTMLDivElement>; onTable(table: number): void }) {
  return (
    <div className="walk" ref={ref}>
      <section id="top" className="hero">
        <h1>{SITE.headline}</h1>
        <p>{SITE.intro}</p>
      </section>

      <section id="room" className="low">
        <div className="words">
          <h2>Small enough to know every table</h2>
          <p>Fours along one wall, twos everywhere else, and the best light at the front from noon.</p>
          <button className="button" onClick={() => onTable(9)}>
            Sit By The Window
          </button>
        </div>
      </section>

      <section id="menu" className="aside">
        <div className="card">
          <h2>Menu</h2>
          {MENU.map((m) => (
            <div key={m.course} className="course">
              <h3>{m.course}</h3>
              <ul>
                {m.dishes.map(([name, detail, price]) => (
                  <li key={name}>
                    <b>{name}</b>
                    <span>{detail}</span>
                    {price === null ? <i className="gap">Price To Add</i> : <i>£{price}</i>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="kitchen" className="low">
        <div className="words">
          <h2>A kitchen with nowhere to hide</h2>
          <p>The kitchen is one end of the room, with only an oak counter in between. Tables 5, 9 and 14 are the closest.</p>
          <button className="button" onClick={() => onTable(8)}>
            Sit By The Kitchen
          </button>
        </div>
      </section>

      <section id="find-us" className="visit">
        <h2>Come and find us</h2>
        <dl>
          <div>
            <dt>Open Every Day</dt>
            {SITE.hours.map(([k, v]) => (
              <dd key={k}>
                {k} {v}
              </dd>
            ))}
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
        {SITE.note && <small>{SITE.note}</small>}
      </section>

      <section id="book" className="end" aria-label="Pick your table" />
    </div>
  );
}
