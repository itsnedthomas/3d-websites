# Loft Twelve

A 3D website for a co-working space. You arrive on the street, walk in through the door as you scroll, see the desks, the glass meeting room, the coffee bar and the prices, then pick the exact desk you want and ask for it.

The name is a working one. The words, prices, opening times and address are in `lib/site.ts` and `components/Walk.tsx`, and the camera's route is `route()` in `lib/hall/engine.ts`.

Still to add in `lib/site.ts`: the day pass price, the monthly price, the address, a phone number and an email. The page shows a marked gap for each until you do.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Requests you send appear at http://localhost:3000/enquiries, on your own computer only.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs it on your computer |
| `npm run check` | Uses it like a visitor, then reports speed and flicker and saves pictures in `checks/` |
| `npm run build` | Builds it for the web |
| `npm run portable` | Makes one HTML file you can double-click: `dist/loft-twelve.html` |

## Where things are

| To change | Open |
|---|---|
| Where every desk goes, and the size of the room | `lib/hall/layouts.ts` |
| Windows, walls, floor, meeting room, coffee bar | `lib/hall/room.ts` |
| Desks, screens, people and plants | `lib/hall/arrangement.ts` |
| Daylight through the day, and the camera | `lib/hall/engine.ts` |
| The chair and its materials | `lib/hall/furniture.ts` |
| Opening hours and the two plans | `lib/hall/types.ts` |
| Buttons and the form | `components/HallPage.tsx`, `app/globals.css` |
| Where enquiries go | `lib/enquiries.ts` |

## Before it goes live

- Requests are saved in a file on your computer. Most web hosts wipe files, so connect a database or an email first, in `lib/enquiries.ts`.
- `/enquiries` has no sign-in, so it is switched off once the site is live.
- The form has no spam protection yet.

## Credits

The people are from Microsoft Rocketbox, MIT licence. Keep `public/assets/PEOPLE-LICENCE.txt` with them. The furniture was designed in Claude 3D Builds.
