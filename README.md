# 3D Websites

A Claude skill that builds websites people can walk around. It comes with two finished ones, so Claude starts from something that already works and turns it into your business.

| Inside | What it is |
|---|---|
| `templates/restaurant` | Olive & Ash, a full restaurant website. Scroll in from the street, pass the menu and the kitchen, then pick your table and sit at it |
| `templates/hall` | Example Hall, an event venue that turns from a wedding into a cinema or a conference. Click any seat to see the view |

Both businesses are made up.

## Use it with Claude

1. Put this folder in `~/.claude/skills/`, so you have `~/.claude/skills/3d-websites/SKILL.md`.
2. Open Claude Code and say what you want in your own words. For example:

> Build me a 3D website for my restaurant. It has 38 seats, dark green walls and an open kitchen. I want people to pick their table and see what it's like to sit there.

## Look at the finished ones

You need [Node.js](https://nodejs.org). Then:

```bash
cd templates/restaurant
npm install
npm run dev
```

Open http://localhost:3000. Swap `restaurant` for `hall` to see the other one.

## Good to know

- Enquiries are saved on your own computer until you connect a database or an email.
- The people are from Microsoft Rocketbox, under the MIT licence. Keep `PEOPLE-LICENCE.txt` with them.
