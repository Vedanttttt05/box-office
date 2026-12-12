import type { Category } from "../../api/types";
import { CATEGORIES } from "../../lib/categories";
import { formatPrice } from "../../lib/format";

/**
 * The filters What's on can apply. Each is a query-string parameter of the
 * page's address (so a search can be shared) and, converted where needed,
 * of GET /api/events/search.
 */
export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category;
  /** First day to include, YYYY-MM-DD, in the viewer's time zone. */
  from?: string;
  /** Last day to include, YYYY-MM-DD, in the viewer's time zone. */
  to?: string;
  /** Lowest ticket price in rupees, as typed. */
  minPrice?: string;
  /** Highest ticket price in rupees, as typed. */
  maxPrice?: string;
}

export type FilterKey = keyof EventFilters;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
/** While a year is typed, browsers report 0002, 0020 and 0202 as dates; those aren't days anyone means. */
const FIRST_YEAR = 1000;
/** Rupees with at most 2 decimal places, like the backend's prices. */
const PRICE = /^\d+(\.\d{1,2})?$/;

const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);

/**
 * The start of a YYYY-MM-DD day in the viewer's time zone, or with `end` its
 * last millisecond; null when the text isn't a real day.
 */
export function dayIn(value: string, end = false): Date | null {
  const match = DAY.exec(value);
  if (!match) {
    return null;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = end ? new Date(year, month, day, 23, 59, 59, 999) : new Date(year, month, day);
  const real = year >= FIRST_YEAR && date.getMonth() === month && date.getDate() === day;
  return real ? date : null;
}

export const isPrice = (value: string) => PRICE.test(value);

/** True when both ends are set and the range ends before it starts. YYYY-MM-DD sorts as text. */
export const datesOutOfOrder = (from?: string, to?: string) => Boolean(from && to && to < from);
export const pricesOutOfOrder = (min?: string, max?: string) => Boolean(min && max && Number(max) < Number(min));

/** The filters set in the page's address. Blank, malformed or out-of-order values are left unset. */
export function filtersFrom(params: URLSearchParams): EventFilters {
  const text = (key: FilterKey) => params.get(key)?.trim() || undefined;
  const category = text("category");
  const from = text("from");
  const to = text("to");
  const minPrice = text("minPrice");
  const maxPrice = text("maxPrice");

  const filters: EventFilters = {
    name: text("name"),
    venue: text("venue"),
    category: category && isCategory(category) ? category : undefined,
    from: from && dayIn(from) ? from : undefined,
    minPrice: minPrice && isPrice(minPrice) ? minPrice : undefined,
  };
  filters.to = to && dayIn(to) && !datesOutOfOrder(filters.from, to) ? to : undefined;
  filters.maxPrice =
    maxPrice && isPrice(maxPrice) && !pricesOutOfOrder(filters.minPrice, maxPrice) ? maxPrice : undefined;
  return filters;
}

/**
 * The query string for GET /api/events/search, or "" when no filter is set.
 * Days become exact moments, so they cover whole days where the viewer is.
 */
export function searchQueryOf(filters: EventFilters): string {
  const from = filters.from && dayIn(filters.from);
  const to = filters.to && dayIn(filters.to, true);
  const params: [string, string | undefined][] = [
    ["name", filters.name],
    ["venue", filters.venue],
    ["category", filters.category],
    ["from", from ? from.toISOString() : undefined],
    ["to", to ? to.toISOString() : undefined],
    ["minPrice", filters.minPrice],
    ["maxPrice", filters.maxPrice],
  ];
  return new URLSearchParams(params.filter((param): param is [string, string] => Boolean(param[1]))).toString();
}

const dayAndMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** "1 Mar – 31 Mar 2027", "From 1 Mar 2027" or "Until 31 Mar 2027"; undefined without dates. */
export function datesSummary(from?: string, to?: string): string | undefined {
  const start = from ? dayIn(from) : null;
  const end = to ? dayIn(to) : null;
  if (start && end) {
    const sameYear = start.getFullYear() === end.getFullYear();
    return `${(sameYear ? dayAndMonth : fullDate).format(start)} – ${fullDate.format(end)}`;
  }
  if (start) {
    return `From ${fullDate.format(start)}`;
  }
  if (end) {
    return `Until ${fullDate.format(end)}`;
  }
  return undefined;
}

/** "₹500 – ₹2,000", "From ₹500" or "Up to ₹2,000"; undefined without prices. */
export function priceSummary(min?: string, max?: string): string | undefined {
  if (min && max) {
    return `${formatPrice(Number(min))} – ${formatPrice(Number(max))}`;
  }
  if (min) {
    return `From ${formatPrice(Number(min))}`;
  }
  if (max) {
    return `Up to ${formatPrice(Number(max))}`;
  }
  return undefined;
}
