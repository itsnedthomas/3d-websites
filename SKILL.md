---
name: 3d-websites
description: Build a full 3D website for any business whose customers struggle to picture what they are buying. Visitors scroll in from the street, walk past the menu, services and opening times, then pick a place in the room, sit in it and send an enquiry. Starts from finished, working sites and turns one into the user's own venue, restaurant, showroom, gym, exhibition stand or home. Use when someone asks for a 3D website, a 3D venue or room, a "see the view from your seat" page, a 3D showroom or configurator, a walk-around demo to send a prospect, or wants to use objects from Claude 3D Builds on a website.
---

# 3D websites

You are building a 3D website for someone who may not be technical. **A 3D website is a whole website with the 3D running through it:** a front, what they offer, opening times, how to find them, and one thing to do at the end. One 3D room with a form is not a website. Build only the room if that is what they ask for. Say what you are doing in plain words. Never ask them to read code.

There are three finished ones in `templates/`. **Always start from the closest one.** They already solve the hard parts: smooth movement, realistic people, no flicker, a working form.

| Start from | When |
|---|---|
| `templates/hall` | A planning tool, with no pages around it: the amount changes, or one room is used in several ways. Venues, theatres, conferences, classrooms |
| `templates/restaurant` | **Start here for a full website.** Visitors scroll in from the street and walk through the place, then pick a spot, while the day turns to evening: restaurants, cafes, bars, shops, showrooms, salons, homes |
| `templates/coworking` | A full website for **anywhere open only in the day**: offices, co-working, studios, classrooms, clinics, gyms. It has desks, screens, a glass meeting room, a coffee bar, and a slider for the time of day |

## 1. Find out what it is for

Ask only what you cannot guess, one question at a time, at most three:

1. What does the business sell, and what can customers not picture before they pay?
2. What should happen when they like what they see? (Usually: send the layout as an enquiry.)
3. Do they have a photo, a floor plan or measurements? Real sizes and a real photo improve the result more than anything else.

If they have no photo or plan, make a sensible layout, list what you guessed, and carry on.

If the product is cheap or easy to picture, say so and suggest a better use, rather than building something nobody needs.

Then say in two or three sentences what you will build: the room, the one thing people click, and what gets sent. If they are happy, start.

## 2. Copy the template

Copy the template into a new folder named after the business, then:

```bash
npm install
npm run dev -- -p 4320
```

The second command keeps running, so start it in the background, and stop it when you finish. A file called `AGENTS.md` appears and asks you to read the Next.js guides first. That only matters if you change pages or server code, not the room.

Read `references/adapting.md` before changing anything. It says which file does what, and how to turn the templates into other businesses.

## 3. Make it theirs

Work in this order, and look at the page after each step:

1. **The room.** Its real size, windows, walls and floor, from their photo or plan.
2. **The setups.** One is enough to start. Two or three only if the same space really is used in different ways.
3. **The objects.** Simple things such as tables, shelves, lamps and counters are fine made in code. Use Claude 3D Builds for the one or two objects that make it theirs. See "Objects from 3D Builds" in `references/adapting.md`.
4. **The walk.** What visitors pass on the way in, in the order they would really see it. See "The walk" in `references/adapting.md`. Four to six stops is plenty, each with one short heading and one or two sentences.
5. **The click.** One main thing people click, and something worth seeing when they do.
6. **The useful number.** Something true that helps them decide, worked out from the scene: how clear the view is, whether a dance floor fits, how much space is left.
7. **The enquiry.** It should send everything they chose, so the business never has to ask again.
8. **The name, colours and words.** Theirs, not the template's. Set the name, title, description and note in `lib/site.ts` first: the sign, the tab, the enquiries list and the one-file version all follow it. The other words are in `components/Walk.tsx` and `components/HallPage.tsx`. The colours are at the top of `app/globals.css` and `lib/hall/room.ts`. Then search the whole project for the old name and words such as "venue" or "table": they are in the form, `lib/enquiries.ts`, `package.json` and the README.

Use made-up names for people, and never a real customer's details. If the business is made up, say so on the page. Never invent prices, hours or an address for a real business: ask, or set it to `null` in `lib/site.ts`, which shows a clearly marked gap. A real business with a made-up name is still a real business: leave gaps, and use the note in `lib/site.ts` to say the name is a working one.

## 4. Check it yourself

Do this every time, before you show it. Never ask them to check for you.

1. With the site running, run `npm run check -- http://localhost:4320`. It scrolls through the whole page, clicks three places, moves the slider to both ends, opens the form, then goes round again at phone size, and measures speed and flicker. Fix everything marked LOOK.
2. Open every picture in `checks/` and look at it hard, the `phone-` ones too. The check finds faults, not ugliness.
3. Send one test enquiry, open `/enquiries` to see it arrive, then delete it from `data/enquiries.json`.

`references/fixes.md` lists what usually goes wrong, and what fixed it.

## 5. Hand it over

Tell them what it does, what is made up, and what is not finished. Be straight about these:

- Enquiries are saved on this computer until you connect a database or an email.
- It has not been tested on a real phone unless you have done that.
- The people are only for atmosphere. The page does not know which tables or dates are taken.
- Anything you guessed, such as sizes, prices or how many people fit. It is a picture to help people decide, not a fire-safety or building plan.

`npm run portable` makes one file they can double-click or send to someone. To put it on the web, use their own hosting account, and ask before you publish anything.

## Rules

- Ask before downloading anything. Say what it is, where from, the licence and the size.
- Only use models and pictures they are allowed to use commercially. Keep every licence file.
- Never build a copy of a real venue, brand or person without permission.
- Never invent sales or conversion figures for 3D websites. Most published ones come from companies selling 3D.
