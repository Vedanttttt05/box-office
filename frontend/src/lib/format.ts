/** Dates, numbers and prices are written the Indian English way, with prices in rupees. */
const LOCALE = "en-IN";
const CURRENCY = "INR";

const wholeRupees = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const rupeesAndPaise = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY });

/** ₹1,200 for whole amounts, ₹4,999.50 otherwise; Indian digit grouping (₹1,50,000). */
export function formatPrice(amount: number): string {
  return (Number.isInteger(amount) ? wholeRupees : rupeesAndPaise).format(amount);
}

const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: "short" });
const dayFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric" });
const monthFormat = new Intl.DateTimeFormat(LOCALE, { month: "short" });
const yearFormat = new Intl.DateTimeFormat(LOCALE, { year: "numeric" });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit", hour12: true });

/** "2:00 pm", built from parts so the space before am/pm is an ordinary one. */
export function formatTime(date: Date): string {
  const parts = timeFormat.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("hour")}:${part("minute")} ${part("dayPeriod").toLowerCase()}`;
}

export interface DateParts {
  weekday: string;
  day: string;
  month: string;
  year: string;
  time: string;
}

/** The pieces of a start time for a date block (Sun, 14, Mar, 2027, 2:00 pm), in the viewer's time zone. */
export function dateParts(iso: string): DateParts {
  const date = new Date(iso);
  return {
    weekday: weekdayFormat.format(date),
    day: dayFormat.format(date),
    month: monthFormat.format(date),
    year: yearFormat.format(date),
    time: formatTime(date),
  };
}

/** At or below this many seats, the count is shown as urgent. */
export const FEW_SEATS = 10;

/** "312 seats left", "Only 6 seats left", "Only 1 seat left" or "Sold out". */
export function seatsLeftLabel(seats: number): string {
  if (seats === 0) {
    return "Sold out";
  }
  const count = `${seats.toLocaleString(LOCALE)} ${seats === 1 ? "seat" : "seats"} left`;
  return seats <= FEW_SEATS ? `Only ${count}` : count;
}
