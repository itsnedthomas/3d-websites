# 3D Websites

A Claude skill that builds websites people can walk around. It comes with three finished ones, so Claude starts from something that already works and turns it into your business.

| Inside | What it is |
|---|---|
| `templates/restaurant` | Olive & Ash, a full restaurant website. Scroll in from the street, pass the menu and the kitchen, then pick your table and sit at it |
| `templates/hall` | Example Hall, an event venue that turns from a wedding into a cinema or a conference. Click any seat to see the view |
| `templates/coworking` | Loft Twelve, a co-working space. Walk past the desks and the glass meeting room, then pick the exact desk you want. Claude built this one with the skill, from a single message |

All three businesses are made up.

## Add it to Claude

You need [Claude Code](https://claude.com/claude-code), which is also the Code tab in the Claude desktop app. Paste this in:

> Add this skill for me: https://github.com/itsnedthomas/3d-websites. Clone it into ~/.claude/skills/3d-websites, then tell me when it's ready.

Then start a new chat and say what you want in your own words. For example:

> Use the 3d-websites skill. Build a website for my restaurant. It has 38 seats, dark green walls and an open kitchen. I want people to pick their table and see what it's like to sit there.

If you would rather do it yourself, run this once:

```bash
git clone https://github.com/itsnedthomas/3d-websites ~/.claude/skills/3d-websites
```

## The prompts

Every prompt from the video is in [PROMPTS.md](PROMPTS.md).

## Look at the finished ones

You need [Node.js](https://nodejs.org). Then:

```bash
cd templates/restaurant
npm install
npm run dev
```

Open http://localhost:3000. Swap `restaurant` for `hall` or `coworking` to see the others.

## Good to know

- Enquiries are saved on your own computer until you connect a database or an email.
- The people are from Microsoft Rocketbox, under the MIT licence. Keep `PEOPLE-LICENCE.txt` with them.
