/**
 * The total for some tickets at a price, worked out in whole paise so it
 * can't drift (19.99 × 3 is 59.97, not 59.970000000000006).
 */
export function totalFor(price: number, tickets: number): number {
  return (Math.round(price * 100) * tickets) / 100;
}
