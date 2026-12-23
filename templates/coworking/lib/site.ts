/* Every word on the site that belongs to the business.
   Anything set to `null` has not been given yet. The page shows a marked gap until it is filled in. */
export const SITE = {
  name: 'Loft Twelve',
  /** The browser tab, and what search engines show. */
  title: 'Loft Twelve, desks for freelancers',
  description:
    '24 desks, a glass meeting room and a coffee bar in one bright room. Walk in, look around, and ask for the exact desk you want.',
  headline: 'Come in and pick your desk',
  intro: '24 desks, a glass meeting room and a coffee bar. Walk in, look around, and ask for the exact desk you want.',
  days: 'Monday To Friday',
  hours: '8am to 6pm',
  address: null as string[] | null, // ['12 Example Street', 'London']
  phone: null as string | null,
  email: null as string | null,
  /** Take this out once the name is settled. */
  note: 'Loft Twelve is a working name. This is a preview, not a live booking page.',
};
/** `price` is in whole pounds, such as 25. */
export const PRICES: { id: 'day' | 'month'; name: string; per: string; detail: string; price: number | null }[] = [
  { id: 'day', name: 'Day Pass', per: 'a day', detail: 'The desk you pick, for one weekday.', price: null },
  { id: 'month', name: 'Monthly', per: 'a month', detail: 'The same desk, every weekday.', price: null },
];
