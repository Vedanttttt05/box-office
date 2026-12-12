import type { Category } from "../../api/types";
import { CATEGORIES } from "../../lib/categories";

/**
 * The filters What's on can apply. Each is a query-string parameter of the
 * page's address (so a search can be shared) and of GET /api/events/search.
 */
export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category;
}

export const FILTER_KEYS = ["name", "venue", "category"] as const satisfies readonly (keyof EventFilters)[];

const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);

/** The filters set in the page's address; blank or unknown values are left out. */
export function filtersFrom(params: URLSearchParams): EventFilters {
  const filters: EventFilters = {};
  const name = params.get("name")?.trim();
  if (name) {
    filters.name = name;
  }
  const venue = params.get("venue")?.trim();
  if (venue) {
    filters.venue = venue;
  }
  const category = params.get("category");
  if (category && isCategory(category)) {
    filters.category = category;
  }
  return filters;
}

/** The query string for GET /api/events/search, or "" when no filter is set. */
export function searchQueryOf(filters: EventFilters): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) {
      params.set(key, value);
    }
  }
  return params.toString();
}
