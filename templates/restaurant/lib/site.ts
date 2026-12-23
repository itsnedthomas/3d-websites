/* Every word on the site that belongs to the restaurant. All of it is made up until a real one gives its own. */
export const SITE = {
  name: 'Olive & Ash',
  headline: 'Your table is already waiting',
  intro:
    'A neighbourhood restaurant with 38 seats and an open kitchen. Step inside, have a look around, and book the exact table you want.',
  address: ['12 Example Street', 'London'],
  phone: '020 7946 0018',
  email: 'hello@oliveandash.example',
  hours: [
    ['Lunch', '12:00 to 15:00'],
    ['Dinner', '18:00 to 22:30'],
  ],
};
export const MENU: { course: string; dishes: [name: string, detail: string, price: number][] }[] = [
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
