/** What an event's page is told by the What's on list that opened it. */
export interface EventPageState {
  /** The list's query string, so "Back to What's on" returns to the same filters. */
  listSearch?: string;
}

export const eventPath = (id: string) => `/events/${id}`;

/** The list's query string from the state a page was opened with, or "" when it wasn't opened from the list. */
export function listSearchFrom(state: unknown): string {
  const listSearch = (state as EventPageState | null)?.listSearch;
  return typeof listSearch === "string" ? listSearch : "";
}
