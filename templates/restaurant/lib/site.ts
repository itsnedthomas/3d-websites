/* Every word on the site that belongs to the restaurant. All of it is made up until a real one gives its own.
   Set anything you have not been given to `null`. The page shows a marked gap until it is filled in. */
export const SITE = {
  name: 'Olive & Ash',
  /** The browser tab, and what search engines show. */
  title: 'Olive & Ash, a neighbourhood restaurant',
  description: 'A 38-seat restaurant with an open kitchen. Walk in, look around, and book the exact table you want.',
  headline: 'Your table is already waiting',
  intro:
    'A neighbourhood restaurant with 38 seats and an open kitchen. Step inside, have a look around, and book the exact table you want.',
  address: ['12 Example Street', 'London'] as string[] | null,
  phone: '020 7946 0018' as string | null,
  email: 'hello@oliveandash.example' as string | null,
  hours: [
    ['Lunch', '12:00 to 15:00'],
    ['Dinner', '18:00 to 22:30'],
  ],
  /** The small print at the end. Make it an empty string once everything above is real. */
  note: 'Olive & Ash is a made-up restaurant, built to show what a 3D website can do.',
};
/** Prices are in pounds, or `null` if you have not been given one. */
export const MENU: { course: string; dishes: [name: string, detail: string, price: number | null][] }[] = [
  {
    course: 'To Start',
    dishes: [
      ['Warm focaccia', 'Green olive oil, sea salt', 5],
      ['Charred leeks', 'Hazelnut, brown butter', 9],
      ['Cured trout', 'Cucumber, dill, crème fraîche', 11],
    ],
  },
  {
    course: 'From The Fire',
    dishes: [
      ['Half chicken', 'Burnt lemon, garlic, thyme', 19],
      ['Whole plaice', 'Capers, parsley, new potatoes', 23],
      ['Hispi cabbage', 'White beans, chilli, almond', 16],
    ],
  },
  {
    course: 'To Finish',
    dishes: [
      ['Olive oil cake', 'Orange, thick cream', 8],
      ['Dark chocolate pot', 'Sea salt, shortbread', 8],
    ],
  },
];
