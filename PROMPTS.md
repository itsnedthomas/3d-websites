# The prompts

Every prompt from the video. Use them in order to build from nothing, or skip to "Or use the skill" to start from a finished site.

Timed on 23 December 2026 with a fresh Claude: the chair took about 6 minutes, the room about 12, Best Seats and the enquiry about 2, and the cinema and conference about 7. The wording has had small fixes since. Prompt 3 was only tested up to the point where Claude asks before downloading, and prompt 6 hasn't been timed on its own.

## 1. Make one object (Claude 3D Builds)

```text
Use 3D Builds.

Design a gold banquet chair for a wedding venue. It's for a 3D website, so it only needs to look right on screen.

- Turned legs with bamboo-style rings, and a spindle back.
- A cream seat pad, with the top 455 mm from the floor.
- Warm gold wood.
- Keep it under 20,000 triangles so it loads quickly, and make the frame and the pad separate parts.
- Skip the strength and safety checks. Nobody will make a real one from this.
```

Do the same for anything else you need: a table, a plate, a candle holder, a sofa, a kitchen unit.

## 2. Build the room (Claude Opus 5.6, new chat)

In 3D Builds, press Share, then Export, then "Just the shape (STL)", and choose one file per part. That gives you a frame file and a pad file. Attach both. STL files have no colours, so the prompt says which is which.

```text
Build me a 3D website that runs in a normal browser, as one file I can double-click.

THE ROOM
- An event hall, 17 metres wide and 26 metres long, with tall arched windows down one side and an oak floor.
- Round tables of 8, with a long top table for 8 at the front. 80 guests in all, including the top table.
- Use my chair for every chair: the frame in warm gold, the seat pad in cream.

WHAT PEOPLE DO
1. The page opens looking down into the room from one corner. They can drag to turn it.
2. They click any chair. The camera flies down and shows the view towards the top table, at eye height for someone sitting.
3. A button takes them back to the whole room.
4. A slider changes the number of guests, from 40 to 120. Tables join at the back. Nobody already seated moves.

THE LOOK
- Light, warm and calm. Soft shadows, sunlight through the windows.
- Few controls, in one small bar at the bottom.

When it's built, open it yourself, click a chair, look at the result, and fix anything that looks wrong before you show me.
```

## 3. Add realistic people

```text
Put a person in every chair, sitting naturally and moving slightly. Use realistic, free 3D people that I'm allowed to use commercially, such as Microsoft Rocketbox. Tell me the licence and the download size, and ask me before you download anything. Then shrink them so the page still loads quickly.
```

## 4. Make it useful

```text
Work out how clear the view of the top table is from every seat, by checking whose head and shoulders are in the way. Show it as a percentage when I sit down, and add a "Best Seats" button that colours the seats: green for 70% or more, amber for 40% or more, red below that.

Then add a "Send This Layout" button. It should show the event, the guest numbers and the layout, ask for a name, an email and a date, and show exactly what the venue would receive. Don't send anything yet.
```

## 5. Change the setup

```text
Add two more setups for the same room: a cinema, with rows of red cinema seats on steps, closed curtains and a big screen, and a conference, with a stage, a speaker and a big screen. Switching between them should feel like the room is changing around you.
```

## 6. Turn the room into a full website

A room with a form isn't a website yet. This is the step that makes it one.

```text
Now turn this room into a full website, with the 3D running through it.

- The page opens outside, on the street, looking at the front of the building in daylight.
- As people scroll, the camera goes through the door and walks through the room. It stops at each part of the page: what we do, what it costs, and the part we're proudest of.
- The day turns to evening on the way. At the end we're back outside with the lights on, next to the opening times and address.
- Then the roof lifts off, and people pick their place, sit in it, and send the request.
- Links at the top jump straight to each part.

Keep the words short. Use my real details where I've given them, and leave a marked gap where I haven't. Check it on a phone size too, and look at every stop yourself before you show me.
```

## Or use the skill

The `3d-websites` skill comes with a finished restaurant website and a finished event hall inside it, so Claude starts from something that already works. Install it, then say what you want in your own words. This is the message that made the restaurant's room, in about 11 minutes:

```text
I run a small neighbourhood restaurant, 38 seats, called Olive & Ash (made up name for now). I want people to pick their table on my website and see what it's like to sit there, then send me a booking request with that table. It's one long room, about 7 metres by 14, big windows onto the street at one end, open kitchen at the other. Dark green walls, wooden tables, mostly twos and fours. Can you build it?
```

And this is the message that made Loft Twelve, a whole co-working website, in about 18 minutes. It was given to a fresh Claude with only the skill, on 23 December 2026:

```text
I run a small co-working space for freelancers, call it Loft Twelve (made-up name for now). I want a proper 3D website. People should arrive at the front, come in, see the desks and the meeting room, see the day pass and monthly prices and opening times, then pick the exact desk they want and ask for it. It's one bright room, about 9 metres by 14, big windows on the street side, 24 desks, a glass meeting room for 6 at the back and a coffee bar. White walls, light wood, a bit of blue. Open 8 till 6, weekdays. Can you build it?
```

## For your own business

Swap the room in prompt 2 for one of these:

- **Kitchens:** a kitchen where people change the doors, worktop and layout, then send it for a quote.
- **Garden rooms:** a garden where people choose the size, cladding and windows, then walk inside.
- **Gyms:** an empty unit where the owner places equipment and sends you the floor plan.
- **Restaurants:** your dining room, where people pick a table and see the view from it.
- **Exhibition stands:** the client's stand, with their logo and their products on it.
- **Van fit-outs:** the inside of a van, where people choose the racking.
- **New homes:** the living room, with the view from the window and the time of day.
