# What goes wrong, and what fixed it

| What you see | Why | Fix |
|---|---|---|
| White lines or patches that flicker as you move | Two flat surfaces are almost in the same place, and take turns winning | Use one solid object, or move them at least 1 cm apart. Never lay a thin panel over a wall: build a frame from strips. Keep `fitDepth` in `engine.ts` |
| Everything stutters when the room changes | Things are being built at the moment they are needed | Build everything once at the start, then only move it. Keep the warm-up loop in `engine.ts`, which draws each setup once behind the loading screen |
| Everyone drops and comes back when the guest number changes | The layout is worked out again for each number | Give every seat a fixed place and a number it appears from |
| A bright patch on the ceiling or wall, from nowhere | A light with nothing around it | Take the light out, or put a lamp there |
| Slow, or the fan starts | Usually soft shadows, glow, and full-detail models far away | Draw soft effects at half size, use the `-far` models except near the visitor, and remove lights that do nothing |
| Grainy edges close up | Soft shadows drawn too small | Raise their size only when someone is sitting down |
| Orange floor or grey walls | The colours are being pushed by the light | Make the material less colourful first, then the light |
| Something floats or sinks | The model's zero point is not on the floor | `from-3d-builds.mjs` stands every piece on the floor. Use it |
| A model is a thousand times too big | It was in millimetres | Same: the script changes it to metres |
| The view from a seat shows the inside of a head | The visitor's own person is still there | Hide the person in the chosen seat, and put them back afterwards |
| The person opposite fills the view | They sit less than a metre away | Aim slightly past them, and offer an "Other Side" button. The restaurant does both |
| Strangers sit at the table you picked | They were there for atmosphere | Clear that table when someone sits, and seat only their party |
| The room is cropped on a phone | The camera looks across a long room | On a tall screen, look along the room instead. See `overview` in `engine.ts` |
| A line of sky at the edge of the pavement | A step between two flat surfaces with nothing covering it | Add the upright face of the step, as `street.ts` does for the kerb |
| Walls outside look bleached | Sunlight is much stronger outside than in | Use darker paint colours outside than you would expect |
| A button runs off the side of a phone | A fixed bar in the middle that cannot wrap | Pin it to both sides and let it wrap: see `.above` in the phone part of `globals.css` |
| The page is wider than a phone | Something reaches past the edge, often the soft shade behind the words | `overflow-x: clip` on `.walk`, and check the top row fits |
| Changing the window size throws you out of the room | The page got longer or shorter, so you are no longer at the end | `HallPage.tsx` puts you back at the end if you were there. Keep it |
| It stays on the loading screen the very first time | The first run was still being prepared | Reload once |
| Black screen on some computers | The browser has no 3D graphics | Show a still picture and the enquiry form instead |

## Before you say it is done

Slow it down in your head: open the page, wait, drag, click, look around, go back, change the setup, send it. If any step feels like waiting, fix that step first.
