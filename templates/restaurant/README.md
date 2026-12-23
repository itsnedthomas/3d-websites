# Olive & Ash

A 3D restaurant website. You arrive on the street, walk in through the door as you scroll, pass the menu and the kitchen while the day turns to evening, then pick the exact table you want and request it.

The restaurant is made up. Its words, menu, hours and address are all in `lib/site.ts`, and the camera's route is `route()` in `lib/hall/engine.ts`.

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
| `npm run portable` | Makes one HTML file you can double-click: `dist/olive-and-ash.html` |

## Where things are

| To change | Open |
|---|---|
| Where every table goes, and the size of the room | `lib/hall/layouts.ts` |
| Windows, walls, floor, kitchen, street | `lib/hall/room.ts` |
| Furniture, people and plants | `lib/hall/arrangement.ts` |
| Lunch and evening light, and the camera | `lib/hall/engine.ts` |
| Furniture and its materials | `lib/hall/furniture.ts` |
| Booking times, and the biggest party | `lib/hall/types.ts` |
| Buttons and the form | `components/HallPage.tsx`, `app/globals.css` |
| Where enquiries go | `lib/enquiries.ts` |

## Before it goes live

- Requests are saved in a file on your computer. Most web hosts wipe files, so connect a database or an email first, in `lib/enquiries.ts`.
- `/enquiries` has no sign-in, so it is switched off once the site is live.
- The form has no spam protection yet.

## Credits

The people are from Microsoft Rocketbox, MIT licence. Keep `public/assets/PEOPLE-LICENCE.txt` with them. The furniture was designed in Claude 3D Builds.
