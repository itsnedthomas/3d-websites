# Example Hall

A 3D website where visitors walk around a venue, sit in any seat, and send the venue their layout. One room turns into a wedding, a cinema or a conference.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Enquiries you send appear at http://localhost:3000/enquiries, on your own computer only.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs it on your computer |
| `npm run check` | Uses it like a visitor, then reports speed and flicker and saves pictures in `checks/` |
| `npm run build` | Builds it for the web |
| `npm run portable` | Makes one HTML file you can double-click: `dist/example-hall.html` |

## Where things are

| To change | Open |
|---|---|
| Where every seat, table and row goes | `lib/hall/layouts.ts` |
| The room: size, windows, walls, floor, screen | `lib/hall/room.ts` |
| What is in each setup | `lib/hall/arrangement.ts` |
| Light, mood and camera | `lib/hall/engine.ts` |
| Furniture and its materials | `lib/hall/furniture.ts` |
| Buttons and the form | `components/HallPage.tsx`, `app/globals.css` |
| Where enquiries go | `lib/enquiries.ts` |

## Before it goes live

- Enquiries are saved in a file on your computer. Most web hosts wipe files, so connect a database or an email first, in `lib/enquiries.ts`.
- `/enquiries` has no sign-in, so it is switched off once the site is live.
- The form has no spam protection yet.

## Credits

The people are from Microsoft Rocketbox, MIT licence. Keep `public/assets/PEOPLE-LICENCE.txt` with them. The furniture was designed in Claude 3D Builds.
