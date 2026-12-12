/**
 * The filters What's on can apply. Each is a query-string parameter of the
 * page's address (so a search can be shared) and of GET /api/events/search.
 */
export interface EventFilters {
  name?: string;
  venue?: string;
}

export const FILTER_KEYS = ["name", "venue"] as const satisfies readonly (keyof EventFilters)[];

/** The filters set in the page's address; blank ones are left out. */
export function filtersFrom(params: URLSearchParams): EventFilters {
  const filters: EventFilters = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key)?.trim();
    if (value) {
      filters[key] = value;
    }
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
