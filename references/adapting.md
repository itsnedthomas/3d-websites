# Turning a template into another business

## What each file does

| File in `lib/hall/` | What it holds |
|---|---|
| `layouts.ts` | The size of the room, and where every seat, table and row goes. Also works out how clear each view is |
| `arrangement.ts` | Builds each setup out of furniture, people and flowers, and moves them in and out |
| `room.ts` | Walls, windows, floor, ceiling, curtains, screen |
| `engine.ts` | The camera, the light and mood of each setup, clicking, and drawing |
| `furniture.ts` | Loads the models and gives each part its material |
| `people.ts` | Loads the people. You should not need to change it |
| `film.ts` | What plays on the big screen |
| `types.ts` | The names of the setups, and the lowest and highest guest numbers |

The hall also has `lib/site.ts`, for its name. The restaurant and the co-working space have the same files without `film.ts`, plus:

| File | What it holds |
|---|---|
| `lib/site.ts` | The name, headline, menu, hours, address, phone and email |
| `components/Walk.tsx` | The words that pass over the room as you scroll, one `<section>` for each stop |
| `lib/hall/street.ts` | The pavement, the houses either side, and the plants outside |
| `route()` in `engine.ts` | Where the camera is at each stop |

`components/HallPage.tsx` is everything on top: buttons, labels, the form. `lib/enquiries.ts` checks and saves what is sent. If you rename or add a setup, change it in `types.ts`, `layouts.ts` (`plan` and `FOCUS`, which only the hall has), `arrangement.ts`, `engine.ts` (`MOOD` and `VIEW`), `components/HallPage.tsx` and `app/enquiries/page.tsx`. `npx tsc --noEmit` finds missed code, but not missed words.

`scripts/check.mjs` looks for `.walk` and its sections, `window.__hall`, `.segments button`, `.seat`, the range slider, `header button` and the form. Keep those if you restyle the page.

All sizes are in metres. Up is Y. The front of the room, what people look at, is at negative Z. Everything faces +Z before it is turned.

## Which way round to put the room

You look in from the corner at +X and +Z, so those two walls are hidden from outside, and appear when you sit down.

```
          -Z  far wall, always seen: stage, kitchen, screen
        +--------------------+
   -X   |                    |   +X  hidden from outside
  seen  |                    |
        +--------------------+
          +Z  hidden from outside          you are out here
```

**Put the best end at -Z and the best long wall at -X.** Keep the turning limits in `engine.ts`, or people end up looking at the backs of walls.

That is the hall. In the restaurant and the co-working space, +Z is the street front, and it stays in view as you arrive. When the roof lifts off, only the +X wall is missing and the front sinks into the ground.

A hidden wall lets the sun straight through. If light falls where the wall should stop it, put the wall back as something that casts a shadow but is never drawn: see `shade` in `templates/coworking/lib/hall/room.ts`.

## The walk

This is the restaurant template. The 3D fills the screen and stays still, and the page scrolls over it. How far you have scrolled decides where the camera is.

- Stop 0 is the first `<section>` in `Walk.tsx`, stop 1 is the second, and so on. `route()` has one key for each whole number, and `STOPS` in `engine.ts` is the last one. **The sections and the whole-number keys must match**, or the words and the view drift apart.
- Keys in between, such as 0.45, are places the camera passes through, like the doorway. It only comes to rest at whole numbers.
- `k(stop, [camera x, y, z], [look at x, y, z], lens)`. Eye height is about 1.6 when walking. Keep the camera in the gaps between furniture.
- The last stop is always the open room: the roof lifts off, and people can turn it and pick a place.
- `duskAt()` turns day into evening as you walk. If the business is only open in the day, start from `templates/coworking` instead. See "Open only in the day".
- `go(n)` in `HallPage.tsx` is what the links at the top use. Change its numbers if you add or remove a stop.

To add or remove a stop, change these together: the `<section>`, the key, `STOPS`, `duskAt()`, the roof and door numbers in `step()`, and the links at the top.

Put headings where the picture is quiet: over the sky outside, or in a lower corner inside. Look at every stop on a wide screen, a tall one and a phone.

## Changing the size of the room

Change `HALL` in `layouts.ts` first. The walls, floor and roof follow it. These do not, because they were set by eye for a room 7 m wide, 14 m long and 3.2 m high:

| File | What to change |
|---|---|
| `layouts.ts` | `PASS`, and the place of every table |
| `engine.ts`, `route()` | `9.4` and `6.6`: how much of the front fits on a wide screen and on a phone. Allow about 2.4 m more than the width of the room on a wide screen. Then every camera stop |
| `engine.ts`, `VIEW` and `PHONE` | Where you look from when the roof is off. Move them back as the room grows |
| `engine.ts`, `maxDistance` | Raise it if `PHONE` is further away than it |
| `engine.ts`, `sun.shadow.camera` | Must cover the whole room, or shadows stop in a straight line |
| `engine.ts`, `lamps` | One light for each group of hanging lamps |
| `engine.ts`, `room.near.position.y` | How far the front sinks: a little more than the height of the room |
| `street.ts` | The two planters at `s * 2.5`, and the pots at `s * 0.98` either side of the door |
| `room.ts` | `view`, the picture of the street seen from inside, and the size of the sign |

`templates/coworking` is the same code set for 9 m by 14 m by 3.4 m. Comparing the two files shows each number.

## Open only in the day

Lunch and evening run all through the restaurant, so do not try to switch them off. Start from `templates/coworking`, or copy these from it:

| File | What it does instead |
|---|---|
| `lib/hall/types.ts` | `HOURS`, the opening and closing time |
| `lib/hall/engine.ts` | `LIGHT`, `sunAt()`, `daylight()` and `hourAt()`: the light at three times of day, and where the sun is |
| `lib/hall/room.ts` | `time()`, which moves the wall clock, and `shade` |
| `components/HallPage.tsx` | The slider for the time of day, and no dark version of the page |
| `lib/enquiries.ts` | Refuses the days they are closed |

## If the amount changes: keep everyone in place

This is for the hall. If the furniture never changes, as in a restaurant, skip it: build one scene, and let the setups change only the light.

Every object has a **fixed place**, and a rule for when it is there:

```ts
new Item(z, guests => guests >= 41, order, handles)
```

Changing the number of guests never moves anyone. It only brings people in at the back, or lets them go. This is what makes it feel smooth. Do not rebuild the scene when something changes.

## Ideas by business

| Business | The room | What they click | The useful number | What gets sent |
|---|---|---|---|---|
| Office or co-working | The desks, a glass meeting room, a coffee bar | A desk: sit at it | How far it is from the window, and which way it faces | Desk, day or month, start date |
| Restaurant | The dining room, with its real tables | A table: sit there and look around | Distance from the kitchen door, or window seat or not | Table, date, party size |
| Kitchen company | One kitchen | A door or worktop: change it | How many units, and the clear space between them | The whole choice, for a quote |
| Garden rooms | A garden with one building | Size, cladding, windows: then walk inside | Inside floor area | Size and finish, for a quote |
| Gym fit-out | An empty unit | Drop in equipment, or stand anywhere | Clear space around each machine | The floor plan, for a quote |
| Exhibition stand | The stand, with neighbours either side | A spot on the aisle: see it as a visitor does | How much of the stand you can see from there | Stand size and options |
| Homes not built yet | One room and its view | A place to stand, and the time of day | Hours of sun | Which home, and a viewing |
| Theatre or cinema | Rows of seats | A seat | Clear view and distance | Seats and date |

For rooms with no people, leave out `seatPeople` and keep everything else. For one product on its own, keep the camera, light and drawing from `engine.ts`, and make the room simple.

## Sizes that work

| Thing | Size |
|---|---|
| Banquet chair | 0.39 m wide, 0.43 m deep, 0.92 m high, seat at 0.455 m |
| Cinema seat | 0.77 m wide, 0.81 m deep, 1.04 m high |
| Dinner plate | 0.27 m across. Wine glass 0.215 m high |
| Table height | 0.745 m |
| Seated eye height | 1.22 m |
| Round table for 8 | 1.8 m across, seats 1.3 m from the middle |
| Table for 2 or 4, 0.8 m deep | Seats 0.69 m from the middle of the table, plate 0.47 m in front of the seat |

## Objects from 3D Builds

3D Builds is part of Claude. It designs solid objects and lets the person turn, change and export them. It is the best way to get an object that is really theirs.

1. Ask for one object at a time. Give real sizes, say it is for a website, and say to skip strength tests. Example: "Use 3D Builds. Design a bar stool, seat 750 mm high, oak legs and a dark green leather seat. It's only for a 3D website, so skip the strength and safety checks. Keep it under 20,000 triangles, and make each colour a separate part."
2. In 3D Builds: Share > Export > **Just the shape (STL)**, one file per part. There is no ready-made web format, and STL has no colours, so you give each part its colour in the next step.
3. Turn the parts into one web model:

```bash
node scripts/from-3d-builds.mjs public/assets/stool.glb stool_legs=legs.stl:#b08a5c stool_seat=seat.stl:#2f4a3a
node scripts/shrink-models.mjs public/assets/stool.glb public/assets/stool-far.glb
```

4. In `furniture.ts`, load the new files next to the existing ones, add the piece to `PIECES`, and give each part a material. Then place it from `arrangement.ts` with `this.furniture('stool', places, from)`.

These are models for a screen. If anyone wants to make one for real, a qualified person has to check it first.

Desks, screens, a glass room, a wall clock and a coffee machine are made in code in `templates/coworking`, in `arrangement.ts` and `room.ts`. Lift them from there. Its chairs are still the banquet chair, so a proper office chair is a good first thing to make in 3D Builds.

## People

Twelve people come with the template, already shrunk, from Microsoft Rocketbox under the MIT licence. They sit, look around and move slightly. Some are dressed for a party: `Workspace` in the co-working space leaves those out. `public/assets/PEOPLE-LICENCE.txt` must stay with them, and the one-file version includes it for you.

To add others, look at `microsoft/Microsoft-Rocketbox` on GitHub. Each person is about 40 to 70 MB before shrinking, so ask first, and fetch only the files you need. Match the format that `people.ts` reads: positions, a light copy, 80 bones, and movement at 12 frames a second.

## Look

- Light, warm and calm by default. One bright button, in the business's own colour.
- Few controls, in one bar at the bottom. Labels in Title Case.
- `MOOD` in `engine.ts` holds the light for each setup. Change one number at a time and look.
